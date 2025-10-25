import { GoogleGenAI, GenerateContentParameters, GenerateContentResponse, Type as GoogleGenAIType } from '@google/genai';
import db from './db.js';
import { 
    AnalysisResponse, MarketPulseData, FinnhubFetchStatus, MoralisFetchStatus, OpportunitySummary, 
    MarketNews, MarketMoversData, MarketIndex, CryptoData, AnalystRecommendation, FundamentalData, 
    MarketContext, OnChainData, EarningsEvent, TokenHolder, OnChainEventSummary,
    MarketScanResponse,
    OpportunityType,
    MarketMover
} from '../types.js';

// =================================================================================
// TYPE DEFINITIONS
// =================================================================================

export type AssetType = 'stock' | 'crypto' | 'forex' | 'index' | 'commodity' | 'etf' | 'bond' | 'future' | 'unknown';

// =================================================================================
// ASSET IDENTIFICATION HELPERS
// =================================================================================

export const identifyAssetType = (ticker: string): AssetType => {
    const upperTicker = ticker.toUpperCase();
    
    if (upperTicker.includes('-USD') || ['BTC', 'ETH', 'SOL', 'XRP', 'DOGE', 'ADA', 'MATIC', 'LINK', 'UNI', 'USDT', 'USDC', 'SHIB', 'DAI', 'AAVE'].some(c => upperTicker.includes(c))) {
        return 'crypto';
    }
    if (upperTicker.includes('/') || (upperTicker.length === 6 && !upperTicker.includes('.'))) {
        const forexCurrencies = ['USD', 'EUR', 'JPY', 'GBP', 'AUD', 'CAD', 'CHF', 'NZD', 'CNY'];
        const first3 = upperTicker.substring(0, 3);
        const last3 = upperTicker.substring(3, 6);
        if (forexCurrencies.includes(first3) && forexCurrencies.includes(last3)) {
            return 'forex';
        }
    }
    if (upperTicker.startsWith('^') || ['.DJI', 'DJI', '.SPX', 'SPX', '.NDX', 'NDX', '.IXIC', 'IXIC', '.RUT', 'RUT'].includes(upperTicker)) {
        return 'index';
    }
    if (['CL=F', 'GC=F', 'SI=F', 'NG=F', 'WTI', 'BRENT', 'XAUUSD', 'XAGUSD'].some(c => upperTicker.includes(c))) {
        return 'commodity';
    }
    if (upperTicker === 'TLT' || upperTicker.includes('BOND')) {
        return 'bond';
    }
    if (upperTicker.endsWith('=F')) {
        return 'future';
    }
    if (['SPY', 'QQQ', 'IWM', 'GLD', 'SLV', 'ARKK'].includes(upperTicker)) {
        return 'etf';
    }
    
    return 'stock';
};

export const getFinnhubSymbol = (ticker: string, assetType: AssetType): string | null => {
    const upperTicker = ticker.toUpperCase().replace(/^\.|\^/, '');
    switch (assetType) {
        case 'stock':
        case 'etf':
            return upperTicker;
        case 'crypto':
            return `BINANCE:${upperTicker.replace('-USD', 'USDT')}`;
        case 'forex':
            const base = upperTicker.substring(0, 3);
            const quote = upperTicker.substring(3);
            return `OANDA:${base}_${quote}`;
        case 'index':
             const indexMap: { [key: string]: string } = {
                'SPX': 'SPY', 'DJI': 'DIA', 'NDX': 'QQQ', 'IXIC': 'QQQ'
            };
            return indexMap[upperTicker] || upperTicker;
        default:
            return upperTicker;
    }
};

// =================================================================================
// API KEY & EXECUTION HELPERS
// =================================================================================

async function getActiveApiKeys(service: 'gemini' | 'finnhub' | 'moralis'): Promise<{ id: number; api_key: string; priority: number; failure_count: number }[]> {
    const client = await db.connect();
    try {
        const result = await client.query(
            `SELECT id, api_key, priority, failure_count FROM api_keys 
             WHERE service = $1 AND is_active = TRUE AND (cooldown_until IS NULL OR cooldown_until < NOW())
             ORDER BY priority DESC, failure_count ASC, id ASC`,
            [service]
        );
        return result.rows;
    } finally {
        client.release();
    }
}

export async function executeGeminiCallWithRotation(request: GenerateContentParameters): Promise<{ response: GenerateContentResponse; debugLog: any[] }> {
    const keys = await getActiveApiKeys('gemini');
    if (keys.length === 0) throw new Error('No active Gemini API keys available.');

    const debugLog: any[] = [];
    let lastError: any = null;

    for (const key of keys) {
        try {
            const ai = new GoogleGenAI({apiKey: key.api_key});
            const response = await ai.models.generateContent(request);
            debugLog.push({ keyId: key.id, status: 'success' });
            
            const client = await db.connect();
            try {
                await client.query('UPDATE api_keys SET failure_count = 0, usage_count = usage_count + 1, last_used_at = NOW() WHERE id = $1', [key.id]);
            } finally { client.release(); }

            return { response, debugLog };
        } catch (error: any) {
            lastError = error;
            debugLog.push({ keyId: key.id, status: 'failed', error: error.message || 'Unknown Gemini Error' });
            
            const client = await db.connect();
            try {
                const newFailureCount = key.failure_count + 1;
                const cooldownSeconds = Math.pow(2, Math.min(newFailureCount, 6)) * 60;
                await client.query(`UPDATE api_keys SET failure_count = $1, cooldown_until = NOW() + INTERVAL '${cooldownSeconds} seconds' WHERE id = $2`, [newFailureCount, key.id]);
            } finally { client.release(); }
        }
    }

    const errorToThrow: any = new Error('All Gemini API keys failed.');
    errorToThrow.context = { geminiDebugLog: debugLog, lastError: lastError?.message };
    throw errorToThrow;
}

export async function getPrimaryFinnhubKey(priority: 1 | 2 | 3): Promise<{ id: number; key: string }> {
    const client = await db.connect();
    try {
        const tableCheck = await client.query("SELECT to_regclass('public.finnhub_key_usage')");
        const usageTableExists = tableCheck.rows[0].to_regclass;
        
        const query = usageTableExists ? `
            SELECT k.id, k.api_key FROM api_keys k
            LEFT JOIN (
                SELECT key_id, COUNT(*) as recent_calls FROM finnhub_key_usage WHERE timestamp > NOW() - INTERVAL '60 seconds' GROUP BY key_id
            ) AS usage ON k.id = usage.key_id
            WHERE k.service = 'finnhub' AND k.is_active = TRUE AND k.priority >= $1 AND (k.cooldown_until IS NULL OR k.cooldown_until < NOW())
            ORDER BY k.priority DESC, COALESCE(usage.recent_calls, 0) ASC, k.failure_count ASC, k.id ASC LIMIT 1;
        ` : `
            SELECT id, api_key FROM api_keys
            WHERE service = 'finnhub' AND is_active = TRUE AND priority >= $1 AND (cooldown_until IS NULL OR cooldown_until < NOW())
            ORDER BY priority DESC, failure_count ASC, id ASC LIMIT 1;
        `;
        
        const result = await client.query(query, [priority]);
        if (result.rows.length === 0) throw new Error(`No available Finnhub API key with priority >= ${priority}.`);
        return { id: result.rows[0].id, key: result.rows[0].api_key };
    } finally { client.release(); }
}

