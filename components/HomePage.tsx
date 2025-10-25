import React, { Suspense } from 'react';
import { useTheme } from '../hooks/useTheme';
import { LogoIcon, ZapIcon, TargetIcon, ChevronRightIcon, SunIcon, MoonIcon, BrainIcon, RadarIcon, ChatBubbleLeftRightIcon, ChartBarSquareIcon, CheckCircleIcon, BuildingOffice2Icon, CubeIcon } from './icons';
import FaqAccordion from './FaqAccordion';
import LiveMarketTicker from './LiveMarketTicker';
import HeroVisual from './HeroVisual';
import IntelligenceVisual from './IntelligenceVisual';

interface HomePageProps {
    onGetStartedClick: () => void;
    onTermsClick: () => void;
    onPrivacyClick: () => void;
}

const faqData = [
    { question: "What is TradeSignal AI?", answer: "It's an AI-powered co-pilot for traders. It uses advanced machine learning to analyze trading charts, identify patterns, and generate actionable trading plans. It's designed to save you time and provide a data-driven second opinion on your trade ideas." },
    { question: "Is this financial advice?", answer: "No. TradeSignal AI is an informational tool, not a financial advisor. All signals and analyses are for informational purposes only. You are solely responsible for your own trading decisions and risk management." },
    { question: "What kind of charts work best?", answer: "The AI performs best with clear screenshots of candlestick or line charts. For optimal results, ensure the image is high-resolution and that key price action is clearly visible without too many overlapping custom indicators." },
    { question: "Who is this tool for?", answer: "It's designed for traders of all levels—from beginners seeking to understand chart analysis, to experienced traders wanting to accelerate their workflow and gain a new analytical perspective." }
];

const FeatureCard: React.FC<{ icon: React.ReactNode; title: string; description: string; children: React.ReactNode; }> = ({ icon, title, description, children }) => (
    <div className="feature-card relative bg-slate-50/50 dark:bg-[#1A202C]/60 rounded-xl p-6 overflow-hidden h-full flex flex-col">
        <div className="flex items-center gap-3">
            <div className="flex-shrink-0 w-10 h-10 bg-white dark:bg-brand-bg border border-slate-200 dark:border-white/10 rounded-lg flex items-center justify-center text-brand-accent">
                {icon}
            </div>
            <div>
                <h3 className="font-bold text-slate-900 dark:text-white">{title}</h3>
                <p className="text-sm text-slate-600 dark:text-brand-text-secondary">{description}</p>
            </div>
        </div>
        <div className="mt-4 flex-grow flex items-center justify-center">
            {children}
        </div>
    </div>
);

const AnalysisVisual = () => (
    <div className="w-full h-48 flex items-center justify-center bg-slate-200/50 dark:bg-brand-bg/50 rounded-lg p-4 overflow-hidden">
        <svg viewBox="0 0 120 80" className="w-full h-full">
            {/* Candles */}
            <g style={{ animation: 'draw-candle-wick 0.5s 0.2s ease-out forwards', transformOrigin: 'center' }}>
                <rect x="24" y="20" width="2" height="40" fill="#ef4444" />
            </g>
            <g style={{ animation: 'draw-candle-body 0.4s 0.3s ease-out forwards', transformOrigin: 'bottom' }}>
                <rect x="20" y="30" width="10" height="20" fill="#ef4444" />
            </g>
            
            <g style={{ animation: 'draw-candle-wick 0.5s 0.4s ease-out forwards', transformOrigin: 'center' }}>
                <rect x="44" y="35" width="2" height="20" fill="#22c55e" />
            </g>
            <g style={{ animation: 'draw-candle-body 0.4s 0.5s ease-out forwards', transformOrigin: 'bottom' }}>
                <rect x="40" y="45" width="10" height="5" fill="#22c55e" />
            </g>

            <g style={{ animation: 'draw-candle-wick 0.5s 0.6s ease-out forwards', transformOrigin: 'center' }}>
                <rect x="64" y="10" width="2" height="35" fill="#22c55e" />
            </g>
            <g style={{ animation: 'draw-candle-body 0.4s 0.7s ease-out forwards', transformOrigin: 'bottom' }}>
                <rect x="60" y="20" width="10" height="15" fill="#22c55e" />
            </g>

            <g style={{ animation: 'draw-candle-wick 0.5s 0.8s ease-out forwards', transformOrigin: 'center' }}>
                <rect x="84" y="5" width="2" height="15" fill="#22c55e" />
            </g>
            <g style={{ animation: 'draw-candle-body 0.4s 0.9s ease-out forwards', transformOrigin: 'bottom' }}>
                <rect x="80" y="10" width="10" height="5" fill="#22c55e" />
            </g>
        </svg>
    </div>
);

