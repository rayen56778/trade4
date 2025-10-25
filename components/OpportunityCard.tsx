
import React from 'react';
import { OpportunitySummary, OpportunityType } from '../types';
import { AnalysisIcon, BuildingOffice2Icon, CashIcon, TrendingUpIcon, ArrowsUpDownIcon, PuzzlePieceIcon, ChartBarIcon } from './icons';
import { formatLargeNumber, formatPercent, formatPrice, formatVolume } from '../utils/formatters';

interface OpportunityCardProps {
    opportunity: OpportunitySummary;
    onAnalyzeClick: (opp: OpportunitySummary) => void;
    delay: number;
}

const typeConfig: { [key in OpportunityType]: { label: string; Icon: React.FC<any>; color: string; progressColor: string } } = {
    momentum: { label: 'Strong Momentum', Icon: TrendingUpIcon, color: 'text-brand-success', progressColor: 'text-brand-success' },
    reversal: { label: 'Reversal Pattern', Icon: ArrowsUpDownIcon, color: 'text-amber-400', progressColor: 'text-amber-400' },
    breakout: { label: 'Potential Breakout', Icon: AnalysisIcon, color: 'text-brand-accent', progressColor: 'text-brand-accent' },
    confluence: { label: 'Indicator Confluence', Icon: PuzzlePieceIcon, color: 'text-brand-accent-secondary', progressColor: 'text-indigo-400' },
    volume_spike: { label: 'Unusual Volume', Icon: ChartBarIcon, color: 'text-purple-400', progressColor: 'text-purple-400' },
};

const OpportunityCard: React.FC<OpportunityCardProps> = ({ opportunity, onAnalyzeClick, delay }) => {
    const config = typeConfig[opportunity.type] || typeConfig.momentum;
    const { label, Icon, color, progressColor } = config;
    const isUp = opportunity.changes >= 0;
    const priceColor = isUp ? 'text-brand-success' : 'text-brand-danger';
    const scoreValue = Math.round(opportunity.score * 100);

    const gaugeRef = React.useRef<HTMLDivElement>(null);
    React.useEffect(() => {
        const gauge = gaugeRef.current;
        if (gauge) {
            const timeoutId = setTimeout(() => {
                gauge.style.setProperty('--value', scoreValue.toString());
            }, 100 + delay * 100); // Stagger animation start
            return () => clearTimeout(timeoutId);
        }
    }, [scoreValue, delay]);

    return (
        <div className="bg-brand-surface/50 border border-brand-border rounded-xl p-4 animate-slide-in-up flex flex-col transition-all duration-300 hover:border-brand-accent/50 hover:shadow-accent-glow" style={{ animationDelay: `${delay * 75}ms` }}>
            <div className="flex justify-between items-start gap-4">
                <div className="flex-1">
                    <p className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${color}`}><Icon className="w-4 h-4"/> {label}</p>
                    <h3 className="text-2xl font-bold text-white">{opportunity.ticker}</h3>
                    <p className="text-sm text-brand-text-secondary truncate">{opportunity.companyName}</p>
                </div>
                <div ref={gaugeRef} className={`radial-progress ${progressColor}`} style={{ '--size': '4rem', '--thickness': '0.5rem' } as React.CSSProperties}>
                    <div className="text-center">
                         <p className="text-lg font-bold font-mono text-white">{scoreValue}</p>
                    </div>
                </div>
            </div>
            
             <div className="flex items-baseline justify-between my-3 pt-3 border-t border-brand-border">
                <div>
                     <p className="text-xs text-brand-text-secondary">Last Price</p>
                     <p className="font-mono text-xl font-semibold text-white">${formatPrice(opportunity.price)}</p>
                </div>
                <div className="text-right">
                    <p className="text-xs text-brand-text-secondary">24h Change</p>
                    <p className={`font-mono font-semibold ${priceColor}`}>{formatPercent(opportunity.changesPercentage)}</p>
                </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div className="flex items-start gap-2">
                    <CashIcon className="w-4 h-4 text-brand-text-secondary flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="text-brand-text-secondary">Market Cap</p>
                        <p className="font-semibold text-white">{formatLargeNumber(opportunity.marketCap)}</p>
                    </div>
                </div>
                 <div className="flex items-start gap-2">
                    <ChartBarIcon className="w-4 h-4 text-brand-text-secondary flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="text-brand-text-secondary">Volume</p>
                        <p className="font-semibold text-white">{formatVolume(opportunity.volume)}</p>
                    </div>
                </div>
                <div className="flex items-start gap-2">
                    <BuildingOffice2Icon className="w-4 h-4 text-brand-text-secondary flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="text-brand-text-secondary">Sector</p>
                        <p className="font-semibold text-white truncate">{opportunity.sector || 'N/A'}</p>
                    </div>
                </div>
            </div>

            <p className="text-sm text-brand-text my-4 flex-grow">{opportunity.reason}</p>

            {opportunity.technicalSummary && opportunity.technicalSummary !== 'N/A' && (
                <div className="mb-4 pt-3 border-t border-brand-border">
                  <h4 className="text-xs font-semibold text-brand-text-secondary mb-1">Technical Summary</h4>
                  <p className="text-sm text-brand-text">{opportunity.technicalSummary}</p>
                </div>
            )}
            
            <button
                onClick={() => onAnalyzeClick(opportunity)}
                className="w-full bg-brand-accent text-slate-900 font-bold py-2.5 px-4 rounded-lg transition-all duration-300 flex items-center justify-center text-base hover:enabled:bg-cyan-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-surface focus:ring-brand-accent"
            >
                <AnalysisIcon className="w-5 h-5 mr-2" />
                Analyze {opportunity.ticker}
            </button>
        </div>
    );
};

export default OpportunityCard;
