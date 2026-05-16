
import React, { useEffect, useCallback, useState } from 'react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { StyloResult, CREATIVE_OPTIONS } from './StyloApp';
import { DoodleStyle, UploadedImage } from '../types';
import { ChevronLeftIcon } from './icons/ChevronLeftIcon';
import { ChevronRightIcon } from './icons/ChevronRightIcon';
import { CloseIcon } from './icons/CloseIcon';
import { DownloadIcon } from './icons/DownloadIcon';
import { RegenerateIcon } from './icons/RegenerateIcon';
import { EditIcon } from './icons/EditIcon';
import { SparklesIcon } from './icons/SparklesIcon';
import ImageUploader from './ImageUploader';

interface StyloPreviewModalProps {
  results: StyloResult[];
  currentIndex: number;
  onClose: () => void;
  onNavigate: (newIndex: number) => void;
  onRegenerate: () => void;
  isRegenerating: boolean;
  onRemix: (config: { outfit: string; background: string; mood: string; lighting: string; doodle: DoodleStyle }, customImage: UploadedImage | null) => void;
  currentConfig: {
      outfit: string;
      background: string;
      mood: string;
      lighting: string;
      doodle: DoodleStyle;
  };
  currentCustomBackgroundImage?: UploadedImage | null;
}

const modalContentVariants: Variants = {
    hidden: { opacity: 0, scale: 0.9 },
    visible: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.9, transition: { duration: 0.2, ease: "easeIn" } }
};

