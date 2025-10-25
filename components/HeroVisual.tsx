import React, { useRef, useEffect } from 'react';
import AnimatedCounter from './AnimatedCounter';
import { BuyIcon } from './icons';

const analysisData = {
    asset: "BTC/USD",
    signal: "BUY",
    confidence: 88,
    entry: "$112.5k",
    stop: "$110.5k",
    target: "$118.5k"
};

const HeroVisual: React.FC = () => {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            const container = containerRef.current;
            if (!container) return;
            const { left, top, width, height } = container.getBoundingClientRect();
            const x = (e.clientX - left - width / 2) / (width / 2);
            const y = (e.clientY - top - height / 2) / (height / 2);
            const rotateX = -y * 5; // Max 5 degrees rotation
            const rotateY = x * 5;  // Max 5 degrees rotation
            container.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.05)`;
        };

        const handleMouseLeave = () => {
            const container = containerRef.current;
            if (!container) return;
            container.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)`;
        };
        
        const parent = containerRef.current?.parentElement;
        if (parent) {
            parent.addEventListener('mousemove', handleMouseMove);
            parent.addEventListener('mouseleave', handleMouseLeave);

            return () => {
                parent.removeEventListener('mousemove', handleMouseMove);
                parent.removeEventListener('mouseleave', handleMouseLeave);
            };
        }
    }, []);

    return (
        <div ref={containerRef} className="relative group max-w-xl mx-auto animate-float" style={{ transition: 'transform 0.2s ease-out' }}>
            <div className="absolute -inset-px bg-gradient-to-r from-brand-accent to-brand-accent-secondary rounded-xl blur-md opacity-50 group-hover:opacity-75 transition-opacity duration-500"></div>
            <div className="relative bg-brand-bg-dark/80 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl shadow-black/20">
                <div className="absolute w-full h-full overflow-hidden rounded-xl">
                    <span className="absolute w-full h-full -translate-x-full animate-shine bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-1000 group-hover:translate-x-full"></span>
                </div>
                <div className="p-4 sm:p-5">
                    <div className="flex items-center justify-between animate-fade-in" style={{ animationDelay: '800ms' }}>
                        <div>
                            <p className="text-sm font-semibold text-brand-text-secondary">AI Analysis Preview</p>
                            <h3 className="text-2xl font-bold text-white">{analysisData.asset}</h3>
                        </div>
                        <span className="px-3 py-1 text-sm font-bold rounded-full bg-brand-success/10 text-brand-success border border-brand-success/20 inline-flex items-center gap-2">
                           <BuyIcon className="w-4 h-4" /> {analysisData.signal}
                        </span>
                    </div>

                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                        <div className="space-y-3">
                            <div className="animate-slide-in-up" style={{ animationDelay: '1000ms' }}>
                                <p className="text-xs font-semibold text-brand-text-secondary uppercase tracking-wider">Confidence</p>
                                <p className="text-4xl font-bold font-mono text-white">
                                    <AnimatedCounter endValue={analysisData.confidence} startDelay={1200} />%
                                </p>
                            </div>
                            <div className="animate-slide-in-up" style={{ animationDelay: '1100ms' }}>
                                <p className="text-xs font-semibold text-brand-text-secondary">Entry / Stop / Target</p>
                                <p className="text-lg font-semibold font-mono text-brand-text">
                                    {analysisData.entry} / <span className="text-brand-danger">{analysisData.stop}</span> / <span className="text-brand-success">{analysisData.target}</span>
                                </p>
                            </div>
                        </div>

                        <div className="h-32 w-full bg-black/20 rounded-lg p-2 animate-fade-in relative overflow-hidden" style={{ animationDelay: '1200ms' }}>
                            {/* New Radar sweep element */}
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-full h-full rounded-full border-t border-brand-accent/30 radar-sweep-line" style={{ animationDuration: '3s' }}></div>
                            </div>

                            {/* Existing SVG chart */}
                            <svg className="w-full h-full relative" viewBox="0 0 100 50" preserveAspectRatio="none">
                                <path d="M 0 40 L 10 35 L 20 42 L 30 30 L 40 25 L 50 35 L 60 20 L 70 22 L 80 10 L 90 15 L 100 20" fill="none" stroke="url(#lineGradient)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ strokeDasharray: 200, strokeDashoffset: 200, animation: 'draw-line 2s 1.4s ease-out forwards' }} />
                                <defs>
                                    <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                        <stop offset="0%" stopColor="#818cf8" />
                                        <stop offset="100%" stopColor="#3b82f6" />
                                    </linearGradient>
                                </defs>
                            </svg>
                            {/* New data feed element */}
                            <div className="absolute top-2 right-2 text-right text-[10px] font-mono text-brand-text-secondary leading-tight opacity-70">
                                <p>STREAM: LIVE</p>
                                <p className="text-brand-success">+0.25%</p>
                                <p>VOL: 3.45M</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default HeroVisual;