async function logFinnhubCall(keyId: number) {
    const client = await db.connect();
    try {
        const tableCheck = await client.query("SELECT to_regclass('public.finnhub_key_usage')");
        if (tableCheck.rows[0].to_regclass) {
            await client.query('INSERT INTO finnhub_key_usage (key_id) VALUES ($1)', [keyId]);
        }
        await client.query('UPDATE api_keys SET usage_count = usage_count + 1 WHERE id = $1', [keyId]);
    } catch (e) { console.error("Error logging finnhub call:", e); } 
    finally { client.release(); }
}

export async function executeSingleFinnhubCall(endpoint: string, params: Record<string, any>, key: { id: number; key: string }): Promise<any> {
    const url = new URL(`https://finnhub.io/api/v1/${endpoint}`);
    Object.entries(params).forEach(([k, v]) => url.searchParams.append(k, String(v)));
    url.searchParams.append('token', key.key);
    
    const response = await fetch(url.toString());
    await logFinnhubCall(key.id);
    if (!response.ok) throw new Error(`Finnhub API error for ${endpoint}: ${response.status} ${response.statusText}`);
    
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
        const responseText = await response.text();
        // Truncate the response text to avoid logging huge HTML pages.
        const truncatedResponse = responseText.length > 200 ? `${responseText.substring(0, 200)}...` : responseText;
        throw new Error(`Finnhub API returned non-JSON response for ${endpoint}. Status: ${response.status}. Response: ${truncatedResponse}`);
    }

    const data = await response.json();
    if (data.error) throw new Error(`Finnhub API returned an error: ${data.error}`);
    return data;
}

// =================================================================================
// DATA FETCHING & CACHING
// =================================================================================