const SelectField: React.FC<{ label: string; value: string; onChange: (val: string) => void; options: string[] }> = ({ label, value, onChange, options }) => (
    <div>
        <label className="block text-xs font-semibold text-gray-400 mb-1">{label}</label>
        <select 
            value={value} 
            onChange={(e) => onChange(e.target.value)} 
            className="w-full p-2 bg-gray-800 border border-gray-600 rounded-lg text-sm text-white focus:ring-1 focus:ring-orange-500"
        >
            {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
        </select>
    </div>
);

const StyloPreviewModal: React.FC<StyloPreviewModalProps> = ({
  results,
  currentIndex,
  onClose,
  onNavigate,
  onRegenerate,
  isRegenerating,
  onRemix,
  currentConfig,
  currentCustomBackgroundImage
}) => {
  const currentResult = results[currentIndex];
  const [remixPanelOpen, setRemixPanelOpen] = useState(false);
  
  // Local state for remix configuration
  const [remixConfig, setRemixConfig] = useState(currentConfig);
  const [remixCustomImage, setRemixCustomImage] = useState<UploadedImage | null>(currentCustomBackgroundImage || null);

  // Sync state if currentConfig updates from parent (optional, usually static during preview)
  useEffect(() => {
      if(!remixPanelOpen) {
          setRemixConfig(currentConfig);
          setRemixCustomImage(currentCustomBackgroundImage || null);
      }
  }, [currentConfig, currentCustomBackgroundImage, remixPanelOpen]);

  const handleNext = useCallback(() => {
    const nextIndex = (currentIndex + 1) % results.length;
    onNavigate(nextIndex);
  }, [currentIndex, results.length, onNavigate]);

  const handlePrev = useCallback(() => {
    const prevIndex = (currentIndex - 1 + results.length) % results.length;
    onNavigate(prevIndex);
  }, [currentIndex, results.length, onNavigate]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNext, handlePrev, onClose]);
  
  if (!currentResult) return null;

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = currentResult.imageUrl;
    link.download = `stylo-result-${currentIndex + 1}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const applyRemix = () => {
      onRemix(remixConfig, remixCustomImage);
      // setRemixPanelOpen(false); // Optional: keep open to refine more? Let's keep it open for flow.
  };
  
  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex justify-center items-center p-4" onClick={onClose} role="dialog" aria-modal="true">
      <motion.div
        variants={modalContentVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        transition={{ duration: 0.4, ease: 'easeInOut' }}
        className="bg-gray-800/80 backdrop-blur-md rounded-2xl border border-gray-700 shadow-xl w-full flex overflow-hidden relative"
        style={{ maxWidth: remixPanelOpen ? '72rem' : '56rem', height: '85vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Main Image Area */}
        <div className="flex-1 flex flex-col items-center justify-center relative p-6 min-w-0">
          <div className="w-full h-full flex items-center justify-center relative">
             <motion.img
                key={currentResult.imageUrl}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
                src={currentResult.imageUrl}
                alt={`Pratinjau foto model yang dihasilkan`}
                className="w-auto h-auto max-w-full max-h-full object-contain rounded-lg shadow-2xl"
            />
             {isRegenerating && (
                <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center rounded-lg backdrop-blur-sm">
                    <div className="w-8 h-8 border-2 border-dashed border-white rounded-full animate-spin border-t-transparent"/>
                    <p className="text-sm mt-2 text-white font-medium">Meremix Ulang...</p>
                </div>
            )}
          </div>
          
          {/* Controls Bar */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-3 bg-gray-900/80 backdrop-blur-md p-3 rounded-2xl border border-gray-600 shadow-2xl z-20">
              <button 
                  onClick={handleDownload} 
                  className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gray-700/50 hover:bg-gray-600 rounded-xl transition" 
                  title="Unduh Gambar"
              >
                  <DownloadIcon /> <span className="hidden sm:inline">Unduh</span>
              </button>
              
              <button 
                  onClick={onRegenerate} 
                  disabled={isRegenerating} 
                  className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gray-700/50 hover:bg-gray-600 rounded-xl transition disabled:opacity-50" 
                  title="Buat ulang gambar ini"
              >
                  <RegenerateIcon /> <span className="hidden sm:inline">Ulangi</span>
              </button>

              <div className="w-px h-6 bg-gray-600 mx-1 hidden sm:block"></div>

              <button 
                  onClick={() => setRemixPanelOpen(!remixPanelOpen)} 
                  className={`flex items-center gap-2 px-5 py-2 text-sm font-bold text-white rounded-xl transition shadow-lg ${remixPanelOpen ? 'bg-orange-700 shadow-inner' : 'bg-orange-600 hover:bg-orange-500 shadow-orange-900/20'}`}
                  title="Ubah gaya atau doodle"
              >
                  <EditIcon /> 
                  <span>{remixPanelOpen ? 'Tutup Remix' : 'Remix Gaya'}</span>
              </button>
          </div>

          <button onClick={onClose} className="absolute top-4 right-4 text-white bg-black/40 rounded-full p-2 hover:bg-black/60 transition z-30" title="Tutup">
            <CloseIcon />
          </button>

          {results.length > 1 && (
            <>
              <button onClick={handlePrev} className="absolute left-4 top-1/2 -translate-y-1/2 text-white bg-black/40 rounded-full p-3 hover:bg-black/60 transition z-20"><ChevronLeftIcon /></button>
              <button onClick={handleNext} className="absolute right-4 top-1/2 -translate-y-1/2 text-white bg-black/40 rounded-full p-3 hover:bg-black/60 transition z-20"><ChevronRightIcon /></button>
            </>
          )}
        </div>

        {/* Remix Side Panel */}
        <AnimatePresence>
            {remixPanelOpen && (
                <motion.div 
                    initial={{ width: 0, opacity: 0 }} 
                    animate={{ width: 320, opacity: 1 }} 
                    exit={{ width: 0, opacity: 0 }} 
                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                    className="h-full bg-gray-900 border-l border-gray-700 overflow-hidden flex-shrink-0"
                >
                    <div className="w-80 p-6 flex flex-col h-full">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                <SparklesIcon /> Remix Visual
                            </h3>
                            <button onClick={() => setRemixPanelOpen(false)} className="text-gray-400 hover:text-white"><CloseIcon /></button>
                        </div>
                        
                        <div className="flex-grow overflow-y-auto space-y-5 pr-2 custom-scrollbar">
                            <SelectField 
                                label="Outfit (Pakaian)" 
                                value={remixConfig.outfit} 
                                onChange={(val) => setRemixConfig(prev => ({...prev, outfit: val}))}
                                options={CREATIVE_OPTIONS.outfit}
                            />
                            
                            <div>
                                <SelectField 
                                    label="Background (Latar)" 
                                    value={remixConfig.background} 
                                    onChange={(val) => setRemixConfig(prev => ({...prev, background: val}))}
                                    options={CREATIVE_OPTIONS.background}
                                />
                                {remixConfig.background === 'Kustom' && (
                                    <div className="mt-2 p-2 bg-gray-800 rounded-lg border border-gray-600">
                                        <label className="block text-xs font-semibold text-gray-400 mb-2">Upload Background Image</label>
                                        <ImageUploader 
                                            image={remixCustomImage} 
                                            onImageUpload={(img) => setRemixCustomImage(img)}
                                            enableCropper={true} 
                                        />
                                    </div>
                                )}
                            </div>

                            <SelectField 
                                label="Mood (Suasana)" 
                                value={remixConfig.mood} 
                                onChange={(val) => setRemixConfig(prev => ({...prev, mood: val}))}
                                options={CREATIVE_OPTIONS.mood}
                            />
                            <SelectField 
                                label="Lighting (Pencahayaan)" 
                                value={remixConfig.lighting} 
                                onChange={(val) => setRemixConfig(prev => ({...prev, lighting: val}))}
                                options={CREATIVE_OPTIONS.lighting}
                            />
                            <SelectField 
                                label="Efek Doodle" 
                                value={remixConfig.doodle} 
                                onChange={(val) => setRemixConfig(prev => ({...prev, doodle: val as DoodleStyle}))}
                                options={Object.values(DoodleStyle)}
                            />
                        </div>

                        <div className="mt-6 pt-4 border-t border-gray-700">
                            <button 
                                onClick={applyRemix} 
                                disabled={isRegenerating}
                                className="w-full py-3 bg-orange-600 hover:bg-orange-500 text-white font-bold rounded-xl transition shadow-lg shadow-orange-900/30 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isRegenerating ? 'Memproses...' : 'Terapkan Remix'}
                            </button>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default StyloPreviewModal;
