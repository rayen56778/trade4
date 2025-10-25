import React, { useState, useEffect, useRef, useCallback } from 'react';
import html2canvas from 'html2canvas';
import { useTheme } from '../hooks/useTheme';
import { AnalysisIcon, SpinnerIcon, InformationCircleIcon, LogoIcon, UploadIcon, ResetIcon, WindowIcon } from './icons';
import ImageUploader from './ImageUploader';
import TradingViewWidget from './TradingViewWidget';
import { AnalysisResponse } from '../types';
import { Modal } from './ui';

type ChartAnalysisPayload = {
    ticker: string;
    screenshotBase64: string;
    screenshotDataUrl: string;
    mimeType: string;
    metadata: {
        timeframe: string;
        indicators: string[];
    };
    isPro: boolean;
    isForge: boolean;
};

interface InteractiveChartProps {
    initialTicker: string;
    isProUser: boolean;
    tier: 'free' | 'pro' | 'ultimate' | null;
    onAnalyze: (payload: ChartAnalysisPayload) => void;
    onUpgradeClick: () => void;
    isLoading: boolean;
    onImagePreviewClick: (imageUrl: string) => void;
    analysisResult: AnalysisResponse | null;
    analyzedScreenshot: string | null;
    onResetAnalysis: () => void;
}

