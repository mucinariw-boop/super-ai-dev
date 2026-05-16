import React, { useReducer } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UploadedImage } from '../types';
import ImageUploader from './ImageUploader';

// Mockup Components (Local)
const InstagramPostMockup: React.FC<{ productImg?: string; logoImg?: string; headline: string; cta: string }> = ({ productImg, logoImg, headline, cta }) => (
    <div className="w-[320px] bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200 font-sans text-sm">
        <div className="p-3 flex items-center gap-2 border-b border-gray-100">
            <div className="w-8 h-8 rounded-full bg-gray-200 overflow-hidden border border-gray-300">
                {logoImg && <img src={logoImg} alt="logo" className="w-full h-full object-cover" />}
            </div>
            <span className="font-semibold text-gray-900">Brand Anda</span>
        </div>
        <div className="relative aspect-square bg-gray-100">
            {productImg && <img src={productImg} alt="product" className="w-full h-full object-cover" />}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex flex-col justify-end p-4">
                <h3 className="text-white font-bold text-lg leading-tight mb-2 drop-shadow-md">{headline}</h3>
                <button className="bg-orange-600 text-white px-4 py-1.5 rounded-full text-xs font-bold w-fit shadow-md">{cta}</button>
            </div>
        </div>
        <div className="p-3">
            <div className="flex gap-4 mb-2">
                <div className="w-6 h-6 rounded-full border border-black"></div>
                <div className="w-6 h-6 rounded-full border border-black"></div>
                <div className="w-6 h-6 rounded-full border border-black"></div>
            </div>
            <p className="text-gray-800"><span className="font-bold mr-1">Brand Anda</span>Penawaran spesial hari ini! Jangan lewatkan kesempatan ini.</p>
        </div>
    </div>
);

const InstagramStoryMockup: React.FC<{ productImg?: string; logoImg?: string; headline: string; cta: string }> = ({ productImg, logoImg, headline, cta }) => (
    <div className="w-[280px] aspect-[9/16] bg-gray-900 rounded-xl shadow-lg overflow-hidden border border-gray-800 relative font-sans">
        {productImg && <img src={productImg} alt="product" className="absolute inset-0 w-full h-full object-cover opacity-80" />}
        <div className="absolute top-6 left-4 flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-white overflow-hidden border border-gray-300">
                {logoImg && <img src={logoImg} alt="logo" className="w-full h-full object-cover" />}
            </div>
            <span className="font-semibold text-white text-sm shadow-black drop-shadow-md">Brand Anda</span>
        </div>
        <div className="absolute bottom-16 left-0 right-0 p-6 text-center flex flex-col items-center">
            <h3 className="text-white font-black text-2xl mb-4 drop-shadow-lg uppercase leading-none">{headline}</h3>
            <div className="bg-white text-black px-6 py-2 rounded-full font-bold text-sm shadow-xl flex flex-col items-center">
                <span>{cta}</span>
                <svg className="w-4 h-4 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 15l7-7 7 7"></path></svg>
            </div>
        </div>
    </div>
);

// State & Reducer
interface ComposerState {
  productImage: UploadedImage | null;
  logoImage: UploadedImage | null;
  headline: string;
  description: string;
  cta: string;
  showMockups: boolean;
}

const initialState: ComposerState = {
  productImage: null,
  logoImage: null,
  headline: '',
  description: '',
  cta: 'Beli Sekarang',
  showMockups: false,
};

type Action =
  | { type: 'SET_IMAGE'; payload: { field: 'productImage' | 'logoImage'; value: UploadedImage | null } }
  | { type: 'SET_TEXT'; payload: { field: 'headline' | 'description' | 'cta'; value: string } }
  | { type: 'SHOW_MOCKUPS' }
  | { type: 'START_OVER' };

function composerReducer(state: ComposerState, action: Action): ComposerState {
  switch (action.type) {
    case 'SET_IMAGE': return { ...state, [action.payload.field]: action.payload.value, showMockups: false };
    case 'SET_TEXT': return { ...state, [action.payload.field]: action.payload.value };
    case 'SHOW_MOCKUPS': return { ...state, showMockups: true };
    case 'START_OVER': return initialState;
    default: return state;
  }
}

