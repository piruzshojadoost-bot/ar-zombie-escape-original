import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import type { Coordinates, Zombie } from '../types';
import { getDistance, getBearing, moveCoordinate } from '../utils/location';
import ARZombie from './ARZombie';
import { SparklesIcon, UserIcon } from '@heroicons/react/24/outline'; 

interface TutorialGameViewProps {
  onTutorialComplete: () => void;
}

interface TutorialStepData {
  title: string;
  content: string | React.ReactElement;
  objective?: string;
  condition?: (playerPos: Coordinates | null, soundLevel: number, zombieDist: number) => boolean;
  zombies?: Zombie[];
  targetLocation?: Coordinates;
}

const ZOMBIE_HEARING_THRESHOLDS = {
  shrieker: 0.05,
  stalker: 0.1,
  runner: 0.2
};

const TutorialGameView: React.FC<TutorialGameViewProps> = ({ onTutorialComplete }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playerPosition, setPlayerPosition] = useState<Coordinates | null>(null);
  const [startPosition, setStartPosition] = useState<Coordinates | null>(null); // New: Capture start pos
  const [heading, setHeading] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [soundLevel, setSoundLevel] = useState(0);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [tutorialZombies, setTutorialZombies] = useState<Zombie[]>([]);
  const [tutorialTarget, setTutorialTarget] = useState<Coordinates | null>(null);
  const [closestZombieDist, setClosestZombieDist] = useState(Infinity);
  const [needsSensorPermission, setNeedsSensorPermission] = useState(false);

  const playerPositionRef = useRef<Coordinates | null>(null);
  const soundLevelRef = useRef(0);
  
  useEffect(() => { playerPositionRef.current = playerPosition; }, [playerPosition]);
  useEffect(() => { soundLevelRef.current = soundLevel; }, [soundLevel]);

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

  // --- Tutorial Steps Definition (Dynamic based on startPosition) ---
  const tutorialSteps: TutorialStepData[] = useMemo(() => {
    if (!startPosition) return [];

    return [
    {
      title: "Welcome to Silent Strain Tutorial",
      content: "Learn the basics of survival. Look around your physical space to find your first objective.",
      objective: "Physically move a few steps forward to proceed.",
      condition: (playerPos) => playerPos !== null && getDistance(playerPos, startPosition) > 3, 
      zombies: [],
      targetLocation: moveCoordinate(startPosition, 8, 0)
    },
    {
      title: "AR View & Movement",
      content: "A lone Stalker zombie has appeared! Physically turn your device to locate it in your camera view.",
      objective: "Find and face the zombie. Watch how it moves as you turn.",
      condition: (playerPos, _, zombieDist) => zombieDist < 25,
      zombies: [{ id: 0, location: moveCoordinate(startPosition, 15, 0), behavior: 'hunting', type: 'stalker' }], 
    },
    {
      title: "Sound Detection - Silent",
      content: (
        <>
          <p>This Stalker zombie is sensitive to sound. Stay <strong className="text-green-400">SILENT</strong> to avoid detection. Watch the sound indicator below your map.</p>
          <p className="mt-2">Try walking slowly to stay below the 'CAUTIOUS' level.</p>
        </>
      ),
      objective: "Move past the zombie without making much noise. Keep your noise level 'SILENT'.",
      condition: (playerPos, soundLvl, zombieDist) => playerPos !== null && getDistance(playerPos, moveCoordinate(startPosition, 25, 270)) < 5 && soundLvl < 0.1, 
      zombies: [{ id: 0, location: moveCoordinate(startPosition, 15, 0), behavior: 'lurking', type: 'stalker' }],
      targetLocation: moveCoordinate(startPosition, 25, 270)
    },
    {
      title: "Sound Detection - Loud",
      content: (
        <>
          <p>Now, let's see what happens if you make noise. Speak or clap loudly into your microphone.</p>
          <p className="mt-2">Watch the zombie's reaction as your noise level reaches <strong className="text-red-500">DANGER</strong>.</p>
        </>
      ),
      objective: "Make a loud noise (DANGER level). Observe the zombie's behavior change.",
      condition: (playerPos, soundLvl, zombieDist) => soundLvl > 0.4, 
      zombies: [{ id: 0, location: moveCoordinate(startPosition, 15, 0), behavior: 'lurking', type: 'stalker' }],
    },
    {
      title: "Zombie Types - Stalker",
      content: "That was a Stalker. They are smart, have good hearing, and will try to flank you if they detect you. They are marked in red.",
      objective: "Now, let's meet a faster type. Move towards the next marker.",
      condition: (playerPos) => playerPos !== null && getDistance(playerPos, moveCoordinate(startPosition, 35, 0)) < 5,
      zombies: [{ id: 0, location: moveCoordinate(startPosition, 15, 0), behavior: 'hunting', type: 'stalker' }],
      targetLocation: moveCoordinate(startPosition, 35, 0)
    },
    {
      title: "Zombie Types - Runner",
      content: "A Runner zombie is now active! They are fast but have poor hearing and tunnel vision. Outrun them if they spot you. They are marked in orange.",
      objective: "Try to move quickly past the Runner. Don't worry, it won't catch you in the tutorial.",
      condition: (playerPos) => playerPos !== null && getDistance(playerPos, moveCoordinate(startPosition, 45, 180)) < 5,
      zombies: [{ id: 1, location: moveCoordinate(startPosition, 25, 0), behavior: 'hunting', type: 'runner' }], 
      targetLocation: moveCoordinate(startPosition, 45, 180)
    },
    {
      title: "Zombie Types - Shrieker",
      content: (
        <>
          <p>Finally, meet the Shrieker. <strong className="text-purple-400">They are blind!</strong> But their hearing is incredible.</p>
          <p className="mt-2 text-red-300">If a Shrieker (purple marker) hears you, it will alert all other zombies! Avoid them at all costs.</p>
        </>
      ),
      objective: "Locate the Shrieker. Stay absolutely SILENT near it. Move to the final marker.",
      condition: (playerPos, soundLvl) => playerPos !== null && getDistance(playerPos, moveCoordinate(startPosition, 50, 270)) < 5 && soundLvl < 0.1,
      zombies: [{ id: 2, location: moveCoordinate(startPosition, 35, 180), behavior: 'lurking', type: 'shrieker' }],
      targetLocation: moveCoordinate(startPosition, 50, 270)
    },
    {
      title: "Tutorial Complete!",
      content: "You've learned the basics, survivor. You are ready to face the Silent Strain. Good luck!",
      objective: "Proceed to the main game.",
      condition: () => true, 
      zombies: [],
    },
  ]}, [startPosition]); 

  // --- Device Setup Effect ---
  useEffect(() => {
    // Camera
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      .then(stream => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }).catch(err => setError("Could not access camera for tutorial."));

    // GPS
    const watcher = navigator.geolocation.watchPosition(
      (position) => {
        const coords = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
        };
        setPlayerPosition(coords);
        // Set start position only once
        setStartPosition(prev => prev ? prev : coords);
        setError(null);
      },
      (err) => setError("Could not get location for tutorial. Please enable GPS."),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
    
    // Compass
    const handleOrientation = (event: DeviceOrientationEvent) => {
      let compass = null;
      if ((event as any).webkitCompassHeading) {
        compass = (event as any).webkitCompassHeading;
      } else if (event.alpha !== null) {
        compass = 360 - event.alpha;
      }

      if(compass !== null) setHeading(h => h === null ? compass : h * 0.9 + compass * 0.1);
    };
    window.addEventListener('deviceorientationabsolute' as any, handleOrientation);
    window.addEventListener('deviceorientation', handleOrientation);

    // Microphone: Always active in tutorial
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
        const normalized = Math.min(1, average / 100);
        setSoundLevel(prev => prev * 0.8 + normalized * 0.2);
        animationFrameId = requestAnimationFrame(updateSoundLevel);
      };
      updateSoundLevel();
    }).catch(err => setError("Could not access microphone for tutorial."));

    return () => {
      navigator.geolocation.clearWatch(watcher);
      window.removeEventListener('deviceorientationabsolute' as any, handleOrientation);
      window.removeEventListener('deviceorientation', handleOrientation);
      if (videoRef.current?.srcObject) (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      if (audioContext) audioContext.close();
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, []);

  // --- Tutorial Zombie Logic ---
  useEffect(() => {
    if (!startPosition || !tutorialSteps.length) return;
    const currentStepData = tutorialSteps[tutorialStep];
    setTutorialZombies(currentStepData.zombies || []);
    setTutorialTarget(currentStepData.targetLocation || null);
  }, [tutorialStep, tutorialSteps, startPosition]);


  // --- Game Loop for Tutorial Zombies ---
  useEffect(() => {
    const gameTick = setInterval(() => {
      const playerPos = playerPositionRef.current;
      if (!playerPos) return;
      
      const sourceNoiseLevel = soundLevelRef.current;
      
      setTutorialZombies(currentZombies => {
        let zombiesCopy: Zombie[] = JSON.parse(JSON.stringify(currentZombies));
        let newClosestDist = Infinity;

        zombiesCopy.forEach((zombie) => {
          const distanceToPlayer = getDistance(zombie.location, playerPos);
          newClosestDist = Math.min(newClosestDist, distanceToPlayer);

          // For tutorial, a lurk-to-hunt transition based on sound is introduced at step 3
          if (zombie.behavior === 'lurking') {
             const soundFalloff = 1 + (distanceToPlayer / 15);
             const perceivedNoise = sourceNoiseLevel / soundFalloff;
             const hearingThreshold = ZOMBIE_HEARING_THRESHOLDS[zombie.type];

             if (perceivedNoise > hearingThreshold && tutorialStep >= 2) { 
                zombie.behavior = 'hunting';
             }
          }

          let targetPos: Coordinates | undefined = undefined;
          if (zombie.behavior === 'hunting') targetPos = playerPos; 

          if (targetPos) {
            const speed = zombie.type === 'runner' ? 1.5 : zombie.type === 'shrieker' ? 1.0 : 0.8; 
            const bearing = getBearing(zombie.location, targetPos);
            zombie.location = moveCoordinate(zombie.location, speed, bearing);
          } else if(zombie.type === 'shrieker' && zombie.behavior === 'lurking') {
             const bearing = Math.random() * 360;
             zombie.location = moveCoordinate(zombie.location, 0.2, bearing); 
          }
        });
        setClosestZombieDist(newClosestDist);
        return zombiesCopy;
      });
    }, 1000);

    return () => clearInterval(gameTick);
  }, [tutorialStep, soundLevel]); 

  // --- Tutorial Step Progression ---
  useEffect(() => {
    if (!startPosition || !tutorialSteps.length) return;
    const currentStepData = tutorialSteps[tutorialStep];
    if (playerPosition && currentStepData.condition) {
      const checkCondition = () => {
        if (currentStepData.condition) {
          if (currentStepData.condition(playerPosition, soundLevel, closestZombieDist)) {
            setTimeout(() => {
              if (tutorialStep < tutorialSteps.length - 1) {
                setTutorialStep(prev => prev + 1);
              } else {
                onTutorialComplete();
              }
            }, 1500); 
          }
        }
      };
      const interval = setInterval(checkCondition, 500); 
      return () => clearInterval(interval);
    }
  }, [tutorialStep, playerPosition, soundLevel, closestZombieDist, tutorialSteps, onTutorialComplete, startPosition]);


  const mapScale = 200; 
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
  const MAX_RENDER_DISTANCE = 50; 

  const soundStatus = useMemo(() => {
    if (soundLevel > 0.4) return { label: 'DANGER', color: 'text-red-500', ringColor: 'border-red-500', animation: 'animate-[sound-pulse-danger_1s_infinite]' };
    if (soundLevel > 0.25) return { label: 'LOUD', color: 'text-orange-500', ringColor: 'border-orange-500', animation: 'animate-[sound-pulse-danger_1.5s_infinite]' };
    if (soundLevel > 0.1) return { label: 'CAUTIOUS', color: 'text-yellow-400', ringColor: 'border-yellow-400', animation: 'animate-[sound-pulse-cautious_2s_infinite]' };
    return { label: 'SILENT', color: 'text-green-400', ringColor: 'border-green-400/50', animation: '' };
  }, [soundLevel]);

  if (!startPosition) return <div className="w-full h-full flex items-center justify-center text-white bg-black">Getting GPS Location...</div>;

  const currentStepData = tutorialSteps[tutorialStep];

  return (
    <div className="w-full h-full relative overflow-hidden">
      <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
      
      {/* Sensor Permission Overlay */}
      {needsSensorPermission && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 p-6 text-center">
            <div>
                <h2 className="text-2xl font-bold text-white mb-4">Enable AR Sensors</h2>
                <p className="text-gray-300 mb-6">To see zombies in the camera view, we need access to your device's compass/gyroscope.</p>
                <button onClick={requestSensorPermission} className="bg-green-600 text-white font-bold py-3 px-8 rounded-lg text-lg uppercase">
                    Enable Sensors
                </button>
            </div>
        </div>
      )}

      {/* Tutorial Overlay Text */}
      <div className="absolute top-0 left-0 w-full p-4 bg-black/70 backdrop-blur-sm text-white text-center z-20">
        <h2 className="text-xl font-bold text-red-400">{currentStepData?.title}</h2>
        <p className="text-sm mt-1">{currentStepData?.content}</p>
        {currentStepData?.objective && (
            <p className="text-yellow-400 text-sm mt-2 font-semibold flex items-center justify-center">
                <SparklesIcon className="w-4 h-4 mr-1"/> {currentStepData.objective}
            </p>
        )}
      </div>
      
      {/* Debug Info */}
      <div className="absolute top-20 left-4 text-xs text-gray-500 z-10 pointer-events-none">
        Heading: {heading !== null ? Math.round(heading) : 'WAITING FOR SENSORS'}°
      </div>

      {/* AR Zombies */}
      {heading !== null && playerPosition && tutorialZombies.map((zombie) => {
        const distance = getDistance(playerPosition, zombie.location);
        if (distance > MAX_RENDER_DISTANCE) return null;

        const bearing = getBearing(playerPosition, zombie.location);
        let angleDiff = bearing - heading;
        if (angleDiff > 180) angleDiff -= 360;
        if (angleDiff < -180) angleDiff += 360;
        
        const isVisible = Math.abs(angleDiff) <= FOV / 2;
        
        // --- ENEMY DETECTION INDICATOR ---
        if (!isVisible && tutorialStep >= 1) { 
            const isLeft = angleDiff < 0;
            const angleAbs = Math.abs(angleDiff);

            const angleRange = 180 - FOV;
            const angleRatio = Math.max(0, Math.min(1, (angleAbs - (FOV/2)) / angleRange));
            const topPercent = angleRatio * 100;

            const opacity = 0.5 + Math.max(0, 1 - distance / 40) * 0.5;
            
            let color = 'rgba(255, 255, 255, 0.7)';
            if (distance < 15) color = '#ef4444'; 
            else if (distance < 25) color = '#f59e0b'; 

            const pulseDuration = Math.max(0.5, 2 - (distance / 20));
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
        const size = 20 + distanceRatio * 100; 
        const y = 80 - distanceRatio * 40;
        const blur = (1 - distanceRatio) * 2;

        const zombieContainerStyle: React.CSSProperties = {
            width: `${size}px`,
            height: `${size}px`,
            left: `${x}%`,
            top: `${y}%`,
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

      {/* Tutorial UI Overlay */}
      <div className="absolute inset-0 p-4 flex flex-col justify-end pointer-events-none">
        <div className="flex justify-between items-end gap-4">
            <div className="flex flex-col items-center">
                <div className="relative">
                    {/* --- SOUND INDICATOR RING --- */}
                    <div className={`absolute inset-[-10px] rounded-full border-4 transition-all duration-300 ${soundStatus.ringColor} ${soundStatus.animation}`} style={{opacity: soundLevel > 0.05 ? 0.4 + soundLevel * 0.6 : 0, transform: `scale(${1 + soundLevel * 0.1})`}}></div>
                    <div className="w-48 h-48 bg-black/60 backdrop-blur-md rounded-full border-2 border-gray-500 relative overflow-hidden shadow-2xl flex items-center justify-center">
                        <div className="absolute w-full h-px bg-gray-600"></div>
                        <div className="absolute h-full w-px bg-gray-600"></div>
                        <UserIcon className="w-6 h-6 text-blue-400 z-10 drop-shadow-lg" />
                        {tutorialTarget && <SparklesIcon className="w-8 h-8 text-yellow-400 absolute transition-all duration-500 ease-linear z-10" style={{left: `${getMapPosition(tutorialTarget).x}%`, top: `${getMapPosition(tutorialTarget).y}%`, transform: 'translate(-50%, -50%)'}} /> }
                        {tutorialZombies.map(zombie => {
                            const pos = getMapPosition(zombie.location);
                            const mapZombieColor = zombie.behavior === 'flanking' ? 'bg-yellow-500' : zombie.type === 'shrieker' ? 'bg-purple-500' : zombie.behavior === 'hunting' ? (zombie.type === 'runner' ? 'bg-orange-500' : 'bg-red-500') : 'bg-gray-600';
                            return <div key={zombie.id} className={`w-2 h-2 ${mapZombieColor} rounded-full absolute transition-all duration-500 ease-linear`} style={{left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%, -50%)'}}/>
                        })}
                    </div>
                </div>
                <p className={`text-lg uppercase font-bold mt-4 drop-shadow-lg transition-colors duration-300 ${soundStatus.color}`}>{soundStatus.label}</p>
            </div>
            <div className={`text-right transition-colors duration-500 text-gray-400`}>
                <p className="text-sm uppercase font-semibold">Status</p>
                <p className="text-4xl font-extrabold uppercase drop-shadow-lg">Tutorial</p>
                 <p className="text-sm">Closest: {closestZombieDist === Infinity ? '---' : `${closestZombieDist.toFixed(0)}m`}</p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default TutorialGameView;