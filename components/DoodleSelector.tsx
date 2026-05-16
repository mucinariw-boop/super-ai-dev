
import React, { useState, useRef, useEffect } from 'react';
import { DoodleStyle } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDownIcon } from './icons/ChevronDownIcon';

interface DoodleSelectorProps {
  selectedDoodle: DoodleStyle;
  onSelect: (style: DoodleStyle) => void;
}

const DoodleSelector: React.FC<DoodleSelectorProps> = ({ selectedDoodle, onSelect }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const doodles = Object.values(DoodleStyle) as DoodleStyle[];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="mt-4 relative w-full" ref={containerRef}>
      <label className="block text-sm font-medium text-gray-700 mb-2">Tambahkan Efek Doodle? (Opsional)</label>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-3 bg-white border border-gray-300 rounded-lg text-left hover:border-orange-500 focus:ring-2 focus:ring-orange-500 focus:outline-none transition-all"
      >
        <span className={`text-sm font-bold ${selectedDoodle !== DoodleStyle.None ? 'text-gray-900' : 'text-gray-500'}`}>
          {selectedDoodle}
        </span>
        <ChevronDownIcon className={`w-5 h-5 text-gray-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-xl max-h-60 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent"
          >
            <div className="p-1 space-y-1">
              {doodles.map((doodle) => {
                const isSelected = selectedDoodle === doodle;
                return (
                  <button
                    key={doodle}
                    onClick={() => {
                      onSelect(doodle);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left p-3 rounded-lg transition-colors flex items-center justify-between ${
                      isSelected 
                      ? 'bg-orange-50 border border-orange-200 text-orange-700' 
                      : 'hover:bg-gray-50 text-gray-900 border border-transparent'
                    }`}
                  >
                    <span className="text-sm font-medium">{doodle}</span>
                    {isSelected && (
                       <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-orange-500"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DoodleSelector;
