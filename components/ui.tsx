

import React from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon, CheckCircleIcon, WarningIcon, InformationCircleIcon } from './icons';

/**
 * Custom hook to handle common modal side-effects like closing on 'Escape' key press
 * and preventing body scroll when the modal is open.
 * @param onClose The function to call when the modal should be closed.
 */
export const useModalBackdrop = (onClose: () => void) => {
    React.useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'auto';
        };
    }, [onClose]);
};

// --- Card ---
export const Card: React.FC<{ children: React.ReactNode; className?: string; style?: React.CSSProperties }> = ({ children, className = '', style }) => (
    <div className={`bg-white dark:bg-brand-surface/70 backdrop-blur-xl border border-slate-200 dark:border-brand-border rounded-xl shadow-lg dark:shadow-none shadow-slate-200/50 ${className}`} style={style}>
        {children}
    </div>
);

// --- CardHeader ---
export const CardHeader: React.FC<{ children: React.ReactNode; className?: string; }> = ({ children, className = '' }) => (
    <h2 className={`text-lg sm:text-xl font-bold text-slate-900 dark:text-white text-center p-4 border-b border-slate-200 dark:border-brand-border tracking-wide bg-slate-50/50 dark:bg-transparent rounded-t-xl ${className}`}>
        {children}
    </h2>
);

// --- CardContent ---
export const CardContent = React.forwardRef<HTMLDivElement, { children: React.ReactNode; className?: string; }>(({ children, className = '' }, ref) => (
    <div ref={ref} className={`p-4 sm:p-5 ${className}`}>
        {children}
    </div>
));
CardContent.displayName = 'CardContent';


// --- Modal ---
const modalRoot = document.getElementById('modal-root');

export const Modal: React.FC<{ onClose: () => void; children: React.ReactNode; containerClassName?: string }> = ({ onClose, children, containerClassName = 'max-w-md' }) => {
    useModalBackdrop(onClose);
    
    if (!modalRoot) return null;

    return createPortal(
        <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 animate-fade-in"
            style={{ animationDuration: '300ms' }}
            onClick={onClose}
            role="dialog"
            aria-modal="true"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`relative bg-white dark:bg-brand-surface w-full
                           rounded-t-2xl sm:rounded-xl 
                           m-0 sm:m-4
                           border border-slate-200 dark:border-brand-border
                           animate-slide-in-from-bottom sm:animate-scale-in
                           max-h-[90vh] overflow-y-auto custom-scrollbar ${containerClassName}`}
                 style={{ animationDuration: '300ms' }}
            >
                <button
                    onClick={onClose}
                    className="absolute top-3 right-3 p-2 bg-slate-100 hover:bg-slate-200 dark:bg-brand-surface-light/50 rounded-full text-slate-500 dark:text-brand-text-secondary hover:text-slate-800 dark:hover:text-white transition-colors z-20"
                    aria-label="Close"
                >
                    <CloseIcon className="w-5 h-5" />
                </button>
                {children}
            </div>
        </div>,
        modalRoot
    );
};


// --- IconButton ---
export const IconButton: React.FC<{onClick: () => void; icon: React.ReactNode; label: string}> = React.memo(({ onClick, icon, label}) => (
    <div className="relative group">
      <button
        onClick={onClick}
        className="flex items-center justify-center w-10 h-10 text-brand-text-secondary hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors duration-200 border border-white/10 hover:border-white/20 focus:outline-none focus:ring-2 focus:ring-brand-accent/50"
        aria-label={label}
      >
        {icon}
      </button>
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-black text-white text-xs rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none border border-brand-border">
        {label}
      </div>
    </div>
));

// --- ModernInputField (from Auth.tsx) ---
interface ModernInputFieldProps {
    id: string;
    icon: React.ReactNode;
    type: string;
    label: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    children?: React.ReactNode;
    required?: boolean;
}

export const ModernInputField: React.FC<ModernInputFieldProps> = React.memo(({ id, icon, type, label, value, onChange, children, required = false }) => (
    <div className="relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-brand-text-secondary pointer-events-none z-10">{icon}</span>
        <input
            id={id}
            type={type}
            value={value}
            onChange={onChange}
            placeholder=" "
            required={required}
            className="peer w-full bg-slate-100 dark:bg-brand-bg-dark border border-slate-300 dark:border-brand-border rounded-lg pl-12 pr-12 py-3 transition-all text-slate-900 dark:text-brand-text placeholder-transparent focus:outline-none focus:ring-2 focus:ring-brand-accent"
        />
        <label
            htmlFor={id}
            className="absolute left-12 top-1/2 -translate-y-1/2 text-slate-500 dark:text-brand-text-secondary transition-all duration-300 pointer-events-none 
                       peer-placeholder-shown:top-1/2 peer-placeholder-shown:text-base 
                       peer-focus:top-2.5 peer-focus:text-xs peer-focus:text-brand-accent
                       [&:not(peer-placeholder-shown)]:top-2.5 [&:not(peer-placeholder-shown)]:text-xs"
        >
            {label}
        </label>
        {children}
    </div>
));

// --- Toast ---
export const ToastMessage: React.FC<{ message: string; type: 'success' | 'error' | 'info'; onDismiss: () => void; }> = ({ message, type, onDismiss }) => {
    const config = {
        success: { icon: <CheckCircleIcon className="w-6 h-6 text-brand-success" />, bar: 'bg-brand-success' },
        error: { icon: <WarningIcon className="w-6 h-6 text-brand-danger" />, bar: 'bg-brand-danger' },
        info: { icon: <InformationCircleIcon className="w-6 h-6 text-brand-neutral" />, bar: 'bg-brand-neutral' }
    };

    return (
        <div className="flex items-start p-4 w-full max-w-sm bg-white dark:bg-brand-surface border border-slate-200 dark:border-brand-border rounded-lg shadow-lg animate-slide-in-up" role="alert" style={{animationDuration: '300ms'}}>
            <div className="flex-shrink-0">{config[type].icon}</div>
            <div className="ml-3 w-0 flex-1 pt-0.5">
                <p className="text-sm font-medium text-slate-800 dark:text-white">{message}</p>
            </div>
            <div className="ml-4 flex-shrink-0 flex">
                <button onClick={onDismiss} className="inline-flex text-slate-400 dark:text-brand-text-secondary hover:text-slate-600 dark:hover:text-white">
                    <span className="sr-only">Close</span>
                    <CloseIcon className="h-5 w-5" />
                </button>
            </div>
        </div>
    );
};