import React from 'react';
import { XMarkIcon } from '@heroicons/react/24/solid';
import type { PlayerState, Item } from '../types';
import { availableItems, itemCosts } from '../utils/items';

interface ShopProps {
  playerState: PlayerState;
  onBuyItem: (item: Item, cost: number) => void;
  onClose: () => void;
}

const Shop: React.FC<ShopProps> = ({ playerState, onBuyItem, onClose }) => {
  return (
    <div className="absolute inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 border border-gray-600 rounded-lg w-full max-w-md shadow-2xl relative text-white">
        <button onClick={onClose} className="absolute top-2 right-2 text-gray-400 hover:text-white">
          <XMarkIcon className="w-8 h-8" />
        </button>

        <div className="p-6 border-b border-gray-700">
          <h2 className="text-3xl font-bold text-green-400">Shop</h2>
          <p className="text-gray-400">Spend your scrap parts on useful items.</p>
          <div className="mt-4 flex flex-col items-end">
            <p className="text-sm uppercase text-yellow-400">Your Scrap</p>
            <p className="text-2xl font-bold">{playerState.scrapParts}</p>
            <p className="text-sm text-blue-300 mt-2">Level: <span className="font-bold">{playerState.level}</span> | XP: <span className="font-bold">{playerState.xp}</span></p>
          </div>
        </div>
        {/* Achievements */}
        <div className="px-4 pb-2">
          <h3 className="text-lg font-bold text-purple-400 mt-2 mb-1">Achievements</h3>
          <ul className="space-y-1">
            {playerState.achievements.map(a => (
              <li key={a.id} className={`text-sm ${a.unlocked ? 'text-green-400' : 'text-gray-500'}`}>• {a.name} {a.unlocked ? '✓' : ''}</li>
            ))}
          </ul>
        </div>

        <div className="p-4 max-h-[60vh] overflow-y-auto">
          <ul className="space-y-3">
            {availableItems.map(item => {
              const cost = itemCosts[item.id];
              const canAfford = playerState.scrapParts >= cost;
              return (
                <li key={item.id} className="flex items-center justify-between p-3 bg-gray-900 rounded-md">
                  <div>
                    <h3 className="font-bold text-lg">{item.name}</h3>
                    <p className="text-sm text-gray-400">{item.description}</p>
                  </div>
                  <button
                    onClick={() => onBuyItem(item, cost)}
                    disabled={!canAfford}
                    className="bg-green-600 text-white font-bold py-2 px-4 rounded-md text-sm uppercase tracking-wider hover:bg-green-700 transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed"
                  >
                    Buy ({cost})
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Shop;
