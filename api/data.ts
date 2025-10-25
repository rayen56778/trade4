import type { VercelRequest, VercelResponse, VercelApiHandler } from '@vercel/node';
import { withCors } from './middleware.js';
import db from './db.js';
import { verifyToken } from './utils.js';
import { AnalysisResponse, ChatMessage, FinnhubFetchStatus, MoralisFetchStatus, MarketNews, MarketScanResponse } from '../types.js';
// @FIX: Correctly import GenerateContentParameters from @google/genai
import { GenerateContentParameters } from '@google/genai';
import { format } from 'date-fns';
import {
    fetchAndCacheMarketPulseData,
    fetchAndCacheMarketScanData,
    executeGeminiCallWithRotation,
    logFreeUserRequest,
    parseGeminiJson,
    fetchFinnhubDataForAnalysis,
    fetchOnChainDataForAnalysis,
    standardImageAnalysisSystemInstruction,
    cryptoAnalysisSystemInstruction,
    proImageAnalysisSystemInstruction,
    forexAnalysisSystemInstruction,
    titanForgeSystemInstruction,
    analysisResponseSchema,
    titanResponseSchema,
    getPrimaryFinnhubKey,
    executeSingleFinnhubCall,
    identifyAssetType,
    getFinnhubSymbol,
    indexAnalysisSystemInstruction,
    commodityAnalysisSystemInstruction,
    etfAnalysisSystemInstruction,
    bondAnalysisSystemInstruction,
    futureAnalysisSystemInstruction,
    AssetType,
} from './core.js';


// =================================================================================
// ARCHITECTURE NOTE: MARKET PULSE & TICKER CACHING
// =================================================================================
// This API uses a robust caching strategy for Market Pulse data.
// - On-Demand Fetching: If the cache is empty or stale (older than ~70s),
//   data is fetched synchronously to ensure the user always sees fresh data.
// - Background Refresh: A Vercel Cron Job is configured to run every minute,
//   keeping the cache warm and ensuring subsequent loads are instant.
// - Automatic Setup: The system will automatically create the required
//   `market_pulse_cache` table in your database on its first run.
//
// SETUP:
// 1.  Add a `CRON_SECRET` environment variable for securing the cron endpoint.
// 2.  Configure a Vercel Cron Job in a `vercel.json` file:
//
//     {
//       "crons": [
//         { "path": "/api/data?type=cron-market-pulse", "schedule": "* * * * *" }
//       ]
//     }
// =================================================================================


// =================================================================================
// ARCHITECTURE NOTE: MARKET SCAN CACHING
// =================================================================================
// This API uses a daily caching strategy for Market Scan opportunities.
// - Daily Scan: A Vercel Cron Job runs once every 24 hours to perform an
//   intensive, AI-driven market scan.
// - Cached Results: The results are stored in the `market_scan_cache` table.
//   All users see the same curated list of opportunities, updated daily.
// - Instant Load: The user-facing endpoint reads directly from this cache,
//   providing instant load times.
//
// SETUP:
// 1.  Ensure `CRON_SECRET` is set in your environment variables.
// 2.  The system will automatically create the `market_scan_cache` table.
// 3.  Add a Vercel Cron Job to your `vercel.json` file:
//
//     {
//       "crons": [
//         { "path": "/api/data?type=cron-market-pulse", "schedule": "* * * * *" },
//         { "path": "/api/data?type=cron-market-scan", "schedule": "0 8 * * 1-5" } // e.g., 8 AM UTC on weekdays
//       ]
//     }
// =================================================================================


// =================================================================================
// DATABASE SCHEMA RECOMMENDATIONS
// =================================================================================
/*
-- For this priority and rate-limiting system to function, your database schema should be updated.
-- Please apply these changes to your PostgreSQL database.

-- 1. Add a 'priority' column to the 'api_keys' table to categorize keys.
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS priority INTEGER NOT NULL DEFAULT 1;
-- Priority Levels: 3 = High (Chart Analysis), 2 = Medium (Market Scanner), 1 = Low (Market Pulse)

-- 2. Create a new table to log every successful Finnhub API call for rate-limiting.
CREATE TABLE IF NOT EXISTS finnhub_key_usage (
  id SERIAL PRIMARY KEY,
  key_id INTEGER NOT NULL REFERENCES api_keys(id) ON DELETE CASCADE,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Create an index on the new table for performance.
CREATE INDEX IF NOT EXISTS idx_finnhub_key_usage_timestamp ON finnhub_key_usage(key_id, timestamp);

-- 4. Add a column for lifetime usage telemetry.
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS usage_count BIGINT NOT NULL DEFAULT 0;

*/
// =================================================================================

