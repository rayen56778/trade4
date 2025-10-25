import React, { useState } from 'react';
import { AnalysisResponse, Signal, AnalystRecommendation, FundamentalData, MarketContext, Scenario, MultiTimeframePoint, OnChainData, EpsSurprise, OnChainEventSummary } from '../types';
import { BuyIcon, SellIcon, HoldIcon, EntryIcon, StopLossIcon, TakeProfitIcon, WarningIcon, BullIcon, BearIcon, ShieldExclamationIcon, LightBulbIcon, DocumentTextIcon, TimeframeAlignIcon, VolatilityIcon, MegaphoneIcon, CalendarIcon, HistoryIcon, FireIcon, ShieldCheckIcon, FileJsonIcon, FilePdfIcon, ChartPieIcon, BuildingOffice2Icon, NewspaperIcon, TrendingUpIcon, TrendingDownIcon, ExternalLinkIcon, ScaleIcon, TimeIcon, CheckCircleIcon, CalculatorIcon, PlusIcon, MinusIcon, ChatBubbleLeftRightIcon, CogIcon, CubeIcon, DownloadIcon, CashIcon, ChartBarIcon } from './icons';
import { MarkdownRenderer } from './MarkdownRenderer';
import PersonalizedRiskCalculator from './PersonalizedRiskCalculator';
import LockedFeature from './LockedFeature';
import { format } from 'date-fns';
import AiChat from './AiChat';
import FinnhubStatusDisplay from './FinnhubStatusDisplay';
import DebugInfoPanel from './DebugInfoPanel';
import { formatLargeNumber, formatPercent } from '../utils/formatters';

interface TitanReportProps {
    result: AnalysisResponse,
    analyzedScreenshot?: string | null,
    isAdmin?: boolean,
    tier: 'standard' | 'pro' | 'titan' | 'titan-forge',
    onUpgradeClick: () => void
}

const signalConfig = {
    [Signal.BUY]: { Icon: BuyIcon, label: 'Primary Signal: Buy', color: 'text-brand-success', printColor: 'print-text-brand-success', progressColor: 'text-brand-success' },
    [Signal.SELL]: { Icon: SellIcon, label: 'Primary Signal: Sell', color: 'text-brand-danger', printColor: 'print-text-brand-danger', progressColor: 'text-brand-danger' },
    [Signal.HOLD]: { Icon: HoldIcon, label: 'Primary Signal: Hold', color: 'text-brand-warning', printColor: 'print-text-brand-warning', progressColor: 'text-brand-warning' },
};

export const Section: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode; className?: string; }> = ({ title, icon, children, className = '' }) => (
    <div className={`bg-white dark:bg-brand-surface/50 border border-slate-200 dark:border-brand-border rounded-xl backdrop-blur-sm print-bg-transparent print:shadow-none print:border-slate-300 ${className}`}>
        <div className="flex items-center gap-3 p-4 border-b border-slate-200 dark:border-brand-border print:border-b-2 print:border-slate-400">
            {icon}
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
        </div>
        <div className="p-4">{children}</div>
    </div>
);

const AccordionSection: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean; isLocked?: boolean; onUpgrade?: () => void; }> = ({ title, icon, children, defaultOpen = false, isLocked = false, onUpgrade }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    const Content = () => {
        if (isLocked && onUpgrade) {
             const description = `This is a premium feature. Upgrade to Pro to unlock the ${title} panel.`;
             return <LockedFeature title={title} description={description} onUpgrade={onUpgrade} />;
        }
        return <>{children}</>;
    };

    return (
        <div className="bg-white dark:bg-brand-surface/50 border border-slate-200 dark:border-brand-border rounded-xl backdrop-blur-sm print:shadow-none print:border-slate-300">
            {/* Header for screen view */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex justify-between items-center text-left p-4 no-print"
                aria-expanded={isOpen}
            >
                <div className="flex items-center gap-3">
                    {icon}
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
                </div>
                <div className="p-1 bg-slate-100 dark:bg-brand-bg rounded-full">
                    {isOpen ? <MinusIcon className="w-4 h-4 text-slate-500 dark:text-brand-text-secondary" /> : <PlusIcon className="w-4 h-4 text-slate-500 dark:text-brand-text-secondary" />}
                </div>
            </button>
            {/* Header for print view */}
            <div className="hidden print:flex items-center gap-3 p-4 border-b border-slate-200 dark:border-brand-border">
                {icon}
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
            </div>
            
            {/* Content for screen (collapsible) */}
            <div
                className={`grid transition-all duration-300 ease-in-out no-print ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
            >
                <div className="overflow-hidden">
                    <div className="p-4 border-t border-slate-200 dark:border-brand-border">
                         <Content />
                    </div>
                </div>
            </div>
            {/* Content for print (always visible) */}
            <div className="hidden print:block p-4">
                 <Content />
            </div>
        </div>
    );
};

// --- Pro Data Display Components ---

const RecommendationsDisplay: React.FC<{ recommendations: AnalystRecommendation }> = ({ recommendations }) => {
    const { strongBuy, buy, hold, sell, strongSell, period } = recommendations;
    const total = strongBuy + buy + hold + sell + strongSell;
    if (total === 0) return null;

    const data = [
        { label: 'Strong Buy', value: strongBuy, color: 'bg-emerald-600' },
        { label: 'Buy', value: buy, color: 'bg-emerald-500' },
        { label: 'Hold', value: hold, color: 'bg-slate-500' },
        { label: 'Sell', value: sell, color: 'bg-rose-500' },
        { label: 'Strong Sell', value: strongSell, color: 'bg-rose-700' },
    ];

    return (
        <div className="space-y-3">
            {data.map(({ label, value, color }) => (
                <div key={label} className="flex items-center gap-3 text-sm">
                    <span className="w-24 text-slate-600 dark:text-brand-text-secondary">{label}</span>
                    <div className="flex-1 bg-slate-200 dark:bg-brand-bg-dark/50 rounded-full h-5 overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${(value / total) * 100}%` }} />
                    </div>
                    <span className="w-8 font-mono font-semibold text-slate-800 dark:text-white">{value}</span>
                </div>
            ))}
        </div>
    );
};

