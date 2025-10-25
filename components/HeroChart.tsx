import React, { useEffect, useRef } from 'react';
import AnimatedCounter from './AnimatedCounter';
import { EntryIcon, StopLossIcon, TakeProfitIcon, BuyIcon } from './icons';

const analysisData = {
    asset: "BTC/USD",
    signal: "BUY",
    confidence: 88,
    entryZone: "$112,000 - $113,000",
    stopLoss: "$110,500",
    takeProfit: "$118,500",
    thesis: "Bitcoin shows renewed bullish strength after retesting key support, indicating a probable move towards higher resistance levels."
};

const signalConfig = {
    BUY: {
        '--progress-color': '#22c55e', // brand-success
        '--progress-color-faded': 'rgba(34,197,94,0.1)',
        text: 'text-brand-success',
        border: 'border-brand-success/20',
        bg: 'bg-brand-success/10',
        icon: <BuyIcon className="w-4 h-4" />
    }
};

const TradePlanLevel: React.FC<{ icon: React.ReactNode; label: string; value: string; colorClass?: string; isLast: boolean; delay: number; }> = ({ icon, label, value, colorClass = 'text-white', isLast, delay }) => {
    const dotColor = colorClass.replace('text-', 'bg-');
    return (
        <div className="relative pl-8 animate-slide-in-up" style={{ animationDelay: `${delay}ms` }}>
            {!isLast && <div className="absolute left-[7px] top-6 h-full w-px bg-brand-accent/20"></div>}
            
            <div className={`absolute left-0 top-2 w-4 h-4 rounded-full bg-brand-bg-dark border-2 ${levelBorderColor(colorClass)} flex items-center justify-center`}>
                 <div className={`w-1.5 h-1.5 rounded-full ${dotColor}`}></div>
            </div>
            
            <p className="text-xs text-brand-text-secondary">{label}</p>
            <p className={`font-semibold font-mono text-lg ${colorClass}`}>{value}</p>
        </div>
    );
};

const levelBorderColor = (colorClass: string) => {
    if (colorClass.includes('success')) return 'border-brand-success/50';
    if (colorClass.includes('danger')) return 'border-brand-danger/50';
    return 'border-brand-accent/50';
}


const HeroChart: React.FC = () => {
    const confidenceValue = analysisData.confidence;
    const config = signalConfig.BUY;

    const gaugeRef = useRef<SVGCircleElement>(null);
    const glowRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const progressCircle = gaugeRef.current;
        const glow = glowRef.current;
        if (progressCircle && glow) {
            const radius = progressCircle.r.baseVal.value;
            const circumference = 2 * Math.PI * radius;
            const offset = circumference - (confidenceValue / 100) * circumference;

            const timeoutId = setTimeout(() => {
                progressCircle.style.strokeDashoffset = offset.toString();
                glow.style.opacity = '0.25';
            }, 500);

            return () => clearTimeout(timeoutId);
        }
    }, [confidenceValue]);


    return (
        <div className="relative w-full max-w-2xl mx-auto">
            <div className="absolute -inset-4 bg-gradient-to-br from-brand-accent to-indigo-500 rounded-2xl opacity-30 blur-3xl animate-hero-glow"></div>
            <div className="relative bg-gradient-to-br from-[#1A202C]/80 to-[#11151C]/80 backdrop-blur-2xl border border-white/10 rounded-xl shadow-glass transform transition-transform duration-500 hover:scale-[1.02]">
                
                <div className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                        {/* Left Column: Gauge */}
                        <div className="flex flex-col items-center justify-center">
                             <div className="text-center animate-fade-in" style={{ animationDelay: '100ms' }}>
                                <p className="text-sm font-semibold tracking-wider uppercase bg-clip-text text-transparent bg-gradient-to-b from-blue-300 to-blue-500">AI Analysis Preview</p>
                                <h3 className="text-2xl font-bold text-white">{analysisData.asset}</h3>
                            </div>
                            <div className="my-6 animate-slide-in-up" style={{ animationDelay: '300ms' }}>
                                <div className="ai-gauge" style={config as React.CSSProperties}>
                                    <div ref={glowRef} className="ai-gauge-glow"></div>
                                    <svg viewBox="0 0 160 160">
                                        <circle className="ai-gauge-track" cx="80" cy="80" r="70"></circle>
                                        <circle
                                            ref={gaugeRef}
                                            className="ai-gauge-progress"
                                            cx="80"
                                            cy="80"
                                            r="70"
                                        ></circle>
                                    </svg>
                                    <div className="ai-gauge-inner"></div>
                                    <div className="text-center relative">
                                        <AnimatedCounter endValue={confidenceValue} className="text-4xl font-bold font-mono text-white" />
                                        <span className="text-2xl font-bold text-white">%</span>
                                        <p className="text-xs font-semibold text-brand-text-secondary uppercase tracking-wider">Confidence</p>
                                    </div>
                                </div>
                            </div>
                            <span className={`px-3 py-1.5 text-base font-bold rounded-full ${config.bg} ${config.text} ${config.border} inline-flex items-center gap-2 animate-fade-in`} style={{ animationDelay: '400ms' }}>
                                {config.icon}
                                {analysisData.signal}
                            </span>
                        </div>

                        {/* Right Column: Trade Plan */}
                        <div className="space-y-6">
                           <TradePlanLevel icon={<EntryIcon className="w-5 h-5"/>} label="Entry Zone" value={analysisData.entryZone} colorClass="text-brand-accent" isLast={false} delay={600} />
                           <TradePlanLevel icon={<TakeProfitIcon className="w-5 h-5"/>} label="Primary Target" value={analysisData.takeProfit} colorClass="text-brand-success" isLast={false} delay={700} />
                           <TradePlanLevel icon={<StopLossIcon className="w-5 h-5"/>} label="Stop-Loss" value={analysisData.stopLoss} colorClass="text-brand-danger" isLast={true} delay={800} />
                        </div>
                    </div>
                </div>

                <div className="p-6 bg-black/20 border-t border-white/10 rounded-b-xl animate-fade-in" style={{ animationDelay: '1000ms' }}>
                    <p className="text-sm font-semibold text-brand-text-secondary">AI Thesis:</p>
                    <p className="text-base text-white italic mt-1">"{analysisData.thesis}"</p>
                </div>
            </div>
        </div>
    );
};

export default HeroChart;