import React from 'react';
import type { GameStatus } from '../types';

interface EndScreenProps {
  status: Extract<GameStatus, 'safe' | 'caught'>;
  onPlayAgain: () => void;
  runTime: number | null;
}

const EndScreen: React.FC<EndScreenProps> = ({ status, onPlayAgain, runTime }) => {
  const isSafe = status === 'safe';
  
  const duration = runTime ? (Date.now() - runTime) / 1000 : 300;
  const reward = Math.max(10, 100 - Math.floor(duration / 10));

  const messages = {
    safe: {
      title: "YOU ARE SAFE",
      subtitle: "You've reached the safe zone. You survived... for now.",
      color: "text-green-500",
      bgColor: "bg-green-600",
      hoverBgColor: "hover:bg-green-700",
    },
    caught: {
      title: "GAME OVER",
      subtitle: "The horde was too close. You've been caught.",
      color: "text-red-500",
      bgColor: "bg-red-600",
      hoverBgColor: "hover:bg-red-700",
    }
  };

  const message = messages[status];

  return (
    <div className="h-full w-full flex flex-col items-center justify-center bg-gray-900 p-4 text-center">
       <div 
        className="absolute top-0 left-0 w-full h-full bg-cover bg-center opacity-10 z-0"
        style={{backgroundImage: `url(https://picsum.photos/seed/${isSafe ? 'safehaven' : 'zombiehorde'}/800/1200)`}}
      ></div>

      <div className="relative z-10 flex flex-col items-center">
        <h1 className={`text-6xl md:text-8xl font-extrabold ${message.color} drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]`}>
          {message.title}
        </h1>
        <p className="mt-4 text-xl md:text-2xl text-gray-300 max-w-md">
          {message.subtitle}
        </p>

        {isSafe && (
            <div className="mt-8 bg-black/50 backdrop-blur-sm rounded-lg px-6 py-3 text-center">
                <p className="text-sm uppercase text-yellow-400">Reward</p>
                <p className="text-4xl font-bold text-yellow-300">+{reward} Scrap Parts</p>
            </div>
        )}

        <button
          onClick={onPlayAgain}
          className={`mt-12 ${message.bgColor} text-white font-bold py-4 px-8 rounded-lg text-2xl uppercase tracking-widest ${message.hoverBgColor} transition-all duration-300 transform hover:scale-105`}
        >
          Play Again
        </button>
      </div>
    </div>
  );
};

export default EndScreen;