import React, { useEffect, useRef, useState } from 'react';
// Fix: Import missing Heroicons from @heroicons/react/24/solid
import { ShieldExclamationIcon, QuestionMarkCircleIcon, XMarkIcon, ChevronLeftIcon, ChevronRightIcon, ShieldCheckIcon, UserIcon, ArchiveBoxIcon } from '@heroicons/react/24/outline';
// Fix: Import StalkerSvg from ARZombie component
import { StalkerSvg } from './ARZombie';
import { PlayerState } from '../types';

// Removed TutorialModal from here, it's now internal to TutorialGameView or a separate component.

// Fix: Define the StartScreenProps interface to resolve the 'Cannot find name' error.
interface StartScreenProps {
  onStart: () => void;
  error: string | null;
  isLoading: boolean;
  playerState: PlayerState;
}

const StartScreen: React.FC<StartScreenProps> = ({ onStart, error, isLoading, playerState }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  // Removed isTutorialOpen state as the tutorial flow is now handled by App.tsx and WelcomeScreen

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = 0.3;
      audio.play().catch(error => console.log("Audio autoplay was prevented. User interaction might be needed."));
    }
    return () => {
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    };
  }, []);

  return (
    <div className="h-full w-full flex flex-col items-center justify-center bg-gray-900 p-4 text-center">
      <audio ref={audioRef} src="https://cdn.pixabay.com/audio/2022/11/22/audio_2c4a12959c.mp3" loop />
      
      <div 
        className="absolute top-0 left-0 w-full h-full bg-cover bg-center z-0"
        style={{backgroundImage: 'url(https://images.unsplash.com/photo-1635172233989-1add36e85542?q=80&w=1932&auto=format&fit=crop)'}}
      ></div>
      <div className="absolute top-0 left-0 w-full h-full bg-red-950/60 z-0"></div>
      <div className="absolute top-0 left-0 w-full h-full bg-black/50 z-0"></div>


      <div className="relative z-10 flex flex-col items-center justify-between h-full py-8 w-full max-w-lg mx-auto">
        <div className="w-full flex flex-col md:flex-row justify-end items-start gap-2">
          <div className="bg-black/50 backdrop-blur-sm rounded-lg px-4 py-2 text-right">
            <p className="text-sm uppercase text-yellow-400">Scrap Parts</p>
            <p className="text-3xl font-bold">{playerState.scrapParts}</p>
          </div>
          <div className="bg-black/50 backdrop-blur-sm rounded-lg px-4 py-2 text-right">
            <p className="text-sm uppercase text-blue-300">Level</p>
            <p className="text-3xl font-bold">{playerState.level}</p>
            <p className="text-xs text-blue-200">XP: {playerState.xp}</p>
          </div>
        </div>

        <div className="flex-grow flex flex-col items-center justify-center w-full">
          <h1 className="text-5xl md:text-7xl font-extrabold text-red-700 drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)] tracking-wider mt-4 animate-creepy-flicker">
            Silent Strain
          </h1>
          <p className="mt-4 text-lg md:text-xl text-gray-300 max-w-md">
            The city has fallen. They are everywhere. Run to survive.
          </p>
          <div className="mt-6 bg-gray-900/80 rounded-lg p-4 max-w-md w-full shadow-lg">
            <h2 className="text-lg font-bold text-blue-400 mb-2">Your Progress</h2>
            <p className="text-gray-300">Level: <span className="font-bold text-blue-300">{playerState.level}</span> | XP: <span className="font-bold text-blue-200">{playerState.xp}</span></p>
            <p className="text-gray-300">Inventory: <span className="font-bold text-green-400">{playerState.inventory.length}</span> items</p>
            <div className="mt-2">
              <h3 className="text-md font-bold text-purple-400 mb-1">Achievements</h3>
              <ul className="space-y-1">
                {playerState.achievements.map(a => (
                  <li key={a.id} className={`text-sm ${a.unlocked ? 'text-green-400' : 'text-gray-500'}`}>• {a.name} {a.unlocked ? '✓' : ''}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="w-full flex flex-col items-center">
           {error && <p className="text-red-300 bg-red-900/50 p-3 rounded-md mb-4 max-w-md">{error}</p>}
          <div className="flex items-center space-x-3 bg-red-900/80 border border-red-600 text-red-200 p-4 rounded-lg max-w-md mb-6">
            <ShieldExclamationIcon className="w-12 h-12 flex-shrink-0"/>
            <p className="text-left font-semibold">
              <strong className="block text-red-100">SAFETY WARNING:</strong> Always be aware of your real-world surroundings while playing.
            </p>
          </div>
          <button
            onClick={onStart}
            disabled={isLoading}
            className="w-full max-w-md bg-red-800 text-white font-bold py-4 px-8 rounded-lg text-2xl uppercase tracking-widest hover:bg-red-700 transition-all duration-300 ease-in-out disabled:bg-gray-600 disabled:cursor-not-allowed disabled:scale-100 animate-slow-pulse disabled:animate-none mb-3"
          >
            {isLoading ? 'LOCATING...' : 'BEGIN'}
          </button>
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('start-offline-mode'))}
            className="w-full max-w-md bg-blue-800 text-white font-bold py-3 px-8 rounded-lg text-lg uppercase tracking-widest hover:bg-blue-700 transition-all duration-300 ease-in-out mt-1"
          >
            Testa lokal/offline-läge
          </button>
        </div>
      </div>
      {/* Removed TutorialModal from here */}
    </div>
  );
};

export default StartScreen;