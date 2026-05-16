
import React, { useState, useEffect, useReducer } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UploadedImage, CreativeConcept, PosterConfig } from '../types';
import { generatePosterIdeas, generatePoster, identifyProduct } from '../services/geminiService';
import ImageUploader from './ImageUploader';
import Loader from './Loader';
import { SparklesIcon } from './icons/SparklesIcon';
import { DownloadIcon } from './icons/DownloadIcon';
import { CloseIcon } from './icons/CloseIcon';
import { InfoIcon } from './icons/InfoIcon';
import PosterPreviewModal from './PosterPreviewModal';
import PosterEditorModal from './PosterEditorModal';
import DesignOptionsModal from './DesignOptionsModal';
import UploadTipsModal from './UploadTipsModal';

const DESIGN_OPTIONS = {
    themes: ['Minimalis', 'Vintage/Retro', 'Modern Bold', 'Elegan Mewah', 'Ceria & Playful', 'Futuristik', 'Natural/Organik'],
    colorPalettes: ['Warna Brand (Ambil dari Gambar)', 'Monokromatik', 'Pastel Lembut', 'Neon Vibrant', 'Earthy Tones', 'Gelap & Misterius'],
    fontStyles: ['Sans-serif Modern', 'Serif Klasik', 'Handwritten/Script', 'Bold Display', 'Futuristik Tech'],
};

interface PosterResult {
    imageUrl: string;
    config: PosterConfig;
}

interface PosterCreatorState {
    sourceImage: UploadedImage | null;
    productName: string;
    isIdentifyingProduct: boolean;
    numberOfPosters: number;
    activeTab: 'manual' | 'auto';
    
    // Manual Config
    theme: string;
    colorPalette: string;
    fontStyle: string;
    headline: string;
    bodyText: string;
    cta: string;
    noText: boolean; // Add noText state
    isAutoConfiguring: boolean;
    isGeneratingCopy: boolean;

    // Auto Config
    isGeneratingIdeas: boolean;
    creativeIdeas: CreativeConcept[] | null;

    // Output
    isGeneratingPoster: boolean;
    posterResults: PosterResult[];
    posterError: string | null;
    regeneratingIndex: number | null;
    
    // Editor
    previewIndex: number | null;
    editorState: { isOpen: boolean; imageUrl: string | null; config: PosterConfig | null; index: number | null };
}

const initialState: PosterCreatorState = {
    sourceImage: null,
    productName: '',
    isIdentifyingProduct: false,
    numberOfPosters: 1,
    activeTab: 'manual',
    theme: 'Modern Bold',
    colorPalette: 'Warna Brand (Ambil dari Gambar)',
    fontStyle: 'Sans-serif Modern',
    headline: '',
    bodyText: '',
    cta: '',
    noText: false, // Initialize noText
    isAutoConfiguring: false,
    isGeneratingCopy: false,
    isGeneratingIdeas: false,
    creativeIdeas: null,
    isGeneratingPoster: false,
    posterResults: [],
    posterError: null,
    regeneratingIndex: null,
    previewIndex: null,
    editorState: { isOpen: false, imageUrl: null, config: null, index: null },
};

type Action = 
    | { type: 'SET_FIELD'; payload: { field: keyof PosterCreatorState; value: any } }
    | { type: 'SET_IMAGE'; payload: UploadedImage | null }
    | { type: 'IDENTIFY_PRODUCT_START' }
    | { type: 'IDENTIFY_PRODUCT_SUCCESS'; payload: string }
    | { type: 'GENERATE_IDEAS_START' }
    | { type: 'GENERATE_IDEAS_SUCCESS'; payload: CreativeConcept[] }
    | { type: 'GENERATE_IDEAS_ERROR' }
    | { type: 'APPLY_CREATIVE_IDEA'; payload: CreativeConcept }
    | { type: 'AUTO_CONFIG_START' }
    | { type: 'AUTO_CONFIG_SUCCESS'; payload: { headline: string; bodyText: string; cta: string } }
    | { type: 'GENERATE_POSTER_START' }
    | { type: 'GENERATE_POSTER_SUCCESS'; payload: PosterResult[] }
    | { type: 'GENERATE_POSTER_ERROR'; payload: string }
    | { type: 'REGENERATE_START'; payload: number }
    | { type: 'REGENERATE_SUCCESS'; payload: { index: number; result: PosterResult } }
    | { type: 'SET_PREVIEW_INDEX'; payload: number | null }
    | { type: 'OPEN_EDITOR'; payload: { index: number; imageUrl: string; config: PosterConfig } }
    | { type: 'CLOSE_EDITOR' }
    | { type: 'TOGGLE_NO_TEXT' } // Add TOGGLE_NO_TEXT action
    | { type: 'START_OVER' };

