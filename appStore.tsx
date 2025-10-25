import { create } from 'zustand';
import { AnalysisResponse, MarketScanResponse, ErrorLogEntry } from './types';
import { performChartAnalysis, scanMarketForOpportunities } from './services/analysisService';

// --- Zustand Store Definition ---

// 1. State Interfaces
interface AnalysisState {
  isLoading: boolean;
  error: { message: string; onRetry: () => void; details?: any } | null;
  result: AnalysisResponse | null;
  analyzedScreenshot: string | null;
  analyzingTicker: string | null;
  isProAnalysis: boolean;
  isForgeAnalysis: boolean;
}

interface ScannerState {
  isLoading: boolean;
  error: string | null;
  result: MarketScanResponse | null;
}

type AppState = {
  analysis: AnalysisState;
  scanner: ScannerState;
  errorLog: ErrorLogEntry[];
};

// 2. Action Interfaces
type ChartAnalysisPayload = {
    ticker: string;
    screenshotBase64: string;
    screenshotDataUrl: string;
    mimeType: string;
    metadata: {
        timeframe: string;
        indicators: string[];
    };
};

type AppActions = {
  executeAnalysis: (payload: ChartAnalysisPayload, isPro: boolean, isForge: boolean) => Promise<void>;
  resetAnalysis: () => void;
  fetchMarketOpportunities: (forceRefresh?: boolean) => Promise<void>;
  resetScanner: () => void;
  addErrorLog: (error: Error, context?: any) => void;
  clearErrorLog: () => void;
};

// 3. Initial States
const initialAnalysisState: AnalysisState = {
  isLoading: false,
  error: null,
  result: null,
  analyzedScreenshot: null,
  analyzingTicker: null,
  isProAnalysis: false,
  isForgeAnalysis: false,
};

const initialScannerState: ScannerState = {
  isLoading: false,
  error: null,
  result: null,
};


// 5. Zustand Store Creation
export const useAppStore = create<AppState & AppActions>((set, get) => ({
  analysis: initialAnalysisState,
  scanner: initialScannerState,
  errorLog: [],

  addErrorLog: (error, context) => {
    set(state => ({
      errorLog: [{ error, timestamp: new Date(), context }, ...state.errorLog].slice(0, 20)
    }));
  },
  clearErrorLog: () => set({ errorLog: [] }),
  resetAnalysis: () => set({ analysis: initialAnalysisState }),
  resetScanner: () => set({ scanner: initialScannerState }),

  executeAnalysis: async (payload, isPro, isForge) => {
    set({ analysis: { ...initialAnalysisState, isLoading: true, analyzingTicker: payload.ticker, isProAnalysis: isPro, isForgeAnalysis: isForge, analyzedScreenshot: payload.screenshotDataUrl } });
    const performRetry = () => get().executeAnalysis(payload, isPro, isForge);

    try {
      const { ticker, screenshotBase64, mimeType, metadata } = payload;
      const result = await performChartAnalysis(ticker, screenshotBase64, mimeType, metadata, isPro, isForge, isForge);
      
      // The analysisWarning and debugContext are part of the result object and will be displayed in the UI.
      // Logging a non-critical warning as an Error object in the admin error log is confusing.
      // The error log should be reserved for actual thrown exceptions, which are handled in the catch block.
      
      set(state => ({ analysis: { ...state.analysis, isLoading: false, result } }));
    } catch (err) {
      const error = err as Error & { context?: any };
      get().addErrorLog(error, error.context);

      // Start with the specific message from the backend, as it already differentiates error types.
      let errorMessage = error.message || "An unknown error occurred.";
      let errorDetails: any = null;

      // Check for the detailed debug log to pass to the UI, if available.
      const geminiDebugLog = error.context?.apiResponse?.debugContext?.geminiDebugLog;
      if (geminiDebugLog && Array.isArray(geminiDebugLog) && geminiDebugLog.length > 0) {
        errorDetails = geminiDebugLog;
      }
      
      // Keep a helpful frontend-specific override for clearer feedback on ticker data errors.
      if (payload.ticker && errorMessage.toLowerCase().includes('no recent price data')) {
        errorMessage = `No data found for "${payload.ticker}". The ticker might be incorrect, delisted, or not supported.`;
      }
      
      set(state => ({ analysis: { ...state.analysis, isLoading: false, error: { message: errorMessage, onRetry: performRetry, details: errorDetails } } }));
    }
  },

  fetchMarketOpportunities: async (forceRefresh = false) => {
    set({ scanner: { ...initialScannerState, isLoading: true } });
    try {
      const results = await scanMarketForOpportunities(forceRefresh);
      set(state => ({ scanner: { ...state.scanner, isLoading: false, result: results } }));
    } catch (err) {
      let errorMessage = "An unknown error occurred while fetching opportunities.";
      if (err instanceof Error) {
        errorMessage = err.message;
        get().addErrorLog(err, (err as any).context);
      }
      set(state => ({ scanner: { ...state.scanner, isLoading: false, error: errorMessage } }));
    }
  },
}));