import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Activity } from 'lucide-react';
import KlineChart from './KlineChart';
import { useIndexKline } from '../../hooks/useMarketData';

const IndexKlineModal = ({ isOpen, onClose, indexInfo }) => {
  const { data: klineData, isLoading } = useIndexKline(indexInfo?.symbol, isOpen);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-slate-900 border border-slate-700 rounded-xl w-full max-w-5xl h-[600px] flex flex-col relative shadow-2xl"
          >
            <div className="flex items-center justify-between p-4 border-b border-slate-800">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Activity className="text-primary" />
                {indexInfo?.name} ({indexInfo?.symbol}) - 日K线
              </h3>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 p-4 bg-[#0b1221] overflow-hidden rounded-b-xl">
               {isLoading ? (
                 <div className="w-full h-full flex items-center justify-center text-slate-500">
                   加载中...
                 </div>
               ) : (
                 <KlineChart data={klineData} height={500} />
               )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default IndexKlineModal;
