import React, { useReducer, useCallback, useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UploadedImage, CreativeDirection, AdGenResult, Scene, FlowProductionPackage } from '../types';
import { 
    generateVoiceoverScript, 
    generateVisualsFromScript, 
    visualizeScene, 
    generateVideo, 
    checkVideoStatus 
} from '../services/geminiService';
import ImageUploader from './ImageUploader';
import Loader from './Loader';
import { SparklesIcon } from './icons/SparklesIcon';
import { VideoIcon } from './icons/VideoIcon';
import { VoiceoverIcon } from './icons/VoiceoverIcon';
import { FilmIcon } from './icons/FilmIcon';
import { RegenerateIcon } from './icons/RegenerateIcon';
import { InfoIcon } from './icons/InfoIcon';
import { ClapperboardIcon } from './icons/ClapperboardIcon';
import { DownloadIcon } from './icons/DownloadIcon';
import { CloseIcon } from './icons/CloseIcon';
import AdsStoryboardProInfoModal from './AIAffiliatorInfoModal';
import ScenePreviewModal from './ScenePreviewModal';
import CustomOutfitModal from './CustomOutfitModal';

// --- Helper Components ---

const SelectInput: React.FC<{ label: string; value: string | number; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void; children: React.ReactNode }> = ({ label, value, onChange, children }) => (
  <div>
    <label className="block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wider">{label}</label>
    <select value={value} onChange={onChange} className="w-full p-2.5 bg-white border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition shadow-sm font-medium">
      {children}
    </select>
  </div>
);

const ShotTypeIcon: React.FC<{ type: 'product' | 'model' | string }> = ({ type }) => (
    type === 'product_shot' ? (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
    ) : (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
    )
);