const InsiderSentimentDisplay: React.FC<{ sentiment: NonNullable<FundamentalData['insiderSentiment']> }> = ({ sentiment }) => {
    const { mspr } = sentiment; // Monthly Share Purchase Ratio
    const displayValue = Math.max(-100, Math.min(100, mspr * 100)); // Convert to a -100 to 100 scale
    const isBullish = displayValue > 0;

    return (
        <div>
            <div className="flex justify-between items-baseline mb-1">
                <h4 className="text-sm font-semibold text-slate-800 dark:text-white">Insider Sentiment (MSPR)</h4>
                <span className={`font-mono font-bold ${isBullish ? 'text-brand-success print-text-brand-success' : 'text-brand-danger print-text-brand-danger'}`}>{mspr.toFixed(3)}</span>
            </div>
            <div className="relative w-full h-6 bg-slate-200 dark:bg-brand-bg-dark rounded-full overflow-hidden">
                <div className="absolute top-0 left-1/2 w-px h-full bg-slate-400 dark:bg-brand-border-light"></div>
                <div
                    className={`absolute top-0 h-full ${isBullish ? 'bg-brand-success/70 left-1/2' : 'bg-brand-danger/70 right-1/2'}`}
                    style={{ width: `${Math.abs(displayValue) / 2}%` }}
                />
            </div>
            <div className="flex justify-between text-xs text-slate-500 dark:text-brand-text-secondary mt-1">
                <span>Net Selling</span>
                <span>Net Buying</span>
            </div>
        </div>
    );
};