function posterCreatorReducer(state: PosterCreatorState, action: Action): PosterCreatorState {
    switch (action.type) {
        case 'SET_FIELD': return { ...state, [action.payload.field]: action.payload.value };
        case 'SET_IMAGE': return { ...state, sourceImage: action.payload, posterResults: [], posterError: null };
        case 'IDENTIFY_PRODUCT_START': return { ...state, isIdentifyingProduct: true };
        case 'IDENTIFY_PRODUCT_SUCCESS': return { ...state, isIdentifyingProduct: false, productName: action.payload };
        case 'GENERATE_IDEAS_START': return { ...state, isGeneratingIdeas: true };
        case 'GENERATE_IDEAS_SUCCESS': return { ...state, isGeneratingIdeas: false, creativeIdeas: action.payload };
        case 'GENERATE_IDEAS_ERROR': return { ...state, isGeneratingIdeas: false };
        case 'APPLY_CREATIVE_IDEA': 
            const idea = action.payload;
            return { 
                ...state, 
                activeTab: 'manual',
                theme: idea.theme, colorPalette: idea.colorPalette, fontStyle: idea.fontStyle, 
                headline: idea.headline, bodyText: idea.bodyText, cta: idea.cta 
            };
        case 'AUTO_CONFIG_START': return { ...state, isAutoConfiguring: true };
        case 'AUTO_CONFIG_SUCCESS': return { ...state, isAutoConfiguring: false, headline: action.payload.headline, bodyText: action.payload.bodyText, cta: action.payload.cta };
        case 'GENERATE_POSTER_START': return { ...state, isGeneratingPoster: true, posterError: null };
        case 'GENERATE_POSTER_SUCCESS': return { ...state, isGeneratingPoster: false, posterResults: action.payload };
        case 'GENERATE_POSTER_ERROR': return { ...state, isGeneratingPoster: false, posterError: action.payload };
        case 'REGENERATE_START': return { ...state, regeneratingIndex: action.payload };
        case 'REGENERATE_SUCCESS': {
            const newResults = [...state.posterResults];
            newResults[action.payload.index] = action.payload.result;
            return { ...state, posterResults: newResults, regeneratingIndex: null };
        }
        case 'SET_PREVIEW_INDEX': return { ...state, previewIndex: action.payload };
        case 'OPEN_EDITOR': return { ...state, editorState: { isOpen: true, ...action.payload }, previewIndex: null };
        case 'CLOSE_EDITOR': return { ...state, editorState: { isOpen: false, imageUrl: null, config: null, index: null } };
        case 'TOGGLE_NO_TEXT': return { ...state, noText: !state.noText }; // Handle toggle
        case 'START_OVER': return initialState;
        default: return state;
    }
}

const StepHeader: React.FC<{ number: number; title: string }> = ({ number, title }) => (
    <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 rounded-full bg-orange-600 text-white flex items-center justify-center font-bold text-sm">{number}</div>
        <h3 className="font-bold text-lg text-gray-800">{title}</h3>
    </div>
);

