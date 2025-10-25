import React, { useState, useEffect, useCallback, useRef } from 'react';
import { MarketPulseData, MarketNews, MarketIndex, EarningsEvent, CryptoData } from '../types';
import { getMarketPulseData, getNewsByCategory } from '../services/analysisService';
import { GlobeAltIcon, ResetIcon, WarningIcon, AnalysisIcon, NewspaperIcon, TrendingUpIcon, TrendingDownIcon, SpinnerIcon, BtcIcon, EthIcon, CalendarIcon } from './icons';
import FinnhubStatusDisplay from './FinnhubStatusDisplay';
import { formatPercent, formatPrice, formatLargeNumber } from '../utils/formatters';


interface MarketPulseProps {
  onTickerSelect: (ticker: string) => void;
  isAdmin: boolean;
}

const REFRESH_INTERVAL_MS = 65000; // 65 seconds
type NewsCategory = 'general' | 'forex' | 'crypto' | 'merger';

// --- RENDER COMPONENTS ---

const IndexCard: React.FC<{ index: MarketIndex }> = React.memo(({ index }) => {
    const isUp = index.changes >= 0;
    const colorClass = isUp ? 'text-brand-success' : 'text-brand-danger';
    
    return (
        <div className="bg-slate-100 dark:bg-brand-bg/50 border border-slate-200 dark:border-brand-border rounded-lg p-3">
            <p className="font-bold text-slate-900 dark:text-white truncate text-sm" title={index.indexName}>{index.indexName}</p>
            <p className="text-xl font-mono font-semibold text-slate-900 dark:text-white mt-1">{formatPrice(index.price)}</p>
            <div className={`flex items-baseline gap-1.5 text-sm font-semibold ${colorClass}`}>
                <span>{index.changes?.toFixed(2) ?? '0.00'}</span>
                <span>({formatPercent(index.changesPercentage)})</span>
            </div>
        </div>
    );
});

const cryptoIconMap: { [key: string]: React.ReactNode } = {
    'BTC': <BtcIcon className="w-6 h-6 text-yellow-400" />,
    'ETH': <EthIcon className="w-6 h-6 text-slate-400" />
};

const CryptoCard: React.FC<{ crypto: CryptoData, onTickerSelect: (ticker: string) => void }> = ({ crypto, onTickerSelect }) => {
    const { name, symbol, price, changesPercentage24h, ticker } = crypto;
    const isUp = changesPercentage24h >= 0;
    const colorClass = isUp ? 'text-brand-success' : 'text-brand-danger';
    const IconComponent = isUp ? TrendingUpIcon : TrendingDownIcon;
    const icon = cryptoIconMap[symbol] || null;

    return (
        <div 
            onClick={() => onTickerSelect(ticker)}
            className="bg-slate-100 dark:bg-brand-bg/50 border border-slate-200 dark:border-brand-border rounded-lg p-3 cursor-pointer hover:border-brand-accent/50 dark:hover:bg-brand-surface transition-all"
        >
            <div className="flex items-center gap-3">
                {icon}
                <div>
                    <p className="font-bold text-slate-900 dark:text-white truncate">{name}</p>
                    <p className="text-xs text-slate-500 dark:text-brand-text-secondary">{symbol}</p>
                </div>
            </div>
            <div className="mt-2 flex flex-col items-start sm:flex-row sm:items-baseline sm:justify-between">
                <p className="text-xl font-mono font-semibold text-slate-900 dark:text-white">${formatPrice(price)}</p>
                <div className={`flex items-center text-sm font-semibold ${colorClass}`}>
                    <IconComponent className="w-4 h-4 mr-0.5" />
                    <span>{formatPercent(changesPercentage24h)}</span>
                </div>
            </div>
        </div>
    );
};


