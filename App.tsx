import React, { useState, useCallback, useEffect } from 'react';
import type { GameStatus, Coordinates, Zombie, ZombieType, PlayerState, PointOfInterest, Item, Achievement } from './types';
import { generateRandomLocation, getDistance } from './utils/location';
import StartScreen from './components/StartScreen';
import GameView from './components/GameView';
import EndScreen from './components/EndScreen';
import Shop from './components/Shop';
import Inventory from './components/Inventory';
import TradingPlaceholder from './components/TradingPlaceholder';
import WelcomeScreen from './components/WelcomeScreen'; // New
import TutorialGameView from './components/TutorialGameView'; // New
import { availableItems } from './utils/items';

const SAFE_ZONE_RADIUS_METERS = 200;
const ZOMBIE_SPAWN_RADIUS_METERS = 250;
const NUM_ZOMBIES = 15;
const NUM_POIS = 5;
export const SAFE_DISTANCE_METERS = 10;
export const DANGER_DISTANCE_METERS = 15;

const App: React.FC = () => {
  const [gameStatus, setGameStatus] = useState<GameStatus>('initial'); // 'initial' is new
  const [startLocation, setStartLocation] = useState<Coordinates | null>(null);
  const [safeZone, setSafeZone] = useState<Coordinates | null>(null);
  const [zombies, setZombies] = useState<Zombie[]>([]);
  const [pointsOfInterest, setPointsOfInterest] = useState<PointOfInterest[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [lastRunTime, setLastRunTime] = useState<number | null>(null);
  
  // --- NEW STATE FOR PLAYER, SHOP, INVENTORY, TRADING ---
  const [playerState, setPlayerState] = useState<PlayerState>({
    scrapParts: 100,
    inventory: [],
    xp: 0,
    level: 1,
    achievements: [
      { id: 'first_escape', name: 'First Escape', description: 'Escape from your first game!', unlocked: false },
      { id: 'zombie_survivor', name: 'Zombie Survivor', description: 'Survive 5 games.', unlocked: false },
      { id: 'collector', name: 'Collector', description: 'Collect 10 items.', unlocked: false },
    ]
  });
  const [isShopOpen, setShopOpen] = useState(false);
  const [isInventoryOpen, setInventoryOpen] = useState(false);
  const [isTradingOpen, setTradingOpen] = useState(false);
  const [hasPlayedBefore, setHasPlayedBefore] = useState<boolean>(false); // New state for welcome screen

  useEffect(() => {
    // Load player state and hasPlayedBefore from localStorage on initial load
    const savedState = localStorage.getItem('arZombiePlayerState');
    if (savedState) {
      setPlayerState(JSON.parse(savedState));
    }
    const playedBefore = localStorage.getItem('arZombieHasPlayedBefore');
    if (playedBefore) {
      setHasPlayedBefore(JSON.parse(playedBefore));
      setGameStatus('start'); // If played before, go straight to start screen
    } else {
      setGameStatus('welcome'); // If new, show welcome screen
    }

    // Offline/testläge: lyssna på custom event
    const handleOfflineMode = () => {
      // Stockholm Centralstation som testpunkt
      const testLocation = { latitude: 59.3307, longitude: 18.0599 };
      setupGame(testLocation);
    };
    window.addEventListener('start-offline-mode', handleOfflineMode);
    return () => window.removeEventListener('start-offline-mode', handleOfflineMode);
  }, [setupGame]);

  useEffect(() => {
    // Save player state to localStorage whenever it changes
    localStorage.setItem('arZombiePlayerState', JSON.stringify(playerState));
  }, [playerState]);

  useEffect(() => {
    // Save hasPlayedBefore to localStorage whenever it changes
    localStorage.setItem('arZombieHasPlayedBefore', JSON.stringify(hasPlayedBefore));
  }, [hasPlayedBefore]);


  const setupGame = useCallback((location: Coordinates) => {
    const startTime = Date.now();
    setStartLocation(location);
    setSafeZone(generateRandomLocation(location, SAFE_ZONE_RADIUS_METERS));
    setLastRunTime(startTime);

    // Zombies
    const newZombies: Zombie[] = [];
    for (let i = 0; i < NUM_ZOMBIES; i++) {
      const rand = Math.random();
      let type: ZombieType;
      if (rand < 0.25) {
          type = 'runner';
      } else if (rand < 0.5) {
          type = 'stalker';
      } else if (rand < 0.8) {
          type = 'shrieker';
      } else {
          type = 'nightmare';
      }
      newZombies.push({
        id: i,
        location: generateRandomLocation(location, ZOMBIE_SPAWN_RADIUS_METERS),
        behavior: 'lurking',
        type: type,
      });
    }
    setZombies(newZombies);

    // Points of Interest (POIs)
    const newPOIs: PointOfInterest[] = [];
    for (let i=0; i < NUM_POIS; i++) {
        newPOIs.push({
            id: `poi-${i}-${Date.now()}`,
            location: generateRandomLocation(location, SAFE_ZONE_RADIUS_METERS * 0.8),
            type: 'supply_cache',
            items: Math.random() < 0.3 ? [availableItems[Math.floor(Math.random() * availableItems.length)]] : []
        });
    }
    setPointsOfInterest(newPOIs);

    setGameStatus('playing');
    setError(null);
  }, []);

  const handleStartGame = useCallback(() => {
    setIsLoading(true);
    setError(null);
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      setIsLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setupGame({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setIsLoading(false);
      },
      (error) => {
        setError(`Error getting location: ${error.message}. Please enable location services.`);
        setIsLoading(false);
      },
      { enableHighAccuracy: true }
    );
  }, [setupGame]);
  
  const handleResetGame = () => {
    setGameStatus('start');
    setStartLocation(null);
    setSafeZone(null);
    setZombies([]);
    setError(null);
    setLastRunTime(null);
    setPointsOfInterest([]);
  };

  const handlePlayerCaught = useCallback(() => {
    setGameStatus('caught');
  }, []);

  // XP/Level progression helpers
  const getLevelForXP = (xp: number) => Math.floor(1 + xp / 100);
  const getXPForEscape = (duration: number) => Math.max(20, 120 - Math.floor(duration / 5));

  const handlePlayerSafe = useCallback(() => {
    const endTime = Date.now();
    const duration = lastRunTime ? (endTime - lastRunTime) / 1000 : 300; // seconds
    const reward = Math.max(10, 100 - Math.floor(duration / 10));
    const xpGain = getXPForEscape(duration);
    setPlayerState(prev => {
      const newXP = prev.xp + xpGain;
      const newLevel = getLevelForXP(newXP);
      // Unlock achievements
      let newAchievements = prev.achievements.map(a => {
        if (a.id === 'first_escape' && !a.unlocked) return { ...a, unlocked: true };
        if (a.id === 'zombie_survivor' && !a.unlocked && newLevel >= 5) return { ...a, unlocked: true };
        return a;
      });
      return {
        ...prev,
        scrapParts: prev.scrapParts + reward,
        xp: newXP,
        level: newLevel,
        achievements: newAchievements
      };
    });
    setGameStatus('safe');
  }, [lastRunTime]);

  const handleBuyItem = (item: Item, cost: number) => {
    if (playerState.scrapParts >= cost) {
      setPlayerState(prev => {
        // Achievement: Collector
        let newInventory = [...prev.inventory, item];
        let newAchievements = prev.achievements.map(a => {
          if (a.id === 'collector' && !a.unlocked && newInventory.length >= 10) return { ...a, unlocked: true };
          return a;
        });
        return {
          ...prev,
          scrapParts: prev.scrapParts - cost,
          inventory: newInventory,
          achievements: newAchievements
        };
      });
    }
  };

  const handleUseItem = (itemId: string) => {
    setPlayerState(prev => {
      const itemIndex = prev.inventory.findIndex(item => item.id === itemId);
      if (itemIndex > -1) {
        const newInventory = [...prev.inventory];
        newInventory.splice(itemIndex, 1);
        return { ...prev, inventory: newInventory };
      }
      return prev;
    });
  };

  const renderContent = () => {
    switch (gameStatus) {
      case 'initial':
        return null; // Render nothing until hasPlayedBefore is determined
      case 'welcome':
        return (
          <WelcomeScreen
            onStartTutorial={() => { setGameStatus('tutorial'); setHasPlayedBefore(true); }}
            onSkipTutorial={() => { setGameStatus('start'); setHasPlayedBefore(true); }}
          />
        );
      case 'tutorial':
        return (
          <TutorialGameView
            onTutorialComplete={() => { setGameStatus('start'); setHasPlayedBefore(true); }}
          />
        );
      case 'playing':
        return (
          startLocation && safeZone && (
            <GameView
              playerStartLocation={startLocation}
              initialZombies={zombies}
              safeZone={safeZone}
              pointsOfInterest={pointsOfInterest}
              onCaught={handlePlayerCaught}
              onSafe={handlePlayerSafe}
              playerInventory={playerState.inventory}
              onUseItem={handleUseItem}
              onFindItem={(item) => setPlayerState(prev => {
                // Achievement: Collector
                let newInventory = [...prev.inventory, item];
                let newAchievements = prev.achievements.map(a => {
                  if (a.id === 'collector' && !a.unlocked && newInventory.length >= 10) return { ...a, unlocked: true };
                  return a;
                });
                return { ...prev, inventory: newInventory, achievements: newAchievements };
              })}
              onShopClick={() => setShopOpen(true)}
              onInventoryClick={() => setInventoryOpen(true)}
              onTradeClick={() => setTradingOpen(true)}
            />
          )
        );
      case 'safe':
      case 'caught':
        return <EndScreen status={gameStatus} onPlayAgain={handleResetGame} runTime={lastRunTime} />;
      case 'start':
      default:
        return <StartScreen 
                  onStart={handleStartGame} 
                  error={error} 
                  isLoading={isLoading} 
                  playerState={playerState}
                />;
    }
  };

  return (
    <div className="w-screen h-screen bg-black text-white font-sans overflow-hidden">
      {renderContent()}
      {isShopOpen && <Shop playerState={playerState} onBuyItem={handleBuyItem} onClose={() => setShopOpen(false)} />}
      {isInventoryOpen && <Inventory inventory={playerState.inventory} onClose={() => setInventoryOpen(false)} />}
      {isTradingOpen && <TradingPlaceholder onClose={() => setTradingOpen(false)} />}
    </div>
  );
};

export default App;