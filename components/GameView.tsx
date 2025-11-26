import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import type { Coordinates, Zombie, Item, PointOfInterest } from '../types';
import { getDistance, getBearing, moveCoordinate, generateRandomLocation } from '../utils/location';
import { SAFE_DISTANCE_METERS, DANGER_DISTANCE_METERS } from '../App';
import { ShieldCheckIcon, UserIcon, MapPinIcon, ArchiveBoxIcon, Cog6ToothIcon, ShoppingCartIcon, ArrowsRightLeftIcon, XMarkIcon } from '@heroicons/react/24/solid';
import Inventory from './Inventory'; // Using inventory as an in-game modal
import ARZombie from './ARZombie';
import MapView from './MapView';
import NPCDialog from './NPCDialog';

interface GameViewProps {
  playerStartLocation: Coordinates;
  initialZombies: Zombie[];
  safeZone: Coordinates;
  pointsOfInterest: PointOfInterest[];
  onCaught: () => void;
  onSafe: () => void;
  playerInventory: Item[];
  onUseItem: (itemId: string) => void;
  onFindItem: (item: Item) => void;
  onShopClick: () => void;
  onInventoryClick: () => void;
  onTradeClick: () => void;
}

// More realistic hearing thresholds for zombies
const ZOMBIE_HEARING_THRESHOLDS = {
  shrieker: 0.05, // Can hear a pin drop
  stalker: 0.1,   // Hears conversational levels
  runner: 0.2     // Only hears loud noises
};

// Audio URLs for footsteps
const AUDIO_URLS = {
  runner: 'https://cdn.pixabay.com/audio/2021/08/09/audio_03d6d7195d.mp3', // Fast, frantic steps
  stalker: 'https://cdn.pixabay.com/audio/2022/03/10/audio_c8c8a73467.mp3', // Slow, heavy steps
  shrieker: 'https://cdn.pixabay.com/audio/2022/01/18/audio_d0a13f69d0.mp3'  // Squishy, wet dragging sounds
};

