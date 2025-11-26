import React from 'react';
import { XMarkIcon, WifiIcon } from '@heroicons/react/24/solid';

interface TradingPlaceholderProps {
  onClose: () => void;
}

const TradingPlaceholder: React.FC<TradingPlaceholderProps> = ({ onClose }) => {
  return (
    <div className="absolute inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 border border-gray-600 rounded-lg w-full max-w-md shadow-2xl relative text-white">
        <button onClick={onClose} className="absolute top-2 right-2 text-gray-400 hover:text-white">
          <XMarkIcon className="w-8 h-8" />
        </button>

        <div className="p-6 text-center">
            <div className="flex justify-center mb-4">
                <WifiIcon className="w-16 h-16 text-purple-400" />
            </div>
            <h2 className="text-3xl font-bold text-purple-400">Player-to-Player Trading</h2>
            <p className="text-gray-300 mt-4">
                This feature will allow you to trade items and scrap parts with other players who are physically nearby.
            </p>
            <p className="text-sm text-gray-500 mt-6 bg-gray-900 p-3 rounded-md">
                <strong>Developer Note:</strong> Real-time player interaction requires a server backend. This UI is a placeholder for a future update.
            </p>
            <button
                onClick={onClose}
                className="mt-8 bg-purple-600 text-white font-bold py-2 px-6 rounded-md uppercase tracking-wider hover:bg-purple-700 transition-colors"
            >
                Got It
            </button>
        </div>
      </div>
    </div>
  );
};

export default TradingPlaceholder;
