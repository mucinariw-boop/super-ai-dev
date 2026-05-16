
import React, { useReducer, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UploadedImage, CopyResult } from '../types';
import { generateGroundedDescriptionFromImage, generateCopywriting, refineCopywriting } from '../services/geminiService';
import ImageUploader from './ImageUploader';
import Loader from './Loader';
import { SparklesIcon } from './icons/SparklesIcon';

// Mockup Icons & Components (Local)
const InstagramIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>;
const FacebookIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>;
const EmailIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>;
const ShoppingBagIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>;

const CopyToClipboardButton: React.FC<{ text: string }> = ({ text }) => {
    const [copied, setCopied] = useState(false);
    const handleCopy = () => {
        navigator.clipboard.writeText(text).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };
    return (
        <button onClick={handleCopy} className="absolute top-2 right-2 p-1.5 rounded-md bg-white/80 hover:bg-white text-gray-600 text-xs font-semibold shadow-sm transition-all border border-gray-200">
            {copied ? 'Tersalin!' : 'Salin'}
        </button>
    );
};

const SelectInput: React.FC<{ label: string; value: string; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void; children: React.ReactNode }> = ({ label, value, onChange, children }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
    <select value={value} onChange={onChange} className="w-full p-2.5 bg-white border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition">
      {children}
    </select>
  </div>
);

const InstagramMockup: React.FC<{ image: UploadedImage; copy: string }> = ({ image, copy }) => (
    <div className="bg-white border border-gray-200 rounded-md max-w-sm mx-auto overflow-hidden text-sm shadow-sm font-sans">
        <div className="p-3 flex items-center gap-2 border-b border-gray-100">
            <div className="w-8 h-8 rounded-full bg-gray-200"></div>
            <span className="font-semibold text-gray-900">nama_brand_anda</span>
        </div>
        <img src={`data:${image.mimeType};base64,${image.base64}`} className="w-full h-auto aspect-square object-cover" alt="Post" />
        <div className="p-3">
            <p className="text-gray-800 whitespace-pre-wrap"><span className="font-semibold mr-1">nama_brand_anda</span>{copy}</p>
        </div>
    </div>
);

const ShopifyMockup: React.FC<{ image: UploadedImage; copy: string }> = ({ image, copy }) => (
    <div className="bg-white border border-gray-200 rounded-md p-4 font-sans text-sm shadow-sm">
        <div className="flex gap-4">
            <div className="w-1/3 bg-gray-100 rounded-md overflow-hidden aspect-square">
                <img src={`data:${image.mimeType};base64,${image.base64}`} className="w-full h-full object-cover" alt="Product" />
            </div>
            <div className="w-2/3">
                <h4 className="font-bold text-lg text-gray-900 mb-2">Nama Produk</h4>
                <p className="text-gray-600 whitespace-pre-wrap">{copy}</p>
            </div>
        </div>
    </div>
);

const FacebookAdMockup: React.FC<{ image: UploadedImage; copy: string }> = ({ image, copy }) => (
    <div className="bg-white border border-gray-200 rounded-md overflow-hidden max-w-sm mx-auto shadow-sm font-sans text-sm">
        <div className="p-3 flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-blue-600"></div>
            <div>
                <p className="font-bold text-gray-900 leading-tight">Nama Brand</p>
                <p className="text-xs text-gray-500">Sponsored</p>
            </div>
        </div>
        <div className="px-3 pb-2 text-gray-800 whitespace-pre-wrap">{copy}</div>
        <img src={`data:${image.mimeType};base64,${image.base64}`} className="w-full h-auto object-cover" alt="Ad" />
        <div className="bg-gray-100 p-3 flex justify-between items-center">
            <div>
                <p className="font-bold text-gray-900 text-xs">JUDUL HEADLINE IKLAN</p>
                <p className="text-xs text-gray-600">Deskripsi singkat link...</p>
            </div>
            <button className="px-3 py-1 bg-gray-300 text-gray-800 font-semibold text-xs rounded">Learn More</button>
        </div>
    </div>
);

const EmailSubjectMockup: React.FC<{ copy: string }> = ({ copy }) => (
    <div className="bg-white border-b border-gray-200 p-3 flex items-center gap-3 hover:bg-gray-50 transition shadow-sm">
        <div className="w-5 h-5 border-2 border-gray-300 rounded-sm"></div>
        <div className="w-5"><span className="text-yellow-400">★</span></div>
        <div className="font-bold text-gray-900 w-32 truncate">Nama Brand</div>
        <div className="text-gray-800 truncate flex-grow font-medium">{copy} <span className="text-gray-500 font-normal">- Preview teks email...</span></div>
        <div className="text-xs text-gray-500">10:30 AM</div>
    </div>
);

