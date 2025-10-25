import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createChart, IChartApi, ISeriesApi, CandlestickData, UTCTimestamp, CrosshairMode } from 'lightweight-charts';
import { useTheme } from '../hooks/useTheme';
import { getSymbolCandles, FinnhubCandle } from '../services/analysisService';
import { SpinnerIcon, WarningIcon } from './icons';

interface LightweightChartProps {
    symbol: string;
}

// lightweight-charts expects time to be a UTC timestamp number, Finnhub provides it.
const transformData = (data: FinnhubCandle): CandlestickData[] => {
    if (!data || data.s !== 'ok' || !Array.isArray(data.t) || !Array.isArray(data.o) || !Array.isArray(data.h) || !Array.isArray(data.l) || !Array.isArray(data.c)) {
        return [];
    }
    return data.t.map((timestamp, index) => ({
        time: timestamp as UTCTimestamp,
        open: data.o[index],
        high: data.h[index],
        low: data.l[index],
        close: data.c[index],
    }));
};

const LightweightChart: React.FC<LightweightChartProps> = ({ symbol }) => {
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const chartRef = useRef<{ chart: IChartApi | null; series: ISeriesApi<'Candlestick'> | null }>({ chart: null, series: null });
    const { theme } = useTheme();

    const [chartData, setChartData] = useState<CandlestickData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    
    useEffect(() => {
        let isMounted = true;
        const fetchAndSetData = async () => {
            if (!symbol) return;
            setLoading(true);
            setError(null);
            try {
                const rawData = await getSymbolCandles(symbol);
                if (isMounted) {
                    const transformed = transformData(rawData);
                    if (transformed.length === 0) {
                        setError(`No data available for symbol: ${symbol}. It may be an invalid ticker.`);
                    }
                    setChartData(transformed);
                }
            } catch (err) {
                if (isMounted) {
                    setError(err instanceof Error ? err.message : 'Failed to fetch chart data.');
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchAndSetData();
        return () => { isMounted = false; }
    }, [symbol]);

    useEffect(() => {
        if (!chartContainerRef.current || chartData.length === 0 || loading || error) return;

        const chart = createChart(chartContainerRef.current, {
            width: chartContainerRef.current.clientWidth,
            height: chartContainerRef.current.clientHeight,
            layout: { background: { color: 'transparent' }, textColor: theme === 'dark' ? '#94a3b8' : '#64748b' },
            grid: { vertLines: { color: theme === 'dark' ? 'rgba(48, 54, 61, 0.2)' : 'rgba(0, 0, 0, 0.03)' }, horzLines: { color: theme === 'dark' ? 'rgba(48, 54, 61, 0.2)' : 'rgba(0, 0, 0, 0.03)' } },
            rightPriceScale: { borderVisible: false },
            timeScale: { borderVisible: false },
            crosshair: { mode: CrosshairMode.Normal },
        });

        const series = chart.addCandlestickSeries({
            upColor: '#22c55e',
            downColor: '#ef4444',
            borderDownColor: '#ef4444',
            borderUpColor: '#22c55e',
            wickDownColor: '#ef4444',
            wickUpColor: '#22c55e',
        });
        
        series.setData(chartData);
        chart.timeScale().fitContent();
        
        chartRef.current = { chart, series };

        const resizeObserver = new ResizeObserver(entries => {
            if(!chartRef.current.chart) return;
            const { width, height } = entries[0].contentRect;
            chartRef.current.chart.applyOptions({ width, height });
        });
        resizeObserver.observe(chartContainerRef.current);

        return () => {
            resizeObserver.disconnect();
            if(chartRef.current.chart) {
                chartRef.current.chart.remove();
            }
        };

    }, [theme, chartData, loading, error]);

    if (loading) {
        return <div className="w-full h-full flex items-center justify-center text-slate-500 dark:text-brand-text-secondary"><SpinnerIcon className="w-8 h-8 mr-2"/>Loading Chart...</div>;
    }
    if (error) {
        return <div className="w-full h-full flex flex-col items-center justify-center text-brand-danger p-4"><WarningIcon className="w-10 h-10 mb-2"/> <p className="font-semibold text-center">{error}</p></div>
    }
    
    return <div ref={chartContainerRef} className="w-full h-full" />;
};

export default LightweightChart;
