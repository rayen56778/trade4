import React, { useEffect, useRef } from 'react';
import { useTheme } from '../hooks/useTheme';

interface TradingViewWidgetProps {
    symbol: string;
}

const TradingViewWidget: React.FC<TradingViewWidgetProps> = React.memo(({ symbol }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const { theme } = useTheme();
    const isComponentMounted = useRef(true);

    const getTVSymbol = (s: string) => {
        const upperSymbol = s.toUpperCase();
        if (upperSymbol === 'BTC-USD' || upperSymbol === 'BTC') return 'BINANCE:BTCUSDT';
        if (upperSymbol === 'ETH-USD' || upperSymbol === 'ETH') return 'BINANCE:ETHUSDT';
        
        // Simple check for forex pairs like EURUSD
        if (/^[A-Z]{6}$/.test(upperSymbol)) {
             const base = upperSymbol.substring(0, 3);
             const quote = upperSymbol.substring(3);
             return `OANDA:${base}${quote}`;
        }
        
        return upperSymbol;
    }

    useEffect(() => {
        isComponentMounted.current = true;
        
        // Ensure the global TradingView object is available before trying to create a widget
        const initializeWidget = () => {
            if (!isComponentMounted.current || !(window as any).TradingView || !containerRef.current) {
                return;
            }
            
            // Clean up previous widget if it exists
            containerRef.current.innerHTML = '';

            new (window as any).TradingView.widget({
                autosize: true,
                symbol: getTVSymbol(symbol) || 'NASDAQ:AAPL',
                interval: 'D',
                timezone: 'Etc/UTC',
                theme: theme,
                style: '1',
                locale: 'en',
                toolbar_bg: theme === 'dark' ? '#161B22' : '#FFFFFF',
                enable_publishing: false,
                hide_side_toolbar: false,
                allow_symbol_change: false, // Must be false to keep state in sync with our input field
                container_id: containerRef.current.id,
                studies: ["Volume@tv-basicstudies"],
                details: true,
                hotlist: true,
                calendar: true,
            });
        };

        if (!(window as any).TradingView) {
            const script = document.createElement('script');
            script.src = 'https://s3.tradingview.com/tv.js';
            script.async = true;
            script.onload = initializeWidget;
            document.body.appendChild(script);

            return () => {
                // If the component unmounts before script loads, prevent initialization
                script.onload = null; 
                if (document.body.contains(script)) {
                    document.body.removeChild(script);
                }
            };
        } else {
            initializeWidget();
        }
        
        return () => {
            isComponentMounted.current = false;
        }

    }, [symbol, theme]);
    
    // Give the container a unique ID for the widget to mount into
    const widgetContainerId = `tradingview_widget_${Math.random().toString(36).substr(2, 9)}`;

    return <div id={widgetContainerId} ref={containerRef} className="w-full h-full" />;
});

export default TradingViewWidget;