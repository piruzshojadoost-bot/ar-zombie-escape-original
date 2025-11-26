import React from 'react';

interface NPCDialogProps {
  message: string;
  onClose: () => void;
}

const NPCDialog: React.FC<NPCDialogProps> = ({ message, onClose }) => (
  <div className="absolute inset-0 flex items-end justify-center z-50 pointer-events-none">
    <div className="bg-black/90 text-white rounded-lg p-6 mb-8 max-w-lg w-full shadow-2xl border-2 border-red-700 pointer-events-auto animate-pulse">
      <p className="text-lg font-mono mb-4">{message}</p>
      <button
        onClick={onClose}
        className="bg-red-700 hover:bg-red-900 text-white font-bold py-2 px-6 rounded-lg uppercase tracking-wider mt-2"
      >
        Fortsätt
      </button>
    </div>
  </div>
);

export default NPCDialog;