// =================================================================================
// API: TICKER DATA (FROM CACHE, WITH ON-DEMAND FETCH)
// =================================================================================
async function handleTickerData(req: VercelRequest, res: VercelResponse) {
    try {
        let marketData;
        const client = await db.connect();
        try {
            const result = await client.query('SELECT data, last_updated FROM market_pulse_cache WHERE id = 1');
            if (result.rows.length > 0) {
                const { data: cachedData, last_updated } = result.rows[0];
                const ageInSeconds = (new Date().getTime() - new Date(last_updated).getTime()) / 1000;
                // Cache is fresh enough (e.g., < 70s). The cron job runs every 60s.
                if (ageInSeconds < 70) {
                    res.status(200).json(cachedData.indexes || []);
                    return;
                }
            }
            // Cache is stale or empty, so trigger a synchronous refresh
            marketData = await fetchAndCacheMarketPulseData();
            res.status(200).json(marketData.indexes || []);
        } catch (dbError: any) {
            if (dbError.code === '42P01') { // table does not exist
                console.warn('Market Ticker: Cache table not found. Triggering synchronous creation and fetch.');
                marketData = await fetchAndCacheMarketPulseData();
                res.status(200).json(marketData.indexes || []);
            } else {
                throw dbError; // Re-throw other DB errors
            }
        } finally {
            client.release();
        }
    } catch (error) {
        console.error('Market Ticker Data Error:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown internal error occurred.';
        res.status(500).json({ message: errorMessage });
    }
}


// =================================================================================
// API: MARKET PULSE (FROM CACHE, WITH ON-DEMAND FETCH)
// =================================================================================
async function handleMarketPulse(req: VercelRequest, res: VercelResponse) {
    try {
        let marketData;
        const client = await db.connect();
        try {
            const result = await client.query('SELECT data, last_updated FROM market_pulse_cache WHERE id = 1');
            if (result.rows.length > 0) {
                const { data: cachedData, last_updated } = result.rows[0];
                const ageInSeconds = (new Date().getTime() - new Date(last_updated).getTime()) / 1000;
                if (ageInSeconds < 70) {
                    res.status(200).json(cachedData);
                    return;
                }
            }
            marketData = await fetchAndCacheMarketPulseData();
            res.status(200).json(marketData);
        } catch (dbError: any) {
             if (dbError.code === '42P01') { // table does not exist
                console.warn('Market Pulse: Cache table not found. Triggering synchronous creation and fetch.');
                marketData = await fetchAndCacheMarketPulseData();
                res.status(200).json(marketData);
            } else {
                throw dbError; // Re-throw other DB errors
            }
        } finally {
            client.release();
        }
    } catch (error) {
        console.error('Market Pulse Data Error:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown internal error occurred.';
        res.status(500).json({ message: errorMessage });
    }
}

// =================================================================================
// API: MARKET NEWS BY CATEGORY
// =================================================================================
async function handleMarketNewsCategory(req: VercelRequest, res: VercelResponse, user: { id: number; tier: string; }) {
    const { category } = req.body;
    const validCategories = ['general', 'forex', 'crypto', 'merger'];
    if (!category || !validCategories.includes(category)) {
        res.status(400).json({ message: 'A valid news category is required.' });
        return;
    }
    
    try {
        const key = await getPrimaryFinnhubKey(1); // Low priority is fine
        const newsData = await executeSingleFinnhubCall('news', { category }, key);
        res.status(200).json(newsData || []);
    } catch (error: any) {
        console.error(`Market News fetch error for category ${category}:`, error);
        res.status(500).json({ message: error.message || 'Failed to fetch news data.' });
    }
}


// =================================================================================
// API: CRON - MARKET PULSE (UPDATES CACHE)
// =================================================================================
async function handleCronMarketPulse(req: VercelRequest, res: VercelResponse) {
    const authHeader = req.headers.authorization;
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
        res.status(401).json({ message: 'Unauthorized' });
        return;
    }

    try {
        await fetchAndCacheMarketPulseData();
        res.status(200).json({ message: 'Market pulse cache updated successfully.' });
        return;
    } catch (error) {
        console.error('Cron Market Pulse API Error:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown internal error occurred during cron execution.';
        res.status(500).json({ message: errorMessage });
    }
}

// =================================================================================
// API: AI CHAT
// =================================================================================
async function handleAiChat(req: VercelRequest, res: VercelResponse, user: { id: number; tier: string; }) {
    const { history, context } = req.body;

    if (!Array.isArray(history) || !context) {
        res.status(400).json({ message: 'Invalid request: history and context are required.' });
        return;
    }

    try {
        // Sanitize context to remove potentially large or unnecessary fields for the chat
        const chatContext = {
            signal: context.signal,
            confidence: context.confidence,
            tradeThesis: context.tradeThesis,
            keyEvidence: context.keyEvidence,
            entryZone: context.entryZone,
            stopLoss: context.stopLoss,
            takeProfit: context.takeProfit,
            takeProfitTargets: context.takeProfitTargets,
            asset: context.asset,
            reasoning: context.reasoning, // Keep reasoning for context
        };
        
        const systemInstruction = `You are an expert financial analyst AI. You are in a conversation with a user about a trade analysis you previously generated.
        This is the JSON summary of the analysis you provided:
        ${JSON.stringify(chatContext, null, 2)}
        
        Your role is to answer the user's follow-up questions clearly and concisely.
        - Base your answers primarily on the analysis data provided.
        - If asked for new information (e.g., "what is the news today?"), you can use your general knowledge but clearly state that this is new information not from the original analysis.
        - Be helpful, professional, and maintain your persona as an expert analyst.
        - Do not output JSON unless specifically asked. Format your answers for readability in a chat interface using markdown where appropriate.`;
        
        // Construct a single, long prompt with history for the stateless `generateContent` model
        const conversationForPrompt = history.map((msg: ChatMessage) => 
            `${msg.role === 'user' ? 'User' : 'Analyst'}: ${typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)}`
        ).join('\n\n');

        const fullPrompt = `${systemInstruction}\n\nHere is the conversation so far:\n${conversationForPrompt}\n\nAnalyst:`;

        const { response: geminiResponse, debugLog } = await executeGeminiCallWithRotation({
            model: 'gemini-2.5-flash',
            contents: fullPrompt
        });
        
        if (user.tier === 'free') {
          await logFreeUserRequest(user.id);
        }
        
        res.status(200).json({ response: geminiResponse.text, debugLog });

    } catch (error: any) {
        console.error('AI Chat API Error:', error);
        res.status(500).json({ message: error.message, debugContext: error.context || error.geminiDebugLog || null });
    }
}

// =================================================================================
// API: MARKET SCAN (CRON & USER-FACING)
// =================================================================================
async function handleMarketScan(req: VercelRequest, res: VercelResponse, user: { id: number; tier: string; is_admin: boolean; }) {
    const { forceRefresh } = req.query;

    if (forceRefresh === 'true' && user.is_admin) {
        try {
            console.log('Admin is forcing a market scan refresh.');
            const scanData = await fetchAndCacheMarketScanData();
            // @FIX: Removed `return` before `res.status` to ensure function signature matches VercelApiHandler expectations (return Promise<void> instead of Promise<VercelResponse>).
            res.status(200).json(scanData);
            return;
        } catch (error) {
            console.error('Forced Market Scan API Error:', error);
            const errorMessage = error instanceof Error ? error.message : 'An unknown internal error occurred during forced scan.';
            // @FIX: Removed `return` before `res.status` to ensure function signature matches VercelApiHandler expectations (return Promise<void> instead of Promise<VercelResponse>).
            res.status(500).json({ message: errorMessage });
            return;
        }
    }

    try {
        const client = await db.connect();
        try {
            const result = await client.query('SELECT data FROM market_scan_cache WHERE id = 1');
            if (result.rows.length > 0) {
                const responseData = result.rows[0].data;
                // For backward compatibility, if status isn't set, determine it.
                if (!responseData.status) {
                    responseData.status = (responseData.opportunities && responseData.opportunities.length > 0) ? 'ok' : 'no_opportunities';
                }
                res.status(200).json(responseData);
            } else {
                // The table exists but is empty. Trigger synchronous fetch for the user.
                console.warn('Market Scan: Cache is empty. Triggering synchronous scan for user.');
                try {
                    const scanData = await fetchAndCacheMarketScanData();
                    res.status(200).json(scanData);
                } catch (scanError) {
                    console.error('Synchronous Market Scan failed for user:', scanError);
                    const errorMessage = scanError instanceof Error ? scanError.message : 'The market scan is currently unavailable. Please try again later.';
                    res.status(500).json({ message: errorMessage });
                }
            }
        } catch (dbError: any) {
            if (dbError.code === '42P01') { // table does not exist
                // Table doesn't exist. Trigger synchronous creation and fetch.
                console.warn('Market Scan: Cache table not found. Triggering synchronous creation and scan for user.');
                try {
                    const scanData = await fetchAndCacheMarketScanData();
                    res.status(200).json(scanData);
                } catch (scanError) {
                    console.error('Synchronous Market Scan failed for user (on table creation):', scanError);
                    const errorMessage = scanError instanceof Error ? scanError.message : 'The market scan is currently unavailable. Please try again later.';
                    res.status(500).json({ message: errorMessage });
                }
            } else {
                throw dbError; // Re-throw other DB errors
            }
        } finally {
            client.release();
        }
    } catch (error) {
        console.error('Market Scan API Error:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown internal error occurred.';
        res.status(500).json({ message: errorMessage });
    }
}

async function handleCronMarketScan(req: VercelRequest, res: VercelResponse) {
    const authHeader = req.headers.authorization;
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
        res.status(401).json({ message: 'Unauthorized' });
        return;
    }

    try {
        await fetchAndCacheMarketScanData();
        res.status(200).json({ message: 'Market scan cache updated successfully.' });
    } catch (error) {
        console.error('Cron Market Scan API Error:', error);

        // On failure, cache the 'cache_not_ready' status so the UI shows a relevant message.
        const failedResult: MarketScanResponse = {
            opportunities: [],
            lastUpdated: new Date().toISOString(),
            finnhubFetchStatus: { succeeded: [], failed: ['Full Scan'], errors: [error instanceof Error ? error.message : 'Unknown cron error'] },
            fallback: true,
            status: 'cache_not_ready'
        };
        const client = await db.connect();
        try {
            await client.query('CREATE TABLE IF NOT EXISTS market_scan_cache (id INT PRIMARY KEY, data JSONB, last_updated TIMESTAMPTZ)');
            await client.query('INSERT INTO market_scan_cache (id, data, last_updated) VALUES (1, $1, $2) ON CONFLICT (id) DO UPDATE SET data = $1, last_updated = $2', [JSON.stringify(failedResult), failedResult.lastUpdated]);
        } catch (dbError) {
            console.error("Failed to cache 'cache_not_ready' state during cron failure:", dbError);
        } finally {
            if(client) client.release();
        }

        const errorMessage = error instanceof Error ? error.message : 'An unknown internal error occurred during cron execution.';
        // Respond with an error, but the cache has been updated to reflect the 'in progress' state.
        res.status(500).json({ message: errorMessage });
    }
}

// =================================================================================
// API: CANDLE DATA
// =================================================================================
async function handleCandles(req: VercelRequest, res: VercelResponse) {
    const { symbol } = req.body;
    if (!symbol) {
        res.status(400).json({ message: 'Symbol is required.' });
        return;
    }
    try {
        const assetType = identifyAssetType(symbol);
        const finnhubSymbol = getFinnhubSymbol(symbol, assetType);
        if (!finnhubSymbol) {
            throw new Error(`Could not resolve a valid symbol for ${symbol}`);
        }
        
        const key = await getPrimaryFinnhubKey(1); // Low priority is fine for this
        const to = Math.floor(Date.now() / 1000);
        const from = to - (365 * 24 * 60 * 60); // 1 year of daily data

        const endpoint = assetType === 'crypto' ? 'crypto/candle' : 'stock/candle';

        const candleData = await executeSingleFinnhubCall(endpoint, {
            symbol: finnhubSymbol,
            resolution: 'D',
            from,
            to
        }, key);

        if (candleData.s !== 'ok') {
            throw new Error(`Failed to fetch candle data for ${symbol}. Finnhub status: ${candleData.s}`);
        }

        res.status(200).json(candleData);

    } catch (error: any) {
        console.error(`Candle fetch error for ${symbol}:`, error);
        res.status(500).json({ message: error.message || 'Failed to fetch candle data.' });
    }
}


// =================================================================================
// API: ANALYSIS
// =================================================================================
async function handleAnalysis(req: VercelRequest, res: VercelResponse, user: {id: number, tier: string}) {
    const { screenshotBase64, mimeType, ticker, isProAnalysis, isUltraAnalysis, isForgeAnalysis } = req.body;
    let debugContext: any = { requestBody: req.body };

    if (!screenshotBase64 && !ticker) {
        res.status(400).json({ message: 'Either an image or a ticker must be provided.' });
        return;
    }

    try {
        let finalAnalysisResponse: Partial<AnalysisResponse> = {};
        
        let initialPrompt = "Analyze the provided financial chart image. What is the asset name or ticker symbol? Respond in JSON format with only one key: 'ticker'. Example: {\"ticker\": \"AAPL\"}";
        
        let identifiedTicker: string | null = ticker;
        if (!identifiedTicker && screenshotBase64) {
            const tickerIdentificationRequest: GenerateContentParameters = {
                model: 'gemini-2.5-flash',
                contents: {
                    parts: [
                        { text: initialPrompt },
                        { inlineData: { mimeType, data: screenshotBase64 } },
                    ],
                },
                config: { responseMimeType: "application/json" }
            };
            const { response: tickerResponse } = await executeGeminiCallWithRotation(tickerIdentificationRequest);
            const tickerResult = tickerResponse.text ? parseGeminiJson(tickerResponse.text) : {};
            if (tickerResult.ticker && typeof tickerResult.ticker === 'string') {
                identifiedTicker = tickerResult.ticker;
            }
        }

        if (!identifiedTicker) {
            throw new Error("Could not identify a ticker from the provided image or input.");
        }

        const assetType: AssetType = identifyAssetType(identifiedTicker);
        const finnhubSymbol = getFinnhubSymbol(identifiedTicker, assetType);
        
        let candleDataWarning: string | null = null;
        let latestQuoteData: any = null;
        let dataDossier: any = {};
        let webIntelligenceSummary = "Web intelligence scan was not performed for this analysis tier.";
        let finnhubStatus: FinnhubFetchStatus | undefined;
        let moralisStatus: MoralisFetchStatus | undefined;
        let finnhubWarning: string | null = null;
        
        if (finnhubSymbol) {
            try {
                const key = await getPrimaryFinnhubKey(1); // Use low priority key for quotes

                if (assetType === 'crypto') {
                    // For crypto, get the last daily candle as a "quote" to avoid 403 on intraday data
                    const to = Math.floor(Date.now() / 1000);
                    const from = to - (3 * 24 * 60 * 60); // 3 days ago to ensure we get a candle
                    const cryptoQuote = await executeSingleFinnhubCall('crypto/candle', {
                        symbol: finnhubSymbol,
                        resolution: 'D',
                        from: from,
                        to: to
                    }, key);
                    if (cryptoQuote && cryptoQuote.c && cryptoQuote.c.length > 0) {
                        const lastIndex = cryptoQuote.c.length - 1;
                        // Mock a quote object with the latest daily price data
                        latestQuoteData = { 
                            c: cryptoQuote.c[lastIndex],
                            h: cryptoQuote.h[lastIndex],
                            l: cryptoQuote.l[lastIndex],
                            o: cryptoQuote.o[lastIndex],
                            pc: cryptoQuote.c.length > 1 ? cryptoQuote.c[lastIndex - 1] : cryptoQuote.o[lastIndex],
                        };
                    } else {
                         candleDataWarning = `Could not fetch real-time crypto price data for analysis. The AI will rely solely on the provided image.`;
                    }
                } else {
                    // For other assets, use the normal quote endpoint
                    const quote = await executeSingleFinnhubCall('quote', { symbol: finnhubSymbol }, key);
                    if (quote && quote.c > 0) {
                        latestQuoteData = quote;
                    } else {
                        candleDataWarning = `Could not fetch real-time price data for analysis. The AI will rely solely on the provided image.`;
                    }
                }
            } catch (quoteError: any) {
                candleDataWarning = `Could not fetch real-time price data. Reason: ${quoteError.message}. The AI will rely solely on the provided image.`;
            }
        }

        if (isProAnalysis) {
             if (finnhubSymbol) {
                 const { data: finnhubData, status, warning } = await fetchFinnhubDataForAnalysis(finnhubSymbol, identifiedTicker, assetType, 3);
                 dataDossier = finnhubData;
                 finnhubStatus = status;
                 finnhubWarning = warning;
             }
             
             if (assetType === 'crypto' && identifiedTicker) {
                const { data: onChainDataResult, warning: onChainWarning, status: moralisFetchStatusResult } = await fetchOnChainDataForAnalysis(identifiedTicker);
                moralisStatus = moralisFetchStatusResult;
                if (Object.keys(onChainDataResult).length > 0) {
                    dataDossier.onChainData = onChainDataResult;
                }
                if (onChainWarning) {
                    finnhubWarning = [finnhubWarning, onChainWarning].filter(Boolean).join(' | ');
                }
                debugContext.moralisFetchStatus = moralisStatus;
             }
             
             // Also perform web search for Pro
             const webSearchRequest: GenerateContentParameters = {
                model: 'gemini-2.5-flash',
                contents: `What is the absolute latest news and market sentiment for ${identifiedTicker}? Summarize the top 3-4 most impactful recent news items or analyst opinions from the last 7 days.`,
                config: { tools: [{googleSearch: {}}] }
            };
            const { response: webSearchResponse, debugLog } = await executeGeminiCallWithRotation(webSearchRequest);
            debugContext.webSearchLog = debugLog;
            if (webSearchResponse.text) {
                webIntelligenceSummary = webSearchResponse.text;
                finalAnalysisResponse.groundingMetadata = webSearchResponse.candidates?.[0]?.groundingMetadata;
            }
        }
        
        // --- Construct Final Gemini Request ---
        const analysisTier = isForgeAnalysis ? 'titan-forge' : isUltraAnalysis ? 'titan' : isProAnalysis ? 'pro' : 'standard';

        let systemInstruction: string;
        let responseSchema: any = JSON.parse(JSON.stringify(analysisResponseSchema)); // Deep copy

        if (isForgeAnalysis) {
            systemInstruction = titanForgeSystemInstruction;
            responseSchema = JSON.parse(JSON.stringify(titanResponseSchema));
        } else if (isProAnalysis) {
            responseSchema = JSON.parse(JSON.stringify(titanResponseSchema));
            switch (assetType) {
                case 'crypto': systemInstruction = cryptoAnalysisSystemInstruction; break;
                case 'forex': systemInstruction = forexAnalysisSystemInstruction; break;
                case 'index': systemInstruction = indexAnalysisSystemInstruction; break;
                case 'commodity': systemInstruction = commodityAnalysisSystemInstruction; break;
                case 'etf': systemInstruction = etfAnalysisSystemInstruction; break;
                case 'bond': systemInstruction = bondAnalysisSystemInstruction; break;
                case 'future': systemInstruction = futureAnalysisSystemInstruction; break;
                default: systemInstruction = proImageAnalysisSystemInstruction; // For stocks
            }
        } else {
            systemInstruction = standardImageAnalysisSystemInstruction;
        }
        
        const analysisParts: ({ text: string } | { inlineData: { mimeType: string; data: string } })[] = [];

        let instructionText = `Perform a full analysis for the ${assetType.toUpperCase()} asset: ${identifiedTicker}.`;
        if (isProAnalysis) {
            instructionText += `\n\nReview the following data dossier and web intelligence summary to form your analysis.`
        }
        analysisParts.push({ text: instructionText });
        
        const hasOnChainPrice = assetType === 'crypto' && isProAnalysis && dataDossier.onChainData?.priceUSD;

        if (hasOnChainPrice) {
            // Explicitly provide the on-chain price as the primary, most accurate source.
            analysisParts.push({ text: `**Primary Real-Time Price (from On-Chain Data):**\n${JSON.stringify({ priceUSD: dataDossier.onChainData.priceUSD, priceChange24h: dataDossier.onChainData.priceChange24h })}` });
        } else if (latestQuoteData) {
            // Fallback to Finnhub quote if no on-chain price is available.
            analysisParts.push({ text: `**Latest Real-Time Quote:**\n${JSON.stringify(latestQuoteData)}` });
        }

        if (isProAnalysis) {
            analysisParts.push({ text: `**Structured Data Dossier:**\n${JSON.stringify(dataDossier, null, 2)}` });
            analysisParts.push({ text: `**Web Intelligence Summary:**\n${webIntelligenceSummary}` });
        }
        
        if (screenshotBase64) {
            analysisParts.push({ inlineData: { mimeType, data: screenshotBase64 } });
        }
        
        const useAdvancedFeatures = isProAnalysis || isUltraAnalysis || isForgeAnalysis;
        
        if (useAdvancedFeatures) {
            responseSchema.properties.takeProfitTargets = {
                type: 'ARRAY',
                description: "A list of 1-3 take profit targets.",
                items: {
                    type: 'OBJECT',
                    properties: { level: { type: 'STRING' }, note: { type: 'STRING' } },
                    required: ["level", "note"]
                }
            };
            responseSchema.required.push('takeProfitTargets');
            delete responseSchema.properties.takeProfit;
            responseSchema.required = responseSchema.required.filter((field: string) => field !== 'takeProfit');

            // Add optimalEntryTrigger for Pro and higher tiers
            responseSchema.properties.optimalEntryTrigger = { 
                type: 'STRING',
                description: "A specific, actionable event that should trigger trade entry, e.g., 'A 1-hour candle close above $152.50'."
            };
            responseSchema.required.push('optimalEntryTrigger');
        }

        if (isForgeAnalysis) {
            responseSchema.properties.historicalAnalogues = {
                 type: 'ARRAY',
                 items: { type: 'OBJECT', properties: { period: {type: 'STRING'}, outcome: {type: 'STRING'}, similarity: {type: 'STRING'}}, required: ["period", "outcome", "similarity"]}
            };
            responseSchema.properties.thesisStressTest = {
                 type: 'ARRAY',
                 items: { type: 'OBJECT', properties: { factor: {type: 'STRING'}, impact: {type: 'STRING'}}, required: ["factor", "impact"]}
            };
            
            responseSchema.required.push('historicalAnalogues', 'thesisStressTest');
        }

        const mainAnalysisRequest: GenerateContentParameters = {
            model: 'gemini-2.5-flash',
            contents: { parts: analysisParts },
            config: {
                systemInstruction: systemInstruction,
                responseMimeType: "application/json",
                responseSchema: responseSchema
            },
        };
        
        const { response: mainResponse, debugLog } = await executeGeminiCallWithRotation(mainAnalysisRequest);
        debugContext.mainAnalysisLog = debugLog;

        const geminiResult = mainResponse.text ? parseGeminiJson(mainResponse.text) : {};
        
        Object.assign(finalAnalysisResponse, dataDossier, geminiResult);
        if (finnhubWarning || candleDataWarning) {
            finalAnalysisResponse.analysisWarning = [finnhubWarning, candleDataWarning].filter(Boolean).join(' | ');
        }
        finalAnalysisResponse.finnhubFetchStatus = finnhubStatus;
        finalAnalysisResponse.moralisFetchStatus = moralisStatus;
        finalAnalysisResponse.debugContext = debugContext;
        finalAnalysisResponse.asset = identifiedTicker;
        finalAnalysisResponse.analysisTier = analysisTier;
        finalAnalysisResponse.onChainData = dataDossier.onChainData;
        
        if (user.tier === 'free') {
           await logFreeUserRequest(user.id);
        }

        res.status(200).json(finalAnalysisResponse);

    } catch (error: any) {
        console.error('Analysis API Error:', error);
        const errorMessage = error.message || 'An unknown error occurred during analysis.';
        const context = { ...(error.context || {}), ...(error.geminiDebugLog ? { geminiDebugLog: error.geminiDebugLog } : {}) };
        res.status(500).json({ message: errorMessage, debugContext: context });
    }
}

// =================================================================================
// MAIN HANDLER
// =================================================================================
const handler: VercelApiHandler = async (req: VercelRequest, res: VercelResponse) => {
    const { type } = req.query;

    if (type === 'cron-market-pulse') {
        return handleCronMarketPulse(req, res);
    }
    if (type === 'cron-market-scan') {
        return handleCronMarketScan(req, res);
    }
    
    // All other endpoints are protected
    const payload = verifyToken(req.headers.authorization);
    if (!payload) {
        res.status(401).json({ message: 'Unauthorized: Invalid or missing token.' });
        return;
    }
    
    const client = await db.connect();
    let user: { id: number; tier: string; is_admin: boolean; };
    try {
        let userResult;
        try {
            // Attempt to fetch all columns.
            userResult = await client.query('SELECT id, tier, is_admin FROM users WHERE id = $1', [payload.userId]);
        } catch (e: any) {
            if (e.code === '42703') { // column does not exist
                try {
                    console.warn('Fallback due to missing column (likely is_admin):', e.message);
                    userResult = await client.query('SELECT id, tier FROM users WHERE id = $1', [payload.userId]);
                } catch (e2: any) {
                     if (e2.code === '42703') {
                        console.warn('Fallback due to missing column (likely tier):', e2.message);
                        userResult = await client.query('SELECT id FROM users WHERE id = $1', [payload.userId]);
                     } else { throw e2; }
                }
            } else {
                throw e;
            }
        }

        if (userResult.rows.length === 0) {
            res.status(401).json({ message: 'Unauthorized: User not found.' });
            return;
        }

        const rawUser = userResult.rows[0];
        user = {
            id: rawUser.id,
            tier: rawUser.tier || 'free',
            is_admin: rawUser.is_admin || false,
        };

    } catch(e: any) {
        console.error('User fetch error:', e);
        res.status(500).json({ message: 'Database error fetching user.' });
        return;
    } finally {
        client.release();
    }


    if (req.method === 'POST') {
        switch (type) {
            case 'analysis':
                return handleAnalysis(req, res, user);
            case 'candles':
                return handleCandles(req, res);
            case 'market-scan':
                 if (user.tier === 'free') {
                    res.status(403).json({ message: "Forbidden: Market Scanner is a Pro feature." });
                    return;
                }
                return handleMarketScan(req, res, user);
            case 'chat':
                if (user.tier === 'free') {
                    res.status(403).json({ message: "Forbidden: AI Chat is a Pro feature." });
                    return;
                }
                return handleAiChat(req, res, user);
            case 'market-news-category':
                return handleMarketNewsCategory(req, res, user);
            default:
                res.status(404).json({ message: 'Endpoint not found.' });
        }
    } else if (req.method === 'GET') {
         switch (type) {
            case 'market-pulse':
                return handleMarketPulse(req, res);
            case 'market-ticker':
                 return handleTickerData(req, res);
            default:
                res.status(404).json({ message: 'Endpoint not found.' });
        }
    } else {
        res.setHeader('Allow', ['POST', 'GET']);
        res.status(405).end('Method Not Allowed');
    }
};

export default withCors(handler);