
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CloseIcon } from './icons/CloseIcon';
import { CameraIcon } from './icons/CameraIcon';
import { VideoGeneratorIcon } from './icons/VideoGeneratorIcon';
import { MarketoIcon } from './icons/MarketoIcon';
import { ArrowRightIcon } from './icons/ArrowRightIcon';

interface UserGuideModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const steps = [
    {
        title: "Selamat Datang di AUGMENTA-SUPER AI",
        description: "Pusat kreatif berbasis AI untuk mengubah produk Anda menjadi mesin penjualan. Mulai dari foto, video, hingga naskah iklan dalam hitungan detik.",
        icon: <div className="text-4xl">🚀</div>
    },
    {
        title: "1. Foto Produk Profesional",
        description: "Gunakan 'Spesialis Fotografi' atau 'Model Produk' (Stylo) untuk mengubah foto HP biasa menjadi aset visual kelas studio.",
        icon: <div className="text-orange-600"><CameraIcon /></div>
    },
    {
        title: "2. Video Sinematik",
        description: "Hidupkan gambar Anda! Gunakan 'Generator Video' atau 'Ads Storyboard Pro' untuk membuat konten video yang bergerak dan menarik.",
        icon: <div className="text-orange-600"><VideoGeneratorIcon /></div>
    },
    {
        title: "3. Strategi & Naskah",
        description: "Bingung mulai dari mana? Ngobrol dengan 'Konsultan AI' (Marketo) atau buat naskah penjualan dengan 'Copywriter Pro'.",
        icon: <div className="text-orange-600"><MarketoIcon /></div>
    }
];

const UserGuideModal: React.FC<UserGuideModalProps> = ({ isOpen, onClose }) => {
    const [currentStep, setCurrentStep] = useState(0);
    const [dontShowAgain, setDontShowAgain] = useState(false);

    useEffect(() => {
        if (isOpen) setCurrentStep(0);
    }, [isOpen]);

    const handleNext = () => {
        if (currentStep < steps.length - 1) {
            setCurrentStep(currentStep + 1);
        } else {
            handleClose();
        }
    };

    const handleClose = () => {
        if (dontShowAgain) {
            localStorage.setItem('augmenta_guide_seen', 'true');
        }
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/70 z-[100] flex justify-center items-center p-4 backdrop-blur-sm" onClick={handleClose}>
            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20, filter: "blur(10px)" }}
                animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
                exit={{ 
                    opacity: 0, 
                    scale: 0.98, // Subtle scale down
                    y: 10, 
                    filter: "blur(20px)", // Add blur on exit for "dissolve" effect
                    transition: { duration: 0.6, ease: "easeInOut" } 
                }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col relative"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header Graphic */}
                <div className="bg-gradient-to-r from-orange-500 to-amber-500 h-32 flex items-center justify-center relative overflow-hidden">
                    <div className="absolute inset-0 opacity-20">
                        <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                            <path d="M0 100 C 20 0 50 0 100 100 Z" fill="white" />
                        </svg>
                    </div>
                    <div className="bg-white p-4 rounded-full shadow-lg z-10 scale-125">
                        {steps[currentStep].icon}
                    </div>
                    <button 
                        onClick={handleClose}
                        className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors bg-black/20 p-1 rounded-full hover:bg-black/30"
                    >
                        <CloseIcon />
                    </button>
                </div>

                {/* Content */}
                <div className="p-8 text-center flex-grow flex flex-col justify-center min-h-[200px]">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentStep}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.3 }}
                        >
                            <h2 className="text-2xl font-bold text-gray-900 mb-3">{steps[currentStep].title}</h2>
                            <p className="text-gray-600 leading-relaxed text-sm sm:text-base">
                                {steps[currentStep].description}
                            </p>
                        </motion.div>
                    </AnimatePresence>
                </div>

                {/* Footer Controls */}
                <div className="p-6 border-t border-gray-100 bg-gray-50">
                    <div className="flex justify-between items-center mb-4">
                        <div className="flex gap-1.5">
                            {steps.map((_, idx) => (
                                <div 
                                    key={idx} 
                                    className={`h-2 rounded-full transition-all duration-300 ${idx === currentStep ? 'w-6 bg-orange-500' : 'w-2 bg-gray-300'}`} 
                                />
                            ))}
                        </div>
                        <button 
                            onClick={handleNext}
                            className="bg-gray-900 text-white px-6 py-2 rounded-xl font-bold text-sm hover:bg-gray-800 transition-all flex items-center gap-2 shadow-lg shadow-gray-200"
                        >
                            {currentStep === steps.length - 1 ? 'Mulai Sekarang' : 'Lanjut'} <ArrowRightIcon />
                        </button>
                    </div>
                    
                    <div className="flex items-center gap-2 justify-center">
                        <input 
                            type="checkbox" 
                            id="dontShow" 
                            checked={dontShowAgain}
                            onChange={(e) => setDontShowAgain(e.target.checked)}
                            className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                        />
                        <label htmlFor="dontShow" className="text-xs text-gray-500 cursor-pointer select-none">
                            Jangan tampilkan panduan ini lagi saat memulai
                        </label>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default UserGuideModal;
