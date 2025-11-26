import React from 'react';
import { XMarkIcon } from '@heroicons/react/24/solid';
import type { Item } from '../types';

interface InventoryProps {
  inventory: Item[];
  onClose: () => void;
  onUseItem?: (item: Item) => void;
  isGameView?: boolean;
}

const Inventory: React.FC<InventoryProps> = ({ inventory, onClose, onUseItem, isGameView = false }) => {
  return (
    <div className="absolute inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 border border-gray-600 rounded-lg w-full max-w-md shadow-2xl relative text-white">
        <button onClick={onClose} className="absolute top-2 right-2 text-gray-400 hover:text-white">
          <XMarkIcon className="w-8 h-8" />
        </button>

        <div className="p-6 border-b border-gray-700">
          <h2 className="text-3xl font-bold text-blue-400">Inventory</h2>
          <p className="text-gray-400">Items you've collected.</p>
        </div>

        <div className="p-4 max-h-[60vh] overflow-y-auto">
          {inventory.length === 0 ? (
            <p className="text-center text-gray-500 py-8">Your inventory is empty.</p>
          ) : (
            <ul className="space-y-3">
              {inventory.map((item, index) => (
                <li key={`${item.id}-${index}`} className="flex items-center justify-between p-3 bg-gray-900 rounded-md">
                  <div>
                    <h3 className="font-bold text-lg">{item.name}</h3>
                    <p className="text-sm text-gray-400">{item.description}</p>
                  </div>
                  {isGameView && onUseItem && (
                    <button
                      onClick={() => {
                          onUseItem(item);
                          onClose();
                      }}
                      className="bg-blue-600 text-white font-bold py-2 px-4 rounded-md text-sm uppercase tracking-wider hover:bg-blue-700 transition-colors"
                    >
                      Use
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default Inventory;
