
import React, { useEffect } from 'react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { CloseIcon } from './icons/CloseIcon';

const WarningTriangleIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path fillRule="evenodd" d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.5 13c1.155 2-0.289 4.5-2.598 4.5H4.499c-2.31 0-3.753-2.5-2.598-4.5l7.5-13zM12 17a1 1 0 110-2 1 1 0 010 2zm-1-6a1 1 0 011-1h.01a1 1 0 110 2H12a1 1 0 01-1-1z" clipRule="evenodd" />
    </svg>
);

interface ProductVideoInfoModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const modalContentVariants: Variants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: { opacity: 1, scale: 1, transition: { duration: 0.2, ease: "easeOut" } },
    exit: { opacity: 0, scale: 0.95, transition: { duration: 0.2, ease: "easeIn" } }
};

const ProductVideoInfoModal: React.FC<ProductVideoInfoModalProps> = ({ isOpen, onClose }) => {

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/70 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <motion.div
                variants={modalContentVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="bg-white rounded-2xl p-6 border border-gray-200 shadow-xl w-full max-w-2xl flex flex-col max-h-[90vh]"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex justify-between items-center mb-4 flex-shrink-0">
                    <h2 className="text-xl font-bold text-gray-900">Tentang Generator Video Produk</h2>
                    <button onClick={onClose} className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 transition-colors">
                        <CloseIcon />
                    </button>
                </div>
                
                <div className="overflow-y-auto pr-2 -mr-2 text-gray-600 text-sm space-y-6">
                    <div>
                        <h3 className="font-bold text-lg text-orange-600 mb-2">Apa itu Generator Video Produk?</h3>
                        <p>
                            Alat ini dirancang untuk menghidupkan foto produk diam (still image) menjadi klip video sinematik pendek yang menarik perhatian. Teknologi ini sangat cocok untuk membuat konten Instagram Reels, TikTok, atau iklan pendek.
                        </p>
                        <p className="mt-2">
                            <strong>Cara Kerjanya:</strong>
                        </p>
                        <ol className="list-decimal list-inside space-y-2 mt-2 pl-2 text-gray-700">
                            <li><strong>Unggah Gambar:</strong> Gunakan gambar produk yang sudah ada atau hasil dari fitur "Spesialis Fotografi".</li>
                            <li><strong>Analisis & Prompt:</strong> AI akan menganalisis gambar dan membuat prompt video otomatis (atau Anda bisa menulisnya sendiri).</li>
                            <li><strong>Generasi Video:</strong> Model AI Generatif (Veo) akan memproses gambar dan prompt untuk menciptakan gerakan yang realistis.</li>
                        </ol>
                    </div>

                    <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                         <h3 className="font-bold text-lg text-orange-700 mb-2 flex items-center gap-2">
                            <WarningTriangleIcon className="w-6 h-6 text-orange-500" />
                            Penting: Limitasi Pengguna Free Tier
                        </h3>
                        <p className="mb-3 text-orange-800">
                            Pembuatan video adalah proses yang sangat intensif secara komputasi. Untuk memastikan ketersediaan layanan bagi semua pengguna, batasan berikut berlaku:
                        </p>
                        <ul className="list-disc list-inside space-y-2 pl-2 text-orange-800">
                            <li><strong>Waktu Proses:</strong> Pembuatan satu klip video dapat memakan waktu **2 hingga 5 menit**. Mohon jangan menutup tab browser Anda selama proses berlangsung.</li>
                            <li><strong>Kualitas & Durasi:</strong> Video dihasilkan dalam resolusi standar (720p) dengan durasi sekitar **3-5 detik**.</li>
                             <li><strong>Kuota Harian:</strong> Pengguna gratis dibatasi sekitar **5-10 klip video per hari**. Kuota di-reset setiap 24 jam.</li>
                            <li><strong>Watermark:</strong> Video mungkin memiliki watermark kecil dari penyedia model AI.</li>
                        </ul>
                        <div className="mt-4 pt-4 border-t border-orange-200">
                            <h4 className="font-bold text-orange-900">Tips Jika Gagal:</h4>
                            <p className="mt-1 text-orange-800">Jika proses terhenti atau gagal, pastikan koneksi internet Anda stabil. Anda juga mungkin perlu mengaktifkan atau menyegarkan API Key dengan mengklik ikon kunci di pojok kanan atas aplikasi utama.</p>
                        </div>
                    </div>
                     <div>
                        <h3 className="font-bold text-lg text-orange-600 mb-2">Tips untuk Hasil Terbaik</h3>
                        <ul className="list-disc list-inside space-y-2 mt-2 pl-2 text-gray-700">
                            <li>Gunakan gambar sumber dengan resolusi tinggi dan pencahayaan yang jelas.</li>
                            <li>Prompt yang mendeskripsikan gerakan (contoh: "asap mengepul", "air memercik", "kamera zoom in") akan memberikan hasil yang lebih dinamis.</li>
                            <li>Untuk penggunaan profesional tanpa batas, disarankan menggunakan <strong>API Key Google Cloud Anda sendiri</strong> (Tersedia kredit gratis $300 dari Google).</li>
                        </ul>
                    </div>
                </div>

                <div className="mt-6 flex-shrink-0 flex justify-end">
                    <button onClick={onClose} className="px-6 py-2 rounded-lg bg-orange-600 text-white font-bold hover:bg-orange-500 transition shadow-lg shadow-orange-200">
                        Saya Mengerti
                    </button>
                </div>
            </motion.div>
        </div>
    );
};

export default ProductVideoInfoModal;
