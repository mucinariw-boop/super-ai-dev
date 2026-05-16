
import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface SplashScreenProps {
  onComplete: () => void;
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          return 100;
        }
        return prev + 2; // Kecepatan loading
      });
    }, 30);

    const completeTimer = setTimeout(() => {
        onComplete();
    }, 2800); // Waktu total splash screen sebelum exit

    return () => {
        clearInterval(timer);
        clearTimeout(completeTimer);
    };
  }, [onComplete]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gray-950 font-sans"
      initial={{ opacity: 1 }}
      exit={{ 
        opacity: 0, 
        filter: "blur(20px)", 
        scale: 1.05,
        transition: { duration: 1.2, ease: [0.22, 1, 0.36, 1] } // Custom bezier for luxurious feel
      }}
    >
      <div className="text-center relative z-10 flex flex-col items-center">
        {/* Animated Icon Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.5, rotate: -10 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 1, type: "spring", stiffness: 100 }}
          className="mb-8 relative"
        >
            <div className="w-28 h-28 bg-gradient-to-br from-orange-500 to-amber-500 rounded-3xl shadow-2xl flex items-center justify-center transform rotate-6 shadow-orange-900/50">
                 <svg xmlns="http://www.w3.org/2000/svg" className="w-14 h-14 text-white drop-shadow-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2a10 10 0 1 0 10 10 10 10 0 0 0-10-10zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8z" />
                    <path d="M12 6v12" />
                    <path d="M6 12h12" />
                 </svg>
            </div>
            {/* Decor elements */}
            <motion.div 
                animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="absolute -top-2 -right-2 w-6 h-6 bg-yellow-400 rounded-full blur-sm" 
            />
            <motion.div 
                animate={{ scale: [1, 1.5, 1], opacity: [0.3, 0.6, 0.3] }}
                transition={{ repeat: Infinity, duration: 3, delay: 0.5 }}
                className="absolute -bottom-4 -left-4 w-10 h-10 bg-orange-600 rounded-full blur-md" 
            />
        </motion.div>

        {/* Text Animations */}
        <div className="overflow-hidden">
            <motion.h1
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.8, ease: "easeOut" }}
            className="text-4xl md:text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-amber-500 tracking-tight mb-2"
            >
            AUGMENTA-SUPER AI
            </motion.h1>
        </div>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.8 }}
          className="text-gray-400 text-sm md:text-base font-medium tracking-widest uppercase"
        >
          Mesin Pencetak Profit Digital
        </motion.p>
      </div>

      {/* Progress Bar */}
      <div className="mt-16 w-64 h-1.5 bg-gray-800 rounded-full overflow-hidden relative">
        <motion.div
          className="h-full bg-gradient-to-r from-orange-500 to-amber-500"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ ease: "linear" }}
        />
      </div>
      
      {/* Footer */}
      <motion.div
         initial={{ opacity: 0 }}
         animate={{ opacity: 1 }}
         transition={{ delay: 1.5, duration: 1 }}
         className="absolute bottom-10 text-gray-500 text-xs font-mono"
      >
          AUGMENTA-Ai.Labs @ 2025
      </motion.div>
    </motion.div>
  );
};

export default SplashScreen;
