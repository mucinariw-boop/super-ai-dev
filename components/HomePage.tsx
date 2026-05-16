
import React from 'react';
import { motion } from 'framer-motion';

interface AppInfo {
    id: string;
    name: string;
    icon: React.ReactNode;
    description: string;
}

interface AppCardProps {
    app: AppInfo;
    onNavigate: (id: string) => void;
}

const AppCard: React.FC<AppCardProps> = ({ app, onNavigate }) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -5, scale: 1.03, boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)' }}
            transition={{ type: 'spring', stiffness: 300 }}
            className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 sm:p-6 flex flex-col cursor-pointer h-full shadow-sm hover:shadow-lg hover:shadow-orange-100 dark:hover:shadow-none transition-all duration-300 group"
            onClick={() => onNavigate(app.id)}
        >
            <div className="flex items-center gap-3 sm:gap-4 mb-4">
                <div className="w-10 h-10 sm:w-12 sm:h-12 flex-shrink-0 flex items-center justify-center bg-orange-100 dark:bg-gray-800 rounded-xl border border-orange-200 dark:border-gray-700 text-orange-600 dark:text-orange-400 group-hover:bg-orange-500 group-hover:text-white transition-colors duration-300">
                    {app.icon}
                </div>
                <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">{app.name}</h3>
            </div>
            
            <p className="text-gray-600 dark:text-gray-400 text-xs sm:text-sm flex-grow mb-4 leading-relaxed">{app.description}</p>
            
            <div className="flex justify-end mt-auto">
                <button className="text-sm font-bold text-orange-600 dark:text-orange-400 group-hover:text-orange-700 dark:group-hover:text-orange-300 transition-colors flex items-center gap-1">
                    Mulai &rarr;
                </button>
            </div>
        </motion.div>
    );
};


interface HomePageProps {
    apps: AppInfo[];
    onNavigate: (id: string) => void;
}

const textContainerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.15,
            delayChildren: 0.2,
        },
    },
};

const textItemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            // FIX: Add 'as const' to ensure TypeScript infers the literal type 'spring'
            // instead of the general 'string' type, which is required by framer-motion's Variants type.
            type: 'spring' as const,
            stiffness: 100,
        },
    },
};


const HomePage: React.FC<HomePageProps> = ({ apps, onNavigate }) => {
    return (
        <motion.div 
            initial="hidden"
            animate="visible"
            variants={{
                hidden: {},
                visible: { transition: { staggerChildren: 0.2 } }
            }}
            className="flex flex-col gap-8 font-sans"
        >
            <motion.div 
                variants={textContainerVariants}
                className="text-center mb-8"
            >
                <motion.h1 
                    variants={textItemVariants}
                    className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-amber-500 mb-6 leading-tight tracking-tight"
                >
                    Selamat Datang di<br />AUGMENTA-SUPER AI
                </motion.h1>
                <motion.p 
                    variants={textItemVariants}
                    className="text-lg md:text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto leading-relaxed"
                >
                    AUGMENTA-SUPER AI adalah studio kreatif otomatis yang mengubah produk menjadi profit. Buat foto komersial memukau, video iklan viral, dan copywriting persuasif secara instan. Solusi lengkap untuk mendominasi pasar digital.
                </motion.p>
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {apps.map((app, index) => (
                    <motion.div
                        key={app.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.4 + index * 0.1 }}
                    >
                        <AppCard app={app} onNavigate={onNavigate} />
                    </motion.div>
                ))}
            </div>
        </motion.div>
    );
};

export default HomePage;
