
import React, { useEffect, useCallback, useState } from 'react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { ResultData, UploadedImage, PhotoStyle, DoodleStyle } from '../types';
import { ChevronLeftIcon } from './icons/ChevronLeftIcon';
import { ChevronRightIcon } from './icons/ChevronRightIcon';
import { CloseIcon } from './icons/CloseIcon';
import { DownloadIcon } from './icons/DownloadIcon';
import { RegenerateIcon } from './icons/RegenerateIcon';
import { SwitchIcon } from './icons/SwitchIcon';
import { VideoIcon } from './icons/VideoIcon';
import { EditIcon } from './icons/EditIcon';
import { SparklesIcon } from './icons/SparklesIcon';
import { generateVideoPromptFromImage, generatePromotionalScript, generateVideoConceptIdea } from '../services/geminiService';
import Loader from './Loader';
import ImageUploader from './ImageUploader';

interface ImagePreviewModalProps {
  results: ResultData[];
  currentIndex: number;
  onClose: () => void;
  onNavigate: (newIndex: number) => void;
  onRegenerate?: () => void;
  isRegenerating?: boolean;
  onUseAsInput?: () => void;
  productDescription: string;
  onNavigateToApp?: (appId: string) => void;
  onUpdateVideoPrompt: (index: number, prompt: string) => void;
  onUpdatePromoScript: (index: number, script: string) => void;
  onOpenVideoModal?: () => void;
  
  // Remix Props
  onRemix?: (config: RemixConfig) => void;
  currentConfig?: RemixConfig;
}

export interface RemixConfig {
    style: PhotoStyle;
    doodle: DoodleStyle;
    negativePrompt: string;
    customPrompt?: string; // For Smart/Custom
    referenceImage?: UploadedImage | null; // For Reference Style
}

const modalContentVariants: Variants = {
    hidden: { opacity: 0, scale: 0.9 },
    visible: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.9, transition: { duration: 0.2, ease: "easeIn" } }
};

const ClipboardIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
);

const ClapperboardIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect><line x1="7" y1="2" x2="7" y2="22"></line><line x1="17" y1="2" x2="17" y2="22"></line><line x1="2" y1="12" x2="22" y2="12"></line><line x1="2" y1="7" x2="7" y2="7"></line><line x1="2" y1="17" x2="7" y2="17"></line><line x1="17" y1="17" x2="22" y2="17"></line><line x1="17" y1="7" x2="22" y2="7"></line></svg>
);

type PanelView = 'input' | 'loading' | 'result' | 'error';
type ActivePanel = 'cinematic' | 'promo' | 'remix';