// State & Reducer
interface CopywriterState {
  productImage: UploadedImage | null;
  productDescription: string;
  isAutoDescribing: boolean;
  contentType: string;
  tone: string;
  targetAudience: string;
  isLoading: boolean;
  error: string | null;
  result: CopyResult | null;
  refiningState: { index: number; isLoading: boolean } | null;
}

const initialState: CopywriterState = {
  productImage: null,
  productDescription: '',
  isAutoDescribing: false,
  contentType: 'Caption Instagram',
  tone: 'Persuasif & Menjual',
  targetAudience: 'Umum',
  isLoading: false,
  error: null,
  result: null,
  refiningState: null,
};

type Action =
  | { type: 'SET_IMAGE'; payload: UploadedImage | null }
  | { type: 'SET_FIELD'; payload: { field: keyof CopywriterState; value: any } }
  | { type: 'AUTO_DESCRIBE_START' }
  | { type: 'AUTO_DESCRIBE_SUCCESS'; payload: string }
  | { type: 'AUTO_DESCRIBE_ERROR'; payload: string }
  | { type: 'GENERATE_START' }
  | { type: 'GENERATE_SUCCESS'; payload: CopyResult }
  | { type: 'GENERATE_ERROR'; payload: string }
  | { type: 'REFINE_START'; payload: { index: number } }
  | { type: 'REFINE_SUCCESS'; payload: { index: number; newCopy: string } }
  | { type: 'REFINE_ERROR'; payload: string }
  | { type: 'START_OVER' };

function copywriterReducer(state: CopywriterState, action: Action): CopywriterState {
  switch (action.type) {
    case 'SET_IMAGE': return { ...state, productImage: action.payload, result: null, error: null };
    case 'SET_FIELD': return { ...state, [action.payload.field]: action.payload.value };
    case 'AUTO_DESCRIBE_START': return { ...state, isAutoDescribing: true };
    case 'AUTO_DESCRIBE_SUCCESS': return { ...state, isAutoDescribing: false, productDescription: action.payload };
    case 'AUTO_DESCRIBE_ERROR': return { ...state, isAutoDescribing: false, error: action.payload }; // Show error but don't block
    case 'GENERATE_START': return { ...state, isLoading: true, error: null };
    case 'GENERATE_SUCCESS': return { ...state, isLoading: false, result: action.payload };
    case 'GENERATE_ERROR': return { ...state, isLoading: false, error: action.payload };
    case 'REFINE_START': return { ...state, refiningState: { index: action.payload.index, isLoading: true } };
    case 'REFINE_SUCCESS': {
        const newVariations = [...(state.result?.copyVariations || [])];
        newVariations[action.payload.index] = action.payload.newCopy;
        return { 
            ...state, 
            result: state.result ? { ...state.result, copyVariations: newVariations } : null,
            refiningState: null 
        };
    }
    case 'REFINE_ERROR': return { ...state, refiningState: null, error: action.payload }; // Global error for simplicity
    case 'START_OVER': return initialState;
    default: return state;
  }
}

const RefineControls: React.FC<{ onRefine: (instruction: string) => void, isLoading: boolean }> = ({ onRefine, isLoading }) => {
    const [customInstruction, setCustomInstruction] = useState('');
    const actions = ["Buat lebih pendek", "Tambahkan emoji", "Ganti jadi lebih formal", "Buat lebih persuasif"];

    return (
        <motion.div initial={{opacity: 0, height: 0}} animate={{opacity: 1, height: 'auto'}} exit={{opacity: 0, height: 0}} className="overflow-hidden">
            <div className="mt-3 pt-3 border-t border-gray-200 space-y-3">
                <div className="flex flex-wrap gap-2">
                    {actions.map(action => (
                        <button key={action} onClick={() => onRefine(action)} disabled={isLoading} className="px-2 py-1 text-xs bg-gray-100 text-gray-700 border border-gray-300 rounded-md hover:bg-orange-50 hover:text-orange-700 hover:border-orange-300 transition disabled:opacity-50">{action}</button>
                    ))}
                </div>
                <div className="flex gap-2">
                    <input type="text" value={customInstruction} onChange={e => setCustomInstruction(e.target.value)} placeholder="Instruksi kustom..." className="flex-grow p-1.5 bg-white border border-gray-300 rounded-md text-xs text-gray-900 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition" />
                    <button onClick={() => { if(customInstruction.trim()) onRefine(customInstruction); }} disabled={isLoading || !customInstruction.trim()} className="px-3 py-1 text-xs bg-orange-600 text-white rounded-md hover:bg-orange-500 transition disabled:opacity-50">Kirim</button>
                </div>
            </div>
        </motion.div>
    );
};

