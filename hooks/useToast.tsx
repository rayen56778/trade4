import React, { useState, useCallback, createContext, useContext } from 'react';
import { ToastMessage as ToastComponent } from '../components/ui';

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}
interface ToastContextType {
  addToast: (message: string, type: Toast['type']) => void;
}
const ToastContext = createContext<ToastContextType | undefined>(undefined);
let toastId = 0;
export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const addToast = useCallback((message: string, type: Toast['type'] = 'info') => {
        const id = toastId++;
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== id));
        }, 5000); // Auto-dismiss after 5 seconds
    }, []);

    const removeToast = (id: number) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    };

    return (
        <ToastContext.Provider value={{ addToast }}>
            {children}
            <div className="fixed top-5 right-5 z-[100] space-y-2 w-full max-w-sm">
                {toasts.map(toast => (
                    <ToastComponent key={toast.id} message={toast.message} type={toast.type} onDismiss={() => removeToast(toast.id)} />
                ))}
            </div>
        </ToastContext.Provider>
    );
};

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return context;
};
