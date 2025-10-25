

import { GoogleGenAI } from "@google/genai";


export enum Signal {
    BUY = 'BUY',
    SELL = 'SELL',
    HOLD = 'HOLD',
}

export interface GroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
}

export interface GroundingMetadata {
  groundingChunks?: GroundingChunk[];
}

export interface AnalystRecommendation {
  buy: number;
  hold: number;
  period: string;
  sell: number;
  strongBuy: number;
  strongSell: number;
}

export interface ReportedFinancial {
    endDate: string;
    revenue: number;
    netIncome: number;
    eps: number;
}

export interface SocialSentimentSource {
  score: number;
  mention: number;
  positiveMention: number;
  negativeMention: number;
}

export interface SocialSentimentData {
  reddit: SocialSentimentSource[];
  symbol: string;
  twitter: SocialSentimentSource[];
}

export interface EpsSurprise {
  actual: number;
  estimate: number;
  period: string;
  quarter: number;
  symbol: string;
  year: number;
}

export interface FundamentalData {
  marketCap: number | null;
  peRatio: number | null;
  insiderSentiment?: {
    change: number;
    month: number;
    mspr: number;
    symbol: string;
    year: number;
  } | null;
  revenue?: number | null;
  netIncome?: number | null;
  eps?: number | null;
  reportedFinancials?: ReportedFinancial[];
  socialSentiment?: SocialSentimentData | null;
  epsSurprises?: EpsSurprise[];
}

export interface EarningsEvent {
  date: string;
  epsEstimate: number | null;
  epsActual: number | null;
  symbol: string;
  revenueEstimate?: number | null;
  hour?: 'bmo' | 'amc' | 'dmh' | 'TBA';
}

export interface MarketContext {
  earningsEvents: EarningsEvent[] | null;
  companyNews?: MarketNews[] | null;
  peers?: string[];
}

export interface FinnhubFetchStatus {
  succeeded: string[];
  failed: string[];
  errors?: string[];
}

export interface MoralisFetchStatus {
  succeeded: string[];
  failed: string[];
  errors?: string[];
}

export interface RiskManagement {
  riskPercentage: number;
  lotSize: string;
  reasoning: string;
}

export interface TradeDuration {
  min: number;
  max: number;
  expected: number;
  unit: 'hours' | 'days';
}

export interface Scenario {
    target: string;
    invalidation: string;
    reasoning: string;
}

export interface KeyDataPoint {
    type: 'Technical' | 'Fundamental' | 'Sentiment';
    point: string;
}

export interface MultiTimeframePoint {
    timeframe: string;
    bias: 'Bullish' | 'Bearish' | 'Neutral';
    summary: string;
}

export interface StrategicOutlook {
    marketCorrelation: 'Positive' | 'Negative' | 'Decoupled';
    volatility: 'Expanding' | 'Contracting' | 'Stable';
}

export interface CatalystEvent {
    date: string;
    event: string;
    impact: string;
}

export interface HistoricalAnalogue {
    period: string;
    outcome: string;
    similarity: string;
}

export interface StressTestFactor {
    factor: string;
    impact: string;
}

export interface TakeProfitTarget {
    level: string;
    note: string;
}

export interface TokenHolder {
  address: string;
  balance: string;
  percentage: number;
}

export interface OnChainStats {
  holders: number;
  transfers24h?: number;
  volume24h?: number; // USD value, approximated
}

export interface DexPairInfo {
    pairAddress: string;
    exchangeName: string;
    liquidityUSD: number;
    pairSymbol: string;
}

export interface OnChainEventSummary {
    transfers: number;
    approvals: number;
    mints: number;
    burns: number;
}

export interface OnChainData {
  priceUSD: number;
  priceChange24h?: number;
  stats?: OnChainStats;
  topHolders?: TokenHolder[];
  holderConcentration?: number; // Percentage held by top 10
  dexPairs?: DexPairInfo[];
  recentEvents?: OnChainEventSummary;
}