const EpsSurprisesDisplay: React.FC<{ surprises: EpsSurprise[] }> = ({ surprises }) => {
    return (
        <div>
            <h4 className="text-sm font-semibold text-slate-800 dark:text-white mb-2">EPS Surprises (Last 4Q)</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                {surprises.slice(0, 4).map(s => {
                    const beat = s.actual > s.estimate;
                    const miss = s.actual < s.estimate;
                    return (
                        <div key={s.period} className="bg-slate-100 dark:bg-brand-bg-dark/50 p-2 rounded-md border border-slate-200 dark:border-brand-border">
                            <p className="text-xs text-slate-500 dark:text-brand-text-secondary">{s.period}</p>
                            <p className="font-mono font-semibold text-slate-900 dark:text-white">{s.actual?.toFixed(2)}</p>
                            <p className={`text-xs font-mono ${beat ? 'text-brand-success' : miss ? 'text-brand-danger' : 'text-slate-500'}`}>
                                ({s.estimate?.toFixed(2)})
                            </p>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const FundamentalsDisplay: React.FC<{ fundamentals: FundamentalData }> = ({ fundamentals }) => {
    const { marketCap, peRatio, insiderSentiment, reportedFinancials, epsSurprises } = fundamentals;
    
    const latestFinancials = reportedFinancials?.[0];
    const revenueHistory = reportedFinancials?.map(r => r.revenue).reverse() || [];
    const maxRevenue = Math.max(...revenueHistory);

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-center">
                <div><p className="text-xs text-slate-500 dark:text-brand-text-secondary">Market Cap</p><p className="font-semibold text-base sm:text-lg text-slate-900 dark:text-white">{formatLargeNumber(marketCap)}</p></div>
                <div><p className="text-xs text-slate-500 dark:text-brand-text-secondary">P/E Ratio</p><p className="font-semibold text-base sm:text-lg text-slate-900 dark:text-white">{peRatio?.toFixed(2) || 'N/A'}</p></div>
                <div><p className="text-xs text-slate-500 dark:text-brand-text-secondary">Revenue (Q)</p><p className="font-semibold text-base sm:text-lg text-slate-900 dark:text-white">{formatLargeNumber(latestFinancials?.revenue)}</p></div>
                <div><p className="text-xs text-slate-500 dark:text-brand-text-secondary">EPS (Q)</p><p className="font-semibold text-base sm:text-lg text-slate-900 dark:text-white">{latestFinancials?.eps?.toFixed(2) || 'N/A'}</p></div>
            </div>
            
            {revenueHistory.length > 1 && (
                <div>
                    <h4 className="text-sm font-semibold text-slate-800 dark:text-white mb-2">Quarterly Revenue Trend</h4>
                    <div className="flex items-end justify-center gap-2 h-20 bg-slate-100 dark:bg-brand-bg-dark/50 p-2 rounded-md">
                        {revenueHistory.map((rev, i) => (
                            <div key={i} className="flex-1 group relative">
                                <div className="bg-brand-accent/50 hover:bg-brand-accent transition-colors rounded-t-sm" style={{ height: `${(rev / maxRevenue) * 100}%` }}></div>
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-1.5 py-0.5 bg-slate-800 text-white text-[10px] rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none no-print">
                                    {formatLargeNumber(rev)}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
            
            {insiderSentiment && <InsiderSentimentDisplay sentiment={insiderSentiment} />}
            {epsSurprises && epsSurprises.length > 0 && <EpsSurprisesDisplay surprises={epsSurprises} />}
        </div>
    );
};

const MarketContextDisplay: React.FC<{ context: MarketContext }> = ({ context }) => {
    const { companyNews, earningsEvents, peers } = context;
    const hasData = companyNews?.length || earningsEvents?.length || peers?.length;
    if (!hasData) return null;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {companyNews && companyNews.length > 0 && (
                <div className="space-y-3">
                    <h4 className="font-semibold text-slate-800 dark:text-white">Recent News</h4>
                    <ul className="space-y-3 text-sm">
                        {companyNews.map(news => (
                            <li key={news.id} className="border-b border-slate-200 dark:border-brand-border pb-3 last:border-b-0 last:pb-0">
                                <a href={news.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-slate-800 dark:text-white hover:text-brand-accent transition-colors flex items-start gap-2">
                                    <span>{news.headline}</span>
                                    <ExternalLinkIcon className="w-3 h-3 text-slate-400 dark:text-brand-text-secondary mt-1 flex-shrink-0 no-print" />
                                </a>
                                <p className="text-xs text-slate-500 dark:text-brand-text-secondary mt-1">{news.source} - {format(new Date(news.datetime * 1000), 'MMM d')}</p>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            <div className="space-y-6">
                {earningsEvents && earningsEvents.length > 0 && (
                    <div>
                        <h4 className="font-semibold text-slate-800 dark:text-white mb-2">Recent Earnings</h4>
                        <ul className="space-y-2 text-sm">
                            {earningsEvents.map(event => {
                                const beat = event.epsActual && event.epsEstimate && event.epsActual > event.epsEstimate;
                                const miss = event.epsActual && event.epsEstimate && event.epsActual < event.epsEstimate;
                                return (
                                    <li key={event.date} className="flex items-center justify-between bg-slate-100 dark:bg-brand-bg-dark/50 p-2 rounded-md">
                                        <span className="text-xs text-slate-500 dark:text-brand-text-secondary">{format(new Date(event.date), 'MMM d, yyyy')}</span>
                                        <div className="flex items-center gap-2 font-mono">
                                            <span>{event.epsActual?.toFixed(2) || 'N/A'}</span>
                                            {beat && <TrendingUpIcon className="w-4 h-4 text-brand-success print-text-brand-success" />}
                                            {miss && <TrendingDownIcon className="w-4 h-4 text-brand-danger print-text-brand-danger" />}
                                            <span className="text-xs text-slate-400 dark:text-brand-text-secondary">({event.epsEstimate?.toFixed(2) || 'N/A'})</span>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                )}
                {peers && peers.length > 0 && (
                    <div>
                        <h4 className="font-semibold text-slate-800 dark:text-white mb-2">Company Peers</h4>
                        <div className="flex flex-wrap gap-2">
                            {peers.map(peer => (
                                <span key={peer} className="px-2.5 py-1 text-sm font-mono bg-slate-200 dark:bg-brand-bg-dark text-slate-700 dark:text-brand-text rounded-full">{peer}</span>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

const OnChainEventsDisplay: React.FC<{ events: OnChainEventSummary }> = ({ events }) => (
    <div>
        <h4 className="text-sm font-semibold text-slate-800 dark:text-white mb-2">Recent On-Chain Activity (7d)</h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="bg-slate-100 dark:bg-brand-bg-dark/50 p-2 rounded-md border border-slate-200 dark:border-brand-border">
                <p className="text-xs text-slate-500 dark:text-brand-text-secondary">Transfers</p>
                <p className="font-mono font-semibold text-lg text-slate-900 dark:text-white">{events.transfers.toLocaleString()}</p>
            </div>
            <div className="bg-slate-100 dark:bg-brand-bg-dark/50 p-2 rounded-md border border-slate-200 dark:border-brand-border">
                <p className="text-xs text-slate-500 dark:text-brand-text-secondary">Approvals</p>
                <p className="font-mono font-semibold text-lg text-slate-900 dark:text-white">{events.approvals.toLocaleString()}</p>
            </div>
            <div className="bg-slate-100 dark:bg-brand-bg-dark/50 p-2 rounded-md border border-slate-200 dark:border-brand-border">
                <p className="text-xs text-slate-500 dark:text-brand-text-secondary">Mints</p>
                <p className="font-mono font-semibold text-lg text-brand-success">{events.mints.toLocaleString()}</p>
            </div>
            <div className="bg-slate-100 dark:bg-brand-bg-dark/50 p-2 rounded-md border border-slate-200 dark:border-brand-border">
                <p className="text-xs text-slate-500 dark:text-brand-text-secondary">Burns</p>
                <p className="font-mono font-semibold text-lg text-brand-danger">{events.burns.toLocaleString()}</p>
            </div>
        </div>
    </div>
);

const OnChainIntelligenceDisplay: React.FC<{ onChainData: OnChainData }> = ({ onChainData }) => {
    const { priceUSD, priceChange24h, stats, topHolders, holderConcentration, dexPairs, recentEvents } = onChainData;
    const isPriceUp = (priceChange24h || 0) >= 0;

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-slate-100 dark:bg-brand-bg-dark/50 p-3 rounded-lg border border-slate-200 dark:border-brand-border">
                    <p className="text-xs text-slate-500 dark:text-brand-text-secondary">Live Price (USD)</p>
                    <p className="font-semibold text-lg sm:text-xl font-mono text-slate-900 dark:text-white">${priceUSD?.toFixed(4) || 'N/A'}</p>
                </div>
                <div className="bg-slate-100 dark:bg-brand-bg-dark/50 p-3 rounded-lg border border-slate-200 dark:border-brand-border">
                    <p className="text-xs text-slate-500 dark:text-brand-text-secondary">24h Change</p>
                    <p className={`font-semibold text-lg sm:text-xl font-mono ${isPriceUp ? 'text-brand-success' : 'text-brand-danger'}`}>{formatPercent(priceChange24h || 0)}</p>
                </div>
                <div className="bg-slate-100 dark:bg-brand-bg-dark/50 p-3 rounded-lg border border-slate-200 dark:border-brand-border">
                    <p className="text-xs text-slate-500 dark:text-brand-text-secondary">24h Volume</p>
                    <p className="font-semibold text-lg sm:text-xl font-mono text-slate-900 dark:text-white">{formatLargeNumber(stats?.volume24h)}</p>
                </div>
                 <div className="bg-slate-100 dark:bg-brand-bg-dark/50 p-3 rounded-lg border border-slate-200 dark:border-brand-border">
                    <p className="text-xs text-slate-500 dark:text-brand-text-secondary">24h Transfers</p>
                    <p className="font-semibold text-lg sm:text-xl font-mono text-slate-900 dark:text-white">{stats?.transfers24h?.toLocaleString() || 'N/A'}</p>
                </div>
            </div>
            
            {recentEvents && <OnChainEventsDisplay events={recentEvents} />}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                 {typeof holderConcentration === 'number' && (
                    <div>
                        <h4 className="text-sm font-semibold text-slate-800 dark:text-white mb-1">Holder Concentration</h4>
                        <div className="flex items-center gap-3">
                            <div className="flex-1 bg-slate-200 dark:bg-brand-bg-dark/50 rounded-full h-5 overflow-hidden">
                                <div className="h-full rounded-full bg-gradient-to-r from-brand-accent-secondary to-brand-accent" style={{ width: `${holderConcentration}%` }} />
                            </div>
                            <span className="font-mono font-bold text-slate-800 dark:text-white">{holderConcentration.toFixed(2)}%</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-brand-text-secondary mt-1">Percentage of supply held by the top 10 wallets.</p>
                    </div>
                 )}
                 {stats?.holders && (
                    <div>
                        <h4 className="text-sm font-semibold text-slate-800 dark:text-white mb-1">Total Holders</h4>
                        <p className="font-mono font-bold text-2xl text-slate-800 dark:text-white">{stats.holders.toLocaleString()}</p>
                    </div>
                 )}
            </div>

            {dexPairs && dexPairs.length > 0 && (
                <div>
                    <h4 className="text-sm font-semibold text-slate-800 dark:text-white mb-2">Top DEX Liquidity Pools</h4>
                    <ul className="space-y-2">
                        {dexPairs.map(pair => (
                            <li key={pair.pairAddress} className="flex items-center justify-between bg-slate-100 dark:bg-brand-bg-dark/50 p-3 rounded-lg border border-slate-200 dark:border-brand-border">
                                <div className="flex items-center gap-3">
                                    <CashIcon className="w-5 h-5 text-brand-accent-secondary"/>
                                    <div>
                                        <p className="font-semibold text-slate-900 dark:text-white">{pair.pairSymbol}</p>
                                        <p className="text-xs text-slate-500 dark:text-brand-text-secondary">{pair.exchangeName}</p>
                                    </div>
                                </div>
                                <div>
                                    <p className="text-xs text-slate-500 dark:text-brand-text-secondary text-right">Liquidity</p>
                                    <p className="font-semibold font-mono text-base text-slate-900 dark:text-white">{formatLargeNumber(pair.liquidityUSD)}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};


const SocialSentimentDisplay: React.FC<{ sentiment: NonNullable<FundamentalData['socialSentiment']> }> = ({ sentiment }) => {
    const redditData = sentiment.reddit?.[0] || { score: 0 };
    const twitterData = sentiment.twitter?.[0] || { score: 0 };

    const SentimentBar: React.FC<{ score: number, platform: 'Reddit' | 'Twitter' }> = ({ score, platform }) => {
        const displayScore = Math.max(-1, Math.min(1, score)); // clamp between -1 and 1
        const isBullish = displayScore > 0.1;
        const isBearish = displayScore < -0.1;
        
        const label = isBullish ? "Bullish" : isBearish ? "Bearish" : "Neutral";
        const colorClass = isBullish ? 'text-brand-success' : isBearish ? 'text-brand-danger' : 'text-slate-500';
        const bgColorClass = isBullish ? 'bg-brand-success' : isBearish ? 'bg-brand-danger' : 'bg-slate-400';

        return (
            <div>
                <div className="flex justify-between items-baseline mb-1">
                    <h4 className="text-sm font-semibold text-slate-800 dark:text-white">{platform} Sentiment</h4>
                    <span className={`font-mono font-bold text-sm ${colorClass}`}>{label} ({displayScore.toFixed(2)})</span>
                </div>
                <div className="relative w-full h-5 bg-slate-200 dark:bg-brand-bg-dark rounded-full overflow-hidden">
                    <div className="absolute top-0 left-1/2 w-px h-full bg-slate-400 dark:bg-brand-border-light"></div>
                    <div
                        className={`absolute top-0 h-full ${isBullish ? `${bgColorClass} left-1/2` : isBearish ? `${bgColorClass} right-1/2` : `${bgColorClass} left-1/2`}`}
                        style={{ width: `${isBullish || isBearish ? (Math.abs(displayScore) * 50) : 1}%` }}
                    />
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-4">
            <SentimentBar score={redditData.score} platform="Reddit" />
            <SentimentBar score={twitterData.score} platform="Twitter" />
        </div>
    );
};


const ScenarioDisplay: React.FC<{ scenario: Scenario, type: 'Bull' | 'Bear' }> = ({ scenario, type }) => {
    const isBull = type === 'Bull';
    const config = {
        Icon: isBull ? BullIcon : BearIcon,
        color: isBull ? 'text-brand-success' : 'text-brand-danger',
        printColor: isBull ? 'print-text-brand-success' : 'print-text-brand-danger',
    };
    return (
        <div className="flex items-start gap-4">
            <div className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${config.color.replace('text-', 'bg-')}/10`}>
                <config.Icon className={`w-6 h-6 ${config.color}`} />
            </div>
            <div>
                <h4 className={`font-bold ${config.color} ${config.printColor}`}>{type} Scenario</h4>
                <p className="text-sm text-slate-600 dark:text-brand-text-secondary">{scenario.reasoning}</p>
                <div className="mt-2 text-xs grid grid-cols-2 gap-2">
                    <p><strong className="block text-slate-500 dark:text-brand-text-secondary">Target:</strong> <span className="font-mono text-slate-800 dark:text-white">{scenario.target}</span></p>
                    <p><strong className="block text-slate-500 dark:text-brand-text-secondary">Invalidation:</strong> <span className="font-mono text-slate-800 dark:text-white">{scenario.invalidation}</span></p>
                </div>
            </div>
        </div>
    );
};

const biasConfig: { [key: string]: { color: string; bg: string; border: string; printColor: string; } } = {
    Bullish: { color: 'text-brand-success', bg: 'bg-brand-success/10', border: 'border-brand-success/30', printColor: 'print-text-brand-success' },
    Bearish: { color: 'text-brand-danger', bg: 'bg-brand-danger/10', border: 'border-brand-danger/30', printColor: 'print-text-brand-danger' },
    Neutral: { color: 'text-brand-warning', bg: 'bg-brand-warning/10', border: 'border-brand-warning/30', printColor: 'print-text-brand-warning' },
};

const TimeframeCard: React.FC<{ item: MultiTimeframePoint }> = ({ item }) => {
    const config = biasConfig[item.bias] || biasConfig.Neutral;
    return (
        <div className={`p-3 rounded-lg border ${config.bg} ${config.border}`}>
            <p className="font-semibold text-slate-800 dark:text-white">{item.timeframe}</p>
            <p className={`text-sm font-bold my-1 ${config.color} ${config.printColor}`}>{item.bias}</p>
            <p className="text-xs text-slate-600 dark:text-brand-text-secondary">{item.summary}</p>
        </div>
    );
};

const KeyMetric: React.FC<{ icon: React.ReactNode, label: string, value?: string, color?: string, printColor?: string }> = ({ icon, label, value, color, printColor }) => (
    <div className="bg-slate-50 dark:bg-brand-bg-dark/50 p-3 rounded-lg border border-slate-200 dark:border-brand-border">
        <div className="flex items-center gap-2">
            {icon}
            <p className="text-sm text-slate-500 dark:text-brand-text-secondary">{label}</p>
        </div>
        <p className={`font-semibold font-mono text-lg sm:text-xl text-slate-900 dark:text-white mt-1 ${color || ''} ${printColor || ''}`}>{value || 'N/A'}</p>
    </div>
);

const ConfidenceBar: React.FC<{ value: number, colorClass: string }> = ({ value, colorClass }) => (
    <div>
        <div className="flex justify-between items-baseline mb-1">
            <h4 className="text-sm font-semibold text-slate-800 dark:text-white uppercase tracking-wider">Confidence</h4>
            <span className={`font-mono font-bold text-lg ${colorClass}`}>{value}%</span>
        </div>
        <div className="w-full bg-slate-200 dark:bg-brand-surface-light rounded-full h-2.5">
            <div className={`h-2.5 rounded-full transition-all duration-1000 ease-out ${colorClass.replace('text-', 'bg-')}`} style={{ width: `${value}%` }}></div>
        </div>
    </div>
);

const hasFundamentals = (fundamentals: FundamentalData | undefined): boolean => {
    if (!fundamentals) return false;
    return fundamentals.marketCap != null || 
           fundamentals.peRatio != null ||
           fundamentals.insiderSentiment != null ||
           fundamentals.epsSurprises != null ||
           (fundamentals.reportedFinancials && fundamentals.reportedFinancials.length > 0);
};

const hasMarketContext = (context: MarketContext | undefined): boolean => {
    if (!context) return false;
    return (context.companyNews && context.companyNews.length > 0) ||
           (context.earningsEvents && context.earningsEvents.length > 0) ||
           (context.peers && context.peers.length > 0);
};


const TitanReport: React.FC<TitanReportProps> = ({ result, analyzedScreenshot, isAdmin, tier, onUpgradeClick }) => {
    const { signal, confidence, asset, tradeThesis, bullScenario, bearScenario, entryZone, stopLoss, takeProfit, takeProfitTargets, riskRewardRatio, keyEvidence, riskManagement, tradeManagementPlan, analysisWarning, reasoning, multiTimeframeAnalysis, strategicOutlook, catalystRadar, historicalAnalogues, thesisStressTest, optimalEntryTrigger, tradeDuration, keyDataPoints, finnhubFetchStatus, debugContext, analysisTier, onChainData } = result;

    // @FIX: Use enum member to access the config property for the fallback.
    const config = signalConfig[signal] || signalConfig[Signal.HOLD];
    const isProOrHigher = tier === 'pro' || tier === 'titan' || tier === 'titan-forge';
    const isTitanOrHigher = tier === 'titan' || tier === 'titan-forge';
    const isForge = tier === 'titan-forge';
    const confidenceValue = Math.round(confidence * 100);
    const primaryTakeProfit = (takeProfitTargets && takeProfitTargets.length > 0) ? takeProfitTargets[0].level : takeProfit;

    const handleDownloadPdf = () => { setTimeout(() => window.print(), 100); };
    const handleDownloadJson = () => {
        if (!result) return;
        const jsonString = JSON.stringify(result, null, 2);
        const filename = `TradeSignal-Analysis-${result.asset || 'chart'}-${new Date().toISOString().split('T')[0]}.json`;
        const url = URL.createObjectURL(new Blob([jsonString], { type: 'application/json' }));
        const a = document.createElement('a'); a.href = url; a.download = filename;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };
    const handleDownloadScreenshot = () => {
        if (!analyzedScreenshot) return;
        const a = document.createElement('a');
        a.href = analyzedScreenshot;
        a.download = `TradeSignal-Screenshot-${result.asset || 'chart'}-${new Date().toISOString().split('T')[0]}.jpeg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };

    return (
        <div className="space-y-4 animate-fade-in printable-area">
            {/* --- HEADER --- */}
            <div className="bg-white dark:bg-brand-surface/80 border border-slate-200 dark:border-brand-border rounded-xl p-4 sm:p-5 backdrop-blur-xl">
                 <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex-1 text-center sm:text-left">
                        <p className={`text-sm font-semibold uppercase tracking-widest ${isForge ? 'text-red-500' : isTitanOrHigher ? 'text-brand-accent' : 'text-slate-500 dark:text-brand-text-secondary'}`}>
                            {tier === 'titan-forge' ? 'Elite Forged Briefing' : tier === 'titan' ? 'Institutional Briefing' : tier === 'pro' ? 'Pro Briefing' : 'Standard Briefing'}
                        </p>
                        <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">{asset || 'Intelligence Briefing'}</h2>
                         <div className={`mt-3 flex items-center gap-3 ${config.color} ${config.printColor} justify-center sm:justify-start`}>
                            <config.Icon className="w-6 h-6" />
                            <span className="text-xl font-bold">{config.label}</span>
                        </div>
                    </div>
                    <div className="w-full sm:w-auto sm:max-w-[180px]">
                        <ConfidenceBar value={confidenceValue} colorClass={config.progressColor} />
                    </div>
                 </div>
                 {isAdmin && finnhubFetchStatus && (
                     <div className="mt-4 pt-4 border-t border-slate-200 dark:border-brand-border flex justify-center sm:justify-start no-print">
                         <FinnhubStatusDisplay status={finnhubFetchStatus} serviceName={`${asset || 'Chart'} Analysis`} />
                     </div>
                 )}
            </div>
            
            {/* --- THESIS --- */}
            <blockquote className="text-base italic text-slate-800 dark:text-brand-text text-center bg-white dark:bg-brand-surface/50 border border-slate-200 dark:border-brand-border rounded-xl p-4 sm:p-5">"{tradeThesis}"</blockquote>
            
            {/* --- KEY METRICS --- */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <KeyMetric icon={<EntryIcon className="w-5 h-5 text-slate-500"/>} label="Entry Zone" value={entryZone} />
                <KeyMetric icon={<StopLossIcon className="w-5 h-5 text-brand-danger"/>} label="Stop-Loss" value={stopLoss} color="text-brand-danger" printColor="print-text-brand-danger" />
                <KeyMetric icon={<TakeProfitIcon className="w-5 h-5 text-brand-success"/>} label="Take-Profit" value={primaryTakeProfit} color="text-brand-success" printColor="print-text-brand-success" />
                <KeyMetric icon={<ScaleIcon className="w-5 h-5 text-slate-500"/>} label="R/R Ratio" value={riskRewardRatio} />
            </div>

            {/* --- REORDERED SECTION --- */}
            <AccordionSection title="Multi-Timeframe Analysis" icon={<TimeframeAlignIcon className="w-6 h-6 text-brand-accent"/>} isLocked={!isTitanOrHigher} onUpgrade={onUpgradeClick} defaultOpen>
                {multiTimeframeAnalysis && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {multiTimeframeAnalysis.map((item, index) => <TimeframeCard key={index} item={item} />)}
                    </div>
                )}
            </AccordionSection>

            {/* --- SUMMARY INSIGHT --- */}
            <Section title="Summary Insight" icon={<DocumentTextIcon className="w-6 h-6 text-slate-500" />}>
                <MarkdownRenderer text={reasoning || ''} />
            </Section>

            {/* --- COLLAPSIBLE SECTIONS --- */}
            <AccordionSection title="Key Evidence & Scenarios" icon={<LightBulbIcon className="w-6 h-6 text-slate-500"/>}>
                <div className="space-y-6">
                    <div>
                        <h4 className="font-semibold text-slate-800 dark:text-white mb-2">Key Evidence</h4>
                        <ul className="space-y-3">
                            {keyEvidence?.map((item, index) => (
                                <li key={index} className="flex items-start text-sm">
                                    <CheckCircleIcon className="w-5 h-5 text-brand-success flex-shrink-0 mr-3 mt-0.5" />
                                    <span className="text-slate-700 dark:text-brand-text">{item}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                     {(bullScenario || bearScenario) && (
                        <div>
                            <h4 className="font-semibold text-slate-800 dark:text-white mb-3">Scenario Analysis</h4>
                            <div className="space-y-4">
                                {bullScenario && <ScenarioDisplay scenario={bullScenario} type="Bull" />}
                                {bearScenario && bullScenario && <div className="border-t border-slate-200 dark:border-brand-border"></div>}
                                {bearScenario && <ScenarioDisplay scenario={bearScenario} type="Bear" />}
                            </div>
                        </div>
                    )}
                </div>
            </AccordionSection>
            
            <AccordionSection title="Execution & Risk" icon={<CalculatorIcon className="w-6 h-6 text-slate-500" />}>
                 <div className="space-y-6">
                    <div className="space-y-4">
                        {optimalEntryTrigger && (
                            <div>
                                <h4 className="text-sm font-semibold text-slate-800 dark:text-white">Optimal Entry Trigger</h4>
                                <p className="text-sm text-slate-600 dark:text-brand-text-secondary bg-slate-100 dark:bg-brand-bg-dark/50 p-3 rounded-md mt-1">{optimalEntryTrigger}</p>
                            </div>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {tradeDuration && (<div><h4 className="text-sm font-semibold text-slate-800 dark:text-white">Estimated Duration</h4><p className="text-base text-slate-600 dark:text-brand-text-secondary mt-1"><span className="font-bold text-slate-900 dark:text-white">{tradeDuration.expected} {tradeDuration.unit}</span> ({tradeDuration.min}-{tradeDuration.max} {tradeDuration.unit})</p></div>)}
                                {result.suggestedEntryTimeframes && (<div><h4 className="text-sm font-semibold text-slate-800 dark:text-white">Suggested Timeframes</h4><div className="flex flex-wrap gap-2 mt-1">{result.suggestedEntryTimeframes.map(tf => <span key={tf} className="px-2.5 py-1 text-sm font-mono bg-slate-200 dark:bg-brand-bg-dark text-slate-700 dark:text-brand-text rounded-full">{tf}</span>)}</div></div>)}
                        </div>
                        {tradeManagementPlan && (
                            <div>
                                <h4 className="text-sm font-semibold text-slate-800 dark:text-white">Trade Management Plan</h4>
                                <ul className="list-decimal pl-5 mt-2 space-y-2 text-sm text-slate-600 dark:text-brand-text-secondary">
                                    {tradeManagementPlan.map((step, index) => <li key={index}>{step}</li>)}
                                </ul>
                            </div>
                        )}
                    </div>
                     {riskManagement && entryZone && stopLoss && <PersonalizedRiskCalculator riskManagement={riskManagement} entryZone={entryZone} stopLoss={stopLoss} />}
                </div>
            </AccordionSection>
            
            {/* --- PRO SECTIONS --- */}
            {onChainData && Object.keys(onChainData).length > 0 && (
                <AccordionSection title="On-Chain Intelligence" icon={<CubeIcon className="w-6 h-6 text-purple-400" />} isLocked={!isProOrHigher} onUpgrade={onUpgradeClick}>
                    <OnChainIntelligenceDisplay onChainData={onChainData} />
                </AccordionSection>
            )}
            
            {hasFundamentals(result.fundamentals) && (
                <AccordionSection title="Fundamentals & Ratings" icon={<ChartPieIcon className="w-6 h-6 text-brand-accent" />} isLocked={!isProOrHigher} onUpgrade={onUpgradeClick}>
                    <div className="space-y-6">
                        {result.recommendations && <RecommendationsDisplay recommendations={result.recommendations} />}
                        {hasFundamentals(result.fundamentals) && <FundamentalsDisplay fundamentals={result.fundamentals!} />}
                    </div>
                </AccordionSection>
            )}

            {result.fundamentals?.socialSentiment && (
                <AccordionSection title="Social Media Sentiment" icon={<ChatBubbleLeftRightIcon className="w-6 h-6 text-sky-400" />} isLocked={!isProOrHigher} onUpgrade={onUpgradeClick}>
                    <SocialSentimentDisplay sentiment={result.fundamentals.socialSentiment} />
                </AccordionSection>
            )}

            {hasMarketContext(result.marketContext) && (
                <AccordionSection title="News & Market Context" icon={<NewspaperIcon className="w-6 h-6 text-brand-accent-secondary" />} isLocked={!isProOrHigher} onUpgrade={onUpgradeClick}>
                    <MarketContextDisplay context={result.marketContext!} />
                </AccordionSection>
            )}

            <AccordionSection title="AI Chat" icon={<ChatBubbleLeftRightIcon className="w-6 h-6 text-slate-500"/>} isLocked={!isProOrHigher} onUpgrade={onUpgradeClick}>
                {isProOrHigher && <AiChat analysisResult={result}/>}
            </AccordionSection>
            
            {/* --- TITAN & FORGE SECTIONS --- */}
             {(strategicOutlook || (catalystRadar && catalystRadar.length > 0)) && (
                <AccordionSection title="Strategic & Catalyst Outlook" icon={<CalendarIcon className="w-6 h-6 text-brand-accent-secondary"/>} isLocked={!isTitanOrHigher} onUpgrade={onUpgradeClick}>
                     <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {strategicOutlook && (
                            <div className="space-y-4">
                                <h4 className="font-semibold text-slate-800 dark:text-white">Strategic Outlook</h4>
                                 <div className="flex items-center gap-3 bg-slate-100 dark:bg-brand-bg-dark/50 p-3 rounded-lg border border-slate-200 dark:border-brand-border">
                                    <VolatilityIcon className="w-6 h-6 text-slate-500" />
                                    <div><p className="text-xs text-slate-500 dark:text-brand-text-secondary">Volatility State</p><p className="font-semibold text-base text-slate-900 dark:text-white">{strategicOutlook.volatility}</p></div>
                                 </div>
                                  <div className="flex items-center gap-3 bg-slate-100 dark:bg-brand-bg-dark/50 p-3 rounded-lg border border-slate-200 dark:border-brand-border">
                                    <MegaphoneIcon className="w-6 h-6 text-slate-500" />
                                    <div><p className="text-xs text-slate-500 dark:text-brand-text-secondary">Market Correlation</p><p className="font-semibold text-base text-slate-900 dark:text-white">{strategicOutlook.marketCorrelation}</p></div>
                                 </div>
                            </div>
                        )}
                        {catalystRadar && catalystRadar.length > 0 && (
                            <div className="space-y-3">
                                <h4 className="font-semibold text-slate-800 dark:text-white">Catalyst Radar</h4>
                                {catalystRadar.map((item, index) => (
                                    <div key={index} className="p-3 rounded-lg border bg-slate-100 dark:bg-brand-bg-dark/50 border-slate-200 dark:border-brand-border">
                                        <p className="text-sm font-semibold text-slate-800 dark:text-white">{item.event}</p>
                                        <p className="text-xs text-slate-500 dark:text-brand-text-secondary font-mono">{item.date}</p>
                                        <p className="text-xs text-slate-600 dark:text-brand-text-secondary mt-1">{item.impact}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                     </div>
                </AccordionSection>
            )}
            
            {historicalAnalogues && historicalAnalogues.length > 0 && (
                <AccordionSection title="Historical Precedent Scan" icon={<HistoryIcon className="w-6 h-6 text-brand-accent"/>} isLocked={!isForge} onUpgrade={onUpgradeClick}>
                    <ul className="space-y-3">
                        {historicalAnalogues.map((item, index) => (
                            <li key={index} className="p-3 rounded-lg border bg-slate-100 dark:bg-brand-bg-dark/50 border-slate-200 dark:border-brand-border">
                                <p className="font-semibold text-slate-800 dark:text-white">{item.period}: <span className="font-normal">{item.similarity}</span></p>
                                <p className="text-sm mt-1"><strong className="text-slate-600 dark:text-brand-text-secondary">Outcome:</strong> <span className="text-slate-800 dark:text-white">{item.outcome}</span></p>
                            </li>
                        ))}
                    </ul>
                </AccordionSection>
            )}
            
            {thesisStressTest && thesisStressTest.length > 0 && (
                <AccordionSection title="Adversarial Stress Test" icon={<FireIcon className="w-6 h-6 text-brand-danger"/>} isLocked={!isForge} onUpgrade={onUpgradeClick}>
                     <ul className="space-y-3">
                        {thesisStressTest.map((item, index) => (
                            <li key={index} className="flex items-start gap-3 p-3 rounded-lg border bg-red-500/5 border-red-500/20">
                                <ShieldExclamationIcon className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                                <div>
                                    <p className="font-semibold text-slate-800 dark:text-white">{item.factor}</p>
                                    <p className="text-sm text-slate-600 dark:text-brand-text-secondary mt-0.5">{item.impact}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </AccordionSection>
            )}
            
            {isAdmin && debugContext && (
                <AccordionSection title="Admin Debug Info" icon={<CogIcon className="w-6 h-6 text-slate-500"/>} defaultOpen={false}>
                    <DebugInfoPanel
                        debugContext={debugContext}
                        finnhubStatus={finnhubFetchStatus}
                        moralisFetchStatus={result.moralisFetchStatus}
                        analysisTier={analysisTier || 'standard'}
                    />
                </AccordionSection>
            )}

            {/* --- FOOTER --- */}
            <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2 no-print">
                {analyzedScreenshot && (
                    <button onClick={handleDownloadScreenshot} className="flex items-center justify-center gap-2 bg-white dark:bg-brand-surface text-slate-800 dark:text-brand-text font-semibold py-2 px-4 rounded-lg transition-all text-sm border border-slate-300 dark:border-brand-border hover:border-slate-400 dark:hover:border-brand-border-light"><DownloadIcon className="w-5 h-5" /> Download Screenshot</button>
                )}
                <button onClick={handleDownloadPdf} className="flex items-center justify-center gap-2 bg-white dark:bg-brand-surface text-slate-800 dark:text-brand-text font-semibold py-2 px-4 rounded-lg transition-all text-sm border border-slate-300 dark:border-brand-border hover:border-slate-400 dark:hover:border-brand-border-light"><FilePdfIcon className="w-5 h-5" /> Export as PDF</button>
                <button onClick={handleDownloadJson} className="flex items-center justify-center gap-2 bg-white dark:bg-brand-surface text-slate-800 dark:text-brand-text font-semibold py-2 px-4 rounded-lg transition-all text-sm border border-slate-300 dark:border-brand-border hover:border-slate-400 dark:hover:border-brand-border-light"><FileJsonIcon className="w-5 h-5" /> Export as JSON</button>
            </div>
            
        </div>
    );
};

export default TitanReport;
