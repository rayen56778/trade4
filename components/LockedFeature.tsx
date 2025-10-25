import React from 'react';
import { LockIcon, StarIcon } from './icons';

interface LockedFeatureProps {
    title: string;
    description: string;
    onUpgrade: () => void;
}

const LockedFeature: React.FC<LockedFeatureProps> = ({ title, description, onUpgrade }) => {
    return (
        <div className="relative border border-slate-200 dark:border-brand-border rounded-xl p-4 overflow-hidden h-full flex items-center justify-center">
            <div className="absolute inset-0 bg-white/50 dark:bg-brand-surface/50 backdrop-blur-md z-10 bg-locked-pattern"></div>
            
            <div className="relative z-20 flex flex-col items-center justify-center text-center p-4">
                <div className="w-12 h-12 bg-yellow-400/10 border-2 border-yellow-400/20 rounded-full flex items-center justify-center mb-3">
                    <LockIcon className="w-6 h-6 text-yellow-300" />
                </div>
                <h4 className="font-bold text-slate-900 dark:text-white">{title}</h4>
                <p className="text-sm text-slate-500 dark:text-brand-text-secondary mt-1 mb-4 max-w-xs">{description}</p>
                <button
                    onClick={onUpgrade}
                    className="flex items-center gap-2 bg-yellow-400 text-slate-900 font-bold py-2 px-4 rounded-lg text-sm hover:bg-yellow-300 transition-colors"
                >
                    <StarIcon className="w-4 h-4" />
                    Upgrade to Unlock
                </button>
            </div>
        </div>
    );
};

export default LockedFeature;