export interface AnalysisResponse {
  signal: Signal;
  reasoning: string;
  confidence: number;
  tradeThesis: string;
  keyEvidence: string[];
  entryZone: string;
  stopLoss: string;
  takeProfit?: string; // Kept for backward compatibility, new analyses should use takeProfitTargets
  groundingMetadata?: GroundingMetadata;
  asset?: string;
  recommendations?: AnalystRecommendation;
  fundamentals?: FundamentalData;
  marketContext?: MarketContext;
  analysisWarning?: string;
  finnhubFetchStatus?: FinnhubFetchStatus;
  moralisFetchStatus?: MoralisFetchStatus;
  debugContext?: any;
  suggestedEntryTimeframes?: string[];
  riskManagement?: RiskManagement;
  tradeDuration?: TradeDuration;
  onChainData?: OnChainData;
  
  // Titan Intelligence Briefing Fields
  analysisTier?: 'standard' | 'pro' | 'titan' | 'titan-forge';
  bullScenario?: Scenario;
  bearScenario?: Scenario;
  riskRewardRatio?: string;
  tradeManagementPlan?: string[];
  keyDataPoints?: KeyDataPoint[];
  multiTimeframeAnalysis?: MultiTimeframePoint[];
  strategicOutlook?: StrategicOutlook;
  catalystRadar?: CatalystEvent[];
  takeProfitTargets?: TakeProfitTarget[];
  optimalEntryTrigger?: string;

  // Titan Forge Fields
  historicalAnalogues?: HistoricalAnalogue[];
  thesisStressTest?: StressTestFactor[];
}

export type ChatMessage = {
  role: 'user' | 'model';
  content: string | AnalysisResponse;
  timestamp: number;
};

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  created_at: string;
  is_admin: boolean;
  tier: 'free' | 'pro' | 'ultimate';
  total_analyses?: number;
  analyses_24h?: number;
  last_active?: string | null;
}

export interface MarketIndex {
  ticker: string;
  changes: number;
  price: number;
  changesPercentage: number;
  indexName: string;
}

export interface MarketNews {
  category: string;
  datetime: number;
  headline: string;
  id: number;
  image: string;
  related: string;
  source: string;
  summary: string;
  url: string;
}

export interface MarketMover {
  ticker: string;
  price: number;
  changes: number;
  changesPercentage: string; // API can return number or string like "(+5.4%)"
  companyName: string;
}

export interface MarketMoversData {
  gainers: MarketMover[];
  losers: MarketMover[];
}

export interface CryptoData {
  id: string;
  symbol: string;
  name: string;
  price: number;
  changesPercentage24h: number;
  ticker: string; // Added for analysis selection
}

export interface MarketPulseData {
  indexes: MarketIndex[];
  news: MarketNews[];
  movers?: MarketMoversData;
  crypto: CryptoData[];
  lastUpdated: string;
  finnhubFetchStatus?: FinnhubFetchStatus;
  earningsEvents?: EarningsEvent[];
}

export type OpportunityType = 'momentum' | 'reversal' | 'breakout' | 'confluence' | 'volume_spike';

export interface OpportunitySummary {
  ticker: string;
  companyName: string;
  price: number;
  changes: number;
  changesPercentage: string;
  reason: string;
  type: OpportunityType;
  score: number;
  marketCap: number | null;
  sector: string | null;
  technicalSummary: string;
  volume: number | null;
}

export interface MarketScanResponse {
  opportunities: OpportunitySummary[];
  finnhubFetchStatus?: FinnhubFetchStatus;
  fallback?: boolean;
  lastUpdated: string;
  status?: 'ok' | 'cache_not_ready' | 'no_opportunities';
}

// --- App-level types ---
export type AppView = 'analysis' | 'scanner' | 'market';
export type AnalysisSource = 'chart' | 'scanner';

export interface ErrorLogEntry {
  error: Error;
  timestamp: Date;
  context?: any;
}