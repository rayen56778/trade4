import { AnalysisResponse, MarketPulseData, MarketIndex, MarketScanResponse, ChatMessage, MarketNews } from '../types';

// Centralized API response handler
async function handleApiResponse(response: Response) {
    if (!response.ok) {
        let errorData;
        const contentType = response.headers.get('content-type');

        try {
            if (contentType && contentType.includes('application/json')) {
                errorData = await response.json();
            } else {
                const textError = await response.text();
                errorData = { message: textError || `API request failed with status ${response.status}` };
            }
        } catch (e) {
            errorData = { message: `API request failed with status ${response.status}. Could not parse error response.` };
        }
        
        const error = new Error(errorData.message || 'An unknown API error occurred.');
        (error as any).context = { apiStatus: response.status, apiResponse: errorData, ...(errorData.debugContext || {}) };
        throw error;
    }
    return response.json();
}

// Centralized API client
export const apiClient = async <T>(endpoint: string, options: RequestInit = {}): Promise<T> => {
    const token = localStorage.getItem('tradesignal-auth-token');
    const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...options.headers,
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`/api/${endpoint}`, {
        ...options,
        headers,
    });

    return handleApiResponse(response);
};


/**
 * Performs analysis on a given chart screenshot and its metadata.
 * @param ticker The stock or crypto ticker symbol.
 * @param screenshotBase64 The base64-encoded screenshot of the chart.
 * @param mimeType The MIME type of the screenshot.
 * @param metadata Context about the chart (timeframe, indicators).
 * @param isPro Whether to perform a pro analysis.
 * @param isUltra This is now deprecated in favor of isForge. Kept for compatibility.
 * @param isForge Whether to perform a titan-forge analysis.
 * @returns A promise that resolves to the parsed AnalysisResponse.
 */
export const performChartAnalysis = async (
    ticker: string,
    screenshotBase64: string,
    mimeType: string,
    metadata: { timeframe: string, indicators: string[] },
    isPro: boolean,
    isUltra: boolean, // Deprecated, but keeping in signature
    isForge: boolean
): Promise<AnalysisResponse> => {
    try {
        return await apiClient<AnalysisResponse>('data?type=analysis', {
            method: 'POST',
            body: JSON.stringify({
                ticker,
                screenshotBase64,
                mimeType,
                metadata,
                isProAnalysis: isPro,
                isUltraAnalysis: isForge, // Pass forge flag as ultra for now
                isForgeAnalysis: isForge,
            }),
        });
    } catch (err) {
        if (err instanceof Error) {
            (err as any).context = {
              ...(err as any).context,
              service: 'analysisService',
              function: 'performChartAnalysis',
            };
        }
        throw err;
    }
};

/**
 * Sends a chat history and analysis context to the backend.
 * @param history The current chat history.
 * @param context The original analysis response.
 * @returns A promise that resolves to the AI's string response.
 */
export const askAiChat = async (history: ChatMessage[], context: AnalysisResponse): Promise<string> => {
    try {
        const data = await apiClient<{ response: string }>('data?type=chat', {
            method: 'POST',
            body: JSON.stringify({ history, context }),
        });
        return data.response;
    } catch (err) {
        if (err instanceof Error) {
            (err as any).context = {
              ...(err as any).context,
              service: 'analysisService',
              function: 'askAiChat',
            };
        }
        throw err;
    }
};

/**
 * Scans the market for trading opportunities.
 * @param forceRefresh Optional. If true, forces a new scan, bypassing the cache.
 * @returns A promise that resolves to an object containing opportunities.
 */
export const scanMarketForOpportunities = async (forceRefresh = false): Promise<MarketScanResponse> => {
  try {
    const endpoint = `data?type=market-scan${forceRefresh ? '&forceRefresh=true' : ''}`;
    return await apiClient<MarketScanResponse>(endpoint, {
      method: 'POST',
    });
  } catch (err) {
    if (err instanceof Error) {
        (err as any).context = {
          ...(err as any).context,
          service: 'analysisService',
          function: 'scanMarketForOpportunities',
        };
    }
    throw err;
  }
};

/**
 * Fetches real-time market data for the market pulse.
 * @returns A promise that resolves to the market pulse data.
 */
export const getMarketPulseData = async (): Promise<MarketPulseData> => {
  try {
    return await apiClient<MarketPulseData>('data?type=market-pulse');
  } catch (err) {
    if (err instanceof Error) {
        (err as any).context = {
          ...(err as any).context,
          service: 'analysisService',
          function: 'getMarketPulseData',
        };
    }
    throw err;
  }
};

/**
 * Fetches news by a specific category.
 * @param category The news category to fetch.
 * @returns A promise that resolves to an array of news articles.
 */
export const getNewsByCategory = async (category: 'general' | 'forex' | 'crypto' | 'merger'): Promise<MarketNews[]> => {
  try {
    return await apiClient<MarketNews[]>('data?type=market-news-category', {
      method: 'POST',
      body: JSON.stringify({ category }),
    });
  } catch (err) {
    if (err instanceof Error) {
        (err as any).context = {
          ...(err as any).context,
          service: 'analysisService',
          function: 'getNewsByCategory',
          category,
        };
    }
    throw err;
  }
};


/**
 * Fetches real-time market index data for the live ticker.
 * @returns A promise that resolves to an array of market index data.
 */
export const getMarketTickerData = async (): Promise<MarketIndex[]> => {
  try {
    return await apiClient<MarketIndex[]>('data?type=market-ticker');
  } catch (err) {
    if (err instanceof Error) {
        (err as any).context = {
          ...(err as any).context,
          service: 'analysisService',
          function: 'getMarketTickerData',
        };
    }
    throw err;
  }
};

export interface FinnhubCandle {
  c: number[];
  h: number[];
  l: number[];
  o: number[];
  t: number[];
  v: number[];
  s: string;
}

export const getSymbolCandles = async (symbol: string): Promise<FinnhubCandle> => {
    try {
        return await apiClient<FinnhubCandle>('data?type=candles', {
            method: 'POST',
            body: JSON.stringify({ symbol }),
        });
    } catch (err) {
        if (err instanceof Error) {
            (err as any).context = {
              ...(err as any).context,
              service: 'analysisService',
              function: 'getSymbolCandles',
            };
        }
        throw err;
    }
};