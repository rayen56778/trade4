import React, { useState, useEffect } from 'react';
import { MarketIndex } from '../types';
import { getMarketTickerData } from '../services/analysisService';
import { TrendingUpIcon, TrendingDownIcon, MinusIcon } from './icons';
import { formatPercent } from '../utils/formatters';

const TickerItem: React.FC<{ item: MarketIndex }> = ({ item }) => {
    const isUp = item.changes >= 0;
    const isFlat = item.changes === 0;
    const colorClass = isUp ? 'text-brand-success' : 'text-brand-danger';
    const Icon = isFlat ? MinusIcon : isUp ? TrendingUpIcon : TrendingDownIcon;

    return (
        <div className="flex items-center gap-4 px-6 flex-shrink-0">
            <span className="font-semibold text-slate-700 dark:text-brand-text text-sm">{item.indexName}</span>
            <div className="flex items-baseline gap-1.5">
                <span className="font-mono text-slate-900 dark:text-white">{item.price.toFixed(2)}</span>
                <div className={`flex items-center font-semibold text-xs ${isFlat ? 'text-brand-text-secondary' : colorClass}`}>
                    <Icon className="w-4 h-4 mr-0.5" title={isUp ? 'Trending Up' : 'Trending Down'} />
                    <span>{formatPercent(item.changesPercentage)}</span>
                </div>
            </div>
        </div>
    );
};


const LiveMarketTicker: React.FC = () => {
    const [marketData, setMarketData] = useState<MarketIndex[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    
    useEffect(() => {
        const fetchData = async () => {
            try {
                const data = await getMarketTickerData();
                // Only use indexes with valid price data
                const validIndexes = data.filter(index => typeof index.price === 'number' && index.price > 0);
                setMarketData(validIndexes);
            } catch (error) {
                console.error("Failed to fetch market ticker data:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
        const intervalId = setInterval(fetchData, 65000); // Poll every 65 seconds
        return () => clearInterval(intervalId); // Cleanup on unmount
    }, []);

    if (isLoading) {
        return (
            <div className="w-full bg-white/80 dark:bg-brand-bg-dark/50 border-y border-slate-200 dark:border-brand-border h-[40px] animate-pulse"></div>
        );
    }

    if (marketData.length === 0) {
        return null; // Don't render if there's no data
    }

    // Duplicate the data to create a seamless loop
    const tickerItems = [...marketData, ...marketData];

    return (
        <div className="w-full bg-white/80 dark:bg-brand-bg-dark/50 border-y border-slate-200 dark:border-brand-border h-[40px] overflow-hidden relative group animate-fade-in">
             <div className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-white dark:from-brand-bg-dark to-transparent z-10"></div>
             <div className="absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-white dark:from-brand-bg-dark to-transparent z-10"></div>
            <div className="flex items-center h-full animate-marquee group-hover:[animation-play-state:paused]">
                {tickerItems.map((item, index) => (
                    <TickerItem key={`${item.ticker}-${index}`} item={item} />
                ))}
            </div>
        </div>
    );
};

export default LiveMarketTicker;