const NumberSelector: React.FC<{ value: number; onChange: (val: number) => void }> = ({ value, onChange }) => (
    <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-700">Jumlah Variasi Poster</label>
        <div className="flex bg-gray-200 rounded-lg p-1">
            {[1, 2, 3, 4].map(num => (
                <button
                    key={num}
                    onClick={() => onChange(num)}
                    className={`w-8 h-8 rounded-md text-sm font-bold transition-all ${value === num ? 'bg-white shadow text-orange-600' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    {num}
                </button>
            ))}
        </div>
    </div>
);

const OptionTrigger: React.FC<{ label: string; value: string; onClick: () => void }> = ({ label, value, onClick }) => (
    <div className="cursor-pointer" onClick={onClick}>
        <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        <div className="w-full p-2.5 bg-white border border-gray-300 rounded-lg text-gray-900 flex justify-between items-center hover:border-orange-500 transition-colors">
            <span className="truncate">{value}</span>
            <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
        </div>
    </div>
);

const CreativeIdeaCard: React.FC<{ concept: CreativeConcept; onApply: () => void }> = ({ concept, onApply }) => (
    <motion.div initial={{opacity: 0, y: 10}} animate={{opacity: 1, y: 0}} className="bg-white p-4 rounded-lg border border-gray-200 flex flex-col justify-between transform transition-all hover:-translate-y-1 hover:shadow-lg shadow-sm">
        <div>
            <h4 className="font-bold text-orange-600">{concept.conceptName}</h4>
            <p className="text-xs text-gray-500 mt-1 mb-2">{concept.conceptDescription}</p>
            <p className="text-sm font-semibold text-gray-800">"{concept.headline}"</p>
        </div>
        <button onClick={onApply} className="mt-3 w-full text-sm bg-orange-100 text-orange-700 font-semibold py-1.5 px-3 rounded-md hover:bg-orange-200 transition">
            Gunakan Ide Ini
        </button>
    </motion.div>
);

const PosterResultCard: React.FC<{ imageUrl: string; onPreview: () => void; }> = ({ imageUrl, onPreview }) => {
    return (
        <button onClick={onPreview} className="w-full aspect-[3/4] bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center relative overflow-hidden group focus:outline-none focus:ring-2 focus:ring-orange-500">
            <img src={imageUrl} alt="Generated Poster" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <span className="px-3 py-1.5 text-sm bg-white/90 text-gray-900 font-semibold rounded-md backdrop-blur-sm shadow-sm">Pratinjau</span>
            </div>
        </button>
    );
};

// --- Main Component ---
const PosterCreator: React.FC = () => {
  const [state, dispatch] = useReducer(posterCreatorReducer, initialState);
  const [modalState, setModalState] = useState<{ isOpen: boolean; title: string; options: string[]; currentValue: string; onSelect: (val: string) => void } | null>(null);
  const [isTipsModalOpen, setIsTipsModalOpen] = useState(false);

  useEffect(() => {
      if (state.sourceImage && !state.productName && !state.isIdentifyingProduct) {
          const identify = async () => {
              dispatch({ type: 'IDENTIFY_PRODUCT_START' });
              try {
                  const name = await identifyProduct(state.sourceImage!);
                  dispatch({ type: 'IDENTIFY_PRODUCT_SUCCESS', payload: name });
              } catch (e) {
                  dispatch({ type: 'IDENTIFY_PRODUCT_SUCCESS', payload: 'Produk' });
              }
          };
          identify();
      }
  }, [state.sourceImage, state.productName, state.isIdentifyingProduct]);

  const handleImageUpload = (image: UploadedImage | null) => {
      dispatch({ type: 'SET_IMAGE', payload: image });
  };

  const openOptionsModal = (title: string, options: string[], currentValue: string, field: keyof PosterCreatorState) => {
      setModalState({
          isOpen: true,
          title,
          options,
          currentValue,
          onSelect: (val) => {
              dispatch({ type: 'SET_FIELD', payload: { field, value: val } });
              setModalState(null);
          }
      });
  };

  const handleGenerateIdeas = async () => {
      dispatch({ type: 'GENERATE_IDEAS_START' });
      try {
          const ideas = await generatePosterIdeas(state.productName, DESIGN_OPTIONS.themes, DESIGN_OPTIONS.colorPalettes, DESIGN_OPTIONS.fontStyles);
          dispatch({ type: 'GENERATE_IDEAS_SUCCESS', payload: ideas });
      } catch (e) {
          dispatch({ type: 'GENERATE_IDEAS_ERROR' });
      }
  };
  
  const handleAutoConfig = async () => {
      // Logic for auto config copy only (themes are selected manually or via ideas)
      dispatch({ type: 'AUTO_CONFIG_START' });
      // Mock copy generation or call a specific service if needed
      // Here reusing ideas logic but simplified for fields
      setTimeout(() => {
           dispatch({ type: 'AUTO_CONFIG_SUCCESS', payload: { headline: `Kehebatan ${state.productName}`, bodyText: 'Temukan kualitas terbaik hari ini.', cta: 'Beli Sekarang' } });
      }, 1500);
  };

  const handleGeneratePoster = async () => {
      if (!state.sourceImage) return;
      dispatch({ type: 'GENERATE_POSTER_START' });
      try {
          const config: PosterConfig = {
              product_name: state.productName,
              theme: state.theme,
              color_palette: state.colorPalette,
              font_style: state.fontStyle,
              headline: state.headline,
              body_text: state.bodyText,
              cta: state.cta,
              no_text: state.noText // Pass noText to config
          };
          const promises = Array(state.numberOfPosters).fill(null).map(() => generatePoster(state.sourceImage!, config));
          const results = await Promise.all(promises);
          
          const posterResults: PosterResult[] = results.map(r => ({ imageUrl: r.imageUrl, config }));
          dispatch({ type: 'GENERATE_POSTER_SUCCESS', payload: posterResults });
      } catch (e) {
          dispatch({ type: 'GENERATE_POSTER_ERROR', payload: e instanceof Error ? e.message : 'Gagal membuat poster' });
      }
  };
  
  const handleRegeneratePoster = async (index: number) => {
      if (!state.sourceImage) return;
      dispatch({ type: 'REGENERATE_START', payload: index });
      const config = state.posterResults[index].config;
      try {
          const result = await generatePoster(state.sourceImage, config);
          dispatch({ type: 'REGENERATE_SUCCESS', payload: { index, result: { imageUrl: result.imageUrl, config } } });
      } catch (e) {
          // Silent fail or toast
      }
  };

  const handleOpenEditor = (index: number) => {
      const result = state.posterResults[index];
      dispatch({ type: 'OPEN_EDITOR', payload: { index, imageUrl: result.imageUrl, config: result.config } });
  };


  const handleDownloadAll = () => {
    state.posterResults.forEach((result, index) => {
      const link = document.createElement('a');
      link.href = result.imageUrl;
      link.download = `poster-design-${index + 1}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    });
  };

  const isGenerateDisabled = !state.sourceImage || !state.productName;
  const hasResults = state.posterResults.length > 0;

  const renderResults = () => {
    const count = state.posterResults.length;
    
    if (count === 1) {
      return (
        <div className="w-full max-w-md mx-auto">
          <PosterResultCard
            imageUrl={state.posterResults[0].imageUrl}
            onPreview={() => dispatch({ type: 'SET_PREVIEW_INDEX', payload: 0 })}
          />
        </div>
      );
    }

    let gridClasses = 'grid gap-4 ';
    if (count === 2) {
      gridClasses += 'grid-cols-1 sm:grid-cols-2';
    } else { // 3 or more
      gridClasses += 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
    }

    return (
      <div className={gridClasses}>
        {state.posterResults.map((result, index) => (
          <PosterResultCard
            key={index}
            imageUrl={result.imageUrl}
            onPreview={() => dispatch({ type: 'SET_PREVIEW_INDEX', payload: index })}
          />
        ))}
      </div>
    );
  };


  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Panel */}
        <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-gray-200 shadow-xl shadow-orange-100/50 flex flex-col gap-6 w-full">
          {/* ... Step 1 and 2 unchanged */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
                <StepHeader number={1} title="Sumber Gambar" />
                <button onClick={() => setIsTipsModalOpen(true)} className="flex items-center gap-1.5 text-sm text-orange-600 hover:text-orange-700 font-semibold transition-colors">
                    <InfoIcon className="w-4 h-4" />
                    Tips Upload
                </button>
            </div>
            <ImageUploader onImageUpload={handleImageUpload} image={state.sourceImage} enableCropper={true} />
          </div>

          <div className="space-y-2">
            <StepHeader number={2} title="Nama Produk" />
            <div className="relative">
                <input 
                    type="text" 
                    value={state.productName} 
                    onChange={e => dispatch({ type: 'SET_FIELD', payload: { field: 'productName', value: e.target.value } })}
                    placeholder={state.isIdentifyingProduct ? "AI sedang mengidentifikasi..." : "Contoh: Sepatu Lari Pro"}
                    className="w-full p-2 bg-white border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all" 
                    disabled={state.isIdentifyingProduct} 
                />
                {state.isIdentifyingProduct && <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-dashed rounded-full animate-spin border-t-transparent"></div>}
            </div>
          </div>

          <div className="space-y-4">
            <StepHeader number={3} title="Konfigurasi Desain" />
            <div className="flex bg-gray-100 p-1 rounded-lg border border-gray-200">
              <button onClick={() => dispatch({ type: 'SET_FIELD', payload: { field: 'activeTab', value: 'manual' } })} className={`flex-1 py-1.5 text-sm font-semibold rounded-md transition ${state.activeTab === 'manual' ? 'bg-orange-600 text-white shadow-sm' : 'text-gray-600'}`}>Manual</button>
              <button onClick={() => dispatch({ type: 'SET_FIELD', payload: { field: 'activeTab', value: 'auto' } })} className={`flex-1 py-1.5 text-sm font-semibold rounded-md transition ${state.activeTab === 'auto' ? 'bg-orange-600 text-white shadow-sm' : 'text-gray-600'}`}>Otomatis</button>
            </div>
            
            {state.activeTab === 'manual' ? (
                <div className="space-y-4 p-4 bg-gray-50 rounded-lg border border-gray-100">
                    <NumberSelector value={state.numberOfPosters} onChange={(val) => dispatch({ type: 'SET_FIELD', payload: { field: 'numberOfPosters', value: val }})} />
                     <button
                        onClick={handleAutoConfig}
                        disabled={state.isAutoConfiguring || !state.productName || state.isIdentifyingProduct}
                        className="w-full flex items-center justify-center gap-2 bg-orange-100 text-orange-700 font-semibold py-2.5 px-3 rounded-lg text-sm hover:bg-orange-200 disabled:opacity-50 disabled:bg-gray-100 disabled:text-gray-400 transition-colors"
                    >
                        <SparklesIcon />
                        {state.isAutoConfiguring ? 'Mencari Desain Terbaik...' : 'Isi Otomatis dengan AI'}
                    </button>
                    {/* ... config dropdowns unchanged */}
                    <div className="border-t border-gray-200 pt-4 space-y-4">
                        <OptionTrigger 
                            label="Tema & Gaya Desain" 
                            value={state.theme} 
                            onClick={() => openOptionsModal('Pilih Tema & Gaya Desain', DESIGN_OPTIONS.themes, state.theme, 'theme')}
                        />
                        <OptionTrigger 
                            label="Palet Warna" 
                            value={state.colorPalette} 
                            onClick={() => openOptionsModal('Pilih Palet Warna', DESIGN_OPTIONS.colorPalettes, state.colorPalette, 'colorPalette')}
                        />
                         <OptionTrigger 
                            label="Inspirasi Gaya Font" 
                            value={state.fontStyle} 
                            onClick={() => openOptionsModal('Pilih Inspirasi Gaya Font', DESIGN_OPTIONS.fontStyles, state.fontStyle, 'fontStyle')}
                        />
                    </div>
                    
                    {/* Text Inputs Section with No Text Toggle */}
                    <div className="border-t border-gray-200 pt-4 space-y-4">
                         <div className="flex justify-between items-center">
                             <p className="text-sm font-medium text-gray-800">Teks untuk Poster</p>
                             <div className="flex items-center gap-2 bg-orange-50 px-2 py-1 rounded-md border border-orange-100">
                                <input 
                                    type="checkbox" 
                                    id="no-text-mode" 
                                    checked={state.noText} 
                                    onChange={() => dispatch({ type: 'TOGGLE_NO_TEXT' })}
                                    className="w-4 h-4 text-orange-600 bg-white border-gray-300 rounded focus:ring-orange-500 cursor-pointer"
                                />
                                <label htmlFor="no-text-mode" className="text-xs font-semibold text-orange-700 cursor-pointer select-none">
                                    Tanpa Teks (Hanya Visual)
                                </label>
                            </div>
                         </div>
                         
                         <AnimatePresence>
                            {!state.noText && (
                                <motion.div 
                                    initial={{ opacity: 0, height: 0 }} 
                                    animate={{ opacity: 1, height: 'auto' }} 
                                    exit={{ opacity: 0, height: 0 }}
                                    className="space-y-4 overflow-hidden"
                                >
                                     <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Judul Utama (Headline)</label>
                                        <input 
                                            type="text" 
                                            value={state.headline} 
                                            onChange={e => dispatch({ type: 'SET_FIELD', payload: { field: 'headline', value: e.target.value } })} 
                                            placeholder={state.isGeneratingCopy ? 'Membuat draf headline...' : 'Tulis headline Anda'} 
                                            className="w-full p-2 bg-white border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all" 
                                        />
                                     </div>
                                     <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Teks Isi (Opsional)</label>
                                        <input 
                                            type="text" 
                                            value={state.bodyText} 
                                            onChange={e => dispatch({ type: 'SET_FIELD', payload: { field: 'bodyText', value: e.target.value } })} 
                                            placeholder={state.isGeneratingCopy ? 'Membuat draf teks...' : 'Tulis teks singkat di sini'} 
                                            className="w-full p-2 bg-white border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all" 
                                        />
                                     </div>
                                     <div>
                                         <label className="block text-sm font-medium text-gray-700 mb-1">Ajakan Bertindak (CTA)</label>
                                        <input 
                                            type="text" 
                                            value={state.cta} 
                                            onChange={e => dispatch({ type: 'SET_FIELD', payload: { field: 'cta', value: e.target.value } })} 
                                            placeholder={state.isGeneratingCopy ? 'Membuat draf CTA...' : 'Contoh: Beli Sekarang'} 
                                            className="w-full p-2 bg-white border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all" 
                                        />
                                     </div>
                                </motion.div>
                            )}
                         </AnimatePresence>
                         {state.noText && (
                            <div className="text-xs text-gray-500 italic bg-gray-50 p-2 rounded border border-gray-100">
                                AI akan membuat poster dengan elemen grafis dan estetika sesuai tema, namun tanpa teks sama sekali. Cocok jika Anda ingin menambahkan teks sendiri di aplikasi lain.
                            </div>
                         )}
                    </div>
                </div>
            ) : (
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-100 space-y-4">
                    <button onClick={handleGenerateIdeas} disabled={state.isGeneratingIdeas || !state.productName} className="w-full flex items-center justify-center gap-2 bg-orange-100 text-orange-700 font-semibold py-2.5 px-3 rounded-lg text-sm hover:bg-orange-200 disabled:opacity-50 disabled:bg-gray-100 disabled:text-gray-400">
                        {state.isGeneratingIdeas ? 'Mencari Ide...' : 'Buat Ide Kreatif'}
                    </button>
                    {state.isGeneratingIdeas && <div className="text-center text-sm text-gray-500">AI sedang memikirkan konsep...</div>}
                    {state.creativeIdeas && (
                        <div className="grid grid-cols-2 gap-3">
                            {state.creativeIdeas.map((idea, i) => <CreativeIdeaCard key={i} concept={idea} onApply={() => dispatch({type: 'APPLY_CREATIVE_IDEA', payload: idea})} />)}
                        </div>
                    )}
                </div>
            )}
          </div>
          <button onClick={handleGeneratePoster} disabled={isGenerateDisabled} className="w-full flex items-center justify-center gap-2 bg-orange-600 text-white font-bold py-3 px-4 rounded-lg transition-all hover:bg-orange-500 disabled:bg-gray-300 disabled:cursor-not-allowed disabled:opacity-50">
            <SparklesIcon />{state.isGeneratingPoster ? 'Membuat Poster...' : `Buat ${state.activeTab === 'manual' ? state.numberOfPosters : ''} Poster`}
          </button>
        </div>

        {/* Right Panel */}
        <div className="lg:col-span-2 lg:sticky top-8 flex flex-col gap-6 w-full">
            <div className="flex items-center justify-between">
                <StepHeader number={4} title="Hasil Poster Anda" />
                {hasResults && (
                    <button onClick={handleDownloadAll} className="flex items-center gap-2 text-sm bg-orange-600 text-white font-semibold py-1.5 px-3 rounded-md hover:bg-orange-500 transition">
                        <DownloadIcon /> Unduh Semua
                    </button>
                )}
            </div>
             <div className="w-full">
                {state.isGeneratingPoster && (
                    <div className="w-full aspect-[3/4] bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center relative overflow-hidden">
                        <Loader message="AI sedang mendesain..." />
                    </div>
                )}
                {!state.isGeneratingPoster && state.posterError && (
                    <div className="w-full aspect-[3/4] bg-red-50 rounded-lg border border-red-200 flex items-center justify-center p-4">
                        <div className="text-center text-red-600 text-sm">
                            <p className="font-bold">Gagal Membuat Poster</p>
                            <p>{state.posterError}</p>
                        </div>
                    </div>
                )}
                {!state.isGeneratingPoster && state.posterResults.length > 0 && (
                     renderResults()
                )}
                {!state.isGeneratingPoster && state.posterResults.length === 0 && !state.posterError && (
                    <div className="w-full aspect-[3/4] bg-gray-50 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center p-4 text-center text-gray-500">
                        <div>
                            <h4 className="font-bold text-lg text-gray-700">Hasil Poster Anda</h4>
                            <p className="text-sm">Akan muncul di sini setelah dibuat.</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
      </div>
      {/* ... Modals unchanged */}
      <AnimatePresence>
        {state.previewIndex !== null && state.posterResults.length > 0 && (
            <PosterPreviewModal 
                imageUrls={state.posterResults.map(r => r.imageUrl)}
                currentIndex={state.previewIndex}
                onClose={() => dispatch({type: 'SET_PREVIEW_INDEX', payload: null})}
                onNavigate={(newIndex) => dispatch({type: 'SET_PREVIEW_INDEX', payload: newIndex})}
                onRegenerate={() => handleRegeneratePoster(state.previewIndex!)}
                isRegenerating={state.regeneratingIndex === state.previewIndex}
                onEdit={() => handleOpenEditor(state.previewIndex!)}
            />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {state.editorState.isOpen && (
            <PosterEditorModal
                isOpen={state.editorState.isOpen}
                onClose={() => dispatch({type: 'CLOSE_EDITOR'})}
                imageUrl={state.editorState.imageUrl!}
                initialConfig={state.editorState.config!}
                sourceImage={state.sourceImage}
            />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {modalState?.isOpen && (
            <DesignOptionsModal
              isOpen={modalState.isOpen}
              onClose={() => setModalState(null)}
              title={modalState.title}
              options={modalState.options}
              currentValue={modalState.currentValue}
              onSelect={modalState.onSelect}
            />
        )}
      </AnimatePresence>
       <AnimatePresence>
        {isTipsModalOpen && (
            <UploadTipsModal onClose={() => setIsTipsModalOpen(false)} />
        )}
      </AnimatePresence>
    </>
  );
};

export default PosterCreator;