const ScannerVisual = () => (
    <div className="w-48 h-48 rounded-full bg-slate-200/50 dark:bg-brand-bg/50 flex items-center justify-center relative border border-slate-300 dark:border-brand-border">
        <div className="absolute inset-0 rounded-full border-t border-brand-accent/50 radar-sweep-line"></div>
        <div className="absolute inset-0 bg-brand-accent/5 rounded-full animate-pulse-subtle"></div>
        <div className="w-3/4 h-3/4 rounded-full bg-white dark:bg-brand-bg-dark border border-slate-300 dark:border-brand-border"></div>
        <div className="absolute top-[20%] left-[30%] w-3 h-3 bg-brand-success rounded-full animate-radar-blip" style={{ animationDelay: '0.5s' }}></div>
        <div className="absolute bottom-[25%] right-[25%] w-2.5 h-2.5 bg-brand-accent rounded-full animate-radar-blip" style={{ animationDelay: '1.5s' }}></div>
        <div className="absolute top-[40%] right-[15%] w-2 h-2 bg-brand-danger rounded-full animate-radar-blip" style={{ animationDelay: '2.5s' }}></div>
        <div className="absolute bottom-[15%] left-[20%] w-2 h-2 bg-amber-400 rounded-full animate-radar-blip" style={{ animationDelay: '3.5s' }}></div>
    </div>
);


const ChatVisual = () => (
    <div className="w-full max-w-sm h-48 bg-white dark:bg-brand-bg-dark rounded-md shadow-lg flex flex-col p-3 gap-2 border border-slate-300 dark:border-brand-border">
        <div className="flex items-center gap-2" style={{ animation: 'chat-bubble-in 0.5s 0.2s both' }}>
            <div className="w-6 h-6 rounded-full bg-brand-accent/20 flex-shrink-0"></div>
            <div className="h-4 flex-1 bg-slate-200 dark:bg-brand-surface rounded-lg"></div>
        </div>
        <div className="flex items-center justify-end gap-2" style={{ animation: 'chat-bubble-in 0.5s 0.7s both' }}>
            <div className="h-4 w-3/4 bg-brand-accent/50 rounded-lg"></div>
            <div className="w-6 h-6 rounded-full bg-slate-300 dark:bg-brand-surface flex-shrink-0"></div>
        </div>
        <div className="flex items-center gap-2" style={{ animation: 'chat-bubble-in 0.5s 1.2s both' }}>
            <div className="w-6 h-6 rounded-full bg-brand-accent/20 flex-shrink-0"></div>
            <div className="h-4 w-1/2 bg-slate-200 dark:bg-brand-surface rounded-lg"></div>
        </div>
    </div>
);

