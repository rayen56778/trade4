import React, { useState, useEffect } from 'react';

const standardAnalysisMessages = [
    "Initializing analysis engine...",
    "Fetching price history...",
    "Analyzing technical indicators...",
    "Identifying key chart patterns...",
    "Synthesizing technical data...",
    "Formulating trade thesis...",
    "Calculating risk/reward levels...",
    "Compiling final trading signal...",
];

const proAnalysisMessages = [
    "Initializing pro analysis...",
    "Fetching technical data & key metrics...",
    "Scanning real-time news via Google Search...",
    "Analyzing market sentiment & company profile...",
    "Synthesizing technicals, fundamentals & news...",
    "Formulating institutional-grade thesis...",
    "Cross-validating with analyst ratings...",
    "Finalizing comprehensive pro signal...",
];

const forgeAnalysisMessages = [
    "Initiating Titan Forge protocol...",
    "Performing multi-dimensional analysis...",
    "Scanning historical analogues for precedent...",
    "Executing pre-mortem stress test...",
    "Identifying high-probability entry triggers...",
    "Hardening primary trade thesis...",
    "Finalizing forged intelligence briefing...",
];

const scanningMessages = [
    "Connecting to market data feed...",
    "Fetching today's top opportunities...",
    "Compiling opportunity dashboard...",
    "Finalizing market snapshot...",
];

interface LoaderProps {
  type?: 'analysis' | 'pro-analysis' | 'scanning' | 'forge-analysis';
}

const Loader: React.FC<LoaderProps> = ({ type = 'analysis' }) => {
    const [currentStep, setCurrentStep] = useState(0);

    const messages = type === 'scanning' 
        ? scanningMessages 
        : type === 'pro-analysis'
            ? proAnalysisMessages
            : type === 'forge-analysis'
                ? forgeAnalysisMessages
                : standardAnalysisMessages;

    const title = type === 'scanning' ? 'Fetching Daily Scan...' : type === 'forge-analysis' ? 'Running Titan Forge Analysis...' : 'Running Analysis...';

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentStep(prev => (prev + 1) % messages.length);
        }, 1800);
        return () => clearInterval(interval);
    }, [messages.length]);

  return (
    <div className="flex flex-col items-center justify-center text-slate-500 dark:text-brand-text-secondary">
       <div className="relative w-20 h-20 mb-6">
          <div className="absolute inset-0 bg-brand-accent/20 rounded-full animate-pulse"></div>
          <div className="absolute inset-2 bg-white dark:bg-brand-bg rounded-full"></div>
          <div className="absolute inset-4 bg-brand-accent rounded-full animate-pulse-subtle"></div>
       </div>
      <p className="text-lg font-semibold text-slate-900 dark:text-white">{title}</p>
      <div className="text-sm mt-1 text-center max-w-xs h-10 flex items-center justify-center">
        <p key={currentStep} className="animate-fade-in">{messages[currentStep]}</p>
      </div>
    </div>
  );
};

export default Loader;

// --- Skeleton Loader for Analysis ---

const SkeletonBar: React.FC<{ width?: string; height?: string; className?: string }> = ({ width = 'w-full', height = 'h-4', className = '' }) => (
    <div className={`${width} ${height} bg-slate-200 dark:bg-brand-surface rounded-md animate-pulse ${className}`}></div>
);

export const SkeletonLoader: React.FC = () => {
    return (
        <div className="w-full h-full animate-fade-in" role="status" aria-label="Loading analysis result">
            <div className="space-y-4">
                {/* Header */}
                <div className="bg-white dark:bg-brand-surface/80 border border-slate-200 dark:border-brand-border rounded-xl p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="w-full sm:w-2/3 space-y-3">
                            <SkeletonBar width="w-1/3" />
                            <SkeletonBar width="w-1/2" height="h-8" />
                            <SkeletonBar width="w-full" />
                        </div>
                        <div className="w-24 h-24 bg-slate-200 dark:bg-brand-surface rounded-full animate-pulse flex-shrink-0"></div>
                    </div>
                </div>

                {/* Strategy Levels */}
                <div className="bg-white dark:bg-brand-surface/50 border border-slate-200 dark:border-brand-border rounded-xl p-4 sm:p-6">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="space-y-2"><SkeletonBar width="w-1/2" height="h-3" /><SkeletonBar height="h-6" /></div>
                        <div className="space-y-2"><SkeletonBar width="w-1/2" height="h-3" /><SkeletonBar height="h-6" /></div>
                        <div className="space-y-2"><SkeletonBar width="w-1/2" height="h-3" /><SkeletonBar height="h-6" /></div>
                    </div>
                </div>

                {/* Tabs & Content */}
                <div className="bg-white dark:bg-brand-surface/50 border border-slate-200 dark:border-brand-border rounded-xl">
                    <div className="border-b border-slate-200 dark:border-brand-border flex items-center p-2 gap-2">
                        <SkeletonBar width="w-24" height="h-8" />
                        <SkeletonBar width="w-24" height="h-8" />
                        <SkeletonBar width="w-24" height="h-8" />
                    </div>
                    <div className="p-4 sm:p-6 space-y-3">
                        <SkeletonBar height="h-6" width="w-1/3" />
                        <SkeletonBar />
                        <SkeletonBar />
                        <SkeletonBar width="w-5/6" />
                        <br />
                        <SkeletonBar />
                        <SkeletonBar width="w-3/4" />
                    </div>
                </div>
            </div>
        </div>
    );
};