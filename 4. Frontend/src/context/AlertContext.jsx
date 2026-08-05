import React, { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, CheckCircle, Info, XCircle, X } from 'lucide-react';

const AlertContext = createContext();

export const useAlert = () => useContext(AlertContext);

export const AlertProvider = ({ children }) => {
  const [alertState, setAlertState] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'info', // 'success', 'error', 'info', 'warning'
    onClose: null,
  });

  const showAlert = useCallback((message, options = {}) => {
    setAlertState({
      isOpen: true,
      message,
      title: options.title || 'Alerta',
      type: options.type || 'info',
      onClose: options.onClose || null,
    });
  }, []);

  const closeAlert = useCallback(() => {
    if (alertState.onClose) alertState.onClose();
    setAlertState((prev) => ({ ...prev, isOpen: false }));
  }, [alertState]);

  return (
    <AlertContext.Provider value={{ showAlert, closeAlert }}>
      {children}
      <AnimatePresence>
        {alertState.isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={closeAlert} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-sm shadow-2xl relative z-10 flex flex-col overflow-hidden"
            >
              <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-950">
                <div className="flex items-center gap-3">
                  {alertState.type === 'error' && <XCircle className="text-red-500" size={24} />}
                  {alertState.type === 'success' && <CheckCircle className="text-emerald-500" size={24} />}
                  {alertState.type === 'warning' && <AlertCircle className="text-amber-500" size={24} />}
                  {alertState.type === 'info' && <Info className="text-cyan-500" size={24} />}
                  <h3 className="text-lg font-bold text-slate-50">{alertState.title}</h3>
                </div>
                <button onClick={closeAlert} className="text-slate-400 hover:text-slate-200 transition-colors">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 text-slate-300">
                <p>{alertState.message}</p>
              </div>
              <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-end">
                <button
                  onClick={closeAlert}
                  className="bg-indigo-500 hover:bg-indigo-600 text-white px-6 py-2 rounded-xl font-bold transition-colors"
                >
                  Entendido
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </AlertContext.Provider>
  );
};