const HomePage: React.FC<HomePageProps> = React.memo(({ onGetStartedClick, onTermsClick, onPrivacyClick }) => {
    const { theme, toggleTheme } = useTheme();
    return (
        <div className="w-full">
            {/* Header */}
            <header className="sticky top-0 z-40 bg-white/80 dark:bg-brand-bg-dark/70 backdrop-blur-lg border-b border-slate-200 dark:border-brand-border/50">
                <div className="w-full max-w-7xl mx-auto px-4">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center">
                            <LogoIcon className="h-8 w-8 mr-2.5 text-brand-accent"/>
                            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                                <span className="hidden sm:inline">TradeSignal</span> <span className="text-brand-accent">AI</span>
                            </h1>
                        </div>
                        <div className="flex items-center gap-3">
                            <button
                                onClick={onGetStartedClick}
                                className="bg-white dark:bg-brand-surface text-slate-800 dark:text-brand-text font-semibold py-2 px-5 rounded-lg transition-all duration-300 border border-slate-200 dark:border-brand-border hover:bg-slate-100 dark:hover:bg-brand-surface-light text-sm"
                            >
                                Sign In
                            </button>
                            <div className="relative group">
                                <button onClick={toggleTheme} className="w-10 h-10 bg-white dark:bg-brand-surface rounded-lg flex items-center justify-center text-slate-500 dark:text-brand-text-secondary hover:text-slate-800 dark:hover:text-white border border-slate-200 dark:border-brand-border hover:bg-slate-100 dark:hover:bg-brand-surface-light transition-colors" aria-label="Toggle theme">
                                    {theme === 'dark' ? <SunIcon className="w-5 h-5"/> : <MoonIcon className="w-5 h-5" />}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                <LiveMarketTicker />
            </header>

            {/* Main Content */}
            <main>
                {/* Hero Section */}
                <section className="relative py-20 sm:py-28 text-center overflow-hidden">
                     <div className="absolute inset-0 -z-10 hero-grid-bg"></div>
                     <div className="absolute inset-x-0 top-0 h-[500px] bg-gradient-to-b from-white via-white/80 to-transparent dark:from-brand-bg-dark dark:via-brand-bg-dark/80 dark:to-transparent -z-10"></div>
                     <div className="w-full max-w-7xl mx-auto px-4">
                        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-slate-900 dark:text-white leading-tight tracking-tighter animate-slide-in-up bg-clip-text text-transparent bg-gradient-to-br from-slate-900 to-slate-600 dark:from-white dark:to-slate-300">
                            Your AI Co-Pilot for Market Mastery
                        </h1>
                        <p className="max-w-2xl mx-auto mt-6 text-base sm:text-lg text-slate-600 dark:text-brand-text-secondary animate-slide-in-up" style={{ animationDelay: '200ms' }}>
                            Ditch the guesswork. Leverage our proprietary AI to analyze any chart, uncover high-conviction opportunities, and execute with data-driven confidence.
                        </p>
                        <div className="mt-10 animate-slide-in-up" style={{ animationDelay: '400ms' }}>
                            <button
                                onClick={onGetStartedClick}
                                className="bg-gradient-to-r from-brand-accent to-sky-400 text-white font-bold py-3.5 px-8 rounded-lg transition-all duration-300 text-lg hover:shadow-xl hover:shadow-brand-accent/30 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-brand-accent-glow relative group overflow-hidden inline-flex items-center shadow-lg shadow-brand-accent/20"
                            >
                                <span className="absolute w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shine -translate-x-full transition-transform duration-1000 group-hover:translate-x-full"></span>
                                <span className="relative">Start Analyzing Free</span>
                                <ChevronRightIcon className="w-5 h-5 ml-2 relative transition-transform group-hover:translate-x-1" />
                            </button>
                        </div>
                        <div className="mt-20 max-w-4xl mx-auto animate-fade-in" style={{ animationDelay: '600ms', perspective: '1000px' }}>
                           <HeroVisual />
                        </div>
                    </div>
                </section>
                
                <section className="py-16 sm:py-24 bg-slate-50 dark:bg-brand-bg/50 overflow-hidden border-y border-slate-200 dark:border-brand-border">
                    <div className="w-full max-w-7xl mx-auto px-4">
                        <div className="text-center mb-12 sm:mb-16">
                             <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">The AI Edge, Distilled</h2>
                             <p className="max-w-xl mx-auto mt-4 text-slate-600 dark:text-brand-text-secondary">Go from question to conviction with a suite of AI-powered tools designed for clarity and speed.</p>
                        </div>
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            <FeatureCard icon={<ZapIcon className="w-6 h-6" />} title="Instant Analysis" description="From chart to trade plan in seconds.">
                                <AnalysisVisual />
                            </FeatureCard>
                            <FeatureCard icon={<RadarIcon className="w-6 h-6" />} title="Market Scanner" description="Find AI-vetted opportunities daily.">
                                <ScannerVisual />
                            </FeatureCard>
                            <FeatureCard icon={<ChatBubbleLeftRightIcon className="w-6 h-6" />} title="AI Co-Pilot" description="Ask questions, get answers.">
                                <ChatVisual />
                            </FeatureCard>
                        </div>
                    </div>
                </section>
                
                <section className="py-16 sm:py-24">
                    <div className="w-full max-w-7xl mx-auto px-4">
                        <div className="grid md:grid-cols-2 gap-12 items-center">
                            <div className="max-w-md">
                                <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">Institutional-Grade Intelligence For All</h2>
                                <p className="text-slate-600 dark:text-brand-text-secondary mt-4">Go beyond simple signals. Our AI synthesizes multiple layers of data—technicals, fundamentals, on-chain metrics, and sentiment—to give you a complete intelligence report for every analysis.</p>
                                <ul className="mt-6 space-y-3 text-slate-700 dark:text-brand-text">
                                    <li className="flex items-center gap-3"><CheckCircleIcon className="w-5 h-5 text-brand-accent flex-shrink-0" /><span>Multi-Timeframe Analysis</span></li>
                                    <li className="flex items-center gap-3"><CheckCircleIcon className="w-5 h-5 text-brand-accent flex-shrink-0" /><span>Fundamental & On-Chain Data</span></li>
                                    <li className="flex items-center gap-3"><CheckCircleIcon className="w-5 h-5 text-brand-accent flex-shrink-0" /><span>Adversarial Stress Testing</span></li>
                                </ul>
                            </div>
                            <div className="relative h-96">
                               <IntelligenceVisual />
                           </div>
                        </div>
                    </div>
                </section>
                
                <section className="py-16 sm:py-24 bg-slate-50 dark:bg-brand-bg/50 border-y border-slate-200 dark:border-brand-border">
                    <div className="w-full max-w-7xl mx-auto px-4">
                        <div className="text-center mb-12 sm:mb-16"><h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">Your Questions, Answered</h2></div>
                        <div className="max-w-3xl mx-auto space-y-4">{faqData.map((faq, index) => (<FaqAccordion key={index} question={faq.question}>{faq.answer}</FaqAccordion>))}</div>
                    </div>
                </section>

                <section className="py-16 sm:py-24">
                     <div className="w-full max-w-7xl mx-auto px-4"><div className="bg-gradient-to-r from-brand-accent to-brand-accent-secondary rounded-2xl py-16 px-8 text-center relative overflow-hidden"><div className="absolute inset-0 bg-hero-pattern opacity-10"></div><h2 className="text-3xl sm:text-4xl font-bold text-white relative">Stop Trading Blind. Start Winning.</h2><p className="mt-4 text-blue-200 dark:text-indigo-100 max-w-xl mx-auto relative">Your AI co-pilot is waiting to help you find your edge. The market doesn't wait, and neither should you.</p><div className="mt-8 relative"><button onClick={onGetStartedClick} className="bg-white text-slate-900 font-bold py-3.5 px-8 rounded-lg transition-all duration-300 text-lg hover:bg-cyan-200 transform hover:scale-105">Claim My Free Account</button></div></div></div>
                </section>
            </main>

             <footer className="text-center mt-8 mb-12 text-slate-500 dark:text-brand-text-secondary text-xs">
                <p>&copy; {new Date().getFullYear()} TradeSignal AI. All Rights Reserved. | <button onClick={onTermsClick} className="underline hover:text-brand-accent transition-colors">Terms of Service</button> | <button onClick={onPrivacyClick} className="underline hover:text-brand-accent transition-colors">Privacy Policy</button></p>
            </footer>
        </div>
    );
});

export default HomePage;