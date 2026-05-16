
import React, { useReducer, useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { generateVoiceSample, generateVoiceover, refineScriptWithEmotions } from '../services/geminiService';
import Loader from './Loader';
import { SparklesIcon } from './icons/SparklesIcon';

// Audio Helpers
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

function createWavBlob(samples: Uint8Array, channels: number, sampleRate: number, bitDepth: number): Blob {
    const bufferLength = samples.length;
    const arrayBuffer = new ArrayBuffer(44 + bufferLength);
    const view = new DataView(arrayBuffer);

    const writeString = (view: DataView, offset: number, string: string) => {
        for (let i = 0; i < string.length; i++) {
            view.setUint8(offset + i, string.charCodeAt(i));
        }
    };

    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + bufferLength, true);
    writeString(view, 8, 'WAVE');
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
    view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
    view.setUint16(22, channels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * channels * (bitDepth / 8), true); // ByteRate
    view.setUint16(32, channels * (bitDepth / 8), true); // BlockAlign
    view.setUint16(34, bitDepth, true);
    writeString(view, 36, 'data');
    view.setUint32(40, bufferLength, true);

    // Write PCM samples
    const byteView = new Uint8Array(arrayBuffer);
    byteView.set(samples, 44);

    return new Blob([arrayBuffer], { type: 'audio/wav' });
}

// Types & Constants
interface Actor { id: string; name: string; voice: string; }
interface CreativeContext { emotion: string; speed: string; style: string; }

// Define unique personas mapped to API voices
const VOICE_PERSONAS = [
    { id: 'rissa', label: 'Rissa (Natural)', apiVoice: 'Kore', group: 'Suara Wanita' },
    { id: 'rina', label: 'Rina (Lembut)', apiVoice: 'Aoede', group: 'Suara Wanita' },
    { id: 'dewi', label: 'Dewi (Jelas)', apiVoice: 'Kore', group: 'Suara Wanita' },
    { id: 'budi', label: 'Budi (Berat)', apiVoice: 'Fenrir', group: 'Suara Pria' },
    { id: 'eko', label: 'Eko (Dalam)', apiVoice: 'Charon', group: 'Suara Pria' },
    { id: 'agus', label: 'Agus (Santai)', apiVoice: 'Puck', group: 'Suara Pria' },
    { id: 'hendra', label: 'Hendra (Wibawa)', apiVoice: 'Charon', group: 'Suara Berkarakter' },
    { id: 'maya', label: 'Maya (Ceria)', apiVoice: 'Aoede', group: 'Suara Berkarakter' },
];

const GROUPED_VOICES = VOICE_PERSONAS.reduce((acc, voice) => {
    if (!acc[voice.group]) acc[voice.group] = [];
    acc[voice.group].push(voice);
    return acc;
}, {} as Record<string, typeof VOICE_PERSONAS>);

const CREATIVE_CONTEXT_OPTIONS = {
    emotion: ['Netral', 'Antusias', 'Sedih', 'Marah', 'Tenang', 'Bisikan'],
    speed: ['Normal', 'Cepat', 'Lambat'],
    style: ['Narasi', 'Iklan', 'Berita', 'Dongeng', 'Percakapan'],
};

// Icons
const PlayIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>;
const MiniSpinner = () => <div className="w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full animate-spin ml-2"></div>;

// State & Reducer
interface VoiceoverState {
  currentStep: number;
  script: string;
  actors: Actor[];
  quality: 'standard' | 'pro';
  creativeContext: CreativeContext;
  audioUrl: string | null;
  isLoading: boolean;
  error: string | null;
  isRefining: boolean;
  refinedScript: string | null;
  finalScript: string;
}

const initialState: VoiceoverState = {
  currentStep: 1,
  script: '',
  actors: [],
  quality: 'standard',
  creativeContext: { emotion: 'Netral', speed: 'Normal', style: 'Narasi' },
  audioUrl: null,
  isLoading: false,
  error: null,
  isRefining: false,
  refinedScript: null,
  finalScript: '',
};