const SceneCard: React.FC<{
    scene: Scene;
    imageUrl: string | null | 'error';
    videoUrl: string | null | 'error';
    isVisualizing: boolean;
    isGeneratingVideo: boolean;
    onGenerateVideo: () => void;
    onRegenerateVisual: () => void;
    onPreviewImage: () => void;
}> = ({ scene, imageUrl, videoUrl, isVisualizing, isGeneratingVideo, onGenerateVideo, onRegenerateVisual, onPreviewImage }) => {
    
    const handleDownload = (e: React.MouseEvent) => {
        e.stopPropagation();
        const url = videoUrl && videoUrl !== 'error' ? videoUrl : imageUrl;
        if (!url || url === 'error') return;
        
        const link = document.createElement('a');
        link.href = url;
        link.download = videoUrl ? `scene_${scene.scene_number}_video.mp4` : `scene_${scene.scene_number}_visual.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const renderMediaArea = () => {
        if (isVisualizing) {
            return <div className="w-full h-full flex flex-col items-center justify-center text-center bg-gray-50"><Loader message="Membuat visual..." /><p className="text-xs mt-2 text-gray-500">Ini mungkin butuh waktu...</p></div>;
        }
        if (imageUrl === 'error') {
            return <div className="w-full h-full flex flex-col gap-2 items-center justify-center text-center text-red-500 text-sm bg-red-50">
                Gagal membuat visual.
                <button onClick={onRegenerateVisual} className="flex items-center gap-1 bg-white border border-red-200 text-red-600 text-xs px-3 py-1.5 rounded-full hover:bg-red-50 transition-colors shadow-sm"><RegenerateIcon /> Coba Lagi</button>
            </div>;
        }
        if (imageUrl) {
            return (
                <div className="w-full h-full relative group bg-black">
                    {videoUrl ? (
                         videoUrl === 'error' ? (
                            <div className="w-full h-full flex flex-col gap-2 items-center justify-center text-center text-red-400 text-sm">
                                <span>Gagal membuat video.</span>
                                <button onClick={onGenerateVideo} className="flex items-center gap-1 bg-white/20 text-white text-xs px-3 py-1.5 rounded-full hover:bg-white/30 transition-colors"><RegenerateIcon /> Coba Lagi</button>
                            </div>
                         ) : (
                            <video src={videoUrl} controls className="w-full h-full object-contain" />
                         )
                    ) : (
                        <img 
                            src={imageUrl} 
                            alt={`Visual untuk adegan ${scene.scene_number}`} 
                            className="w-full h-full object-cover cursor-pointer" 
                            onClick={onPreviewImage}
                        />
                    )}
                    
                    {isGeneratingVideo && (
                        <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center text-center z-10">
                            <Loader message="Merender video..." />
                            <p className="text-xs mt-2 text-gray-400">Bisa memakan beberapa menit...</p>
                        </div>
                    )}
                    
                    {!isGeneratingVideo && !videoUrl && (
                        <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                             <button onClick={handleDownload} className="p-2 bg-black/50 hover:bg-black/70 text-white rounded-full backdrop-blur-md transition-colors shadow-md" title="Unduh Gambar">
                                <DownloadIcon />
                             </button>
                             <button onClick={onRegenerateVisual} className="p-2 bg-black/50 hover:bg-black/70 text-white rounded-full backdrop-blur-md transition-colors shadow-md" title="Buat Ulang Visual">
                                <RegenerateIcon />
                             </button>
                        </div>
                    )}
                    
                    {!isGeneratingVideo && videoUrl && videoUrl !== 'error' && (
                         <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-20">
                             <button onClick={handleDownload} className="p-2 bg-black/50 hover:bg-black/70 text-white rounded-full backdrop-blur-md transition-colors shadow-md" title="Unduh Video">
                                <DownloadIcon />
                             </button>
                        </div>
                    )}
                </div>
            );
        }
        // Option to visualize per scene if not yet generated
        return (
            <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 bg-gray-50 border-b border-gray-100 p-4 text-center">
                <FilmIcon />
                <p className="text-xs mt-2 mb-3">Visual belum dibuat</p>
                <button 
                    onClick={onRegenerateVisual}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-100 text-orange-700 text-xs font-bold rounded-lg hover:bg-orange-200 transition-colors"
                >
                    <SparklesIcon /> Visualisasikan
                </button>
            </div>
        );
    };

    return (
        <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300 flex flex-col overflow-hidden"
        >
            <div className="w-full aspect-[9/16] bg-gray-100 relative">
                {renderMediaArea()}
            </div>
            <div className="p-4 flex flex-col gap-3 flex-grow bg-white">
                <div className="flex justify-between items-start gap-2">
                    <h4 className="font-bold text-base text-gray-900 leading-tight">Adegan {scene.scene_number}</h4>
                    <span className={`flex-shrink-0 flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wide border ${scene.scene_type === 'product_shot' ? 'bg-orange-50 text-orange-700 border-orange-200' : 'bg-gray-100 text-gray-700 border-gray-200'}`}>
                        <ShotTypeIcon type={scene.scene_type} />
                        {scene.scene_type === 'product_shot' ? 'Produk' : 'Model'}
                    </span>
                </div>
                
                <div className="flex-grow space-y-2">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-0.5">Visual</p>
                        <p className="text-sm text-gray-800 line-clamp-3 leading-relaxed">{scene.visual_description}</p>
                    </div>
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-0.5">Voiceover</p>
                        <p className="text-sm text-gray-600 italic line-clamp-2">"{scene.voiceover_script}"</p>
                    </div>
                </div>

                {imageUrl && imageUrl !== 'error' && !isVisualizing && !videoUrl && (
                    <button onClick={onGenerateVideo} disabled={isGeneratingVideo} className="mt-2 w-full flex items-center justify-center gap-2 bg-gradient-to-r from-orange-600 to-orange-700 text-white font-bold py-2.5 px-3 rounded-lg transition-all hover:from-orange-500 hover:to-orange-600 shadow-md shadow-orange-200 disabled:from-gray-300 disabled:to-gray-400 disabled:shadow-none disabled:cursor-not-allowed">
                        <VideoIcon />{isGeneratingVideo ? 'Memproses...' : 'Buat Video'}
                    </button>
                )}
            </div>
        </motion.div>
    );
};

// --- State & Reducer ---

interface AffiliatorState {
  productImage: UploadedImage | null;
  modelImages: (UploadedImage | null)[]; // Changed to support multiple models
  creativeDirection: CreativeDirection;
  customTargetAudience: string;
  customVibe: string;
  customOutfit: string;
  duration: number; // in seconds
  voiceoverScriptDraft: string;
  storyboardResult: AdGenResult | null;
  
  isLoading: boolean;
  loadingMessage: string;
  error: string | null;

  // Visuals management
  sceneImageUrls: Record<number, string | null | 'error'>;
  visualizingScenes: Set<number>;
  sceneVideoUrls: Record<number, string | null | 'error'>;
  generatingVideoScenes: Set<number>;
  videoOperations: Record<number, any>;
  
  // Modals
  activeModal: 'info' | 'preview' | null;
  isCustomOutfitModalOpen: boolean;
  isScriptModalOpen: boolean;
  previewImageUrl: string | null;
}

const initialState: AffiliatorState = {
  productImage: null,
  modelImages: [null, null, null], // Initialize with 3 empty slots
  creativeDirection: {
    targetAudience: 'Milenial Aktif',
    vibe: 'Energik & Menyenangkan',
    lighting: 'Mode Cerdas',
    contentType: 'Bercerita',
    outfit: 'Sesuai Asli'
  },
  customTargetAudience: '',
  customVibe: '',
  customOutfit: '',
  duration: 15,
  voiceoverScriptDraft: '',
  storyboardResult: null,
  
  isLoading: false,
  loadingMessage: '',
  error: null,

  sceneImageUrls: {},
  visualizingScenes: new Set(),
  sceneVideoUrls: {},
  generatingVideoScenes: new Set(),
  videoOperations: {},
  
  activeModal: null,
  isCustomOutfitModalOpen: false,
  isScriptModalOpen: false,
  previewImageUrl: null,
};

type Action =
  | { type: 'SET_PRODUCT_IMAGE'; payload: UploadedImage | null }
  | { type: 'SET_MODEL_IMAGE'; payload: { index: number; image: UploadedImage | null } }
  | { type: 'SET_DIRECTION'; payload: { field: keyof CreativeDirection; value: string } }
  | { type: 'SET_CUSTOM_DIRECTION_FIELD'; payload: { field: 'customTargetAudience' | 'customVibe' | 'customOutfit'; value: string } }
  | { type: 'SET_DURATION'; payload: number }
  | { type: 'UPDATE_SCRIPT'; payload: string }
  | { type: 'TOGGLE_SCRIPT_MODAL' }
  | { type: 'TOGGLE_CUSTOM_OUTFIT_MODAL' }
  | { type: 'GENERATE_SCRIPT_START' }
  | { type: 'GENERATE_SCRIPT_SUCCESS'; payload: string }
  | { type: 'GENERATE_SCRIPT_ERROR'; payload: string }
  | { type: 'GENERATE_STORYBOARD_START' }
  | { type: 'GENERATE_STORYBOARD_SUCCESS'; payload: AdGenResult }
  | { type: 'GENERATE_STORYBOARD_ERROR'; payload: string }
  | { type: 'VISUALIZE_SCENE_START'; payload: number }
  | { type: 'VISUALIZE_SCENE_SUCCESS'; payload: { scene_number: number; imageUrl: string } }
  | { type: 'VISUALIZE_SCENE_ERROR'; payload: { scene_number: number } }
  | { type: 'GENERATE_VIDEO_START'; payload: number }
  | { type: 'SET_VIDEO_OPERATION'; payload: { scene_number: number; operation: any } }
  | { type: 'GENERATE_VIDEO_SUCCESS'; payload: { scene_number: number; videoUrl: string } }
  | { type: 'GENERATE_VIDEO_ERROR'; payload: { scene_number: number; error: string } }
  | { type: 'SET_MODAL'; payload: { type: 'info' | 'preview' | null; imageUrl?: string } }
  | { type: 'START_OVER' };

function reducer(state: AffiliatorState, action: Action): AffiliatorState {
  switch (action.type) {
    case 'SET_PRODUCT_IMAGE':
        return { ...initialState, productImage: action.payload, creativeDirection: state.creativeDirection };
    case 'SET_MODEL_IMAGE': {
        const newModels = [...state.modelImages];
        newModels[action.payload.index] = action.payload.image;
        return { ...state, modelImages: newModels };
    }
    case 'SET_DIRECTION': return { ...state, creativeDirection: { ...state.creativeDirection, [action.payload.field]: action.payload.value } };
    case 'SET_CUSTOM_DIRECTION_FIELD': return { ...state, [action.payload.field]: action.payload.value };
    case 'SET_DURATION': return { ...state, duration: action.payload };
    case 'UPDATE_SCRIPT': return { ...state, voiceoverScriptDraft: action.payload };
    case 'TOGGLE_SCRIPT_MODAL': return { ...state, isScriptModalOpen: !state.isScriptModalOpen };
    case 'TOGGLE_CUSTOM_OUTFIT_MODAL': return { ...state, isCustomOutfitModalOpen: !state.isCustomOutfitModalOpen };
    
    case 'GENERATE_SCRIPT_START': 
        return { ...state, isLoading: true, loadingMessage: 'Menulis naskah iklan...', error: null, voiceoverScriptDraft: '' };
    case 'GENERATE_SCRIPT_SUCCESS': 
        return { ...state, isLoading: false, voiceoverScriptDraft: action.payload };
    case 'GENERATE_SCRIPT_ERROR': 
        return { ...state, isLoading: false, error: action.payload };

    case 'GENERATE_STORYBOARD_START': 
        return { ...state, isLoading: true, loadingMessage: 'Merancang storyboard...', error: null, storyboardResult: null, sceneImageUrls: {}, sceneVideoUrls: {} };
    case 'GENERATE_STORYBOARD_SUCCESS': 
        return { ...state, isLoading: false, storyboardResult: action.payload };
    case 'GENERATE_STORYBOARD_ERROR': 
        return { ...state, isLoading: false, error: action.payload };

    case 'VISUALIZE_SCENE_START': {
        const newSet = new Set(state.visualizingScenes);
        newSet.add(action.payload);
        return { ...state, visualizingScenes: newSet };
    }
    case 'VISUALIZE_SCENE_SUCCESS': {
        const newSet = new Set(state.visualizingScenes);
        newSet.delete(action.payload.scene_number);
        return {
            ...state,
            visualizingScenes: newSet,
            sceneImageUrls: { ...state.sceneImageUrls, [action.payload.scene_number]: action.payload.imageUrl },
        };
    }
     case 'VISUALIZE_SCENE_ERROR': {
        const newSet = new Set(state.visualizingScenes);
        newSet.delete(action.payload.scene_number);
        return {
            ...state,
            visualizingScenes: newSet,
            sceneImageUrls: { ...state.sceneImageUrls, [action.payload.scene_number]: 'error' },
        };
    }
    case 'GENERATE_VIDEO_START': {
        const newSet = new Set(state.generatingVideoScenes);
        newSet.add(action.payload);
        return { ...state, generatingVideoScenes: newSet };
    }
    case 'SET_VIDEO_OPERATION':
        return { ...state, videoOperations: { ...state.videoOperations, [action.payload.scene_number]: action.payload.operation } };
    case 'GENERATE_VIDEO_SUCCESS': {
        const newSet = new Set(state.generatingVideoScenes);
        newSet.delete(action.payload.scene_number);
        const newOps = { ...state.videoOperations };
        delete newOps[action.payload.scene_number];
        return {
            ...state,
            generatingVideoScenes: newSet,
            sceneVideoUrls: { ...state.sceneVideoUrls, [action.payload.scene_number]: action.payload.videoUrl },
            videoOperations: newOps,
        };
    }
    case 'GENERATE_VIDEO_ERROR': {
        const newSet = new Set(state.generatingVideoScenes);
        newSet.delete(action.payload.scene_number);
        const newOps = { ...state.videoOperations };
        delete newOps[action.payload.scene_number];
        return {
            ...state,
            generatingVideoScenes: newSet,
            sceneVideoUrls: { ...state.sceneVideoUrls, [action.payload.scene_number]: 'error' },
            videoOperations: newOps,
        };
    }
    case 'SET_MODAL':
        return { ...state, activeModal: action.payload.type, previewImageUrl: action.payload.imageUrl || null };
    case 'START_OVER': 
        return { ...initialState };
    default: return state;
  }
}

// --- Main Component ---

interface AdsStoryboardProProps {
    onNavigateToApp: (appId: string) => void;
}

const AdsStoryboardPro: React.FC<AdsStoryboardProProps> = ({ onNavigateToApp }) => {
    const [state, dispatch] = useReducer(reducer, initialState);
    const { 
        productImage, modelImages, creativeDirection, customTargetAudience, customVibe, customOutfit, duration, 
        voiceoverScriptDraft, storyboardResult, isLoading, error, loadingMessage,
        sceneImageUrls, visualizingScenes, sceneVideoUrls, generatingVideoScenes, videoOperations,
        activeModal, previewImageUrl, isCustomOutfitModalOpen, isScriptModalOpen
    } = state;
    
    const pollingIntervalsRef = useRef<Record<number, number>>({});

    const handleSaveCustomOutfit = useCallback((outfit: string) => {
        dispatch({ type: 'SET_CUSTOM_DIRECTION_FIELD', payload: { field: 'customOutfit', value: outfit } });
        dispatch({ type: 'TOGGLE_CUSTOM_OUTFIT_MODAL' });
    }, []);

    const handleGenerateScript = useCallback(async () => {
        if (!productImage) return;
        dispatch({ type: 'GENERATE_SCRIPT_START' });

        const finalDirection = {
            ...creativeDirection,
            targetAudience: creativeDirection.targetAudience === 'Custom' ? customTargetAudience : creativeDirection.targetAudience,
            vibe: creativeDirection.vibe === 'Custom' ? customVibe : creativeDirection.vibe,
            outfit: creativeDirection.outfit === 'Kustom' ? customOutfit : creativeDirection.outfit,
            duration: duration,
        };

        const idea = `Create a ${finalDirection.vibe} video ad for ${finalDirection.targetAudience}. Style: ${finalDirection.contentType}. Duration: ${finalDirection.duration} seconds.`;

        try {
            // Filter out null images
            const models = modelImages.filter((m): m is UploadedImage => m !== null);
            const script = await generateVoiceoverScript(productImage, finalDirection, idea, models);
            dispatch({ type: 'GENERATE_SCRIPT_SUCCESS', payload: script });
        } catch (err) {
            dispatch({ type: 'GENERATE_SCRIPT_ERROR', payload: err instanceof Error ? err.message : 'Gagal membuat naskah.' });
        }
    }, [productImage, modelImages, creativeDirection, customTargetAudience, customVibe, customOutfit, duration]);

    const handleGenerateStoryboard = useCallback(async () => {
        if (!productImage || !voiceoverScriptDraft) return;
        dispatch({ type: 'GENERATE_STORYBOARD_START' });
        try {
            const models = modelImages.filter((m): m is UploadedImage => m !== null);
            const result = await generateVisualsFromScript(voiceoverScriptDraft, productImage, models);
            dispatch({ type: 'GENERATE_STORYBOARD_SUCCESS', payload: result });
        } catch (err) {
            dispatch({ type: 'GENERATE_STORYBOARD_ERROR', payload: err instanceof Error ? err.message : 'Gagal membuat storyboard.' });
        }
    }, [productImage, modelImages, voiceoverScriptDraft]);

    const handleVisualizeScene = useCallback(async (scene: Scene) => {
        if (!productImage) return;
        dispatch({ type: 'VISUALIZE_SCENE_START', payload: scene.scene_number });
        try {
            // For now, if multiple models, pass all to visualizeScene as references
            const models = modelImages.filter((m): m is UploadedImage => m !== null);
            const response = await visualizeScene(scene.visual_description, productImage, models);
            dispatch({ type: 'VISUALIZE_SCENE_SUCCESS', payload: { scene_number: scene.scene_number, imageUrl: response.imageUrl } });
        } catch (err) {
            dispatch({ type: 'VISUALIZE_SCENE_ERROR', payload: { scene_number: scene.scene_number } });
        }
    }, [productImage, modelImages]);

    const handleVisualizeAll = useCallback(async () => {
        if (!storyboardResult) return;
        storyboardResult.mainStoryboard.scenes.forEach(scene => handleVisualizeScene(scene));
    }, [storyboardResult, handleVisualizeScene]);

    const handleGenerateVideo = useCallback(async (scene: Scene) => {
        const imageUrl = sceneImageUrls[scene.scene_number];
        if (!imageUrl || imageUrl === 'error') return;
    
        dispatch({ type: 'GENERATE_VIDEO_START', payload: scene.scene_number });
    
        try {
            const response = await fetch(imageUrl);
            const blob = await response.blob();
            const reader = new FileReader();
            reader.readAsDataURL(blob);
            reader.onloadend = async () => {
                const base64data = reader.result?.toString().split(',')[1];
                if (!base64data) throw new Error("Gagal membaca data gambar.");
    
                const sceneImage: UploadedImage = { base64: base64data, mimeType: blob.type, name: `scene_${scene.scene_number}.png` };
                
                const initialOp = await generateVideo(scene.visual_description, '9:16', sceneImage, false);
                dispatch({ type: 'SET_VIDEO_OPERATION', payload: { scene_number: scene.scene_number, operation: initialOp } });
            };
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Gagal memulai pembuatan video.';
            dispatch({ type: 'GENERATE_VIDEO_ERROR', payload: { scene_number: scene.scene_number, error: message } });
        }
    }, [sceneImageUrls]);

    // Polling effect for video generation
    useEffect(() => {
        Object.entries(videoOperations).forEach(async ([sceneNumStr, op]) => {
            const sceneNum = parseInt(sceneNumStr, 10);
            if (op && !(op as any).done && !pollingIntervalsRef.current[sceneNum]) {
                pollingIntervalsRef.current[sceneNum] = window.setInterval(async () => {
                    try {
                        const updatedOp = await checkVideoStatus(op);
                        if (updatedOp.done) {
                            clearInterval(pollingIntervalsRef.current[sceneNum]);
                            delete pollingIntervalsRef.current[sceneNum];
                            
                            const downloadLink = updatedOp.response?.generatedVideos?.[0]?.video?.uri;
                            if (!downloadLink) throw new Error("Operasi selesai tetapi tidak ada link video.");
                            
                            const videoResponse = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
                            if (!videoResponse.ok) throw new Error(`Gagal mengunduh video: ${videoResponse.statusText}`);
                            
                            const videoBlob = await videoResponse.blob();
                            const blobUrl = URL.createObjectURL(videoBlob);
                            dispatch({ type: 'GENERATE_VIDEO_SUCCESS', payload: { scene_number: sceneNum, videoUrl: blobUrl } });
                        } else {
                            dispatch({ type: 'SET_VIDEO_OPERATION', payload: { scene_number: sceneNum, operation: updatedOp } });
                        }
                    } catch (err) {
                        clearInterval(pollingIntervalsRef.current[sceneNum]);
                        delete pollingIntervalsRef.current[sceneNum];
                        const message = err instanceof Error ? err.message : 'Gagal memeriksa status video.';
                        dispatch({ type: 'GENERATE_VIDEO_ERROR', payload: { scene_number: sceneNum, error: message } });
                    }
                }, 10000);
            }
        });
    
        return () => {
            Object.values(pollingIntervalsRef.current).forEach(clearInterval);
        };
    }, [videoOperations]);

    const handleSendScriptToVoiceover = () => {
        if (voiceoverScriptDraft) {
            sessionStorage.setItem('voiceover-studio-seed-script', voiceoverScriptDraft);
            onNavigateToApp('voiceover');
        }
    };

    const isGenerateScriptDisabled = isLoading || !productImage;

    return (
        <div className="flex flex-col gap-8 font-sans">
            {/* Header / Intro */}
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex justify-between items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <div>
                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-3"><ClapperboardIcon /> Ads Storyboard Pro</h2>
                    <p className="text-sm text-gray-500">Ubah satu produk menjadi video iklan lengkap dalam hitungan menit.</p>
                </div>
                <button onClick={() => dispatch({type: 'SET_MODAL', payload: { type: 'info' }})} className="p-2 text-gray-500 hover:text-orange-600 hover:bg-orange-50 rounded-full transition-colors">
                    <InfoIcon className="w-6 h-6" />
                </button>
            </motion.div>

            {/* Main Config Area */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                {/* Left: Assets & Direction */}
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="lg:col-span-1 bg-white p-6 rounded-2xl border border-gray-200 shadow-xl shadow-orange-100/50 flex flex-col gap-6">
                    <div>
                        <h3 className="font-bold text-gray-900 mb-3">1. Aset Visual</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-gray-500 mb-1 block uppercase tracking-wide">Produk (Wajib)</label>
                                <ImageUploader onImageUpload={(img) => dispatch({ type: 'SET_PRODUCT_IMAGE', payload: img })} image={productImage} enableCropper={true} />
                            </div>
                            <div className="pt-2 border-t border-gray-100">
                                <label className="text-xs font-bold text-gray-500 mb-2 block uppercase tracking-wide">Model Referensi (Maks. 3)</label>
                                <div className="space-y-3">
                                    {modelImages.map((img, idx) => (
                                        <div key={idx}>
                                            <p className="text-[10px] font-bold text-gray-400 mb-1">MODEL #{idx + 1}</p>
                                            <ImageUploader 
                                                onImageUpload={(uploadedImg) => dispatch({ type: 'SET_MODEL_IMAGE', payload: { index: idx, image: uploadedImg }})} 
                                                image={img} 
                                                enableCropper={true} 
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="pt-4 border-t border-gray-100">
                        <h3 className="font-bold text-gray-900 mb-3">2. Arahan Kreatif</h3>
                        <div className="space-y-3">
                            <SelectInput label="Durasi Iklan" value={duration} onChange={(e) => dispatch({type: 'SET_DURATION', payload: Number(e.target.value)})}>
                                <option value={15}>15 Detik</option>
                                <option value={30}>30 Detik</option>
                            </SelectInput>
                            <SelectInput label="Format" value={creativeDirection.contentType} onChange={(e) => dispatch({type: 'SET_DIRECTION', payload: {field: 'contentType', value: e.target.value}})}>
                                <option>Bercerita</option><option>Hard Sell</option><option>Testimonial</option><option>Unboxing</option>
                            </SelectInput>

                            <SelectInput label="Target Audiens" value={creativeDirection.targetAudience} onChange={(e) => dispatch({type: 'SET_DIRECTION', payload: {field: 'targetAudience', value: e.target.value}})}>
                                <option>Gen Z Trendsetter</option><option>Milenial Aktif</option><option>Profesional Muda</option><option>Keluarga Modern</option><option>Custom</option>
                            </SelectInput>
                            {creativeDirection.targetAudience === 'Custom' && (
                                <input type="text" value={customTargetAudience} onChange={(e) => dispatch({type: 'SET_CUSTOM_DIRECTION_FIELD', payload: {field: 'customTargetAudience', value: e.target.value}})} placeholder="Cth: Gamers 18-25th" className="w-full p-2 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition" />
                            )}
                            
                            <SelectInput label="Vibe & Mood" value={creativeDirection.vibe} onChange={(e) => dispatch({type: 'SET_DIRECTION', payload: {field: 'vibe', value: e.target.value}})}>
                                <option>Energik & Ceria</option><option>Elegan & Mewah</option><option>Minimalis & Bersih</option><option>Emosional & Menyentuh</option><option>Custom</option>
                            </SelectInput>
                            {creativeDirection.vibe === 'Custom' && (
                                <input type="text" value={customVibe} onChange={(e) => dispatch({type: 'SET_CUSTOM_DIRECTION_FIELD', payload: {field: 'customVibe', value: e.target.value}})} placeholder="Cth: Retro 90an" className="w-full p-2 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition" />
                            )}

                            <SelectInput label="Gaya Pakaian Model" value={creativeDirection.outfit || 'Sesuai Asli'} onChange={(e) => {
                                if(e.target.value === 'Kustom') dispatch({type: 'TOGGLE_CUSTOM_OUTFIT_MODAL'});
                                dispatch({type: 'SET_DIRECTION', payload: {field: 'outfit', value: e.target.value}});
                            }}>
                                <option>Sesuai Asli</option><option>Kasual Smart</option><option>Formal Bisnis</option><option>Streetwear</option><option>Kustom</option>
                            </SelectInput>
                        </div>
                    </div>

                    <button onClick={handleGenerateScript} disabled={isGenerateScriptDisabled} className="w-full flex items-center justify-center gap-2 bg-orange-600 text-white font-bold py-3 px-4 rounded-lg transition-all hover:bg-orange-500 disabled:bg-gray-300 disabled:cursor-not-allowed shadow-md">
                        {isLoading && loadingMessage.includes('naskah') ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                <span>Memproses...</span>
                            </>
                        ) : (
                            <>
                                <SparklesIcon />
                                <span>Buat Naskah Iklan</span>
                            </>
                        )}
                    </button>
                </motion.div>

                {/* Right: Results Area */}
                <div className="lg:col-span-2 flex flex-col gap-6">
                    <AnimatePresence>
                        {/* Script Section */}
                        {voiceoverScriptDraft && (
                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-lg">
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className="font-bold text-lg text-gray-900 flex items-center gap-2"><ClapperboardIcon /> Naskah Iklan</h3>
                                    <button onClick={() => dispatch({type: 'TOGGLE_SCRIPT_MODAL'})} className="text-orange-600 text-sm font-semibold hover:underline">
                                        Edit Naskah
                                    </button>
                                </div>
                                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 text-gray-700 text-sm leading-relaxed whitespace-pre-wrap font-medium">
                                    {voiceoverScriptDraft}
                                </div>
                                <div className="mt-4 flex flex-wrap gap-3">
                                    <button onClick={handleGenerateStoryboard} disabled={isLoading} className="flex-grow flex items-center justify-center gap-2 py-2.5 px-4 bg-orange-600 text-white font-bold rounded-lg hover:bg-orange-500 transition-colors shadow-md disabled:bg-gray-300">
                                        {isLoading && loadingMessage === 'Merancang storyboard...' ? (
                                            <>
                                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                <span>Memproses...</span>
                                            </>
                                        ) : (
                                            'Buat Storyboard Visual'
                                        )}
                                    </button>
                                    <button onClick={handleSendScriptToVoiceover} className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-orange-50 transition-colors">
                                        <VoiceoverIcon /> Ke Studio Suara
                                    </button>
                                </div>
                            </motion.div>
                        )}

                        {/* Storyboard Scenes Section */}
                        {storyboardResult && !isLoading && (
                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                                <div className="flex justify-between items-center">
                                    <h3 className="text-xl font-bold text-gray-900">Visual Storyboard</h3>
                                    <div className="flex gap-2">
                                        <button 
                                            onClick={handleVisualizeAll} 
                                            disabled={state.visualizingScenes.size > 0} 
                                            className="text-sm font-bold text-orange-600 hover:text-orange-500 bg-orange-50 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                                        >
                                            Visualisasikan Semua ({storyboardResult.mainStoryboard.scenes.length})
                                        </button>
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                                    {storyboardResult.mainStoryboard.scenes.map((scene) => (
                                        <SceneCard 
                                            key={scene.scene_number}
                                            scene={scene}
                                            imageUrl={sceneImageUrls[scene.scene_number]}
                                            videoUrl={sceneVideoUrls[scene.scene_number]}
                                            isVisualizing={visualizingScenes.has(scene.scene_number)}
                                            isGeneratingVideo={generatingVideoScenes.has(scene.scene_number)}
                                            onGenerateVideo={() => handleGenerateVideo(scene)}
                                            onRegenerateVisual={() => handleVisualizeScene(scene)}
                                            onPreviewImage={() => {
                                                const url = sceneImageUrls[scene.scene_number];
                                                if(typeof url === 'string') dispatch({ type: 'SET_MODAL', payload: { type: 'preview', imageUrl: url } });
                                            }}
                                        />
                                    ))}
                                </div>
                                
                                <button onClick={() => dispatch({ type: 'START_OVER' })} className="w-full bg-gray-100 text-gray-600 font-bold py-3 rounded-lg hover:bg-gray-200 transition-colors">
                                    Mulai Proyek Baru
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                    
                    {error && <div className="p-4 bg-red-50 text-red-600 rounded-lg border border-red-200 text-center">{error}</div>}
                    {!voiceoverScriptDraft && !isLoading && (
                        <div className="flex-grow flex items-center justify-center text-gray-400 border-2 border-dashed border-gray-200 rounded-2xl p-10">
                            <div className="text-center">
                                <SparklesIcon />
                                <p className="mt-2">Mulai dengan membuat naskah di panel kiri.</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Modals */}
            <AnimatePresence>
                {activeModal === 'info' && (
                    <AdsStoryboardProInfoModal isOpen={activeModal === 'info'} onClose={() => dispatch({type: 'SET_MODAL', payload: { type: null }})} />
                )}
                {activeModal === 'preview' && previewImageUrl && (
                    <ScenePreviewModal imageUrl={previewImageUrl} onClose={() => dispatch({type: 'SET_MODAL', payload: { type: null }})} />
                )}
                {isCustomOutfitModalOpen && (
                    <CustomOutfitModal
                        isOpen={isCustomOutfitModalOpen}
                        onClose={() => dispatch({type: 'TOGGLE_CUSTOM_OUTFIT_MODAL'})}
                        onSave={handleSaveCustomOutfit}
                        initialValue={customOutfit}
                    />
                )}
                {isScriptModalOpen && (
                    <div className="fixed inset-0 bg-black/70 z-50 flex justify-center items-center p-4 backdrop-blur-sm">
                        <div className="bg-white rounded-2xl p-6 w-full max-w-3xl border border-gray-200 shadow-2xl shadow-orange-100/50 flex flex-col max-h-[90vh]">
                            <div className="flex justify-between items-center mb-4 border-b border-gray-100 pb-4 flex-shrink-0">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-orange-100 rounded-lg text-orange-600 border border-orange-200">
                                        <VoiceoverIcon />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold text-gray-900">Edit Naskah Voiceover</h3>
                                        <p className="text-xs text-gray-500">Sempurnakan narasi sebelum produksi visual.</p>
                                    </div>
                                </div>
                                <button onClick={() => dispatch({type: 'TOGGLE_SCRIPT_MODAL'})} className="p-2 rounded-full hover:bg-gray-100 text-gray-500 transition-colors">
                                    <CloseIcon />
                                </button>
                            </div>
                            
                            <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 mb-4 flex gap-3 items-start flex-shrink-0">
                                <div className="mt-0.5 text-orange-600 flex-shrink-0"><InfoIcon className="w-5 h-5" /></div>
                                <p className="text-sm text-orange-800 leading-relaxed">
                                    <strong>Tips Profesional:</strong> Pastikan setiap baris naskah menggambarkan adegan dengan jelas. AI akan menggunakan teks ini sebagai panduan utama untuk membuat storyboard dan video.
                                </p>
                            </div>

                            <div className="flex-grow min-h-0 relative">
                                <textarea
                                    value={voiceoverScriptDraft}
                                    onChange={(e) => dispatch({type: 'UPDATE_SCRIPT', payload: e.target.value})}
                                    className="w-full h-full border border-gray-300 rounded-xl p-5 text-base text-gray-800 bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition leading-relaxed font-sans resize-none shadow-inner"
                                    spellCheck="false"
                                    placeholder="Mulai tulis atau edit naskah iklan Anda di sini..."
                                />
                            </div>

                            <div className="flex justify-end gap-3 mt-6 flex-shrink-0">
                                <button onClick={() => dispatch({type: 'TOGGLE_SCRIPT_MODAL'})} className="px-6 py-2.5 bg-white border border-gray-300 text-gray-700 font-bold rounded-xl hover:bg-gray-50 hover:text-gray-900 transition shadow-sm">
                                    Batal
                                </button>
                                <button onClick={() => dispatch({type: 'TOGGLE_SCRIPT_MODAL'})} className="px-6 py-2.5 bg-orange-600 text-white font-bold rounded-xl hover:bg-orange-500 shadow-lg shadow-orange-200 transition transform hover:-translate-y-0.5 flex items-center gap-2">
                                    <SparklesIcon /> Simpan Perubahan
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default AdsStoryboardPro;