const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({ 
    results, currentIndex, onClose, onNavigate, onRegenerate, isRegenerating, onUseAsInput,
    productDescription, onNavigateToApp, onUpdateVideoPrompt, onUpdatePromoScript, onOpenVideoModal,
    onRemix, currentConfig
}) => {
  const [activeSidePanel, setActiveSidePanel] = useState<ActivePanel | null>(null);
  const [panelView, setPanelView] = useState<PanelView>('input');
  
  // Video/Promo State
  const [userGuidance, setUserGuidance] = useState('');
  const [isGeneratingIdea, setIsGeneratingIdea] = useState(false);
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [videoPromptError, setVideoPromptError] = useState('');
  const [generatedPromoScript, setGeneratedPromoScript] = useState('');
  const [promoScriptError, setPromoScriptError] = useState('');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');

  // Remix State
  const [remixState, setRemixState] = useState<RemixConfig>({
      style: PhotoStyle.Minimalis,
      doodle: DoodleStyle.None,
      negativePrompt: '',
      customPrompt: '',
      referenceImage: null
  });

  const currentResult = results[currentIndex];

  useEffect(() => {
    // Only close sidebar if switching images AND the panel is NOT the remix panel.
    if (activeSidePanel !== 'remix') {
        setActiveSidePanel(null);
    }
    setPanelView('input');
    setUserGuidance('');
    setGeneratedPrompt('');
    setGeneratedPromoScript('');
    setVideoPromptError('');
    setPromoScriptError('');
    setCopyStatus('idle');
  }, [currentIndex]);

  // Sync remix state with current config when opening or when config changes
  useEffect(() => {
      if (currentConfig && !activeSidePanel) {
          setRemixState(currentConfig);
      }
  }, [currentConfig, activeSidePanel]);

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

  const handleGenerateIdea = async () => {
    if (!currentResult) return;
    setIsGeneratingIdea(true);
    setVideoPromptError('');
    try {
        const imageUrl = currentResult.imageUrl;
        const mimeType = imageUrl.match(/^data:(.*?);/)?.[1] || 'image/png';
        const base64String = imageUrl.split(',')[1];
        if (!base64String) throw new Error("Format data URL gambar tidak valid.");
        const image: UploadedImage = { base64: base64String, mimeType, name: 'scene_image.png' };
        
        const idea = await generateVideoConceptIdea(image); 
        setUserGuidance(idea);
    } catch (e) {
        const error = e instanceof Error ? e.message : 'Gagal mendapatkan ide.';
        setVideoPromptError(error);
        setPanelView('error');
    } finally {
        setIsGeneratingIdea(false);
    }
  };

  const handleGenerateVideoPrompt = async () => {
    if (!currentResult) return;
    setPanelView('loading');
    try {
        const imageUrl = currentResult.imageUrl;
        const mimeTypeMatch = imageUrl.match(/^data:(.*?);/);
        const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : 'image/png';
        const base64String = imageUrl.split(',')[1];
        if (!base64String) throw new Error("Format data URL gambar tidak valid.");

        const promptText = await generateVideoPromptFromImage(base64String, mimeType, userGuidance);
        setGeneratedPrompt(promptText);
        onUpdateVideoPrompt(currentIndex, promptText);
        setPanelView('result');
    } catch(e) {
        const error = e instanceof Error ? e.message : 'Gagal membuat prompt video.';
        setVideoPromptError(error);
        setPanelView('error');
    }
  };

  const handleGeneratePromoScript = async () => {
    if (!currentResult) return;
    setPanelView('loading');
    try {
      const imageUrl = currentResult.imageUrl;
      const mimeType = imageUrl.match(/^data:(.*?);/)?.[1] || 'image/png';
      const base64 = imageUrl.split(',')[1];
      if (!base64) throw new Error("Format data URL gambar tidak valid.");
      const productImage: UploadedImage = { base64, mimeType, name: 'product_image.png' };

      const script = await generatePromotionalScript(productImage, productDescription);
      setGeneratedPromoScript(script);
      onUpdatePromoScript(currentIndex, script);
      setPanelView('result');
    } catch (e) {
      const error = e instanceof Error ? e.message : 'Gagal membuat naskah promosi.';
      setPromoScriptError(error);
      setPanelView('error');
    }
  };

  const handleOpenInVideoGenerator = () => {
    if (generatedPrompt && currentResult && onNavigateToApp) {
        const seededData = { imageUrl: currentResult.imageUrl, prompt: generatedPrompt };
        sessionStorage.setItem('video-generator-seed', JSON.stringify(seededData));
        onNavigateToApp('video');
    }
  };

  const handleSendToVoiceover = () => {
    if(generatedPromoScript && onNavigateToApp) {
        sessionStorage.setItem('voiceover-studio-seed-script', generatedPromoScript);
        onNavigateToApp('voiceover');
    }
  }

  const togglePanel = (panel: ActivePanel) => {
    if (activeSidePanel === panel) {
        setActiveSidePanel(null);
        return;
    }
    setVideoPromptError('');
    setPromoScriptError('');
    setUserGuidance('');
    setActiveSidePanel(panel);

    if (panel === 'remix') {
       // logic handled by state sync or explicit user interaction
    } else if (panel === 'cinematic' && currentResult?.videoPrompt) {
        setGeneratedPrompt(currentResult.videoPrompt);
        setPanelView('result');
    } else if (panel === 'promo' && currentResult?.promoScript) {
        setGeneratedPromoScript(currentResult.promoScript);
        setPanelView('result');
    } else {
        setPanelView('input');
    }
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = currentResult.imageUrl;
    link.download = `result-${currentIndex + 1}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleApplyRemix = () => {
      if (onRemix) {
          onRemix(remixState);
      }
  };

  const handleCopyYaml = () => {
      const yaml = `task: video_generation
model: veo-2.0-generate-001
prompt: "${generatedPrompt.replace(/"/g, '\\"')}"
aspect_ratio: "9:16"
resolution: "720p"`;
      navigator.clipboard.writeText(yaml);
      setCopyStatus('copied');
      setTimeout(() => setCopyStatus('idle'), 2000);
  };

  const renderPanelContent = (panelType: ActivePanel) => {
    if (panelType === 'remix') {
        return (
            <div className="flex-grow flex flex-col gap-4 overflow-y-auto pr-1">
                <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1">Gaya Foto</label>
                    <select 
                        value={remixState.style} 
                        onChange={(e) => setRemixState(prev => ({...prev, style: e.target.value as PhotoStyle}))}
                        className="w-full p-2 bg-gray-800 border border-gray-600 rounded-lg text-sm text-gray-200 focus:ring-2 focus:ring-orange-500"
                    >
                        {Object.values(PhotoStyle).map(style => (
                            <option key={style} value={style}>{style}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1">Efek Doodle</label>
                    <select 
                        value={remixState.doodle} 
                        onChange={(e) => setRemixState(prev => ({...prev, doodle: e.target.value as DoodleStyle}))}
                        className="w-full p-2 bg-gray-800 border border-gray-600 rounded-lg text-sm text-gray-200 focus:ring-2 focus:ring-orange-500"
                    >
                        {Object.values(DoodleStyle).map(style => (
                            <option key={style} value={style}>{style}</option>
                        ))}
                    </select>
                </div>

                {remixState.style === PhotoStyle.ReferenceBackground && (
                    <div className="p-2 border border-gray-700 rounded-lg bg-gray-800/50">
                        <label className="block text-xs font-semibold text-gray-400 mb-2">Gambar Referensi Latar</label>
                        <ImageUploader 
                            image={remixState.referenceImage || null} 
                            onImageUpload={(img) => setRemixState(prev => ({...prev, referenceImage: img}))}
                            enableCropper={true} 
                        />
                    </div>
                )}

                {(remixState.style === PhotoStyle.Smart || remixState.style === PhotoStyle.KonsepKustom) && (
                    <div>
                        <label className="block text-xs font-semibold text-gray-400 mb-1">Prompt / Konsep Kustom</label>
                        <textarea 
                            value={remixState.customPrompt} 
                            onChange={(e) => setRemixState(prev => ({...prev, customPrompt: e.target.value}))}
                            placeholder="Deskripsikan keinginan Anda..."
                            className="w-full h-20 p-2 bg-gray-800 border border-gray-600 rounded-lg text-sm text-gray-200" 
                        />
                    </div>
                )}

                <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1">Prompt Negatif</label>
                    <textarea 
                        value={remixState.negativePrompt} 
                        onChange={(e) => setRemixState(prev => ({...prev, negativePrompt: e.target.value}))}
                        placeholder="Hal yang dihindari..."
                        className="w-full h-16 p-2 bg-gray-800 border border-gray-600 rounded-lg text-sm text-gray-200" 
                    />
                </div>

                <button 
                    onClick={handleApplyRemix} 
                    disabled={isRegenerating}
                    className="mt-auto w-full py-3 bg-orange-600 hover:bg-orange-500 text-white font-bold rounded-lg transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                    {isRegenerating ? <Loader message="" /> : <><SparklesIcon /> Terapkan Remix</>}
                </button>
            </div>
        );
    }

    // Logic for Video/Promo Panels
    const isCinematic = panelType === 'cinematic';
    const error = isCinematic ? videoPromptError : promoScriptError;
    const generatedContent = isCinematic ? generatedPrompt : `"${generatedPromoScript}"`;
    const handleGenerate = isCinematic ? handleGenerateVideoPrompt : handleGeneratePromoScript;
    const handleNavigate = isCinematic ? handleOpenInVideoGenerator : handleSendToVoiceover;
    const navButtonText = isCinematic ? 'Buka di Video Generator' : 'Kirim ke Voiceover';
    
    switch (panelView) {
      case 'input':
        return (
          <>
            <div className="flex-grow flex flex-col gap-2">
              {isCinematic ? (
                <>
                  <p className="text-xs text-gray-400 mb-0">Tulis ide atau konsep video Anda, atau biarkan AI membantu.</p>
                  <textarea value={userGuidance} onChange={(e) => setUserGuidance(e.target.value)} placeholder="Contoh: Buat video ini terlihat seperti film lama..." className="w-full flex-grow p-2 bg-gray-800 border border-gray-600 rounded-lg text-sm text-gray-200" />
                  <button onClick={handleGenerateIdea} disabled={isGeneratingIdea} className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-gray-700 text-white font-semibold hover:bg-gray-600 text-sm disabled:opacity-50">
                    <SparklesIcon /> {isGeneratingIdea ? 'Mencari Inspirasi...' : 'Dapatkan Ide Inspirasi AI'}
                  </button>
                </>
              ) : (
                <p className="text-sm text-gray-400 m-auto text-center">AI akan membuat naskah promosi singkat (~8 detik) untuk diucapkan oleh model terkait produk ini.</p>
              )}
            </div>
            <button onClick={handleGenerate} disabled={isGeneratingIdea} className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-orange-600 text-white font-bold hover:bg-orange-500 text-sm disabled:opacity-50"><SparklesIcon /> Buat {isCinematic ? 'Prompt Lengkap' : 'Naskah'}</button>
          </>
        );
      case 'loading':
        return <div className="flex-grow flex items-center justify-center"><Loader message={isCinematic ? 'Membuat prompt...' : 'Menulis naskah...'} /></div>;
      case 'error':
        return (
          <>
            <div className="flex-grow flex items-center justify-center"><p className="text-red-400 text-center">{error}</p></div>
            <button onClick={() => setPanelView('input')} className="w-full px-4 py-2 rounded-lg bg-gray-600 font-semibold hover:bg-gray-500 text-sm">Kembali</button>
          </>
        );
      case 'result':
        return (
          <>
            <div className="flex-grow bg-gray-900 p-3 rounded-md text-sm text-gray-300 font-mono overflow-y-auto min-h-[150px] border border-gray-600"><p className="whitespace-pre-wrap break-words w-full">{generatedContent}</p></div>
            <div className="mt-4 flex flex-col sm:flex-row justify-end gap-3">
              {isCinematic && (
                  <button 
                    onClick={handleCopyYaml}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-gray-700 text-white font-semibold hover:bg-gray-600 text-sm"
                    title="Salin Prompt sebagai YAML"
                  >
                    <ClipboardIcon /> {copyStatus === 'copied' ? 'Tersalin!' : 'Salin YAML'}
                  </button>
              )}
              {onNavigateToApp ? (
                <button onClick={handleNavigate} className="px-4 py-2 rounded-lg bg-orange-600 font-bold hover:bg-orange-500 text-sm">{navButtonText}</button>
              ) : (
                isCinematic && onOpenVideoModal && (
                    <button 
                        onClick={() => {
                            if (currentResult.videoPrompt) {
                                onOpenVideoModal();
                            }
                        }} 
                        disabled={!currentResult.videoPrompt}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-orange-600 font-bold hover:bg-orange-500 text-white text-sm disabled:opacity-50"
                    >
                        <VideoIcon /> Buat Video
                    </button>
                )
              )}
            </div>
          </>
        );
      default: return null;
    }
  };

  if (!currentResult) return null;

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex justify-center items-center p-4" onClick={onClose} role="dialog" aria-modal="true">
      <motion.div
        variants={modalContentVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="bg-gray-800/80 backdrop-blur-md rounded-2xl border border-gray-700 shadow-xl w-full p-6 flex flex-row gap-6 overflow-hidden"
        style={{ maxWidth: activeSidePanel ? '72rem' : '56rem', height: '85vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-1 flex flex-col items-center justify-start min-w-0 relative">
          <div className="w-full h-full flex items-center justify-center relative">
             <motion.img key={currentResult.imageUrl} initial={{ opacity: 0 }} animate={{ opacity: 1 }} src={currentResult.imageUrl} alt="Pratinjau foto produk" className="w-auto h-auto max-w-full max-h-[65vh] object-contain rounded-lg shadow-2xl" />
             {isRegenerating && <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center rounded-lg"><div className="w-8 h-8 border-2 border-dashed border-white border-t-transparent rounded-full animate-spin"/><p className="text-sm mt-2 text-white">Membuat ulang...</p></div>}
          </div>
          
          {/* Controls Bar */}
          <div className="flex items-center justify-center flex-wrap gap-2 sm:gap-4 bg-gray-900/80 backdrop-blur-sm p-3 rounded-xl border border-gray-600 mt-4 flex-shrink-0 z-20 shadow-lg">
              <button onClick={handleDownload} className="flex items-center gap-2 px-3 sm:px-4 py-2 text-sm font-semibold text-white bg-gray-700 rounded-lg hover:bg-orange-600 transition" title="Unduh"><DownloadIcon /> <span className="hidden sm:inline">Unduh</span></button>
              
              {onUpdateVideoPrompt && (
                  <button 
                    onClick={() => togglePanel('cinematic')} 
                    className={`flex items-center gap-2 px-3 sm:px-4 py-2 text-sm font-semibold text-white rounded-lg transition ${activeSidePanel === 'cinematic' ? 'bg-orange-600' : 'bg-gray-700 hover:bg-orange-600'}`}
                    title="Buat Prompt Video"
                  >
                      <ClapperboardIcon /> <span className="hidden sm:inline">Buat Prompt</span>
                  </button>
              )}

              {onOpenVideoModal && onUpdateVideoPrompt && (
                  <button 
                    onClick={() => {
                        if (currentResult.videoPrompt) {
                            onOpenVideoModal();
                        } else {
                            togglePanel('cinematic'); // Open panel if prompt not ready
                        }
                    }}
                    className="flex items-center gap-2 px-3 sm:px-4 py-2 text-sm font-semibold text-white bg-gray-700 rounded-lg hover:bg-orange-600 transition"
                    title="Buat Video"
                  >
                      <VideoIcon /> <span className="hidden sm:inline">Buat Video</span>
                  </button>
              )}

              {onRegenerate && <button onClick={onRegenerate} disabled={isRegenerating} className="flex items-center gap-2 px-3 sm:px-4 py-2 text-sm font-semibold text-white bg-gray-700 rounded-lg hover:bg-orange-600 transition disabled:opacity-50" title="Ulangi"><RegenerateIcon /> <span className="hidden sm:inline">Ulangi</span></button>}
              {onRemix && <button onClick={() => togglePanel('remix')} className={`flex items-center gap-2 px-3 sm:px-4 py-2 text-sm font-semibold text-white rounded-lg transition ${activeSidePanel === 'remix' ? 'bg-orange-600' : 'bg-gray-700 hover:bg-orange-600'}`} title="Remix Gaya"><EditIcon /> <span className="hidden sm:inline">Remix Gaya</span></button>}
              {onUseAsInput && <button onClick={onUseAsInput} className="flex items-center gap-2 px-3 sm:px-4 py-2 text-sm font-semibold text-white bg-gray-700 rounded-lg hover:bg-orange-600 transition" title="Gunakan sebagai Input"><SwitchIcon /> <span className="hidden sm:inline">Gunakan</span></button>}
          </div>

          <button onClick={onClose} className="absolute top-0 right-0 text-white bg-black/40 rounded-full p-2 hover:bg-black/60 transition" title="Tutup"><CloseIcon /></button>
          {results.length > 1 && <>
              <button onClick={handlePrev} className="absolute left-0 top-1/2 -translate-y-1/2 text-white bg-black/40 rounded-full p-2 hover:bg-black/60 transition"><ChevronLeftIcon /></button>
              <button onClick={handleNext} className="absolute right-0 top-1/2 -translate-y-1/2 text-white bg-black/40 rounded-full p-2 hover:bg-black/60 transition z-10"><ChevronRightIcon /></button>
          </>}
        </div>
        
        <AnimatePresence>
          {activeSidePanel && (
            <motion.div initial={{ width: 0, opacity: 0 }} animate={{ width: 350, opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={{ duration: 0.3, ease: 'easeInOut' }} className="h-full bg-gray-900/50 rounded-lg border border-gray-700 flex flex-col overflow-hidden flex-shrink-0">
                <div className="p-4 flex flex-col h-full w-full min-w-[350px]">
                  <div className="flex justify-between items-center mb-4 flex-shrink-0">
                     <div className="flex bg-gray-800 p-1 rounded-lg border border-gray-700">
                        {activeSidePanel === 'remix' ? (
                            <span className="px-3 py-1 text-sm font-bold text-white">Remix & Kustomisasi</span>
                        ) : (
                            <>
                                <button onClick={() => togglePanel('cinematic')} className={`px-3 py-1 text-sm rounded-md transition-colors ${activeSidePanel === 'cinematic' ? 'bg-orange-600 text-white' : 'text-gray-400'}`}>Video Prompt</button>
                                <button onClick={() => togglePanel('promo')} className={`px-3 py-1 text-sm rounded-md transition-colors ${activeSidePanel === 'promo' ? 'bg-orange-600 text-white' : 'text-gray-400'}`}>Naskah</button>
                            </>
                        )}
                    </div>
                    <button onClick={() => setActiveSidePanel(null)} className="text-gray-400 hover:text-white"><CloseIcon /></button>
                  </div>
                  {renderPanelContent(activeSidePanel)}
                </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
export default ImagePreviewModal;