type VoiceoverAction =
  | { type: 'SET_STEP'; payload: number }
  | { type: 'SET_FIELD'; payload: { field: keyof VoiceoverState; value: any } }
  | { type: 'SET_ACTORS'; payload: Actor[] }
  | { type: 'UPDATE_ACTOR_VOICE'; payload: { index: number; voice: string } }
  | { type: 'REFINE_START' }
  | { type: 'REFINE_SUCCESS'; payload: string }
  | { type: 'REFINE_ERROR'; payload: string }
  | { type: 'GENERATE_START' }
  | { type: 'GENERATE_SUCCESS'; payload: string }
  | { type: 'GENERATE_ERROR'; payload: string }
  | { type: 'CHOOSE_SCRIPT'; payload: 'original' | 'refined' }
  | { type: 'START_OVER' };

function voiceoverReducer(state: VoiceoverState, action: VoiceoverAction): VoiceoverState {
  switch (action.type) {
    case 'SET_STEP': return { ...state, currentStep: action.payload };
    case 'SET_FIELD': return { ...state, [action.payload.field]: action.payload.value };
    case 'SET_ACTORS': return { ...state, actors: action.payload };
    case 'UPDATE_ACTOR_VOICE': {
        const newActors = [...state.actors];
        newActors[action.payload.index].voice = action.payload.voice;
        return { ...state, actors: newActors };
    }
    case 'REFINE_START': return { ...state, isRefining: true };
    case 'REFINE_SUCCESS': return { ...state, isRefining: false, refinedScript: action.payload };
    case 'REFINE_ERROR': return { ...state, isRefining: false, error: action.payload }; // Non-blocking
    case 'CHOOSE_SCRIPT':
        return { 
            ...state, 
            finalScript: action.payload === 'original' ? state.script : (state.refinedScript || state.script),
            currentStep: 4 // Move to next step
        };
    case 'GENERATE_START': return { ...state, isLoading: true, error: null, audioUrl: null };
    case 'GENERATE_SUCCESS': return { ...state, isLoading: false, audioUrl: action.payload };
    case 'GENERATE_ERROR': return { ...state, isLoading: false, error: action.payload };
    case 'START_OVER': return initialState;
    default: return state;
  }
}