const InteractiveChart: React.FC<InteractiveChartProps> = ({ 
    initialTicker, 
    isProUser, 
    tier,
    onAnalyze, 
    onUpgradeClick, 
    isLoading, 
    onImagePreviewClick,
    analysisResult,
    analyzedScreenshot,
    onResetAnalysis
}) => {
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const { theme } = useTheme();
    
    const [ticker, setTicker] = useState(initialTicker);
    
    const [isProAnalysis, setIsProAnalysis] = useState(false);
    const [isForgeAnalysis, setIsForgeAnalysis] = useState(false);
    
    const [activeTab, setActiveTab] = useState<'chart' | 'image'>(initialTicker ? 'chart' : 'image');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imageUrl, setImageUrl] = useState<string | null>(null);
    const [isChartFullScreen, setIsChartFullScreen] = useState(false);

    const handleImageSelect = useCallback((file: File) => {
        setImageFile(file);
        if (imageUrl) {
            URL.revokeObjectURL(imageUrl);
        }
        setImageUrl(URL.createObjectURL(file));
    }, [imageUrl]);

    const handleClearImage = useCallback(() => {
        setImageFile(null);
        if (imageUrl) {
            URL.revokeObjectURL(imageUrl);
            setImageUrl(null);
        }
    }, [imageUrl]);

    useEffect(() => { if (!isProUser) { setIsProAnalysis(false); setIsForgeAnalysis(false); } }, [isProUser]);
    useEffect(() => { if (!isProAnalysis) { setIsForgeAnalysis(false); } }, [isProAnalysis]);
    
     useEffect(() => {
        setTicker(initialTicker);
        if(initialTicker) setActiveTab('chart');
    }, [initialTicker]);
    
    const fileToBase64 = (file: File): Promise<{ base64: string; dataUrl: string }> =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const dataUrl = reader.result as string;
            resolve({ base64: dataUrl.split(',')[1], dataUrl });
        };
        reader.onerror = error => reject(error);
      });

    const handleAnalyzeClick = async () => {
        if (isLoading) return;

        const analyzeWithDataUrl = (dataUrl: string) => {
             onAnalyze({
                ticker: ticker, 
                screenshotBase64: dataUrl.split(',')[1], 
                screenshotDataUrl: dataUrl,
                mimeType: 'image/jpeg',
                metadata: { 
                    timeframe: 'Daily',
                    indicators: ['Candlestick Chart']
                },
                isPro: isProUser && isProAnalysis, 
                isForge: tier === 'ultimate' && isProAnalysis && isForgeAnalysis,
            });
        };

        if (activeTab === 'chart') {
            if (!ticker || !chartContainerRef.current) return;
            try {
                const canvas = await html2canvas(chartContainerRef.current, { 
                    useCORS: true, 
                    allowTaint: true,
                    backgroundColor: theme === 'dark' ? '#161B22' : '#FFFFFF',
                });
                const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
                analyzeWithDataUrl(dataUrl);
            } catch (error) {
                console.error("Error generating screenshot from chart widget:", error);
                alert("Could not take screenshot of the chart widget due to browser security restrictions. Please use the 'Upload Image' tab and provide a manual screenshot instead.");
            }

        } else { // image tab
            if (!imageFile) return;
            const { base64, dataUrl } = await fileToBase64(imageFile);
            onAnalyze({
                ticker: ticker, // Pass ticker, can be empty, backend will identify
                screenshotBase64: base64,
                screenshotDataUrl: dataUrl,
                mimeType: imageFile.type,
                metadata: { 
                    timeframe: 'Unknown', 
                    indicators: [] 
                },
                isPro: isProUser && isProAnalysis, 
                isForge: tier === 'ultimate' && isProAnalysis && isForgeAnalysis,
            });
        }
    };
    
    const hasResult = !!analysisResult;

    const canUseForge = tier === 'ultimate' && isProAnalysis;
    let forgeTooltipText: string;
    if (tier !== 'ultimate') {
        forgeTooltipText = "Upgrade to Ultimate to use the Titan Forge Engine.";
    } else if (!isProAnalysis) {
        forgeTooltipText = "Enable Pro Analysis to use the Titan Forge Engine.";
    } else {
        forgeTooltipText = "Engages the elite Titan Forge protocol: historical precedent scanning and adversarial stress-testing for the highest-conviction signals.";
    }

    return (
        <div className="flex flex-col h-full">
            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-2 -mr-2">
                <div className="space-y-4">
                    <h3 className="text-sm font-semibold uppercase text-slate-500 dark:text-brand-text-secondary tracking-widest text-center">Analysis Input</h3>
                    
                     {hasResult && (
                        <div className="text-center p-4 bg-brand-success/10 border-2 border-dashed border-brand-success/20 rounded-lg animate-fade-in">
                            <h4 className="font-semibold text-lg text-brand-success">Analysis Complete</h4>
                            <p className="text-sm text-brand-text-secondary mt-1 mb-4">Your report is ready on the right panel.</p>
                            <button 
                                onClick={onResetAnalysis} 
                                className="w-full bg-white dark:bg-brand-surface text-slate-700 dark:text-brand-text font-bold py-3 px-4 rounded-lg transition-all duration-300 flex items-center justify-center text-base border-2 border-slate-300 dark:border-brand-border hover:border-brand-accent hover:text-brand-accent dark:hover:text-brand-accent"
                            >
                                <ResetIcon className="w-5 h-5 mr-2" />
                                Start Another Analysis
                            </button>
                        </div>
                    )}

                    <div className={hasResult ? 'opacity-40 pointer-events-none' : 'transition-opacity'}>
                        {activeTab === 'chart' && (
                             <input type="text" value={ticker} onChange={(e) => setTicker(e.target.value.toUpperCase())} placeholder="Enter Ticker (e.g., AAPL, BTC-USD)" disabled={isLoading} className="w-full bg-white dark:bg-brand-bg-dark border border-slate-300 dark:border-brand-border rounded-lg px-4 py-2 text-base font-semibold transition-all text-slate-900 dark:text-brand-text placeholder-slate-400 dark:placeholder-brand-text-secondary focus:outline-none focus:border-brand-accent/70 focus:ring-2 focus:ring-brand-accent/30 col-span-2 disabled:opacity-50" />
                        )}
                        
                        <div className="flex border-b border-slate-300 dark:border-brand-border">
                            <button
                                onClick={() => setActiveTab('chart')}
                                disabled={isLoading}
                                className={`tab-underline-anim flex-1 flex items-center justify-center gap-2 px-4 py-3 font-semibold text-sm transition-colors duration-200 ${activeTab === 'chart' ? 'active' : 'text-slate-500 dark:text-brand-text-secondary hover:text-slate-800 dark:hover:text-white'} disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                               <LogoIcon className="w-5 h-5" /> Live Chart
                            </button>
                            <button
                                onClick={() => setActiveTab('image')}
                                disabled={isLoading}
                                className={`tab-underline-anim flex-1 flex items-center justify-center gap-2 px-4 py-3 font-semibold text-sm transition-colors duration-200 ${activeTab === 'image' ? 'active' : 'text-slate-500 dark:text-brand-text-secondary hover:text-slate-800 dark:hover:text-white'} disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                               <UploadIcon className="w-5 h-5" /> Upload Image
                            </button>
                        </div>

                        {activeTab === 'chart' && (
                            <div ref={chartContainerRef} className="relative group w-full h-[320px] bg-white dark:bg-brand-bg-dark border-2 border-dashed border-slate-300 dark:border-solid dark:border-brand-border rounded-lg overflow-hidden">
                                {ticker ? (
                                    <>
                                        <TradingViewWidget key={ticker} symbol={ticker} />
                                        <button 
                                            onClick={() => setIsChartFullScreen(true)}
                                            className="absolute top-2 right-2 z-10 p-2 bg-white/20 dark:bg-black/30 backdrop-blur-sm rounded-md text-slate-700 dark:text-brand-text hover:text-slate-900 dark:hover:text-white transition-all opacity-0 group-hover:opacity-100"
                                            aria-label="Enlarge chart"
                                        >
                                            <WindowIcon className="w-5 h-5" />
                                        </button>
                                    </>
                                ) : (
                                    <div className="w-full h-full flex flex-col items-center justify-center text-center p-4 bg-slate-50 dark:bg-brand-bg-dark/50">
                                        <LogoIcon className="w-12 h-12 mx-auto mb-3 text-slate-300 dark:text-brand-surface-light" />
                                        <p className="font-bold text-slate-700 dark:text-brand-text text-base">Enter a ticker to load chart</p>
                                        <p className="text-sm text-slate-500 dark:text-brand-text-secondary mt-1">e.g., AAPL, TSLA, BTC-USD</p>
                                    </div>
                                )}
                            </div>
                        )}
                        
                        {activeTab === 'image' && (
                            <ImageUploader 
                                imageUrl={imageUrl}
                                onImageSelect={handleImageSelect}
                                onClear={handleClearImage}
                                onPreviewClick={() => imageUrl && onImagePreviewClick(imageUrl)}
                            />
                        )}
                        
                        <div className="space-y-2 pt-4">
                            <div className="relative group" onClick={() => !isProUser && onUpgradeClick()}>
                                <div className={`bg-white dark:bg-brand-bg-dark p-3 rounded-lg border-2 transition-all flex items-center justify-between ${isProAnalysis ? 'border-brand-accent/50 dark:border-brand-accent' : 'border-slate-200 dark:border-brand-border'} ${isLoading ? 'opacity-50' : ''} ${!isProUser ? 'opacity-60 cursor-pointer' : 'hover:border-slate-300 dark:hover:border-brand-border-light'}`}><div className="relative"><div className="flex items-center"><p className="font-semibold text-slate-900 dark:text-white">Pro Analysis</p><InformationCircleIcon className="w-4 h-4 ml-1.5 text-slate-500 dark:text-brand-text-secondary" /></div><p className="text-xs text-slate-500 dark:text-brand-text-secondary">Includes real-time news &amp; fundamentals</p></div><button role="switch" aria-checked={isProAnalysis} onClick={(e) => { if (isProUser) { e.stopPropagation(); setIsProAnalysis(!isProAnalysis) } }} disabled={!isProUser || isLoading} className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-brand-surface ${isProAnalysis ? 'bg-brand-accent' : 'bg-slate-300 dark:bg-brand-surface-light'} ${!isProUser ? 'cursor-pointer' : ''}`}><span aria-hidden="true" className={`inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${isProAnalysis ? 'translate-x-6' : 'translate-x-1'}`} /></button></div>
                                {!isProUser ? ( <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2 bg-slate-900 text-white text-xs rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10 text-center"> <span className="font-bold text-brand-accent">Click to Upgrade!</span> Pro mode uses real-time news, fundamentals, and more. </div> ) : ( <div className="absolute bottom-full left-0 mb-2 w-64 p-2 bg-white dark:bg-slate-900 text-slate-600 dark:text-white text-xs rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10 border border-slate-200 dark:border-brand-border"> Pro mode performs a deeper analysis by incorporating real-time news, fundamental metrics, and analyst ratings. </div> )}
                            </div>
                            <div className="relative group" onClick={() => tier !== 'ultimate' && onUpgradeClick()}>
                                <div className={`bg-white dark:bg-brand-bg-dark p-3 rounded-lg border-2 transition-all flex items-center justify-between ${isForgeAnalysis ? 'border-yellow-400/80 dark:border-yellow-400' : 'border-slate-200 dark:border-brand-border'} ${!canUseForge || isLoading ? 'opacity-60 cursor-not-allowed' : 'hover:border-slate-300 dark:hover:border-brand-border-light'}`}><div className="relative"><div className="flex items-center"><p className="font-semibold text-slate-900 dark:text-white">Titan Forge Engine</p></div><p className="text-xs text-slate-500 dark:text-brand-text-secondary">"God-Mode" adversarial analysis</p></div><button role="switch" aria-checked={isForgeAnalysis} onClick={(e) => { if (canUseForge) { e.stopPropagation(); setIsForgeAnalysis(!isForgeAnalysis) } }} disabled={!canUseForge || isLoading} className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-brand-surface ${isForgeAnalysis ? 'bg-yellow-400' : 'bg-slate-300 dark:bg-brand-surface-light'}`}><span aria-hidden="true" className={`inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${isForgeAnalysis ? 'translate-x-6' : 'translate-x-1'}`} /></button></div>
                                <div className="absolute bottom-full left-0 mb-2 w-72 p-2 bg-white dark:bg-slate-900 text-slate-600 dark:text-white text-xs rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10 border border-slate-200 dark:border-brand-border">{forgeTooltipText}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex-shrink-0 pt-4 mt-auto border-t border-slate-200 dark:border-brand-border">
                {!hasResult && (
                    <button onClick={handleAnalyzeClick} disabled={isLoading || (activeTab === 'chart' && !ticker) || (activeTab === 'image' && !imageFile)} className="w-full bg-brand-accent text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 flex items-center justify-center text-lg disabled:bg-slate-200 dark:disabled:bg-brand-surface-light disabled:text-slate-400 dark:disabled:text-brand-text-secondary disabled:cursor-not-allowed hover:enabled:bg-sky-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-brand-bg focus:ring-brand-accent relative group">
                        <span className="relative flex items-center">
                            {isLoading ? <SpinnerIcon className="w-6 h-6 mr-3" /> : <AnalysisIcon className="w-6 h-6 mr-2" />}
                            <span>{isLoading ? 'Analyzing...' : `Analyze ${activeTab === 'chart' ? 'Chart' : 'Image'}`}</span>
                        </span>
                    </button>
                )}
            </div>

            {isChartFullScreen && ticker && (
                <Modal 
                    onClose={() => setIsChartFullScreen(false)} 
                    containerClassName="max-w-7xl w-full h-[90vh] flex flex-col !p-0"
                >
                    <div className="flex-shrink-0 p-4 border-b border-brand-border flex items-center justify-center relative">
                         <h3 className="text-xl font-bold text-white text-center">Live Chart: {ticker}</h3>
                    </div>
                    <div className="flex-1 min-h-0 bg-black/20">
                        <TradingViewWidget key={`fullscreen-${ticker}`} symbol={ticker} />
                    </div>
                </Modal>
            )}
        </div>
    );
};

export default InteractiveChart;