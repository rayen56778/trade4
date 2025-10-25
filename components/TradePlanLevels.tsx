import React from 'react';
import { TakeProfitTarget, Signal } from '../types';

interface TradePlanLevelsProps {
    entryZone: string;
    stopLoss: string;
    takeProfitTargets?: TakeProfitTarget[];
    legacyTakeProfit?: string;
    signal: Signal;
}

const parsePrice = (priceString: string): number => {
    if (!priceString || typeof priceString !== 'string') return 0;
    const numbers = priceString.match(/[\d.]+/g);
    if (!numbers) return 0;
    const numericValues = numbers.map(parseFloat);
    if (numericValues.length === 0) return 0;
    return numericValues.reduce((acc, val) => acc + val, 0) / numericValues.length;
};

const TradePlanLevels: React.FC<TradePlanLevelsProps> = ({ entryZone, stopLoss, takeProfitTargets, legacyTakeProfit, signal }) => {
    
    const targets = (takeProfitTargets && takeProfitTargets.length > 0
        ? takeProfitTargets.map((t, i) => ({
            type: 'Take-Profit',
            title: takeProfitTargets.length > 1 ? `Take-Profit ${i + 1}` : 'Take-Profit',
            description: t.note,
            priceRange: t.level,
            price: parsePrice(t.level)
        }))
        : legacyTakeProfit
        ? [{
            type: 'Take-Profit',
            title: 'Take-Profit',
            description: 'Primary Target',
            priceRange: legacyTakeProfit,
            price: parsePrice(legacyTakeProfit)
        }]
        : []);

    const levels = [
        { type: 'Entry', title: 'Entry Zone', description: 'Optimal price range for trade entry.', priceRange: entryZone, price: parsePrice(entryZone) },
        { type: 'Stop-Loss', title: 'Stop-Loss', description: 'Price to exit trade if thesis is invalidated.', priceRange: stopLoss, price: parsePrice(stopLoss) },
        ...targets
    ];

    const sortedLevels = levels.filter(l => l.price > 0).sort((a, b) => {
        // For a BUY signal, higher prices (Take-Profit) should be at the top, so sort descending.
        // For a SELL signal, lower prices (Take-Profit) should be at the top, so sort ascending.
        return signal === Signal.BUY ? b.price - a.price : a.price - b.price;
    });

    if (sortedLevels.length < 3) {
        return (
            <div className="h-full min-h-[200px] flex items-center justify-center text-center text-slate-500 dark:text-brand-text-secondary p-4">
                <p>Not enough data to create a trade plan visualization.</p>
            </div>
        );
    }

    const getColor = (type: string) => {
        switch(type) {
            case 'Take-Profit': return { color: 'text-brand-success', print: 'print-text-brand-success' };
            case 'Stop-Loss': return { color: 'text-brand-danger', print: 'print-text-brand-danger' };
            default: return { color: 'text-slate-900 dark:text-white', print: '' };
        }
    };

    return (
        <div className="relative py-4">
            {/* The vertical connector line */}
            <div className="absolute left-4 top-5 bottom-5 w-0.5 bg-slate-200 dark:bg-brand-border rounded-full"></div>

            <div className="space-y-2">
                {sortedLevels.map((level, index) => (
                    <div key={index} className="relative pl-8">
                        {/* The dot on the line */}
                        <div className={`absolute left-[15px] top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border-2 border-slate-200 dark:border-brand-border ${
                            level.type === 'Take-Profit' ? 'bg-brand-success' :
                            level.type === 'Stop-Loss' ? 'bg-brand-danger' : 'bg-slate-400 dark:bg-slate-300'
                        }`}></div>
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 py-2">
                             <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-slate-800 dark:text-white">{level.title}</p>
                                <p className="text-xs text-slate-500 dark:text-brand-text-secondary truncate">{level.description}</p>
                            </div>
                            <p className={`font-mono font-bold text-lg ${getColor(level.type).color} ${getColor(level.type).print} text-right flex-shrink-0 ml-4`}>{level.priceRange}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default TradePlanLevels;