const AICopywriterPro: React.FC = () => {
  const [state, dispatch] = useReducer(copywriterReducer, initialState);
  const { productImage, productDescription, isAutoDescribing, contentType, tone, targetAudience, isLoading, error, result, refiningState } = state;
  const [activeRefineIndex, setActiveRefineIndex] = useState<number | null>(null);
  
  useEffect(() => {
    if (productImage && !productDescription && !isAutoDescribing && !isLoading) {
        const autoDescribe = async () => {
            dispatch({ type: 'AUTO_DESCRIBE_START' });
            try {
                const description = await generateGroundedDescriptionFromImage(productImage);
                dispatch({ type: 'AUTO_DESCRIBE_SUCCESS', payload: description });
            } catch (err) {
                const message = err instanceof Error ? err.message : 'Gagal membuat deskripsi otomatis.';
                dispatch({ type: 'AUTO_DESCRIBE_ERROR', payload: `Gagal membuat deskripsi. Coba tulis manual. (${message})` });
            }
        };
        autoDescribe();
    }
  }, [productImage, productDescription, isAutoDescribing, isLoading]);

  const handleGenerate = useCallback(async () => {
    if (!productImage) return;
    dispatch({ type: 'GENERATE_START' });
    try {
      const response = await generateCopywriting(productImage, contentType, tone, productDescription, targetAudience);
      dispatch({ type: 'GENERATE_SUCCESS', payload: response });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan tidak diketahui.';
      dispatch({ type: 'GENERATE_ERROR', payload: message });
    }
  }, [productImage, contentType, tone, productDescription, targetAudience]);
  
  const handleRefine = useCallback(async (index: number, instruction: string) => {
    if (!result || !productImage) return;
    const originalCopy = result.copyVariations[index];
    dispatch({ type: 'REFINE_START', payload: { index } });
    try {
        const newCopy = await refineCopywriting(productImage, originalCopy, instruction);
        dispatch({ type: 'REFINE_SUCCESS', payload: { index, newCopy } });
        setActiveRefineIndex(null); 
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Terjadi kesalahan tidak diketahui.';
        dispatch({ type: 'REFINE_ERROR', payload: message });
    }
  }, [result, productImage]);


  const isGenerateDisabled = isLoading || !productImage;

  const renderMockup = (copy: string) => {
      if (!productImage) return null;
      switch (contentType) {
          case 'Caption Instagram': return <InstagramMockup image={productImage} copy={copy} />;
          case 'Deskripsi Produk Shopify': return <ShopifyMockup image={productImage} copy={copy} />;
          case 'Judul Iklan Facebook': return <FacebookAdMockup image={productImage} copy={copy} />;
          case 'Subjek Email': return <EmailSubjectMockup copy={copy} />;
          default: return <p className="text-sm text-gray-700 whitespace-pre-wrap">{copy}</p>;
      }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="lg:col-span-1 bg-white p-6 rounded-2xl border border-gray-200 shadow-xl shadow-orange-100/50 flex flex-col gap-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-1">1. Unggah Foto & Detail Produk</h2>
          <p className="text-sm text-gray-600">Berikan AI konteks visual dan tekstual.</p>
        </div>
        <ImageUploader onImageUpload={(img) => dispatch({ type: 'SET_IMAGE', payload: img })} image={productImage} />
        {productImage && (
            <div className="relative">
                <textarea
                    value={productDescription}
                    onChange={(e) => dispatch({type: 'SET_FIELD', payload: {field: 'productDescription', value: e.target.value}})}
                    placeholder={isAutoDescribing ? "AI sedang menganalisis & mencari informasi produk..." : "Deskripsi produk, fitur utama, bahan..."}
                    className="w-full h-24 p-2 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition disabled:opacity-70"
                    disabled={isAutoDescribing}
                />
                {isAutoDescribing && (
                    <div className="absolute top-3 right-3 w-4 h-4 border-2 border-orange-500 border-t-orange-200 rounded-full animate-spin"></div>
                )}
            </div>
        )}
        
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-1">2. Tentukan Kebutuhan Teks</h2>
          <p className="text-sm text-gray-600">Pilih jenis konten dan gaya yang Anda inginkan.</p>
        </div>
        <div className="space-y-4">
          <SelectInput label="Jenis Konten" value={contentType} onChange={(e) => dispatch({type: 'SET_FIELD', payload: {field: 'contentType', value: e.target.value}})}>
            <option>Caption Instagram</option>
            <option>Deskripsi Produk Shopify</option>
            <option>Judul Iklan Facebook</option>
            <option>Subjek Email</option>
          </SelectInput>
           <SelectInput label="Target Audiens" value={targetAudience} onChange={(e) => dispatch({type: 'SET_FIELD', payload: {field: 'targetAudience', value: e.target.value}})}>
            <option>Umum</option>
            <option>Gen Z</option>
            <option>Milenial</option>
            <option>Profesional Muda</option>
            <option>Ibu Rumah Tangga Modern</option>
            <option>Penggemar Olahraga</option>
          </SelectInput>
          <SelectInput label="Nada Bicara" value={tone} onChange={(e) => dispatch({type: 'SET_FIELD', payload: {field: 'tone', value: e.target.value}})}>
            <option>Profesional</option>
            <option>Ceria & Jenaka</option>
            <option>Persuasif & Menjual</option>
            <option>Informatif & Langsung</option>
            <option>Mewah & Eksklusif</option>
          </SelectInput>
        </div>
        
        <button onClick={handleGenerate} disabled={isGenerateDisabled} className="w-full flex items-center justify-center gap-2 bg-orange-600 text-white font-bold py-3 px-4 rounded-lg transition-all hover:bg-orange-500 disabled:bg-gray-300 disabled:cursor-not-allowed disabled:opacity-50 shadow-lg shadow-orange-200/50">
          <SparklesIcon />{isLoading ? 'Menulis...' : 'Buat Teks Pemasaran'}
        </button>
      </motion.div>

      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-200 shadow-xl shadow-orange-100/50 min-h-[30rem] flex flex-col">
        <AnimatePresence mode="wait">
          {isLoading && <div className="flex-grow flex items-center justify-center"><Loader message="AI sedang merangkai kata..." /></div>}
          {error && !isLoading && (
            <div className="flex-grow flex items-center justify-center text-center text-red-500">
              <div>
                <h3 className="font-bold text-lg">Oops! Terjadi Kesalahan</h3>
                <p className="text-sm mt-2">{error}</p>
                <button onClick={() => dispatch({type: 'GENERATE_ERROR', payload: ''})} className="mt-4 bg-gray-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-500">OK</button>
              </div>
            </div>
          )}
          {result && !isLoading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full space-y-6">
                <div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-4">Hasil Teks Pemasaran</h3>
                    <div className="space-y-6">
                        {result.copyVariations.map((copy, index) => (
                            <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200 shadow-sm">
                                <div className="relative">
                                    {renderMockup(copy)}
                                    <CopyToClipboardButton text={copy} />
                                </div>
                                <div className="mt-4">
                                    <button 
                                        onClick={() => setActiveRefineIndex(activeRefineIndex === index ? null : index)}
                                        className="flex items-center gap-2 text-sm font-semibold text-orange-600 hover:text-orange-500 transition-colors"
                                    >
                                        <SparklesIcon /> {refiningState?.index === index && refiningState.isLoading ? 'Menyempurnakan...' : 'Sempurnakan'}
                                    </button>
                                     <AnimatePresence>
                                        {activeRefineIndex === index && (
                                            <RefineControls 
                                                onRefine={(instruction) => handleRefine(index, instruction)} 
                                                isLoading={!!(refiningState?.index === index && refiningState.isLoading)}
                                            />
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
                <div>
                    <h3 className="font-bold text-lg text-gray-900 mb-2">Saran Hashtag</h3>
                    <div className="flex flex-wrap gap-2">
                        {result.hashtags.map(tag => (
                            <span key={tag} className="px-3 py-1 text-sm bg-orange-50 text-orange-700 border border-orange-200 rounded-full">#{tag}</span>
                        ))}
                    </div>
                </div>
                <button onClick={() => dispatch({type: 'START_OVER'})} className="w-full mt-4 bg-gray-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-500">Mulai Lagi</button>
              </motion.div>
          )}
          {!isLoading && !error && !result && (
            <div className="flex-grow flex items-center justify-center text-center text-gray-500">
              <div>
                <h3 className="font-bold text-lg text-gray-400">Teks Pemasaran Anda</h3>
                <p className="text-sm mt-1 max-w-sm">Hasil copywriting AI akan muncul di sini, ditampilkan dalam pratinjau yang realistis.</p>
              </div>
            </div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default AICopywriterPro;