const SocialComposerAI: React.FC = () => {
  const [state, dispatch] = useReducer(composerReducer, initialState);
  const { productImage, logoImage, headline, cta, showMockups } = state;

  const productImageUrl = productImage ? `data:${productImage.mimeType};base64,${productImage.base64}` : undefined;
  const logoImageUrl = logoImage ? `data:${logoImage.mimeType};base64,${logoImage.base64}` : undefined;
  
  const isGenerateDisabled = !productImage || !logoImage || !headline.trim();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="lg:col-span-1 bg-gray-800/50 p-6 rounded-2xl border border-gray-700 shadow-lg flex flex-col gap-6">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">1. Unggah Aset Visual</h2>
          <p className="text-sm text-gray-400">Sediakan gambar produk dan logo brand Anda.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Gambar Produk</label>
                <ImageUploader onImageUpload={(img) => dispatch({type: 'SET_IMAGE', payload: {field: 'productImage', value: img}})} image={productImage} />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Logo Brand</label>
                <ImageUploader onImageUpload={(img) => dispatch({type: 'SET_IMAGE', payload: {field: 'logoImage', value: img}})} image={logoImage} />
            </div>
        </div>
        
        <div>
          <h2 className="text-xl font-bold text-white mb-1">2. Masukkan Teks Iklan</h2>
          <p className="text-sm text-gray-400">Tulis headline dan deskripsi yang menarik.</p>
        </div>
        <div className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Headline</label>
                <input type="text" value={headline} onChange={e => dispatch({type: 'SET_TEXT', payload: {field: 'headline', value: e.target.value}})} placeholder="Contoh: Diskon Terbatas 50%!" className="w-full p-2 bg-gray-700 border border-gray-600 rounded-lg text-white"/>
            </div>
             <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Tombol Call-to-Action (CTA)</label>
                <select value={cta} onChange={e => dispatch({type: 'SET_TEXT', payload: {field: 'cta', value: e.target.value}})} className="w-full p-2.5 bg-gray-700 border border-gray-600 rounded-lg text-white">
                    <option>Beli Sekarang</option>
                    <option>Pelajari Lebih Lanjut</option>
                    <option>Daftar</option>
                    <option>Unduh</option>
                </select>
            </div>
        </div>
        
        <button onClick={() => dispatch({type: 'SHOW_MOCKUPS'})} disabled={isGenerateDisabled} className="w-full flex items-center justify-center gap-2 bg-orange-600 text-white font-bold py-3 px-4 rounded-lg transition-all hover:bg-orange-500 disabled:bg-gray-600 disabled:opacity-50">
            Buat Mockup Iklan
        </button>
      </motion.div>

      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="lg:col-span-2 bg-gray-800/50 p-6 rounded-2xl border border-gray-700 shadow-lg min-h-[30rem] flex flex-col">
        <AnimatePresence mode="wait">
          {!showMockups && (
            <div className="flex-grow flex items-center justify-center text-center text-gray-500">
              <div>
                <h3 className="font-bold text-lg text-gray-400">Pratinjau Mockup Iklan</h3>
                <p className="text-sm mt-1 max-w-sm">Mockup iklan media sosial Anda akan muncul di sini.</p>
              </div>
            </div>
          )}
          {showMockups && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full space-y-6">
                <h3 className="text-2xl font-bold text-white mb-2">Pratinjau Mockup Iklan Anda</h3>
                 <div className="flex flex-wrap items-start justify-center gap-8">
                     <div className="flex-shrink-0">
                         <h4 className="font-semibold text-white text-center mb-2">Instagram Post (1:1)</h4>
                         <InstagramPostMockup productImg={productImageUrl} logoImg={logoImageUrl} headline={headline} cta={cta} />
                     </div>
                     <div className="flex-shrink-0">
                         <h4 className="font-semibold text-white text-center mb-2">Instagram Story (9:16)</h4>
                         <InstagramStoryMockup productImg={productImageUrl} logoImg={logoImageUrl} headline={headline} cta={cta} />
                     </div>
                 </div>
                <button onClick={() => dispatch({type: 'START_OVER'})} className="w-full mt-4 bg-gray-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-gray-500">Mulai Lagi</button>
              </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default SocialComposerAI;