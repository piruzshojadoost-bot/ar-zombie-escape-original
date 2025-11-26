import React from 'react';
import { PlayIcon, BookOpenIcon } from '@heroicons/react/24/outline';

interface WelcomeScreenProps {
  onStartTutorial: () => void;
  onSkipTutorial: () => void;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onStartTutorial, onSkipTutorial }) => {
  return (
    <div className="h-full w-full flex flex-col items-center justify-center bg-gray-900 p-4 text-center">
      <div 
        className="absolute top-0 left-0 w-full h-full bg-cover bg-center z-0"
        style={{backgroundImage: 'url(https://images.unsplash.com/photo-1635172233989-1add36e85542?q=80&w=1932&auto=format&fit=crop)'}}
      ></div>
      <div className="absolute top-0 left-0 w-full h-full bg-red-950/60 z-0"></div>
      <div className="absolute top-0 left-0 w-full h-full bg-black/50 z-0"></div>

      <div className="relative z-10 flex flex-col items-center justify-center h-full w-full max-w-lg mx-auto">
        <h1 className="text-5xl md:text-7xl font-extrabold text-red-700 drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)] tracking-wider animate-creepy-flicker">
          Silent Strain
        </h1>
        <p className="mt-4 text-lg md:text-xl text-gray-300 max-w-md mb-8">
          Welcome, survivor. Are you new to the horde?
        </p>

        <div className="w-full flex flex-col space-y-4 max-w-sm">
          <button
            onClick={onStartTutorial}
            className="flex items-center justify-center bg-red-800 text-white font-bold py-4 px-8 rounded-lg text-xl uppercase tracking-widest hover:bg-red-700 transition-all duration-300 ease-in-out animate-slow-pulse"
          >
            <PlayIcon className="w-6 h-6 mr-2" /> Start Tutorial
          </button>
          <button
            onClick={onSkipTutorial}
            className="flex items-center justify-center bg-gray-700 text-gray-300 font-bold py-3 px-8 rounded-lg text-lg uppercase tracking-widest hover:bg-gray-600 transition-colors"
          >
            <BookOpenIcon className="w-6 h-6 mr-2" /> Skip Tutorial & Play
          </button>
        </div>
      </div>
    </div>
  );
};

export default WelcomeScreen;