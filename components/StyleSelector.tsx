
import React, { useState, useRef, useEffect } from 'react';
import { PhotoStyle } from '../types';
import { STYLE_DEFINITIONS } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDownIcon } from './icons/ChevronDownIcon';

interface StyleSelectorProps {
  selectedStyle: PhotoStyle | null;
  onSelectStyle: (style: PhotoStyle) => void;
  disabled?: boolean;
}

const StyleSelector: React.FC<StyleSelectorProps> = ({ selectedStyle, onSelectStyle, disabled = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentStyleDef = selectedStyle ? STYLE_DEFINITIONS[selectedStyle] : null;

  return (
    <div className="relative w-full" ref={containerRef}>
        <label className="block text-sm font-medium text-gray-700 mb-2">Gaya Foto</label>
        <button
            onClick={() => !disabled && setIsOpen(!isOpen)}
            disabled={disabled}
            className={`w-full flex items-center justify-between p-3 bg-white border rounded-lg text-left transition-all ${
                disabled 
                ? 'border-gray-200 text-gray-400 cursor-not-allowed bg-gray-50' 
                : 'border-gray-300 text-gray-900 hover:border-orange-500 focus:ring-2 focus:ring-orange-500 focus:outline-none'
            }`}
        >
            <div className="flex flex-col overflow-hidden">
                <span className="text-sm font-bold truncate">
                    {currentStyleDef ? currentStyleDef.name : 'Pilih Gaya Foto...'}
                </span>
                {currentStyleDef && (
                    <span className="text-xs text-gray-500 truncate">
                        {currentStyleDef.description}
                    </span>
                )}
            </div>
            <ChevronDownIcon className={`w-5 h-5 text-gray-500 flex-shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0, y: -10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    transition={{ duration: 0.15, ease: "easeOut" }}
                    className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-xl max-h-80 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent"
                >
                    <div className="p-1 space-y-1">
                        {(Object.entries(STYLE_DEFINITIONS) as [PhotoStyle, typeof STYLE_DEFINITIONS[PhotoStyle]][]).map(([key, def]) => {
                            const isSelected = selectedStyle === key;
                            return (
                                <button
                                    key={key}
                                    onClick={() => {
                                        onSelectStyle(key);
                                        setIsOpen(false);
                                    }}
                                    className={`w-full text-left p-3 rounded-lg transition-colors flex flex-col ${
                                        isSelected 
                                        ? 'bg-orange-50 border border-orange-200' 
                                        : 'hover:bg-gray-50 border border-transparent'
                                    }`}
                                >
                                    <span className={`text-sm font-bold ${isSelected ? 'text-orange-700' : 'text-gray-900'}`}>
                                        {def.name}
                                    </span>
                                    <span className={`text-xs ${isSelected ? 'text-orange-600' : 'text-gray-500'}`}>
                                        {def.description}
                                    </span>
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

export default StyleSelector;
