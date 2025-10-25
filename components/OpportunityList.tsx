

import React, { useState, useMemo } from 'react';
import { OpportunitySummary, FinnhubFetchStatus, OpportunityType } from '../types';
import OpportunityCard from './OpportunityCard';
import LockedFeature from './LockedFeature';
import FinnhubStatusDisplay from './FinnhubStatusDisplay';
import { RadarIcon, AdjustmentsHorizontalIcon, WarningIcon, ResetIcon, SpinnerIcon } from './icons';

interface OpportunityListProps {
    opportunities: OpportunitySummary[];
    lastUpdated: string;
    onAnalyze: (ticker: string, isPro: boolean) => void;
    isAdmin: boolean;
    finnhubFetchStatus?: FinnhubFetchStatus;
    isProUser: boolean;
    onUpgrade: () => void;
    fallback?: boolean;
    status?: 'ok' | 'cache_not_ready' | 'no_opportunities';
    onRefresh: () => void;
    isRefreshing: boolean;
}

const filterOptions: { label: string; value: OpportunityType | 'all' }[] = [
    { label: 'All', value: 'all' },
    { label: 'Momentum', value: 'momentum' },
    { label: 'Reversal', value: 'reversal' },
    { label: 'Breakout', value: 'breakout' },
    { label: 'Confluence', value: 'confluence' },
    { label: 'Volume Spike', value: 'volume_spike' },
];

const OpportunityList: React.FC<OpportunityListProps> = ({ opportunities, lastUpdated, onAnalyze, isAdmin, finnhubFetchStatus, isProUser, onUpgrade, fallback, status, onRefresh, isRefreshing }) => {
    const [filter, setFilter] = useState<OpportunityType | 'all'>('all');

    const handleAnalyzeClick = (opp: OpportunitySummary) => {
        onAnalyze(opp.ticker, true); // Scanner opportunities are always analyzed with Pro
    };

    const filteredOpportunities = useMemo(() => {
        if (filter === 'all') return opportunities;
        return opportunities.filter(opp => opp.type === filter);
    }, [opportunities, filter]);

    if (!isProUser) {
        return (
            <div className="h-[60vh] flex items-center justify-center">
                <LockedFeature 
                    title="Market Scanner"
                    description="The Market Scanner is a Pro feature. Upgrade your account to get daily AI-curated trading opportunities."
                    onUpgrade={onUpgrade}
                />
            </div>
        );
    }

    const renderContent = () => {
        if (status === 'cache_not_ready') {
            return (
                <div className="text-center text-slate-500 dark:text-brand-text-secondary animate-fade-in pt-16 h-full flex flex-col items-center justify-center min-h-[40vh]">
                    <div className="relative w-24 h-24 mb-4 flex items-center justify-center mx-auto">
                        <div className="absolute inset-0 bg-brand-accent-secondary/10 rounded-full animate-pulse"></div>
                        <RadarIcon className="h-12 w-12 text-slate-300 dark:text-brand-surface-light relative"/>
                    </div>
                    <h2 className="font-semibold text-xl text-slate-800 dark:text-white">Daily Scan in Progress...</h2>
                    <p className="text-sm mt-2 max-w-sm mx-auto">The AI is currently analyzing the market. The first set of opportunities for today should be available shortly. Please check back in a few minutes.</p>
                </div>
            );
        }

        if (filteredOpportunities.length > 0) {
            return (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredOpportunities.map((opp, index) => (
                        <OpportunityCard key={opp.ticker} opportunity={opp} onAnalyzeClick={() => handleAnalyzeClick(opp)} delay={index} />
                    ))}
                </div>
            );
        }

        return (
            <div className="text-center text-slate-500 dark:text-brand-text-secondary animate-fade-in pt-16 h-full flex flex-col items-center justify-center min-h-[40vh]">
                 <div className="relative w-24 h-24 mb-4 flex items-center justify-center mx-auto">
                    <div className="absolute inset-0 bg-slate-400/10 rounded-full"></div>
                    <RadarIcon className="h-12 w-12 text-slate-300 dark:text-brand-surface-light relative"/>
                </div>
                <h2 className="font-semibold text-xl text-slate-800 dark:text-white">No Opportunities Found</h2>
                <p className="text-sm mt-2 max-w-sm mx-auto">
                    {filter === 'all'
                      ? "The daily scan did not identify any high-conviction opportunities. Markets may be consolidating or lacking clear signals."
                      : `No opportunities of type "${filter}" were found in today's scan. Try selecting 'All' to see all available signals.`
                    }
                </p>
            </div>
        );
    };
    
    return (
        <div className="space-y-6">
            <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <RadarIcon className="w-8 h-8 text-slate-500 dark:text-brand-text-secondary"/>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Market Scanner</h1>
                        <p className="text-xs text-slate-500 dark:text-brand-text-secondary">
                           Daily opportunities last updated: {new Date(lastUpdated).toLocaleString()}
                        </p>
                    </div>
                </div>
                 <div className="flex items-center gap-2 self-end sm:self-center">
                    {isAdmin && (
                        <button
                            onClick={onRefresh}
                            disabled={isRefreshing}
                            className="flex items-center gap-2 text-sm font-semibold bg-white dark:bg-brand-surface text-slate-800 dark:text-brand-text px-3 py-2 rounded-md border border-slate-300 dark:border-brand-border hover:border-slate-400 dark:hover:border-brand-border-light transition-colors disabled:opacity-50 disabled:cursor-wait"
                        >
                            {isRefreshing ? <SpinnerIcon className="w-4 h-4" /> : <ResetIcon className="w-4 h-4" />}
                            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
                        </button>
                    )}
                    {isAdmin && finnhubFetchStatus && (
                        <FinnhubStatusDisplay status={finnhubFetchStatus} serviceName="Market Scanner" />
                    )}
                </div>
            </header>

            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-brand-border">
                <AdjustmentsHorizontalIcon className="w-5 h-5 text-slate-400 dark:text-brand-text-secondary ml-2 flex-shrink-0" />
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                    {filterOptions.map(option => (
                        <button
                            key={option.value}
                            onClick={() => setFilter(option.value)}
                            className={`px-3 py-2 text-sm font-semibold rounded-t-md transition-colors whitespace-nowrap ${
                                filter === option.value
                                ? 'text-brand-accent border-b-2 border-brand-accent'
                                : 'text-slate-500 dark:text-brand-text-secondary hover:text-slate-900 dark:hover:text-white'
                            }`}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            </div>
            
            {renderContent()}
        </div>
    );
};

export default OpportunityList;