const NewsCard: React.FC<{ news: MarketNews, onTickerSelect: (ticker: string) => void }> = React.memo(({ news, onTickerSelect }) => {
    const [imageError, setImageError] = useState(false);
    const handleImageError = () => { setImageError(true); };
    const hasImage = news.image && !imageError;

    return (
        <div className="bg-white dark:bg-brand-surface/50 border border-slate-200 dark:border-brand-border rounded-xl flex flex-col overflow-hidden transition-all duration-300 hover:border-brand-accent/30 dark:hover:border-brand-border-light hover:shadow-lg dark:hover:shadow-none shadow-slate-100 group">
            {hasImage ? (
                <a href={news.url} target="_blank" rel="noopener noreferrer" className="block aspect-video overflow-hidden bg-slate-100 dark:bg-brand-bg">
                    <img 
                        src={news.image} 
                        alt={news.headline} 
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        onError={handleImageError}
                    />
                </a>
            ) : (
                <div className="aspect-video bg-slate-100 dark:bg-brand-bg/50 flex items-center justify-center">
                    <NewspaperIcon className="w-12 h-12 text-slate-300 dark:text-brand-surface" />
                </div>
            )}
            <div className="p-4 flex flex-col flex-1">
                <p className="text-xs text-slate-500 dark:text-brand-text-secondary uppercase font-semibold">{news.source}</p>
                <a href={news.url} target="_blank" rel="noopener noreferrer" className="block text-base font-bold text-slate-900 dark:text-white mt-1 hover:text-brand-accent transition-colors">
                    <h3 className="line-clamp-2">{news.headline}</h3>
                </a>
                <p className="text-sm text-slate-600 dark:text-brand-text-secondary mt-2 line-clamp-3 flex-1">{news.summary}</p>
                <div className="mt-4 pt-4 border-t border-slate-200 dark:border-brand-border flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 dark:text-brand-text-secondary">{new Date(news.datetime * 1000).toLocaleDateString()}</span>
                    {news.related && (
                        <button 
                            onClick={() => onTickerSelect(news.related)}
                            className="text-xs font-semibold flex items-center gap-1.5 text-brand-accent-secondary hover:text-indigo-300 transition-colors"
                        >
                            <AnalysisIcon className="w-4 h-4"/>
                            Analyze {news.related}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
});

const EarningsCalendarCard: React.FC<{ earnings: EarningsEvent[], onTickerSelect: (ticker: string) => void }> = React.memo(({ earnings, onTickerSelect }) => {
  return (
    <div className="bg-white dark:bg-brand-surface/50 border border-slate-200 dark:border-brand-border rounded-xl h-full flex flex-col">
      <div className="p-4 border-b border-slate-200 dark:border-brand-border flex items-center gap-3">
        <CalendarIcon className="w-6 h-6 text-slate-500 dark:text-brand-text-secondary"/>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Upcoming Earnings</h2>
      </div>
      <div className="p-2 custom-scrollbar overflow-y-auto">
        <ul className="space-y-1">
          {earnings.map(e => (
            <li key={e.symbol} onClick={() => onTickerSelect(e.symbol)} className="flex items-center justify-between p-3 rounded-md hover:bg-slate-100 dark:hover:bg-brand-accent/10 cursor-pointer transition-colors gap-2">
              <div>
                <p className="font-bold text-lg text-slate-900 dark:text-white">{e.symbol}</p>
                <p className="text-sm text-slate-500 dark:text-brand-text-secondary">{new Date(e.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric'})} <span className="uppercase font-semibold">{e.hour}</span></p>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-500 dark:text-brand-text-secondary">Revenue Est.</p>
                <p className="font-mono font-semibold text-lg text-slate-900 dark:text-white">{formatLargeNumber(e.revenueEstimate)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
});


const MarketPulseSkeleton: React.FC = () => (
    <div className="space-y-8 animate-pulse">
        <div className="flex items-center justify-between">
            <div className="h-10 w-64 bg-slate-200 dark:bg-brand-surface rounded-md"></div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="h-24 bg-slate-200 dark:bg-brand-surface rounded-lg"></div>
            <div className="h-24 bg-slate-200 dark:bg-brand-surface rounded-lg"></div>
            <div className="h-24 bg-slate-200 dark:bg-brand-surface rounded-lg"></div>
            <div className="h-24 bg-slate-200 dark:bg-brand-surface rounded-lg"></div>
        </div>
        <div className="space-y-3">
             <div className="h-6 w-56 bg-slate-200 dark:bg-brand-surface rounded-md"></div>
             <div className="grid grid-cols-2 gap-4">
                 <div className="h-28 bg-slate-200 dark:bg-brand-surface rounded-lg"></div>
                 <div className="h-28 bg-slate-200 dark:bg-brand-surface rounded-lg"></div>
             </div>
        </div>
        <div className="space-y-6">
            <div className="h-8 w-40 bg-slate-200 dark:bg-brand-surface rounded-md"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                <div className="h-80 bg-slate-200 dark:bg-brand-surface rounded-xl"></div>
                <div className="h-80 bg-slate-200 dark:bg-brand-surface rounded-xl"></div>
                <div className="h-80 bg-slate-200 dark:bg-brand-surface rounded-xl"></div>
            </div>
        </div>
        <div className="h-96 bg-slate-200 dark:bg-brand-surface rounded-xl"></div>
    </div>
);

const NewsSkeleton: React.FC = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-pulse">
        {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="bg-white dark:bg-brand-surface/50 border border-slate-200 dark:border-brand-border rounded-xl h-[380px] overflow-hidden">
                <div className="bg-slate-200 dark:bg-brand-surface h-1/2"></div>
                <div className="p-4 space-y-3">
                    <div className="h-3 w-1/4 bg-slate-200 dark:bg-brand-surface rounded-md"></div>
                    <div className="h-4 w-full bg-slate-200 dark:bg-brand-surface rounded-md"></div>
                    <div className="h-4 w-5/6 bg-slate-200 dark:bg-brand-surface rounded-md"></div>
                    <div className="space-y-2 pt-4 mt-4 border-t border-slate-200 dark:border-brand-border">
                        <div className="h-3 w-full bg-slate-200 dark:bg-brand-surface rounded-md"></div>
                    </div>
                </div>
            </div>
        ))}
    </div>
);


const MarketPulse: React.FC<MarketPulseProps> = ({ onTickerSelect, isAdmin }) => {
    const [data, setData] = useState<MarketPulseData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const isInitialLoad = useRef(true);

    const [activeCategory, setActiveCategory] = useState<NewsCategory>('general');
    const [newsCache, setNewsCache] = useState<Partial<Record<NewsCategory, MarketNews[]>>>({});
    const [isNewsLoading, setIsNewsLoading] = useState(false);
    const [newsError, setNewsError] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        if (isInitialLoad.current) {
            setIsLoading(true);
        } else {
            setIsRefreshing(true);
        }
        setError(null);
        try {
            const result = await getMarketPulseData();
            setData(result);
            setNewsCache(prev => ({ ...prev, general: result.news }));
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            if (isInitialLoad.current) {
                setError(errorMessage);
            } else {
                console.error("Market Pulse background refresh failed:", errorMessage);
            }
        } finally {
            if (isInitialLoad.current) {
                setIsLoading(false);
                isInitialLoad.current = false;
            }
            setIsRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
        const intervalId = setInterval(fetchData, REFRESH_INTERVAL_MS);
        return () => clearInterval(intervalId);
    }, [fetchData]);
    
    const handleCategoryChange = async (category: NewsCategory) => {
        setActiveCategory(category);
        setNewsError(null);
        if (newsCache[category]) return; // Already cached

        setIsNewsLoading(true);
        try {
            const newsData = await getNewsByCategory(category);
            setNewsCache(prev => ({ ...prev, [category]: newsData.slice(0, 9) }));
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to load news for this category.';
            setNewsError(errorMessage);
            console.error(`Failed to fetch ${category} news:`, err);
        } finally {
            setIsNewsLoading(false);
        }
    };

    if (isLoading) {
        return <MarketPulseSkeleton />;
    }
    if (error && !data) {
        return (
            <div className="text-center text-brand-danger flex flex-col items-center justify-center space-y-4 p-4 min-h-[50vh]">
                <WarningIcon className="w-16 h-16" />
                <p className="font-semibold text-xl text-slate-900 dark:text-white">Failed to Load Market Data</p>
                <p className="text-sm text-slate-500 dark:text-brand-text-secondary max-w-sm">{error}</p>
                <button
                    onClick={() => {
                        isInitialLoad.current = true;
                        fetchData();
                    }}
                    className="bg-white dark:bg-brand-surface-light text-slate-800 dark:text-brand-text font-semibold py-2 px-4 rounded-lg transition-all duration-300 border border-slate-300 dark:border-brand-border hover:border-slate-400 dark:hover:border-brand-border-light hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center mx-auto"
                >
                    <ResetIcon className="w-5 h-5 mr-2" />
                    Retry
                </button>
            </div>
        );
    }
    if (!data) return null;

    const { indexes, lastUpdated, finnhubFetchStatus, earningsEvents, crypto } = data;
    const currentNews = newsCache[activeCategory] || [];

    const NewsTab: React.FC<{ category: NewsCategory; label: string }> = ({ category, label }) => (
        <button
            onClick={() => handleCategoryChange(category)}
            className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeCategory === category
                ? 'bg-brand-accent/10 text-brand-accent'
                : 'text-slate-500 dark:text-brand-text-secondary hover:bg-slate-100 dark:hover:bg-white/10'
            }`}
        >{label}</button>
    );

    return (
        <div className="space-y-8">
            <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <GlobeAltIcon className="w-8 h-8 text-slate-500 dark:text-brand-text-secondary"/>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Market Pulse</h1>
                        <div className="flex items-center gap-2 min-h-[16px]">
                           {isRefreshing && !isLoading && (
                             <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-brand-text-secondary animate-fade-in">
                               <SpinnerIcon className="w-3 h-3"/>
                               <span>Updating...</span>
                             </div>
                           )}
                           {!isRefreshing && (
                             <p className="text-xs text-slate-500 dark:text-brand-text-secondary">
                               Last updated: {new Date(lastUpdated).toLocaleTimeString()}
                             </p>
                           )}
                        </div>
                    </div>
                </div>
                 {isAdmin && finnhubFetchStatus && (
                    <FinnhubStatusDisplay status={finnhubFetchStatus} serviceName="Market Pulse" />
                )}
            </header>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {indexes.slice(0, 4).map(index => <IndexCard key={index.ticker} index={index} />)}
            </div>
            
            <div className="space-y-3">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Cryptocurrency Pulse</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {crypto && crypto.map(c => <CryptoCard key={c.id} crypto={c} onTickerSelect={onTickerSelect} />)}
                </div>
            </div>
            
            <section className="space-y-4">
                 <div className="flex items-center gap-3">
                    <NewspaperIcon className="w-6 h-6 text-slate-500 dark:text-brand-text-secondary"/>
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Top Market News</h2>
                </div>
                <div className="border-b border-slate-200 dark:border-brand-border">
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mb-px">
                        <NewsTab category="general" label="General" />
                        <NewsTab category="crypto" label="Crypto" />
                        <NewsTab category="forex" label="Forex" />
                        <NewsTab category="merger" label="M&A" />
                    </div>
                </div>

                {isNewsLoading ? (
                    <NewsSkeleton />
                ) : newsError ? (
                    <div className="text-center text-brand-danger p-8">
                        <WarningIcon className="w-8 h-8 mx-auto mb-2"/>
                        <p>{newsError}</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {currentNews.slice(0, 9).map(n => <NewsCard key={n.id} news={n} onTickerSelect={onTickerSelect} />)}
                    </div>
                )}
            </section>
            
            {earningsEvents && earningsEvents.length > 0 && (
                <section>
                    <EarningsCalendarCard earnings={earningsEvents} onTickerSelect={onTickerSelect} />
                </section>
            )}
        </div>
    );
};

export default MarketPulse;