const AIVoiceoverStudio: React.FC = () => {
  const [state, dispatch] = useReducer(voiceoverReducer, initialState);
  const { currentStep, script, actors, quality, isLoading, error, audioUrl, creativeContext, isRefining, refinedScript, finalScript } = state;
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [auditioningActorId, setAuditioningActorId] = useState<string | null>(null);
  const refinedScriptTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
        const seededScript = sessionStorage.getItem('voiceover-studio-seed-script');
        if (seededScript) {
            dispatch({ type: 'SET_FIELD', payload: { field: 'script', value: seededScript } });
            sessionStorage.removeItem('voiceover-studio-seed-script');
        }
    } catch (e) { console.error("Gagal memuat naskah yang di-seed:", e); }
  }, []);

  useEffect(() => {
    if (!audioContext) {
        setAudioContext(new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 }));
    }
    return () => { audioContext?.close(); };
  }, [audioContext]);
  
  const handleNextStep = () => {
    if (currentStep === 1) { // After script input
      const actorNames = [...new Set(script.match(/(^\w+:)/gm)?.map(s => s.slice(0, -1).trim()) || ['Narator'])];
      const newActors = actorNames.map(name => {
        const existingActor = actors.find(a => a.name === name);
        // Default to 'rissa' (Kore) if not found
        return existingActor || { id: `actor-${name}-${Date.now()}`, name, voice: 'rissa' };
      });
      dispatch({ type: 'SET_ACTORS', payload: newActors });
    }
    if(currentStep === 3 && !refinedScript) { // If user skips refinement
      dispatch({ type: 'CHOOSE_SCRIPT', payload: 'original' });
      return;
    }
    dispatch({ type: 'SET_STEP', payload: currentStep + 1 });
  };
  
  const getApiVoiceFromPersona = (personaId: string) => {
      const persona = VOICE_PERSONAS.find(p => p.id === personaId);
      return persona ? persona.apiVoice : 'Kore';
  };

  const handleAuditionVoice = useCallback(async (actorId: string, personaId: string) => {
    if (!audioContext || auditioningActorId) return;
    setAuditioningActorId(actorId);
    try {
        const apiVoice = getApiVoiceFromPersona(personaId);
        const base64Audio = await generateVoiceSample(apiVoice);
        const audioBytes = decode(base64Audio);
        const audioBuffer = await decodeAudioData(audioBytes, audioContext, 24000, 1);
        const source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContext.destination);
        source.start();
        source.onended = () => { setAuditioningActorId(null); };
    } catch (err) {
        console.error("Gagal memutar sampel suara:", err);
        setAuditioningActorId(null);
    }
  }, [audioContext, auditioningActorId]);
  
  const handleRefineScript = async () => {
    dispatch({ type: 'REFINE_START' });
    try {
        const result = await refineScriptWithEmotions(script, creativeContext);
        dispatch({ type: 'REFINE_SUCCESS', payload: result });
    } catch (e) {
        dispatch({ type: 'REFINE_ERROR', payload: e instanceof Error ? e.message : 'Gagal menyempurnakan naskah' });
    }
  };

  const handleGenerateVoiceover = async () => {
    dispatch({ type: 'GENERATE_START' });
    try {
        // Map persona IDs to API voice names before sending to service
        const mappedActors = actors.map(actor => ({
            ...actor,
            voice: getApiVoiceFromPersona(actor.voice)
        }));
        
        const base64Audio = await generateVoiceover(finalScript, mappedActors, quality);
        const audioBytes = decode(base64Audio);
        const blob = createWavBlob(audioBytes, 1, 24000, 16);
        const url = URL.createObjectURL(blob);
        dispatch({ type: 'GENERATE_SUCCESS', payload: url });
    } catch (e) {
        dispatch({ type: 'GENERATE_ERROR', payload: e instanceof Error ? e.message : 'Gagal membuat audio' });
    }
  };

  const stepReady = [
      true, // Step 1
      script.trim().length > 0, // Step 2
      actors.length > 0, // Step 3
      finalScript.trim().length > 0, // Step 4
  ];
  
  const renderStepContent = () => {
    switch (currentStep) {
      case 1: return (
        <div>
            <div className="flex justify-between items-center mb-2">
                <h3 className="text-xl font-bold text-gray-900">Langkah 1: Naskah</h3>
            </div>
          <textarea
            value={script}
            onChange={(e) => dispatch({ type: 'SET_FIELD', payload: { field: 'script', value: e.target.value } })}
            placeholder="Tulis naskah Anda di sini. Gunakan format 'NamaAktor: Dialog' untuk beberapa pembicara."
            className="w-full h-64 p-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all"
          />
        </div>
      );
      case 2: return (
        <div>
          <h3 className="text-xl font-bold text-gray-900 mb-4">Langkah 2: Casting Aktor Suara</h3>
          <div className="space-y-4">
            {actors.map((actor, index) => (
              <div key={actor.id} className="grid grid-cols-3 gap-4 items-center">
                <input
                  type="text"
                  value={actor.name}
                  readOnly
                  className="p-2 bg-gray-50 border border-gray-300 rounded-lg col-span-1 text-gray-900 focus:outline-none"
                />
                <select
                  value={actor.voice}
                  onChange={(e) => dispatch({ type: 'UPDATE_ACTOR_VOICE', payload: { index, voice: e.target.value } })}
                  className="w-full p-2.5 bg-white border border-gray-300 rounded-lg col-span-1 text-gray-900 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all"
                >
                  {Object.entries(GROUPED_VOICES).map(([groupName, voices]) => (
                    <optgroup label={groupName} key={groupName}>
                      {voices.map((persona) => <option key={persona.id} value={persona.id}>{persona.label}</option>)}
                    </optgroup>
                  ))}
                </select>
                <button
                    onClick={() => handleAuditionVoice(actor.id, actor.voice)}
                    disabled={!!auditioningActorId}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm hover:bg-orange-50 hover:border-orange-300 hover:text-orange-700 disabled:opacity-50 transition-colors"
                >
                    {auditioningActorId === actor.id ? <MiniSpinner/> : <PlayIcon />} Audisi
                </button>
              </div>
            ))}
          </div>
        </div>
      );
       case 3: return (
        <div>
            <h3 className="text-xl font-bold text-gray-900 mb-4">Langkah 3: Arahan Sutradara AI</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                {Object.entries(CREATIVE_CONTEXT_OPTIONS).map(([key, options]) => (
                    <div key={key}>
                        <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">{key.replace(/([A-Z])/g, ' $1')}</label>
                        <select
                            value={creativeContext[key as keyof CreativeContext]}
                            onChange={(e) => dispatch({ type: 'SET_FIELD', payload: { field: 'creativeContext', value: { ...creativeContext, [key]: e.target.value } } })}
                            className="w-full p-2.5 bg-white border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all"
                        >
                            {options.map(opt => <option key={opt}>{opt}</option>)}
                        </select>
                    </div>
                ))}
            </div>
            {!refinedScript && (
                <button onClick={handleRefineScript} disabled={isRefining} className="w-full flex items-center justify-center gap-2 bg-orange-600 text-white font-bold py-2.5 px-4 rounded-lg hover:bg-orange-500 disabled:opacity-50 transition-colors">
                    <SparklesIcon /> {isRefining ? 'Menyempurnakan...' : 'Sempurnakan Naskah dengan AI'}
                </button>
            )}
            
            <AnimatePresence>
                {refinedScript && (
                    <motion.div initial={{opacity: 0, y: 10}} animate={{opacity: 1, y: 0}} className="mt-4">
                        <h4 className="font-bold text-gray-900 mb-2">Perbandingan Naskah</h4>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <h5 className="text-sm font-semibold text-gray-500 mb-1">Versi Asli</h5>
                                <textarea readOnly value={script} className="w-full h-48 p-2 text-xs bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none" />
                            </div>
                            <div>
                                 <h5 className="text-sm font-semibold text-orange-600 mb-1">Versi AI</h5>
                                <textarea ref={refinedScriptTextareaRef} defaultValue={refinedScript} className="w-full h-48 p-2 text-xs bg-orange-50 border border-orange-200 rounded-lg text-gray-800 focus:ring-1 focus:ring-orange-500 focus:border-orange-500 outline-none" />
                            </div>
                        </div>
                         <div className="flex justify-center gap-4 mt-4">
                            <button onClick={() => dispatch({type: 'CHOOSE_SCRIPT', payload: 'original'})} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg font-semibold hover:bg-gray-300 transition">Gunakan Versi Asli</button>
                            <button onClick={() => {
                                const finalRefinedScript = refinedScriptTextareaRef.current?.value || refinedScript;
                                dispatch({ type: 'SET_FIELD', payload: { field: 'refinedScript', value: finalRefinedScript } });
                                dispatch({ type: 'CHOOSE_SCRIPT', payload: 'refined' });
                            }} className="px-4 py-2 bg-orange-600 text-white rounded-lg font-bold hover:bg-orange-500 transition">Gunakan Versi AI</button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
      );
      case 4: return (
        <div>
            <h3 className="text-xl font-bold text-gray-900 mb-4">Langkah 4: Produksi Final</h3>
            <div className="space-y-4">
                <textarea readOnly value={finalScript} className="w-full h-48 p-3 text-sm bg-white border border-gray-300 rounded-lg text-gray-900 focus:outline-none" />
                <div className="flex items-center gap-4">
                    <label className="text-sm font-medium text-gray-700">Kualitas:</label>
                    <div className="flex gap-2">
                        <button onClick={() => dispatch({type: 'SET_FIELD', payload: {field: 'quality', value: 'standard'}})} className={`px-3 py-1 text-sm rounded-full transition-colors ${quality === 'standard' ? 'bg-orange-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}>Standar</button>
                        <button onClick={() => dispatch({type: 'SET_FIELD', payload: {field: 'quality', value: 'pro'}})} className={`px-3 py-1 text-sm rounded-full transition-colors ${quality === 'pro' ? 'bg-orange-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}>Pro</button>
                    </div>
                </div>
                <button onClick={handleGenerateVoiceover} disabled={isLoading} className="w-full flex items-center justify-center gap-2 bg-orange-600 text-white font-bold py-2.5 px-4 rounded-lg hover:bg-orange-500 disabled:opacity-50 transition-colors">
                    {isLoading ? 'Membuat...' : 'Buat Voiceover'}
                </button>
                {isLoading && <Loader message="AI sedang merekam suara..." />}
                {audioUrl && (
                    <motion.div initial={{opacity: 0}} animate={{opacity: 1}}>
                        <audio controls src={audioUrl} className="w-full mt-4" />
                        <a href={audioUrl} download="ai_voiceover.wav" className="mt-2 text-orange-600 hover:underline text-sm block text-center font-medium">Unduh File WAV</a>
                    </motion.div>
                )}
            </div>
        </div>
      );
      default: return null;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Studio Voiceover AI</h1>
            <p className="text-gray-500 mb-8">Ubah naskah Anda menjadi rekaman suara profesional dengan beberapa langkah mudah.</p>
        </div>

        <div className="flex justify-between items-center mb-8">
            {[1, 2, 3, 4].map(step => (
                <React.Fragment key={step}>
                    <div className={`flex items-center gap-2 ${currentStep >= step ? 'text-orange-600' : 'text-gray-400'}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 font-bold transition-colors ${currentStep >= step ? 'bg-orange-600 border-orange-600 text-white' : 'border-gray-300 bg-white'}`}>
                            {step}
                        </div>
                        <span className="hidden sm:inline font-medium">{['Naskah', 'Aktor', 'Arahan', 'Produksi'][step - 1]}</span>
                    </div>
                    {step < 4 && <div className={`flex-grow h-0.5 mx-4 ${currentStep > step ? 'bg-orange-500' : 'bg-gray-300'}`}></div>}
                </React.Fragment>
            ))}
        </div>

      <div className="bg-white p-6 rounded-2xl border border-orange-200 shadow-xl shadow-orange-100/50">
        <AnimatePresence mode="wait">
            <motion.div key={currentStep} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                {renderStepContent()}
            </motion.div>
        </AnimatePresence>
        
        {error && <p className="text-red-500 mt-4 text-center font-medium">{error}</p>}

        <div className="flex justify-between mt-8 pt-4 border-t border-orange-100">
          <button onClick={() => dispatch({ type: 'SET_STEP', payload: currentStep - 1 })} disabled={currentStep === 1} className="px-6 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg font-bold hover:bg-gray-50 disabled:opacity-50 transition-colors">Kembali</button>
          {currentStep < 3 && <button onClick={handleNextStep} disabled={!stepReady[currentStep]} className="px-6 py-2 bg-orange-600 text-white rounded-lg font-bold hover:bg-orange-500 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors">Lanjut</button>}
        </div>
      </div>
       <button onClick={() => dispatch({ type: 'START_OVER' })} className="w-full mt-6 bg-gray-100 text-gray-600 font-bold py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors">Mulai Lagi dari Awal</button>
    </div>
  );
};

export default AIVoiceoverStudio;