const GameView: React.FC<GameViewProps> = ({ initialZombies, safeZone, pointsOfInterest: initialPOIs, onCaught, onSafe, playerInventory, onUseItem, onFindItem, onShopClick, onInventoryClick, onTradeClick }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playerPosition, setPlayerPosition] = useState<Coordinates | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [zombies, setZombies] = useState<Zombie[]>(initialZombies);
  const [pois, setPois] = useState<PointOfInterest[]>(initialPOIs);
  const [closestZombieDist, setClosestZombieDist] = useState(Infinity);
  const [soundLevel, setSoundLevel] = useState(0);
  const [isInventoryOpen, setInventoryOpen] = useState(false);
  const [activeEffects, setActiveEffects] = useState<{smoke?: number}>({});
  const [isMenuOpen, setMenuOpen] = useState(false);
  const [needsSensorPermission, setNeedsSensorPermission] = useState(false);
  // Story/NPC state
  const [showStory, setShowStory] = useState(true);
  
  const playerPositionRef = useRef<Coordinates | null>(null);
  const soundLevelRef = useRef(0);
  const activeEffectsRef = useRef(activeEffects);
  
  // Audio Refs
  const zombieAudioRefs = useRef<Map<number, HTMLAudioElement>>(new Map());
  
  useEffect(() => { playerPositionRef.current = playerPosition; }, [playerPosition]);
  useEffect(() => { soundLevelRef.current = soundLevel; }, [soundLevel]);
  useEffect(() => { activeEffectsRef.current = activeEffects; }, [activeEffects]);

  // Check if iOS to show permission button
  useEffect(() => {
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      setNeedsSensorPermission(true);
    }
  }, []);

  const requestSensorPermission = () => {
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      (DeviceOrientationEvent as any).requestPermission()
        .then((response: string) => {
          if (response === 'granted') {
            setNeedsSensorPermission(false);
          } else {
            setError("Permission denied for orientation sensors.");
          }
        })
        .catch(console.error);
    } else {
        setNeedsSensorPermission(false);
    }
  };

  // Device setup Effect
  useEffect(() => {
    // Camera
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }) // Changed to 'environment' for rear camera
      .then(stream => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }).catch(err => setError("Could not access camera."));

    // GPS
    const watcher = navigator.geolocation.watchPosition(
      (position) => {
        setPlayerPosition({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setError(null);
      },
      (err) => setError("Could not get location. Please enable GPS."),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
    
    // Compass / Orientation
    const handleOrientation = (event: DeviceOrientationEvent) => {
      let compass = null;
      
      // iOS
      if ((event as any).webkitCompassHeading) {
        compass = (event as any).webkitCompassHeading;
      } 
      // Android / Standard
      else if (event.alpha !== null) {
        // alpha increases counter-clockwise, so 360-alpha matches compass heading in many cases
        compass = 360 - event.alpha;
      }

      if(compass !== null) {
        setHeading(h => h === null ? compass : h * 0.9 + compass * 0.1);
      }
    };
    
    // Add specific listener for absolute orientation (often needed for Android Chrome)
    // We cast to any because TS might not know about deviceorientationabsolute
    window.addEventListener('deviceorientationabsolute' as any, handleOrientation);
    window.addEventListener('deviceorientation', handleOrientation);

    // Microphone
    let audioContext: AudioContext;
    let analyser: AnalyserNode;
    let source: MediaStreamAudioSourceNode;
    let animationFrameId: number;

    navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
      audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      analyser = audioContext.createAnalyser();
      source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      analyser.fftSize = 256;
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      
      const updateSoundLevel = () => {
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((sum, value) => sum + value, 0) / bufferLength;
        const normalized = Math.min(1, average / 100); // Normalize to 0-1 range
        setSoundLevel(prev => prev * 0.8 + normalized * 0.2); // Smoothing
        animationFrameId = requestAnimationFrame(updateSoundLevel);
      };
      updateSoundLevel();
    }).catch(err => setError("Could not access microphone."));

    return () => {
      navigator.geolocation.clearWatch(watcher);
      window.removeEventListener('deviceorientationabsolute' as any, handleOrientation);
      window.removeEventListener('deviceorientation', handleOrientation);
      if (videoRef.current?.srcObject) (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      if (audioContext) audioContext.close();
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      
      // Cleanup Audio
      zombieAudioRefs.current.forEach(audio => {
          audio.pause();
          audio.src = '';
      });
      zombieAudioRefs.current.clear();
    };
  }, []);

  // --- AUDIO SYSTEM EFFECT ---
  useEffect(() => {
      if (!playerPosition) return;

      const activeZombieIds = new Set(zombies.map(z => z.id));

      // 1. Cleanup removed zombies
      zombieAudioRefs.current.forEach((audio, id) => {
          if (!activeZombieIds.has(id)) {
              audio.pause();
              zombieAudioRefs.current.delete(id);
          }
      });

      // 2. Update Audio for active zombies
      zombies.forEach(zombie => {
          let audio = zombieAudioRefs.current.get(zombie.id);

          // Create audio if it doesn't exist
          if (!audio) {
              audio = new Audio(AUDIO_URLS[zombie.type]);
              audio.loop = true;
              audio.crossOrigin = "anonymous";
              zombieAudioRefs.current.set(zombie.id, audio);
          }

          const distance = getDistance(playerPosition, zombie.location);
          const MAX_AUDIBLE_DISTANCE = 40;

          // Logic: Only play sound if hunting/flanking and within range
          if ((zombie.behavior === 'hunting' || zombie.behavior === 'flanking') && distance < MAX_AUDIBLE_DISTANCE) {
              // Volume Falloff: Linear fade out
              const volume = Math.max(0, 1 - (distance / MAX_AUDIBLE_DISTANCE));
              
              // Zombie Type Modifiers
              let playbackRate = 1.0;
              let volumeModifier = 1.0;

              if (zombie.type === 'runner') {
                  playbackRate = 1.6; // Runs fast
                  volumeModifier = 1.2; // Loud
              } else if (zombie.type === 'stalker') {
                  playbackRate = 1.0; // Normal pace
                  volumeModifier = 0.8; // Quieter
              } else if (zombie.type === 'shrieker') {
                  playbackRate = 0.7; // Dragging/slow
                  volumeModifier = 1.0;
              }

              audio.volume = Math.min(1, volume * volumeModifier);
              audio.playbackRate = playbackRate;

              if (audio.paused) {
                  audio.play().catch(() => {}); // Catch autoplay errors
              }
          } else {
              // Silence/Pause if lurking or too far
              if (!audio.paused) {
                  audio.pause();
              }
          }
      });
  }, [zombies, playerPosition]);

  
  // Game loop for zombie AI
  useEffect(() => {
    const gameTick = setInterval(() => {
      const playerPos = playerPositionRef.current;
      if (!playerPos) return;
      
      const sourceNoiseLevel = soundLevelRef.current;
      const effects = activeEffectsRef.current;
      const isSmoked = effects.smoke && effects.smoke > Date.now();
      
      setZombies(currentZombies => {
        let zombiesCopy: Zombie[] = JSON.parse(JSON.stringify(currentZombies));
        const newlyAlertedHunters: Zombie[] = [];
        const shriekLocations: Coordinates[] = [];

        // 1. State Transitions (Lurking -> Hunting) with realistic sound falloff
        zombiesCopy.forEach((zombie) => {
          if (zombie.behavior !== 'lurking') return;

          const distanceToPlayer = getDistance(zombie.location, playerPos);
          
          // Sound detection
          const soundFalloff = 1 + (distanceToPlayer / 15); // Sound strength halves roughly every 15 meters
          const perceivedNoise = sourceNoiseLevel / soundFalloff;
          const hearingThreshold = ZOMBIE_HEARING_THRESHOLDS[zombie.type];

          let wasAlertedBySound = perceivedNoise > hearingThreshold;

          // Visual detection (line of sight)
          const sightRange = zombie.type === 'runner' ? 40 : 60;
          const detectionModifier = isSmoked ? 0.3 : 1;
          let wasAlertedBySight = distanceToPlayer < sightRange * detectionModifier;

          if (wasAlertedBySound || wasAlertedBySight) {
            zombie.behavior = 'hunting';
            if (zombie.type === 'shrieker') {
              shriekLocations.push(zombie.location);
            } else {
              newlyAlertedHunters.push(zombie);
            }
          }
        });
        
         // 2. Horde Effect
        if (shriekLocations.length > 0) {
          shriekLocations.forEach(shriekPos => {
            zombiesCopy.forEach((z: Zombie) => {
              if (z.behavior === 'lurking' && getDistance(z.location, shriekPos) < 150) {
                z.behavior = 'hunting';
              }
            });
          });
        }
        if (newlyAlertedHunters.length > 0) {
          newlyAlertedHunters.forEach(hunter => {
            zombiesCopy.forEach((z: Zombie) => {
              if (z.behavior === 'lurking' && getDistance(z.location, hunter.location) < 70) {
                z.behavior = 'hunting';
              }
            });
          });
        }
        
        let hunterCount = zombiesCopy.filter((z: Zombie) => z.behavior === 'hunting').length;
        let canAssignFlanker = hunterCount >= 3;

        // 3. Movement & other state changes (Flanking)
        zombiesCopy.forEach((zombie: Zombie) => {
          if (zombie.behavior === 'hunting' && zombie.type === 'stalker' && canAssignFlanker && Math.random() < 0.1) {
            zombie.behavior = 'flanking';
            zombie.flankTarget = moveCoordinate(playerPos, 25, getBearing(playerPos, zombie.location) + (Math.random() < 0.5 ? 90 : -90));
            canAssignFlanker = false;
          }
          if (zombie.behavior === 'flanking' && zombie.flankTarget && getDistance(zombie.location, zombie.flankTarget) < 5) {
            zombie.behavior = 'hunting';
          }

          let targetPos: Coordinates | undefined = undefined;
          if (zombie.behavior === 'hunting') targetPos = playerPos;
          else if (zombie.behavior === 'flanking' && zombie.flankTarget) targetPos = zombie.flankTarget;

          if (targetPos) {
            const speed = zombie.type === 'runner' ? 2.5 : zombie.type === 'stalker' ? 1.3 : 2.0; // Shriekers hunt fast
            const bearing = getBearing(zombie.location, targetPos);
            zombie.location = moveCoordinate(zombie.location, speed, bearing);
          } else if(zombie.type === 'shrieker' && zombie.behavior === 'lurking') {
             const bearing = Math.random() * 360;
             zombie.location = moveCoordinate(zombie.location, 0.5, bearing); // erratic slow movement
          }
        });


        return zombiesCopy;
      });
    }, 1000);

    return () => clearInterval(gameTick);
  }, []);

  const handleItemUse = (item: Item) => {
    if (!playerPosition) return;
    onUseItem(item.id);

    if (item.id === 'lure') {
      const lurePos = generateRandomLocation(playerPosition, 40);
      setZombies(currentZombies => {
        const updated = [...currentZombies];
        updated.forEach(z => {
          if (z.behavior !== 'lurking' && getDistance(z.location, lurePos) < 150) {
            z.behavior = 'flanking'; // Reuse flanking logic to move to a point
            z.flankTarget = lurePos;
          }
        });
        return updated;
      });
    } else if (item.id === 'smoke_grenade') {
      setActiveEffects(prev => ({...prev, smoke: Date.now() + 5000}));
    }
  };
  
  const handleSearchPOI = (poiId: string) => {
    const poi = pois.find(p => p.id === poiId);
    if(poi && poi.items.length > 0) {
        onFindItem(poi.items[0]);
    }
    setPois(prev => prev.filter(p => p.id !== poiId));
  }

  useEffect(() => {
    if (!playerPosition) return;
    if (getDistance(playerPosition, safeZone) < SAFE_DISTANCE_METERS) return onSafe();

    let closestDist = Infinity;
    zombies.forEach(zombie => {
      closestDist = Math.min(closestDist, getDistance(playerPosition, zombie.location));
    });
    setClosestZombieDist(closestDist);
    if (closestDist < DANGER_DISTANCE_METERS) onCaught();
  }, [playerPosition, safeZone, zombies, onSafe, onCaught]);

  const distanceToSafeZone = useMemo(() => playerPosition ? getDistance(playerPosition, safeZone) : null, [playerPosition, safeZone]);
  const dangerLevel = useMemo(() => closestZombieDist > 50 ? 'safe' : closestZombieDist > 25 ? 'careful' : 'danger', [closestZombieDist]);
  const mapScale = 500;
  
  const getMapPosition = useCallback((target: Coordinates) => {
      if(!playerPosition) return {x: 0, y: 0};
      const latDiff = target.latitude - playerPosition.latitude;
      const lonDiff = target.longitude - playerPosition.longitude;
      const metersPerDegree = 111300;
      const y = -(latDiff * metersPerDegree) / mapScale * 50 + 50;
      const x = (lonDiff * metersPerDegree * Math.cos(playerPosition.latitude * Math.PI / 180)) / mapScale * 50 + 50;
      return {x, y};
  }, [playerPosition]);
  
  const FOV = 90;
  const MAX_RENDER_DISTANCE = 80;

  const isSmoked = activeEffects.smoke && activeEffects.smoke > Date.now();

  const soundStatus = useMemo(() => {
    if (soundLevel > 0.4) return { label: 'DANGER', color: 'text-red-500', ringColor: 'border-red-500', animation: 'animate-[sound-pulse-danger_1s_infinite]' };
    if (soundLevel > 0.25) return { label: 'LOUD', color: 'text-orange-500', ringColor: 'border-orange-500', animation: 'animate-[sound-pulse-danger_1.5s_infinite]' };
    if (soundLevel > 0.1) return { label: 'CAUTIOUS', color: 'text-yellow-400', ringColor: 'border-yellow-400', animation: 'animate-[sound-pulse-cautious_2s_infinite]' };
    return { label: 'SILENT', color: 'text-green-400', ringColor: 'border-green-400/50', animation: '' };
  }, [soundLevel]);

    return (
      <div className="w-full h-full relative">
        {/* NPC Story Dialog */}
        {showStory && (
          <NPCDialog
            message={"[RADIO] ...Hallå? Om du hör detta, du är inte ensam! Hitta och aktivera radiosändaren i närheten för att kalla på hjälp. Men akta dig för zombierna... de är närmare än du tror."}
            onClose={() => setShowStory(false)}
          />
        )}
      <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
      <div className={`absolute inset-0 transition-all duration-500 pointer-events-none ${dangerLevel === 'danger' ? 'shadow-[inset_0_0_40px_20px] shadow-red-700/80 animate-pulse' : dangerLevel === 'careful' ? 'shadow-[inset_0_0_20px_10px] shadow-yellow-500/60' : ''}`}></div>
      {isSmoked && <div className="absolute inset-0 bg-white/30 backdrop-blur-sm pointer-events-none animate-pulse"></div>}

      {/* Sensor Permission Overlay */}
      {needsSensorPermission && (
      <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 p-6 text-center">
        <div className="pointer-events-auto">
          <h2 className="text-2xl font-bold text-white mb-4">Enable AR Sensors</h2>
          <p className="text-gray-300 mb-6">To see zombies in the camera view, we need access to your device's compass/gyroscope.</p>
          <button onClick={requestSensorPermission} className="bg-green-600 text-white font-bold py-3 px-8 rounded-lg text-lg uppercase">
            Enable Sensors
          </button>
        </div>
      </div>
      )}

      {/* AR & Detection UI */}
      {heading !== null && playerPosition && zombies.map((zombie) => {
      if (zombie.behavior === 'lurking') return null;
      const distance = getDistance(playerPosition, zombie.location);
      if (distance > MAX_RENDER_DISTANCE) return null;

      const bearing = getBearing(playerPosition, zombie.location);
      let angleDiff = bearing - heading;
      if (angleDiff > 180) angleDiff -= 360;
      if (angleDiff < -180) angleDiff += 360;
        
      const isVisible = Math.abs(angleDiff) <= FOV / 2;
        
      // --- ENHANCED ENEMY DETECTION INDICATOR ---
      if (!isVisible) {
        const isLeft = angleDiff < 0;
        const angleAbs = Math.abs(angleDiff);
        const angleRange = 180 - FOV;
        const angleRatio = Math.max(0, Math.min(1, (angleAbs - (FOV/2)) / angleRange));
        const topPercent = angleRatio * 100;
        const opacity = 0.5 + Math.max(0, 1 - distance / 60) * 0.5;
        let color = 'rgba(255, 255, 255, 0.7)';
        if (distance < 20) color = '#ef4444';
        else if (distance < 40) color = '#f59e0b';
        const pulseDuration = Math.max(0.5, 2 - (distance / 30));
        const animationStyle = { animation: `threat-pulse ${pulseDuration}s infinite ease-in-out` };
        const indicatorBaseStyle: React.CSSProperties = {
          position: 'absolute',
          top: `${topPercent}%`,
          opacity: opacity,
          width: 0,
          height: 0,
          borderStyle: 'solid',
          borderWidth: '20px 0 20px 25px',
          borderColor: 'transparent transparent transparent ' + color,
          ...animationStyle
        };
        if (isLeft) {
          indicatorBaseStyle.left = '8px';
          indicatorBaseStyle.transform = 'translateY(-50%) rotate(180deg)';
        } else {
          indicatorBaseStyle.right = '8px';
          indicatorBaseStyle.transform = 'translateY(-50%)';
        }
        return <div key={`ind-${zombie.id}`} style={indicatorBaseStyle} />;
      }
      const distanceRatio = Math.max(0, 1 - (distance / MAX_RENDER_DISTANCE));
      const x = 50 + (angleDiff / (FOV / 2)) * 50;
      const size = 10 + distanceRatio * 140;
      const y = 85 - distanceRatio * 55;
      const opacity = 0.6 + distanceRatio * 0.4;
      const blur = (1 - distanceRatio) * 3;
      const zombieContainerStyle: React.CSSProperties = {
        width: `${size}px`,
        height: `${size}px`,
        left: `${x}%`,
        top: `${y}%`,
        opacity,
        filter: `blur(${blur}px)`,
        transform: `translate(-50%, -50%)`,
        willChange: 'transform, left, top, width, height, opacity, filter',
        transition: 'all 0.2s linear',
        position: 'absolute',
      };
      return (
        <ARZombie
        key={zombie.id}
        zombie={zombie}
        distance={distance}
        style={zombieContainerStyle}
        />
      );
      })}

      {/* Debug Info */}
      <div className="absolute top-20 left-4 text-xs text-gray-500 z-10 pointer-events-none">
      Heading: {heading !== null ? Math.round(heading) : 'WAITING FOR SENSORS'}°
      </div>

      {/* UI Overlay */}
      <div className="absolute inset-0 p-4 flex flex-col justify-between pointer-events-none">
      {/* Top Status + Map */}
      <div className="flex flex-col md:flex-row justify-between items-start w-full gap-4">
        <div className="bg-black/50 backdrop-blur-sm rounded-lg p-3 text-center mb-2 md:mb-0">
          {error ? <p className="text-red-400 font-bold">{error}</p> :
          <>
            <p className="text-sm uppercase text-green-400">Distance to Safe Zone</p>
            <p className="text-3xl font-bold">{distanceToSafeZone !== null ? `${distanceToSafeZone.toFixed(0)}m` : '---'}</p>
          </>
          }
        </div>
        <div className="flex flex-col items-center gap-2">
          {playerPosition && pois.map(poi => {
            const dist = getDistance(playerPosition, poi.location);
            if (dist < 15) return <button key={poi.id} onClick={() => handleSearchPOI(poi.id)} className="pointer-events-auto bg-blue-500 text-white font-bold py-2 px-4 rounded animate-pulse">Search Cache</button>
            return null;
          })}
        </div>
        <button onClick={() => setMenuOpen(true)} className="pointer-events-auto bg-black/50 p-3 rounded-full hover:bg-black/70 transition-colors">
          <Cog6ToothIcon className="w-8 h-8 text-white" />
        </button>
      </div>
      {/* MapView: Visa karta med spelarens position */}
      <div className="w-full max-w-lg mx-auto mt-2 mb-4 pointer-events-auto">
        {playerPosition && <MapView position={{ lat: playerPosition.latitude, lng: playerPosition.longitude }} />}
      </div>
      {/* Bottom Panel */}
      <div className="flex justify-between items-end gap-4">
        <div className="flex flex-col items-center">
          <div className="relative">
            {/* --- PROMINENT SOUND INDICATOR RING --- */}
            <div className={`absolute inset-[-10px] rounded-full border-4 transition-all duration-300 ${soundStatus.ringColor} ${soundStatus.animation}`} style={{opacity: soundLevel > 0.05 ? 0.4 + soundLevel * 0.6 : 0, transform: `scale(${1 + soundLevel * 0.1})`}}></div>
            <div className="w-48 h-48 bg-black/60 backdrop-blur-md rounded-full border-2 border-gray-500 relative overflow-hidden shadow-2xl flex items-center justify-center">
              <div className="absolute w-full h-px bg-gray-600"></div>
              <div className="absolute h-full w-px bg-gray-600"></div>
              <UserIcon className="w-6 h-6 text-blue-400 z-10 drop-shadow-lg" />
              <ShieldCheckIcon className="w-8 h-8 text-green-400 absolute transition-all duration-500 ease-linear z-10" style={{left: `${getMapPosition(safeZone).x}%`, top: `${getMapPosition(safeZone).y}%`, transform: 'translate(-50%, -50%)'}} />
              {zombies.map(zombie => {
                const pos = getMapPosition(zombie.location);
                const mapZombieColor = zombie.behavior === 'flanking' ? 'bg-yellow-500' : zombie.type === 'shrieker' ? 'bg-purple-500' : zombie.behavior === 'hunting' ? (zombie.type === 'runner' ? 'bg-orange-500' : 'bg-red-500') : 'bg-gray-600';
                return <div key={zombie.id} className={`w-2 h-2 ${mapZombieColor} rounded-full absolute transition-all duration-500 ease-linear`} style={{left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%, -50%)'}}/>
              })}
              {pois.map(poi => <MapPinIcon key={poi.id} className="w-4 h-4 text-cyan-400 absolute transition-all duration-500 ease-linear" style={{left: `${getMapPosition(poi.location).x}%`, top: `${getMapPosition(poi.location).y}%`, transform: 'translate(-50%, -50%)'}}/> )}
            </div>
          </div>
          <p className={`text-lg uppercase font-bold mt-4 drop-shadow-lg transition-colors duration-300 ${soundStatus.color}`}>{soundStatus.label}</p>
        </div>
        <div className={`text-right transition-colors duration-500 ${dangerLevel === 'danger' ? 'text-red-500' : dangerLevel === 'careful' ? 'text-yellow-400' : 'text-green-400'}`}>
          <p className="text-sm uppercase font-semibold">Status</p>
          <p className="text-4xl font-extrabold uppercase drop-shadow-lg">{dangerLevel}</p>
           <p className="text-sm">Closest: {closestZombieDist === Infinity ? '---' : `${closestZombieDist.toFixed(0)}m`}</p>
        </div>
      </div>
      </div>
      {isInventoryOpen && <Inventory inventory={playerInventory} onClose={() => setInventoryOpen(false)} onUseItem={handleItemUse} isGameView={true} />}
      {/* In-Game Menu Modal */}
      {isMenuOpen && (
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-40" onClick={() => setMenuOpen(false)}>
        <div className="relative bg-gray-800/90 border border-gray-600 rounded-lg p-6 pt-12" onClick={(e) => e.stopPropagation()}>
          <button onClick={() => setMenuOpen(false)} className="absolute top-2 right-2 text-gray-400 hover:text-white">
            <XMarkIcon className="w-8 h-8" />
          </button>
          <div className="grid grid-cols-3 gap-4">
            <button onClick={() => { onShopClick(); setMenuOpen(false); }} className="flex flex-col items-center justify-center p-4 bg-white/5 rounded-lg hover:bg-white/10 transition-colors pointer-events-auto">
              <ShoppingCartIcon className="w-10 h-10 text-green-400" />
              <span className="mt-2 font-semibold">Shop</span>
            </button>
            <button onClick={() => { onInventoryClick(); setMenuOpen(false); }} className="flex flex-col items-center justify-center p-4 bg-white/5 rounded-lg hover:bg-white/10 transition-colors pointer-events-auto">
              <ArchiveBoxIcon className="w-10 h-10 text-blue-400" />
              <span className="mt-2 font-semibold">Inventory</span>
            </button>
            <button onClick={() => { onTradeClick(); setMenuOpen(false); }} className="flex flex-col items-center justify-center p-4 bg-white/5 rounded-lg hover:bg-white/10 transition-colors pointer-events-auto">
              <ArrowsRightLeftIcon className="w-10 h-10 text-purple-400" />
              <span className="mt-2 font-semibold">Trade</span>
            </button>
          </div>
        </div>
      </div>
      )}
    </div>
    );
};

export default GameView;