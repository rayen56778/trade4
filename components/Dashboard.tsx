import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { useAppStore } from '../appStore';
import { AppView, AnalysisResponse } from '../types';
import { Card, CardContent, Modal } from './ui';
import Loader, { SkeletonLoader } from './Loader';
import { LogoIcon, AnalysisIcon, ResetIcon, RadarIcon, GlobeAltIcon, InformationCircleIcon, LogoutIcon, CogIcon, SunIcon, MoonIcon, CloseIcon, WindowIcon, StarIcon } from './icons';
import ErrorDisplay from './ErrorDisplay';
import TitanReport from './TitanReport';
import MarketPulse from './MarketPulse';
import LiveMarketTicker from './LiveMarketTicker';
import UpgradeModal from './UpgradeModal';
import OpportunityList from './OpportunityList';
import InteractiveChart from './InteractiveChart';

interface DashboardProps {
    currentView: AppView;
    handleLogout: () => void;
    openAdminPanel: () => void;
}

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

const Dashboard: React.FC<DashboardProps> = ({ currentView, handleLogout, openAdminPanel }) => {
    const { isAdmin, tier, updateTier, viewAsAdmin } = useAuth();
    const { theme, toggleTheme } = useTheme();

    const { analysis: analysisState, scanner: scannerState } = useAppStore();
    const { executeAnalysis, resetAnalysis, fetchMarketOpportunities, resetScanner } = useAppStore();

    const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
    const [fullScreenImage, setFullScreenImage] = useState<string | null>(null);
    const [initialTicker, setInitialTicker] = useState('');
    const rightPanelRef = useRef<HTMLDivElement>(null);

    const isProUser = tier === 'pro' || tier === 'ultimate';
    const showAdminTools = isAdmin && viewAsAdmin;

    useEffect(() => {
        if (analysisState.result && rightPanelRef.current) {
            rightPanelRef.current.scrollTop = 0;
        }
    }, [analysisState.result]);

    const handleUpgradeSuccess = useCallback((newTier: 'pro' | 'ultimate') => { updateTier(newTier); }, [updateTier]);
  
    const handleReset = useCallback((resetScannerFlag = false) => {
        resetAnalysis();
        setFullScreenImage(null);
        if(resetScannerFlag) resetScanner();
    }, [resetAnalysis, resetScanner]);
    
    const handleAnalysis = useCallback(async (payload: ChartAnalysisPayload) => {
        if (analysisState.isLoading) return;
        
        executeAnalysis(
            {
                ticker: payload.ticker,
                screenshotBase64: payload.screenshotBase64,
                screenshotDataUrl: payload.screenshotDataUrl,
                mimeType: payload.mimeType,
                metadata: payload.metadata,
            },
            payload.isPro,
            payload.isForge
        );
    }, [executeAnalysis, analysisState.isLoading]);
  
    useEffect(() => {
        if (currentView === 'scanner' && !scannerState.result && !scannerState.isLoading && !scannerState.error) {
            fetchMarketOpportunities();
        }
    }, [currentView, scannerState, fetchMarketOpportunities]);

    const handleAnalyzeOpportunity = useCallback(async (opportunityTicker: string, isPro: boolean) => {
        handleReset(false);
        window.location.hash = '#/analysis';
        setInitialTicker(opportunityTicker); 
        // Analysis will be triggered by the user from the InteractiveChart component.
        // We can pre-set the pro toggle state if desired, but this is handled within InteractiveChart now.
    }, [handleReset]);

    const handleImagePreview = useCallback((imageUrl: string) => {
        setFullScreenImage(imageUrl);
    }, []);
  
    const renderRightPanel = () => {
        if (analysisState.isLoading && !analysisState.result) return <SkeletonLoader />;
        if (analysisState.error) return <div className="flex items-center justify-center h-full"><ErrorDisplay message={analysisState.error.message} onRetry={analysisState.error.onRetry} details={analysisState.error.details} /></div>;
        if (analysisState.result) return <TitanReport result={analysisState.result} analyzedScreenshot={analysisState.analyzedScreenshot} isAdmin={showAdminTools} onUpgradeClick={() => setIsUpgradeModalOpen(true)} tier={analysisState.result.analysisTier || 'standard'} />;
        return (
         <div className="flex flex-col items-center justify-center text-center h-full text-slate-500 dark:text-brand-text-secondary animate-fade-in">
             <div className="relative w-24 h-24 mb-4 flex items-center justify-center">
               <div className="absolute inset-0 bg-brand-accent/10 rounded-full animate-pulse"></div>
               <LogoIcon className="h-12 w-12 text-slate-300 dark:text-brand-surface-light relative"/>
             </div>
             <h2 className="font-semibold text-xl text-slate-800 dark:text-white">Analysis Terminal</h2>
             <p className="text-sm mt-2 max-w-xs">Your analysis results will appear here.</p>
         </div>
       );
    };
    
    const renderLeftPanelContent = () => (
        <InteractiveChart
            key={initialTicker}
            initialTicker={initialTicker}
            isProUser={isProUser}
            tier={tier}
            onAnalyze={handleAnalysis}
            onUpgradeClick={() => setIsUpgradeModalOpen(true)}
            isLoading={analysisState.isLoading}
            onImagePreviewClick={handleImagePreview}
            analysisResult={analysisState.result}
            analyzedScreenshot={analysisState.analyzedScreenshot}
            onResetAnalysis={() => handleReset(false)}
        />
    );


    const NavTab: React.FC<{view: AppView; label: string; icon: React.ReactNode}> = ({ view, label, icon }) => (
        <a href={`#/${view}`} className={`tab-underline-anim flex items-center gap-x-2 px-4 py-3 font-semibold text-sm sm:text-base transition-colors duration-200 ${currentView === view ? 'active text-slate-900 dark:text-white' : 'text-slate-500 dark:text-brand-text-secondary hover:text-slate-800 dark:hover:text-white'}`} role="tab" aria-selected={currentView === view}>
          {icon} <span>{label}</span>
        </a>
    );

    const BottomNavBar = () => {
      const NavItem: React.FC<{view: AppView; label: string; icon: React.ReactNode}> = ({ view, label, icon }) => (
        <a href={`#/${view}`} className={`flex flex-col items-center justify-center gap-1 w-full py-2 transition-colors ${currentView === view ? 'text-brand-accent' : 'text-slate-500 dark:text-brand-text-secondary hover:text-brand-accent/70'}`}>
          {icon}
          <span className="text-xs font-semibold">{label}</span>
        </a>
      );
      return (
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/80 dark:bg-brand-bg/80 backdrop-blur-lg border-t border-slate-200 dark:border-brand-border z-40">
          <div className="flex justify-around items-center" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
            <NavItem view="analysis" label="Analysis" icon={<AnalysisIcon className="w-6 h-6"/>} />
            <NavItem view="scanner" label="Scanner" icon={<RadarIcon className="w-6 h-6"/>} />
            <NavItem view="market" label="Market" icon={<GlobeAltIcon className="w-6 h-6"/>} />
          </div>
        </nav>
      );
    };

    const mainContent = (() => {
      if (currentView === 'market') return <main className="w-full animate-fade-in"><Card className="p-4 sm:p-6 min-h-[70vh]"><MarketPulse onTickerSelect={(ticker) => { handleReset(true); setInitialTicker(ticker); window.location.hash = '#/analysis'; }} isAdmin={showAdminTools} /></Card></main>;
      if (currentView === 'scanner') {
        const showInitialLoader = scannerState.isLoading && !scannerState.result;
        const showInitialError = scannerState.error && !scannerState.result;

        return (
            <main className="w-full space-y-6 animate-fade-in"><div className="min-h-[70vh]">
                {showInitialLoader ? (
                    <div className="flex items-center justify-center h-full"><Loader type="scanning" /></div>
                ) : showInitialError ? (
                    <div className="flex items-center justify-center h-full"><ErrorDisplay message={scannerState.error!} onRetry={fetchMarketOpportunities} /></div>
                ) : scannerState.result ? (
                    <OpportunityList 
                        opportunities={scannerState.result.opportunities} 
                        lastUpdated={scannerState.result.lastUpdated} 
                        onAnalyze={handleAnalyzeOpportunity} 
                        isAdmin={showAdminTools} 
                        finnhubFetchStatus={scannerState.result.finnhubFetchStatus} 
                        isProUser={isProUser} 
                        onUpgrade={() => setIsUpgradeModalOpen(true)} 
                        fallback={scannerState.result.fallback} 
                        status={scannerState.result.status}
                        onRefresh={() => fetchMarketOpportunities(true)}
                        isRefreshing={scannerState.isLoading}
                    />
                ) : (
                    <div className="text-center text-slate-500 dark:text-brand-text-secondary animate-fade-in pt-16 h-full"><div className="relative w-24 h-24 mb-4 flex items-center justify-center mx-auto"><div className="absolute inset-0 bg-brand-accent-secondary/10 rounded-full animate-pulse"></div><RadarIcon className="h-12 h-12 text-slate-300 dark:text-brand-surface-light relative"/></div><h2 className="font-semibold text-xl text-slate-800 dark:text-white">Market Scanner</h2><p className="text-sm mt-2 max-w-xs mx-auto">The daily market scan has not completed yet, or no opportunities were found. Please check back later.</p></div>
                )}
            </div></main>
        );
      }
      return ( // Analysis View
        <main className="w-full h-full grid grid-cols-1 lg:grid-cols-3 gap-4 animate-fade-in">
            <div className="lg:col-span-1">
                <Card className="h-full flex flex-col">
                    <CardContent className="flex-1 flex flex-col">
                        {renderLeftPanelContent()}
                    </CardContent>
                </Card>
            </div>
            <div className="lg:col-span-2">
                <Card className="h-full flex flex-col">
                    <CardContent ref={rightPanelRef} className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
                        {renderRightPanel()}
                    </CardContent>
                </Card>
            </div>
        </main>
      );
    })();
    
    return (<><div className="w-full max-w-screen-2xl mx-auto flex flex-col flex-1 min-h-0">
        <header className="sticky top-0 z-30 bg-white/80 dark:bg-brand-bg/80 backdrop-blur-md rounded-xl border border-slate-200 dark:border-brand-border shadow-md dark:shadow-none shadow-slate-200/50 animate-fade-in"><div className="px-4"><div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-6">
                <a href="#/analysis" onClick={() => handleReset(true)} className="flex items-center cursor-pointer"><LogoIcon className="h-7 w-7 mr-2 text-brand-accent"/><h1 className="hidden sm:block text-xl font-bold tracking-tight text-slate-900 dark:text-white">TradeSignal <span className="text-brand-accent">AI</span></h1></a>
                <div className="hidden lg:flex items-center" role="tablist">
                    <NavTab view="analysis" label="Analysis" icon={<AnalysisIcon className="w-5 h-5"/>} />
                    <NavTab view="scanner" label="Market Scanner" icon={<RadarIcon className="w-5 h-5"/>} />
                    <NavTab view="market" label="Market Pulse" icon={<GlobeAltIcon className="w-5 h-5"/>} />
                </div>
            </div>
            <div className="flex items-center gap-2">
                {showAdminTools && <button onClick={openAdminPanel} className="flex items-center gap-2 text-sm font-semibold bg-white dark:bg-brand-surface text-slate-800 dark:text-brand-text px-3 py-2 rounded-md border border-slate-300 dark:border-brand-border hover:border-slate-400 dark:hover:border-brand-border-light transition-colors"><CogIcon className="w-5 h-5" /><span className="hidden sm:inline">Admin Panel</span></button>}
                {(tier === 'free' || tier === 'pro') && (
                    <button
                        onClick={() => setIsUpgradeModalOpen(true)}
                        className="flex items-center gap-2 text-sm font-semibold bg-gradient-to-r from-yellow-400 to-amber-500 text-slate-900 px-3 py-2 rounded-md hover:from-yellow-300 hover:to-amber-400 transition-all shadow-md hover:shadow-lg hover:shadow-yellow-500/30 transform hover:scale-105"
                    >
                        <StarIcon className="w-4 h-4" />
                        <span className="hidden sm:inline">Upgrade</span>
                    </button>
                )}
                {tier && (<div className="relative group"><span className={`px-3 py-1.5 text-xs font-bold uppercase rounded-md tracking-wider transition-colors cursor-help ${tier === 'ultimate' ? 'bg-yellow-400 text-slate-900' : tier === 'pro' ? 'bg-brand-accent text-slate-900 shadow-accent-glow' : 'bg-slate-200 dark:bg-brand-surface text-slate-600 dark:text-brand-text-secondary border border-slate-300 dark:border-brand-border'}`}>{tier}</span><div className="absolute bottom-full right-0 mb-2 w-48 p-2 bg-white dark:bg-slate-900 text-slate-600 dark:text-white text-xs rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10 border border-slate-200 dark:border-brand-border">{tier === 'pro' ? 'You have access to all Pro features, including enhanced AI analysis.' : tier === 'ultimate' ? 'You have access to all Ultimate features, including the Titan Forge engine.' : 'You are on the Free tier. Upgrade to unlock Pro features.'}</div></div>)}
                <div className="relative group"><button onClick={toggleTheme} className="w-9 h-9 bg-white dark:bg-brand-surface rounded-md flex items-center justify-center text-slate-500 dark:text-brand-text-secondary hover:text-slate-800 dark:hover:text-white border border-slate-300 dark:border-brand-border hover:border-slate-400 dark:hover:border-brand-accent transition-colors" aria-label="Toggle theme">{theme === 'dark' ? <SunIcon className="w-5 h-5"/> : <MoonIcon className="w-5 h-5" />}</button><div className="absolute bottom-full right-0 mb-2 px-2 py-1 bg-black text-white text-xs rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none border border-brand-border">Toggle Theme</div></div>
                <div className="relative group"><button onClick={handleLogout} className="w-9 h-9 bg-white dark:bg-brand-surface rounded-md flex items-center justify-center text-slate-500 dark:text-brand-text-secondary hover:text-slate-800 dark:hover:text-white border border-slate-300 dark:border-brand-border hover:border-slate-400 dark:hover:border-brand-accent transition-colors" aria-label="Logout"><LogoutIcon className="w-5 h-5" /></button><div className="absolute bottom-full right-0 mb-2 px-2 py-1 bg-black text-white text-xs rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none border border-brand-border">Logout</div></div>
            </div>
        </div></div>{(currentView === 'scanner' || currentView === 'market') && <LiveMarketTicker />}</header>
        <div className="flex-1 min-h-0 py-4">{mainContent}</div>
    </div>
    <BottomNavBar />
    {isUpgradeModalOpen && (<UpgradeModal onClose={() => setIsUpgradeModalOpen(false)} onUpgradeSuccess={handleUpgradeSuccess} />)}
    
    {fullScreenImage && (
        <Modal 
            onClose={() => setFullScreenImage(null)} 
            containerClassName="max-w-6xl w-full h-[90vh] flex flex-col !p-0"
        >
            <div className="flex-shrink-0 p-4 border-b border-brand-border flex items-center justify-center relative">
                 <h3 className="text-xl font-bold text-white text-center">Image Preview</h3>
            </div>
            <div className="flex-1 min-h-0 p-1 sm:p-2 bg-black/20">
                <img src={fullScreenImage} alt="Chart preview" className="object-contain w-full h-full" />
            </div>
        </Modal>
    )}
    </>);
}

export default Dashboard;