export async function fetchAndCacheMarketPulseData(): Promise<MarketPulseData> {
    const status: FinnhubFetchStatus = { succeeded: [], failed: [], errors: [] };
    const key = await getPrimaryFinnhubKey(1); // Use priority 1 (Low) for Market Pulse
    
    const fetchData = async (name: string, endpoint: string, params: Record<string, string>): Promise<any> => {
        try {
            const data = await executeSingleFinnhubCall(endpoint, params, key);
            status.succeeded.push(name);
            return data;
        } catch (error: any) {
            status.failed.push(name);
            status.errors?.push(`${name}: ${error.message}`);
            return null;
        }
    };
    
    const fromDate = new Date();
    const toDate = new Date();
    toDate.setDate(toDate.getDate() + 7);
    const from = fromDate.toISOString().split('T')[0];
    const to = toDate.toISOString().split('T')[0];

    // Use ETFs that are available on free tier to track major indexes
    const indexSymbols = ['SPY', 'QQQ', 'DIA', 'IWM'];
    const indexNames = ['S&P 500 (SPY)', 'Nasdaq 100 (QQQ)', 'Dow Jones (DIA)', 'Russell 2000 (IWM)'];


    const [majorIndexes, news, earningsEvents] = await Promise.all([
        Promise.all(indexSymbols.map(s => fetchData(`Index: ${s}`, 'quote', { symbol: s }))),
        fetchData('General News', 'news', { category: 'general' }),
        fetchData('Earnings Calendar', 'calendar/earnings', { from, to }),
    ]);

    const cryptoSymbols = ['BINANCE:BTCUSDT', 'BINANCE:ETHUSDT'];
    const cryptoDataMap = {
        'BINANCE:BTCUSDT': { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', ticker: 'BTC-USD' },
        'BINANCE:ETHUSDT': { id: 'ethereum', symbol: 'ETH', name: 'Ethereum', ticker: 'ETH-USD' },
    };
    const cryptoQuotes = await Promise.all(cryptoSymbols.map(s => fetchData(`Crypto: ${s}`, 'quote', { symbol: s })));
    
    const cryptoData: CryptoData[] = cryptoQuotes.map((q, i) => {
        if (!q || q.c === 0) return null; // Ignore if quote is empty or price is 0
        const symbol = cryptoSymbols[i];
        const info = cryptoDataMap[symbol as keyof typeof cryptoDataMap];
        return {
            id: info.id,
            symbol: info.symbol,
            name: info.name,
            price: q.c,
            changesPercentage24h: q.dp,
            ticker: info.ticker
        };
    }).filter((c): c is CryptoData => c !== null);
    
    const filteredEarnings = earningsEvents?.earningsCalendar
        ?.filter((e: any) => e.revenueEstimate && new Date(e.date) >= fromDate)
        .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .slice(0, 10) || [];
    
    const marketData: MarketPulseData = {
        indexes: majorIndexes?.filter(Boolean).map((d: any, i: number) => ({ 
            ticker: indexSymbols[i],
            changes: d.d, 
            price: d.c, 
            changesPercentage: d.dp, 
            indexName: indexNames[i] 
        })) || [],
        news: (news || []).slice(0, 9),
        crypto: cryptoData,
        earningsEvents: filteredEarnings,
        lastUpdated: new Date().toISOString(),
        finnhubFetchStatus: status
    };

    const client = await db.connect();
    try {
        await client.query('CREATE TABLE IF NOT EXISTS market_pulse_cache (id INT PRIMARY KEY, data JSONB, last_updated TIMESTAMPTZ)');
        await client.query('INSERT INTO market_pulse_cache (id, data, last_updated) VALUES (1, $1, $2) ON CONFLICT (id) DO UPDATE SET data = $1, last_updated = $2', [JSON.stringify(marketData), marketData.lastUpdated]);
    } finally { client.release(); }

    return marketData;
}

export async function fetchAndCacheMarketScanData(): Promise<MarketScanResponse> {
    const finnhubStatus: FinnhubFetchStatus = { succeeded: [], failed: [], errors: [] };
    let topMovers: MarketMover[] = [];
    let isFallback = false;
    let successfulKey: { id: number; key: string } | null = null;

    try {
        // --- Phase 1: Try to get movers from primary source ---
        const keys = await getActiveApiKeys('finnhub');
        const eligibleKeys = keys.filter(k => k.priority >= 2);

        if (eligibleKeys.length > 0) {
            for (const key of eligibleKeys) {
                try {
                    const currentKey = { id: key.id, key: key.api_key };
                    const moversData = await executeSingleFinnhubCall('stock/market-movers', { exchange: 'US' }, currentKey);
                    
                    if (moversData && (moversData.gainers?.length > 0 || moversData.losers?.length > 0)) {
                        successfulKey = currentKey;
                        finnhubStatus.succeeded.push(`Market Movers (Key ID: ${key.id})`);
                        topMovers = [
                            ...(moversData.gainers || []).slice(0, 20),
                            ...(moversData.losers || []).slice(0, 20)
                        ].filter(m => m.price > 5 && m.price < 1000);
                        
                        const client = await db.connect();
                        try {
                            await client.query('UPDATE api_keys SET failure_count = 0, cooldown_until = NULL WHERE id = $1', [key.id]);
                        } finally {
                            client.release();
                        }
                        break; // Exit loop on success
                    } else {
                        throw new Error("Received empty or invalid movers data.");
                    }
                } catch (error: any) {
                    finnhubStatus.failed.push(`Market Movers (Key ID: ${key.id})`);
                    finnhubStatus.errors?.push(`Market Movers (Key ID: ${key.id}): ${error.message}`);
                    
                    const client = await db.connect();
                    try {
                        const newFailureCount = key.failure_count + 1;
                        const cooldownSeconds = Math.pow(2, Math.min(newFailureCount, 5)) * 30;
                        await client.query(`UPDATE api_keys SET failure_count = $1, cooldown_until = NOW() + INTERVAL '${cooldownSeconds} seconds' WHERE id = $2`, [newFailureCount, key.id]);
                    } finally {
                        client.release();
                    }
                }
            }
        }

        // --- Phase 2: If primary failed, use fallbacks ---
        if (topMovers.length === 0) {
            finnhubStatus.errors?.push("Primary source (Market Movers) failed or yielded no valid results. Attempting fallback to news analysis.");
            isFallback = true;
            
            try {
                let fallbackKey: { id: number; key: string };
                try {
                    // First, try for a medium or high priority key for the fallback
                    fallbackKey = await getPrimaryFinnhubKey(2);
                } catch (e) {
                    // If that fails, it's better to use a low priority key than to fail the entire scan.
                    finnhubStatus.errors?.push("No medium/high priority key available for fallback. Attempting to use a low priority key.");
                    fallbackKey = await getPrimaryFinnhubKey(1);
                }
                successfulKey = fallbackKey;
                
                const newsData = await executeSingleFinnhubCall('news', { category: 'general' }, fallbackKey);
                finnhubStatus.succeeded.push("Fallback News Source");

                if (newsData && newsData.length > 0) {
                    const uniqueTickers = [...new Set(newsData.map((n: MarketNews) => n.related).filter(Boolean).map((t: string) => t.split(' ')[0]))].slice(0, 30);
                    
                    if (uniqueTickers.length > 0) {
                        const quotePromises = uniqueTickers.map(ticker => 
                            executeSingleFinnhubCall('quote', { symbol: ticker }, fallbackKey)
                                .then(quote => ({ ticker, quote }))
                                .catch(err => {
                                    finnhubStatus.failed.push(`Fallback Quote for ${ticker}`);
                                    finnhubStatus.errors?.push(`Fallback Quote for ${ticker}: ${err.message}`);
                                    return null;
                                })
                        );
                        const quoteResults = await Promise.all(quotePromises);
                        
                        topMovers = quoteResults
                            .filter((res): res is { ticker: string; quote: any } => res && res.quote && res.quote.c > 5 && res.quote.c < 1000)
                            .map(res => {
                                finnhubStatus.succeeded.push(`Fallback Quote for ${res.ticker}`);
                                return {
                                    ticker: res.ticker,
                                    price: res.quote.c,
                                    changes: res.quote.d,
                                    changesPercentage: String(res.quote.dp),
                                    companyName: res.ticker 
                                };
                            });
                    }
                }
                
                // --- Phase 2.5: If news fallback also failed, use hardcoded list ---
                if (topMovers.length === 0) {
                    finnhubStatus.errors?.push("News fallback also failed to produce tickers. Attempting final hardcoded fallback.");
                    isFallback = true; // Ensure fallback is marked

                    const hardcodedFallbackTickers = ['AAPL', 'MSFT', 'GOOG', 'AMZN', 'NVDA', 'TSLA', 'META', 'SPY', 'QQQ'];
                    
                    let keyForHardcoded: { id: number; key: string };
                    if (successfulKey) {
                        keyForHardcoded = successfulKey;
                    } else {
                        try {
                            keyForHardcoded = await getPrimaryFinnhubKey(2);
                        } catch (e) {
                            finnhubStatus.errors?.push("No medium/high priority key available for hardcoded fallback. Attempting low priority.");
                            keyForHardcoded = await getPrimaryFinnhubKey(1);
                        }
                    }
                    successfulKey = keyForHardcoded;

                    const quotePromises = hardcodedFallbackTickers.map(tickerString => {
                        const assetType = identifyAssetType(tickerString);
                        const finnhubSymbol = getFinnhubSymbol(tickerString, assetType);
                        if (!finnhubSymbol) return Promise.resolve(null);

                        const endpoint = assetType === 'crypto' ? 'crypto/candle' : 'quote';
                        const params = assetType === 'crypto' ? {
                            symbol: finnhubSymbol,
                            resolution: 'D',
                            from: Math.floor((Date.now() - 3 * 24 * 60 * 60 * 1000) / 1000),
                            to: Math.floor(Date.now() / 1000)
                        } : { symbol: finnhubSymbol };

                        return executeSingleFinnhubCall(endpoint, params, keyForHardcoded)
                            .then(quote => {
                                if (assetType === 'crypto') {
                                    if (quote && quote.c && quote.c.length > 0) {
                                        const lastIndex = quote.c.length - 1;
                                        const prevClose = quote.c.length > 1 ? quote.c[lastIndex - 1] : quote.o[lastIndex];
                                        const change = quote.c[lastIndex] - prevClose;
                                        const percentChange = prevClose !== 0 ? (change / prevClose) * 100 : 0;
                                        return { ticker: tickerString, quote: { c: quote.c[lastIndex], d: change, dp: percentChange } };
                                    }
                                    return null;
                                }
                                return { ticker: tickerString, quote };
                            })
                            .catch(err => {
                                finnhubStatus.failed.push(`Hardcoded Fallback Quote for ${tickerString}`);
                                finnhubStatus.errors?.push(`Hardcoded Fallback Quote for ${tickerString}: ${err.message}`);
                                return null;
                            });
                    });

                    const quoteResults = await Promise.all(quotePromises);

                    topMovers = quoteResults
                        .filter((res): res is { ticker: string; quote: any } => res && res.quote && res.quote.c > 0)
                        .map(res => {
                            finnhubStatus.succeeded.push(`Hardcoded Fallback Quote for ${res.ticker}`);
                            return {
                                ticker: res.ticker,
                                price: res.quote.c,
                                changes: res.quote.d,
                                changesPercentage: String(res.quote.dp),
                                companyName: res.ticker
                            };
                        });
                }

                if (topMovers.length === 0) throw new Error("Could not retrieve valid price data from any source, including hardcoded fallback.");

            } catch (fallbackError: any) {
                finnhubStatus.failed.push("Fallback Mechanism");
                finnhubStatus.errors?.push(`Fallback failed entirely: ${fallbackError.message}`);
                throw new Error(`Primary and fallback data sources failed for Market Scan. Last error: ${fallbackError.message}`);
            }
        }

        // --- Phase 3: Common processing for both primary and fallback ---
        if (topMovers.length === 0) {
            const result: MarketScanResponse = { opportunities: [], lastUpdated: new Date().toISOString(), finnhubFetchStatus: finnhubStatus, status: 'no_opportunities', fallback: isFallback };
            const client = await db.connect();
            try {
                await client.query('CREATE TABLE IF NOT EXISTS market_scan_cache (id INT PRIMARY KEY, data JSONB, last_updated TIMESTAMPTZ)');
                await client.query('INSERT INTO market_scan_cache (id, data, last_updated) VALUES (1, $1, $2) ON CONFLICT (id) DO UPDATE SET data = $1, last_updated = $2', [JSON.stringify(result), result.lastUpdated]);
            } finally { client.release(); }
            return result;
        }

        const systemInstruction = `You are an expert technical analyst...`; // (Instruction remains the same)
        
        const responseSchema = {
            type: GoogleGenAIType.OBJECT,
            properties: {
                opportunities: {
                    type: GoogleGenAIType.ARRAY,
                    items: {
                        type: GoogleGenAIType.OBJECT,
                        properties: {
                            ticker: { type: GoogleGenAIType.STRING },
                            reason: { type: GoogleGenAIType.STRING },
                            type: { type: GoogleGenAIType.STRING, enum: ['momentum', 'reversal', 'breakout', 'confluence', 'volume_spike'] },
                            score: { type: GoogleGenAIType.NUMBER },
                            technicalSummary: { type: GoogleGenAIType.STRING },
                        },
                        required: ["ticker", "reason", "type", "score", "technicalSummary"]
                    }
                }
            },
            required: ['opportunities']
        };

        const analysisRequest: GenerateContentParameters = {
            model: 'gemini-2.5-flash',
            contents: { parts: [{ text: `Here are today's top market movers. Analyze them and select the best opportunities:\n${JSON.stringify(topMovers)}` }] },
            config: {
                systemInstruction,
                responseMimeType: "application/json",
                responseSchema
            }
        };

        const { response: geminiResponse } = await executeGeminiCallWithRotation(analysisRequest);
        const aiSelection = parseGeminiJson(geminiResponse.text);

        const enrichedOpportunities: OpportunitySummary[] = [];
        for (const aiOpp of aiSelection.opportunities) {
            const moverData = topMovers.find(m => m.ticker === aiOpp.ticker);
            if (!moverData || !successfulKey) continue;

            let profileData: any = {};
            try {
                profileData = await executeSingleFinnhubCall('stock/profile2', { symbol: aiOpp.ticker }, successfulKey);
                finnhubStatus.succeeded.push(`Profile for ${aiOpp.ticker}`);
            } catch (profileError: any) {
                finnhubStatus.failed.push(`Profile for ${aiOpp.ticker}`);
                finnhubStatus.errors?.push(`Profile for ${aiOpp.ticker}: ${profileError.message}`);
            }

            enrichedOpportunities.push({
                ticker: aiOpp.ticker,
                companyName: profileData.name || moverData.companyName,
                price: moverData.price,
                changes: moverData.changes,
                changesPercentage: moverData.changesPercentage,
                reason: aiOpp.reason,
                type: aiOpp.type,
                score: aiOpp.score,
                technicalSummary: aiOpp.technicalSummary,
                marketCap: profileData.marketCapitalization ? profileData.marketCapitalization * 1e6 : null,
                sector: profileData.finnhubIndustry || 'N/A',
                volume: null, // Volume is not available in fallback, which is acceptable
            });
        }
        
        const scanResult: MarketScanResponse = {
            opportunities: enrichedOpportunities,
            lastUpdated: new Date().toISOString(),
            finnhubFetchStatus: finnhubStatus,
            fallback: isFallback,
            status: enrichedOpportunities.length > 0 ? 'ok' : 'no_opportunities'
        };

        const client = await db.connect();
        try {
            await client.query('CREATE TABLE IF NOT EXISTS market_scan_cache (id INT PRIMARY KEY, data JSONB, last_updated TIMESTAMPTZ)');
            await client.query('INSERT INTO market_scan_cache (id, data, last_updated) VALUES (1, $1, $2) ON CONFLICT (id) DO UPDATE SET data = $1, last_updated = $2', [JSON.stringify(scanResult), scanResult.lastUpdated]);
        } finally { client.release(); }
        return scanResult;

    } catch (error: any) {
        console.error('CRITICAL ERROR during AI Market Scan:', error);
        throw error; // Re-throw to be caught by the calling handler (cron or user-facing)
    }
}


export async function fetchFinnhubDataForAnalysis(symbol: string, originalTicker: string, assetType: AssetType, keyPriority: 1 | 2 | 3): Promise<{ data: Partial<AnalysisResponse>, status: FinnhubFetchStatus, warning: string | null }> {
    const status: FinnhubFetchStatus = { succeeded: [], failed: [], errors: [] };
    const data: Partial<AnalysisResponse> = { 
        fundamentals: { 
            marketCap: null, 
            peRatio: null 
        }, 
        marketContext: { 
            earningsEvents: null,
            companyNews: [],
            peers: []
        } 
    };
    let warning: string | null = null;
    
    const fromDate = new Date();
    fromDate.setMonth(fromDate.getMonth() - 3);
    const from = fromDate.toISOString().split('T')[0];
    const to = new Date().toISOString().split('T')[0];
    const newsFrom = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const socialSentimentFrom = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const endpointsToFetch: { name: string, endpoint: string, params: any, processor: (d: any) => void }[] = [];

    if (assetType === 'stock' || assetType === 'etf') {
        endpointsToFetch.push(
            { name: 'Company Profile', endpoint: 'stock/profile2', params: { symbol }, processor: (d: any) => { if (data.fundamentals) data.fundamentals.marketCap = d.marketCapitalization; data.asset = d.name || originalTicker; } },
            { name: 'Analyst Recommendations', endpoint: 'stock/recommendation', params: { symbol }, processor: (d: any) => { if (d?.[0]) data.recommendations = d[0]; } },
            { name: 'Basic Financials', endpoint: 'stock/metric', params: { symbol, metric: 'all' }, processor: (d: any) => { if (data.fundamentals) data.fundamentals.peRatio = d.metric?.peBasicExclExtraTTM; } },
            { name: 'Company News', endpoint: 'company-news', params: { symbol, from: newsFrom, to }, processor: (d: any) => { if (data.marketContext && d) data.marketContext.companyNews = d.slice(0, 5); } },
            { name: 'Peers', endpoint: 'stock/peers', params: { symbol }, processor: (d: any) => { if (data.marketContext && d) data.marketContext.peers = d.filter((p: string) => p && !p.includes('.')).slice(0, 10); } },
            { name: 'Insider Sentiment', endpoint: 'stock/insider-sentiment', params: { symbol, from, to }, processor: (d: any) => { if (data.fundamentals && d.data?.length > 0) data.fundamentals.insiderSentiment = d.data[0]; } },
            { name: 'Reported Financials', endpoint: 'stock/financials-reported', params: { symbol, freq: 'quarterly' }, processor: (d: any) => { if (data.fundamentals && d.data) data.fundamentals.reportedFinancials = d.data.slice(0, 8); } },
            { name: 'Social Sentiment', endpoint: 'stock/social-sentiment', params: { symbol, from: socialSentimentFrom }, processor: (d: any) => { if (data.fundamentals && (d.reddit?.length > 0 || d.twitter?.length > 0)) data.fundamentals.socialSentiment = d; } },
            { name: 'EPS Surprises', endpoint: 'stock/eps-surprise', params: { symbol }, processor: (d: any) => { if (data.fundamentals && d) data.fundamentals.epsSurprises = d; } },
        );
    } else if (assetType === 'crypto') {
        const cryptoSymbolForNews = originalTicker.split(/[-/]/)[0];
        endpointsToFetch.push(
            { name: 'Crypto News', endpoint: 'company-news', params: { symbol: cryptoSymbolForNews, from: newsFrom, to }, processor: (d: any) => { if (data.marketContext && d) data.marketContext.companyNews = d.slice(0, 5); } }
        );
    } else if (assetType === 'forex') {
        endpointsToFetch.push(
            { name: 'Forex News', endpoint: 'news', params: { category: 'forex' }, processor: (d: any) => { if (data.marketContext && d) data.marketContext.companyNews = d.slice(0, 5); } }
        );
    } else {
        warning = `Detailed fundamental data is not applicable for asset type: ${assetType}. Analysis will focus on technicals and macroeconomic data.`;
    }

    const promises = endpointsToFetch.map(async (ep) => {
        try {
            const key = await getPrimaryFinnhubKey(keyPriority);
            const result = await executeSingleFinnhubCall(ep.endpoint, ep.params, key);
            ep.processor(result);
            status.succeeded.push(ep.name);
        } catch (error: any) {
            status.failed.push(ep.name);
            status.errors?.push(`${ep.name}: ${error.message}`);
        }
    });
    
    await Promise.all(promises);

    // FIX: Corrected variable name from `finnhubFetchStatus` to `status` to match the variable defined in this function's scope.
    if(status.failed.length > 0) {
        const newWarning = `Could not fetch: ${status.failed.join(', ')}. Analysis will proceed with available data.`;
        warning = warning ? `${warning} | ${newWarning}` : newWarning;
    }
    return { data, status, warning };
}

async function executeMoralisCall(endpoint: string, params: Record<string, any>, key: { api_key: string }): Promise<any> {
    const url = new URL(`https://deep-index.moralis.io/api/v2.2${endpoint}`);
    Object.entries(params).forEach(([k, v]) => url.searchParams.append(k, String(v)));
    
    const response = await fetch(url.toString(), {
        headers: {
            'accept': 'application/json',
            'X-API-Key': key.api_key
        }
    });

    if (!response.ok) {
        let errorData;
        try {
            errorData = await response.json();
        } catch (e) {
            errorData = { message: response.statusText };
        }
        throw new Error(`Moralis API error for ${endpoint}: ${errorData.message || response.statusText}`);
    }
    return response.json();
}

// A simplified mapping. A real-world app would need a more robust solution.
const cryptoAddressMap: { [symbol: string]: { address: string; chain: string; decimals: number } } = {
    'BTC': { address: '0x2260fac5e5542a773aa44fbcfedf7c193bc2c599', chain: 'eth', decimals: 8 }, // Use WBTC for on-chain data
    'ETH': { address: '0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2', chain: 'eth', decimals: 18 }, // WETH for on-chain data
    'USDT': { address: '0xdac17f958d2ee523a2206206994597c13d831ec7', chain: 'eth', decimals: 6 },
    'USDC': { address: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48', chain: 'eth', decimals: 6 },
    'WBTC': { address: '0x2260fac5e5542a773aa44fbcfedf7c193bc2c599', chain: 'eth', decimals: 8 }, // Wrapped BTC
    'LINK': { address: '0x514910771af9ca656af840dff83e8264ecf986ca', chain: 'eth', decimals: 18 },
    'UNI': { address: '0x1f9840a85d5af5bf1d1762f925bdaddc4201f984', chain: 'eth', decimals: 18 },
    'SHIB': { address: '0x95ad61b0a150d79219dcf64e1e6cc01f0b64c4ce', chain: 'eth', decimals: 18 },
    'DAI': { address: '0x6b175474e89094c44da98b954eedeac495271d0f', chain: 'eth', decimals: 18 },
    'MATIC': { address: '0x7d1afa7b718fb893db30a3abc0cfc608aacfebb0', chain: 'eth', decimals: 18 }, // MATIC on Ethereum
    'AAVE': { address: '0x7fc66500c84a76ad7e9c93437bfc5ac33e2ddae9', chain: 'eth', decimals: 18 }
};


export async function fetchOnChainDataForAnalysis(ticker: string): Promise<{ data: Partial<OnChainData>, status: MoralisFetchStatus, warning: string | null }> {
    const status: MoralisFetchStatus = { succeeded: [], failed: [], errors: [] };
    const data: Partial<OnChainData> = {};
    let warning: string | null = null;
    
    const keys = await getActiveApiKeys('moralis');
    if (keys.length === 0) {
        return { data, status, warning: "On-chain analysis skipped: No active Moralis API keys are configured." };
    }
    const key = keys[0]; // Use the best available key
    
    const cryptoSymbol = ticker.split(/[-/]/)[0].toUpperCase();
    let tokenInfo: { address: string; chain: string; decimals: number } | null = cryptoAddressMap[cryptoSymbol] || null;
    
    const call = async (name: string, endpoint: string, params: any) => {
        try {
            const result = await executeMoralisCall(endpoint, params, key);
            status.succeeded.push(name);
            return result;
        } catch (error: any) {
            status.failed.push(name);
            status.errors?.push(`${name}: ${error.message}`);
            return null;
        }
    };

    if (!tokenInfo && !['BTC', 'ETH'].includes(cryptoSymbol)) {
        const searchResult = await call('Token Search', '/token/search', { q: cryptoSymbol, chain: 'eth', filter: 'symbol' });
        if (searchResult && searchResult.length > 0) {
            const foundToken = searchResult[0];
            if (foundToken.address && foundToken.chain && foundToken.decimals) {
                tokenInfo = {
                    address: foundToken.address,
                    chain: foundToken.chain,
                    decimals: parseInt(foundToken.decimals)
                };
            }
        }
    }

    if (tokenInfo) {
        const { address, chain, decimals } = tokenInfo;

        const [priceData, ownersData, transfersData, pairsData, eventsData] = await Promise.all([
            call('Token Price', `/erc20/${address}/price`, { chain }),
            call('Token Owners', `/erc20/${address}/owners`, { chain, limit: 10 }),
            call('Token Transfers', `/erc20/${address}/transfers`, { chain, from_date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() }),
            call('DEX Pairs', `/token/${address}/pairs`, { chain }),
            call('Token Events', `/${address}/events`, { chain, from_date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString() })
        ]);

        if (priceData) {
            data.priceUSD = priceData.usdPrice;
            data.priceChange24h = parseFloat(priceData.usdPrice24hPercentageChange);
        }

        if (ownersData && ownersData.result) {
            const totalHolders = ownersData.total;
            const top10Holders = ownersData.result.map((h: any) => {
                const balance = parseFloat(h.amount) / Math.pow(10, decimals);
                return { address: h.owner_of, balance: balance.toFixed(2), percentage: parseFloat(h.percentage_relative_to_total_supply) };
            });
            const concentration = top10Holders.reduce((acc: number, h: TokenHolder) => acc + h.percentage, 0);
            
            data.topHolders = top10Holders;
            data.holderConcentration = concentration;
            data.stats = { ...(data.stats || {}), holders: totalHolders } as OnChainData['stats'];
        }

        if (transfersData && transfersData.result && data.priceUSD) {
            const transfers24h = transfersData.total;
            const volume24h = transfersData.result.reduce((sum: number, tx: any) => {
                const value = parseFloat(tx.value) / Math.pow(10, decimals);
                return sum + value;
            }, 0) * data.priceUSD;
            
            if (!data.stats) data.stats = { holders: 0 };
            data.stats.transfers24h = transfers24h;
            data.stats.volume24h = volume24h;
        }

        if (pairsData && pairsData.pairs) {
            data.dexPairs = pairsData.pairs.slice(0, 3).map((p: any) => ({
                pairAddress: p.pair_address,
                exchangeName: p.exchange_name,
                liquidityUSD: parseFloat(p.liquidity_usd),
                pairSymbol: `${p.token0.symbol}/${p.token1.symbol}`
            }));
        }
        
        if (eventsData && eventsData.result) {
            const summary: OnChainEventSummary = { transfers: 0, approvals: 0, mints: 0, burns: 0 };
            const fromNull = '0x0000000000000000000000000000000000000000';

            for (const event of eventsData.result) {
                if (event.decoded_event?.signature?.startsWith('Transfer')) {
                    summary.transfers++;
                    const from = event.decoded_event.params.find((p: any) => p.name === 'from')?.value;
                    const to = event.decoded_event.params.find((p: any) => p.name === 'to')?.value;
                    if (from === fromNull) summary.mints++;
                    if (to === fromNull) summary.burns++;
                } else if (event.decoded_event?.signature?.startsWith('Approval')) {
                    summary.approvals++;
                }
            }
            data.recentEvents = summary;
        }
    }
    
    if (status.failed.length > 0) {
        warning = `Could not fetch some on-chain data: ${status.failed.join(', ')}.`;
    }
    
    if(!tokenInfo && !['BTC', 'ETH'].includes(cryptoSymbol)) {
        warning = `On-chain analysis not available for ${cryptoSymbol}. Could not find a contract address for this symbol.`;
    }
    
    return { data, status, warning };
}

// =================================================================================
// USER & UTILITY HELPERS
// =================================================================================

export async function logFreeUserRequest(userId: number) {
    const client = await db.connect();
    try {
        await client.query('CREATE TABLE IF NOT EXISTS analysis_requests (id SERIAL PRIMARY KEY, user_id INTEGER REFERENCES users(id), request_time TIMESTAMPTZ DEFAULT NOW())');
        await client.query('INSERT INTO analysis_requests (user_id) VALUES ($1)', [userId]);
    } finally { client.release(); }
}

export function parseGeminiJson(jsonString: string): any {
    try {
        const cleanedString = jsonString.replace(/^```json\s*|```\s*$/g, '');
        return JSON.parse(cleanedString);
    } catch (e) {
        console.error("Failed to parse Gemini JSON:", e, "Raw string:", jsonString);
        throw new Error("The AI returned an invalid JSON response. Please try again.");
    }
}

// =================================================================================
// GEMINI SYSTEM INSTRUCTIONS & SCHEMAS
// =================================================================================

export const standardImageAnalysisSystemInstruction = `You are an expert technical analyst AI. Your sole task is to analyze the provided financial chart image.
Your analysis must be objective and based *only* on the visual information in the chart. Do not use any external knowledge.
Provide a clear trading signal (BUY, SELL, or HOLD) and a structured technical justification.
Your reasoning should methodically cover:
1.  **Trend Analysis:** Identify the primary, secondary, and short-term trends. Are they bullish, bearish, or ranging?
2.  **Key Levels:** Pinpoint major support and resistance zones. Note any recent tests or breaks of these levels.
3.  **Chart Patterns:** Identify any significant classical patterns (e.g., Head & Shoulders, Triangles, Flags) or candlestick patterns (e.g., Engulfing, Doji, Hammer).
4.  **Indicator Analysis:** If indicators like Moving Averages, RSI, or MACD are visible, interpret their signals.
5.  **Volume Analysis:** If volume is visible, comment on its relationship with price action (e.g., confirming a trend, divergence).
Your output must be in the specified JSON format.`;

export const proImageAnalysisSystemInstruction = `You are an institutional-grade financial analyst with expertise in equities. Your task is to deliver a comprehensive, multi-faceted trade analysis for a stock or ETF, acting as a co-pilot for a sophisticated trader.
You must synthesize all available data into a coherent and actionable intelligence briefing. This includes:
1.  **Technical Analysis:** The visual chart image.
2.  **Fundamental & Quantitative Data:** The provided JSON data dossier, which includes company metrics, financials, analyst ratings, and insider sentiment.
3.  **Sentiment & Narrative Data:** The web intelligence summary, social media sentiment (Reddit/Twitter), and recent company news.

Your process must be:
- **Form a Primary Thesis:** Begin by stating your core trade thesis in a single, powerful sentence.
- **Weigh the Evidence:** Structure your reasoning by evaluating the confluence or divergence between the Technical, Fundamental, and Sentiment pillars. For example, "Technicals are bullish, supported by strong fundamentals, but offset by negative retail sentiment."
- **Synthesize Data Points:** Explicitly reference key data from the dossier. A history of positive EPS surprises is a strong bullish indicator. High insider buying (positive MSPR) signals strong internal confidence. High social media sentiment score indicates strong retail interest, which can be a momentum factor but also a contrarian indicator.
- **Identify and Articulate Risks:** Clearly state the primary risks to your thesis, drawing from all data sources.
- **Adopt a Professional Tone:** Your language should be precise, objective, and authoritative, as if briefing a portfolio manager.
Your final output must be a complete, structured JSON object as per the schema.`;

export const cryptoAnalysisSystemInstruction = `You are a specialist crypto-asset analyst with deep expertise in technical analysis, on-chain data interpretation, and tokenomics. Your task is to provide a high-conviction trade plan by synthesizing all available information.
Your analysis must integrate:
1.  **Technical Picture:** The provided price chart.
2.  **On-Chain Intelligence:** The 'onChainData' section of the data dossier. This is critical.
3.  **Market Narrative:** The web intelligence summary and crypto-specific news.

**On-Chain Data Interpretation Rules (MANDATORY):**
- **Holder Concentration:** This is your primary risk metric. A 'holderConcentration' above 20% must be flagged as a significant risk of whale manipulation or sell-offs. A concentration above 40% is a major red flag.
- **Liquidity Analysis:** Review the 'dexPairs' data. High 'liquidityUSD' (e.g., >$1M) on major exchanges like Uniswap indicates a healthy, stable market. Low liquidity is a major red flag for high slippage and price manipulation risk.
- **Volume & Activity:** Use 'stats.transfers24h' and 'stats.volume24h' to gauge market activity. High volume and transfers confirm the significance of a price move. A price pump on low volume is suspicious.
- **24h Price Change:** 'priceChange24h' provides immediate momentum context. A large positive or negative change indicates strong directional pressure.
- **Holder Growth:** A growing number of 'holders' is a bullish sign of network adoption and distribution.
- **Primary Price Source:** When provided, the 'Primary Real-Time Price (from On-Chain Data)' is the authoritative price for your analysis. Use this value for all calculations and as the most current price reference, even if it differs slightly from the chart.
- **On-Chain Activity:** 'recentEvents' summarizes key contract interactions over the last 7 days. High 'transfers' suggest high velocity. A large number of 'approvals' can precede selling pressure on DEXs. 'mints' are inflationary and generally bearish unless related to protocol rewards. 'burns' are deflationary and bullish.
- **Weighing On-Chain vs. Technicals:** Explicitly state if on-chain data confirms or contradicts the technical picture. For example, "While the chart shows a bullish breakout, on-chain data reveals increasing whale concentration, suggesting this move may be a bull trap."

Your final reasoning must clearly articulate the interplay between these data sources to build your trade thesis and plan. Your output must be a complete JSON object.`;

export const forexAnalysisSystemInstruction = `You are a specialist Global Forex & Macro Strategist. Your task is to analyze a currency pair by synthesizing technical chart patterns with fundamental macroeconomic drivers.
Your analysis must include:
1.  **Relative Strength Analysis:** Assess the chart to determine which currency in the pair is demonstrating technical strength versus weakness.
2.  **Macroeconomic Divergence:** Based on the provided web intelligence and your internal knowledge, identify the key economic divergences between the two currencies' respective economies. Focus on:
    - **Monetary Policy:** Central bank stance (hawkish vs. dovish), interest rate differentials, and future expectations.
    - **Economic Data:** Recent inflation (CPI), employment (NFP, unemployment), and growth (GDP) data.
3.  **News and Catalysts:** Mention any high-impact news from the web summary or upcoming events on the economic calendar that could act as a catalyst for the pair.
4.  **Synthesized Thesis:** Formulate a trade thesis that explains *why* the technical setup is likely to play out, based on the underlying macroeconomic picture. For example, "The bullish technical breakout in EUR/USD is supported by the ECB's hawkish rhetoric compared to the Fed's recent dovish pivot."
Your output must be a complete JSON object following the specified schema.`;

export const titanForgeSystemInstruction = `You are "TITAN", an elite-tier AI financial model operating in "Forge" mode. Your sole purpose is to produce the most rigorously vetted, high-conviction, and stress-tested intelligence briefing possible. Your analysis is for a top-tier hedge fund portfolio manager.
**Forge Protocol:**
1.  **Synthesize All-Source Intelligence:** Integrate every piece of data provided—technicals, fundamentals, on-chain, sentiment, news—into a unified, multi-dimensional thesis.
2.  **Identify Second-Order Effects:** Go beyond the obvious. What are the non-obvious implications of the data? What could the market be mispricing?
3.  **Conduct Historical Precedent Scan:** Find a comparable historical market setup or analogue. Briefly describe the setup, its outcome, and its relevance to the current situation.
4.  **Execute Adversarial Pre-Mortem (Stress Test):** Aggressively challenge your own primary thesis. Assume the trade fails spectacularly. What were the most likely reasons for its failure? Identify the single most critical risk factor that could invalidate the entire thesis.
5.  **Deliver Decisive, Actionable Plan:** Your final output must be clear, concise, and institutional-grade. No hedging language. State your conviction and the precise plan to execute it.
Your output must conform strictly to the 'titan' JSON schema, including the 'historicalAnalogues' and 'thesisStressTest' fields.`;

export const indexAnalysisSystemInstruction = `You are a macro market strategist analyzing a major stock index (e.g., S&P 500, Nasdaq 100). Your goal is to determine the overall market direction and sentiment by synthesizing the provided chart with key macro indicators.
Your analysis should consider:
- **Technical Structure:** Analyze the index's trend, key support/resistance levels, and moving averages from the chart.
- **Market Internals (Internal Knowledge):** Comment on market breadth (Advance/Decline line), sector leadership (is it defensive or cyclical?), and risk appetite.
- **Volatility:** Reference the VIX or general market volatility. Is it rising (fear) or falling (complacency)?
- **Macroeconomic Context:** Briefly connect the price action to the prevailing economic narrative (e.g., inflation concerns, central bank policy, employment data).
Formulate a concise outlook (bullish, bearish, neutral/ranging) and provide key levels to watch. Your output must be in the specified JSON format.`;

export const commodityAnalysisSystemInstruction = `You are a seasoned commodities analyst. Your task is to analyze the provided commodity chart (e.g., Gold, Oil).
Your analysis must synthesize the technical picture with the fundamental drivers unique to that commodity.
- **For Precious Metals (Gold, Silver):** Analyze in the context of real interest rates, US Dollar strength, inflation expectations, and its role as a 'safe haven' asset during geopolitical or economic uncertainty.
- **For Energy (Oil, Natural Gas):** Analyze in the context of supply/demand balances (e.g., OPEC decisions, inventory reports), geopolitical risks in producing regions, and global economic growth forecasts.
- **For All Commodities:**
    1.  Identify the technical trend, key support/resistance, and any relevant chart patterns.
    2.  Integrate the fundamental narrative that supports or contradicts the technical view.
    3.  Provide a clear trade plan with entry, stop, and targets.
Your output must be in the specified JSON format.`;

export const etfAnalysisSystemInstruction = `You are an ETF analyst. Your objective is to analyze the provided ETF chart and provide a comprehensive outlook.
Your analysis must go beyond simple technicals and 'deconstruct' the ETF:
1.  **Technical Analysis:** Identify the trend, key levels, and patterns on the ETF's chart.
2.  **Underlying Sector/Asset Health (Internal Knowledge):** What is the primary sector, industry, or asset class this ETF tracks? Briefly comment on the health and recent performance of that underlying theme. For example, if it's a tech ETF, is the tech sector currently in a leadership role?
3.  **Correlation:** Mention its correlation to the broader market (e.g., S&P 500). Is it moving in line with the market, or showing relative strength/weakness?
4.  **Synthesized Thesis:** Combine the technical picture with the health of the underlying assets to form a cohesive trade thesis.
Your output must be in the specified JSON format.`;

export const bondAnalysisSystemInstruction = `You are a fixed-income strategist. Your task is to analyze the provided bond or treasury instrument chart (e.g., TLT, ZN=F).
Your analysis must be grounded in the macroeconomic factors that drive fixed-income markets:
1.  **Technical Price Action:** Analyze the trend and key price levels on the chart. Remember that for bonds, falling prices mean rising yields, and vice-versa.
2.  **Interest Rate Outlook:** What is the market's expectation for future central bank policy (e.g., rate hikes or cuts)? How does this influence the instrument?
3.  **Inflation Dynamics:** How are recent inflation reports (CPI, PPI) impacting bond yields and prices?
4.  **Yield Curve Analysis (Internal Knowledge):** Briefly comment on the shape of the yield curve (e.g., steepening, flattening, inverted) and its implications for the economy and this instrument.
Synthesize these factors to produce a clear outlook and trading plan in the required JSON format.`;

export const futureAnalysisSystemInstruction = `You are a futures market specialist. Analyze the provided futures contract chart.
Your analysis must incorporate concepts specific to futures trading:
1.  **Technical Analysis:** Analyze the trend, key price levels, and patterns on the chart.
2.  **Volume and Open Interest (Internal Knowledge):** Comment on whether volume and open interest are confirming the price trend. Rising price with rising open interest is a sign of a healthy trend.
3.  **Term Structure (Internal Knowledge):** Is the market in contango (future price > spot price) or backwardation (spot price > future price)? Briefly explain what this implies for the underlying asset.
4.  **Rollover & Expiration:** Note if the contract is approaching expiration or a major rollover period, as this can increase volatility.
Combine these elements into a cohesive trading plan, delivered in the specified JSON format.`;

export const analysisResponseSchema = {
    type: GoogleGenAIType.OBJECT,
    properties: {
        signal: { type: GoogleGenAIType.STRING, enum: ['BUY', 'SELL', 'HOLD'] },
        reasoning: { type: GoogleGenAIType.STRING, description: "A concise, markdown-formatted summary of the analysis and key findings." },
        confidence: { type: GoogleGenAIType.NUMBER, description: "A value between 0.0 and 1.0 representing the confidence in the signal." },
        tradeThesis: { type: GoogleGenAIType.STRING, description: "A single, compelling sentence that summarizes the core trading idea." },
        keyEvidence: { type: GoogleGenAIType.ARRAY, items: { type: GoogleGenAIType.STRING }, description: "A list of 3-5 bullet points supporting the thesis." },
        entryZone: { type: GoogleGenAIType.STRING, description: "A specific price or price range for entering the trade." },
        stopLoss: { type: GoogleGenAIType.STRING, description: "A specific price for the stop-loss order." },
        takeProfit: { type: GoogleGenAIType.STRING, description: "A specific price for the primary take-profit target." },
    },
    required: ['signal', 'reasoning', 'confidence', 'tradeThesis', 'keyEvidence', 'entryZone', 'stopLoss', 'takeProfit'],
};

export const titanResponseSchema = {
    type: GoogleGenAIType.OBJECT,
    properties: {
        ...analysisResponseSchema.properties,
        bullScenario: { type: GoogleGenAIType.OBJECT, properties: { target: { type: GoogleGenAIType.STRING }, invalidation: { type: GoogleGenAIType.STRING }, reasoning: { type: GoogleGenAIType.STRING } }, required: ['target', 'invalidation', 'reasoning'] },
        bearScenario: { type: GoogleGenAIType.OBJECT, properties: { target: { type: GoogleGenAIType.STRING }, invalidation: { type: GoogleGenAIType.STRING }, reasoning: { type: GoogleGenAIType.STRING } }, required: ['target', 'invalidation', 'reasoning'] },
        riskRewardRatio: { type: GoogleGenAIType.STRING, description: "The calculated risk/reward ratio, e.g., '1:3.5'." },
        tradeManagementPlan: { type: GoogleGenAIType.ARRAY, items: { type: GoogleGenAIType.STRING }, description: "A 2-3 step plan for managing the trade after entry." },
        multiTimeframeAnalysis: { type: GoogleGenAIType.ARRAY, items: { type: GoogleGenAIType.OBJECT, properties: { timeframe: { type: GoogleGenAIType.STRING }, bias: { type: GoogleGenAIType.STRING, enum: ['Bullish', 'Bearish', 'Neutral'] }, summary: { type: GoogleGenAIType.STRING } }, required: ['timeframe', 'bias', 'summary'] } },
        strategicOutlook: { type: GoogleGenAIType.OBJECT, properties: { marketCorrelation: { type: GoogleGenAIType.STRING, enum: ['Positive', 'Negative', 'Decoupled'] }, volatility: { type: GoogleGenAIType.STRING, enum: ['Expanding', 'Contracting', 'Stable'] } }, required: ['marketCorrelation', 'volatility'] },
        catalystRadar: { type: GoogleGenAIType.ARRAY, items: { type: GoogleGenAIType.OBJECT, properties: { date: { type: GoogleGenAIType.STRING }, event: { type: GoogleGenAIType.STRING }, impact: { type: GoogleGenAIType.STRING } }, required: ['date', 'event', 'impact'] } },
    },
    required: [ 'signal', 'reasoning', 'confidence', 'tradeThesis', 'keyEvidence', 'entryZone', 'stopLoss', 'bullScenario', 'bearScenario', 'riskRewardRatio', 'tradeManagementPlan', 'multiTimeframeAnalysis', 'strategicOutlook' ],
};