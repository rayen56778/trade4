import React, { useState, useMemo } from 'react';
import { RiskManagement } from '../types';
import { CalculatorIcon } from './icons';

interface PersonalizedRiskCalculatorProps {
    riskManagement: RiskManagement;
    entryZone: string;
    stopLoss: string;
}

const parsePrice = (priceString: string): number => {
    if (!priceString) return 0;
    const numbers = priceString.match(/[\d.]+/g);
    if (!numbers) return 0;
    const numericValues = numbers.map(parseFloat);
    if (numericValues.length === 0) return 0;
    const sum = numericValues.reduce((acc, val) => acc + val, 0);
    return sum / numericValues.length;
};

const PersonalizedRiskCalculator: React.FC<PersonalizedRiskCalculatorProps> = ({ riskManagement, entryZone, stopLoss }) => {
    const [accountSize, setAccountSize] = useState('10000');
    const [riskPercent, setRiskPercent] = useState(riskManagement.riskPercentage.toString());

    const { capitalAtRisk, positionSize, riskPerShare } = useMemo(() => {
        const entryPrice = parsePrice(entryZone);
        const stopPrice = parsePrice(stopLoss);
        
        if (entryPrice === 0 || stopPrice === 0) {
            return { capitalAtRisk: 0, positionSize: 0, riskPerShare: 0 };
        }

        const riskPerShare = Math.abs(entryPrice - stopPrice);
        const account = parseFloat(accountSize) || 0;
        const risk = parseFloat(riskPercent) / 100 || 0;

        const capitalAtRisk = account * risk;
        const positionSize = (riskPerShare > 0 && capitalAtRisk > 0) ? (capitalAtRisk / riskPerShare) : 0;

        return { capitalAtRisk, positionSize, riskPerShare };
    }, [accountSize, riskPercent, entryZone, stopLoss]);
    
    const handleAccountSizeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value.replace(/[^0-9.]/g, '');
        if (value === '' || (parseFloat(value) >= 0 && parseFloat(value) <= 10000000)) {
            setAccountSize(value);
        }
    };
    
    const handleRiskChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value.replace(/[^0-9.]/g, '');
        if (value === '' || (parseFloat(value) >= 0 && parseFloat(value) <= 100)) {
            setRiskPercent(value);
        }
    };

    return (
        <div className="bg-white dark:bg-brand-surface/50 border border-slate-200 dark:border-brand-border rounded-xl backdrop-blur-sm h-full flex flex-col">
            <div className="flex items-center gap-3 p-4 border-b border-slate-200 dark:border-brand-border">
                <CalculatorIcon className="w-6 h-6 text-brand-accent-secondary" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Interactive Risk Plan</h3>
            </div>
            <div className="p-4 flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Inputs */}
                <div className="space-y-4 flex flex-col justify-center">
                    <div>
                        <label htmlFor="account-size" className="block text-sm font-medium text-slate-700 dark:text-brand-text-secondary">Account Size ($)</label>
                        <input
                            type="text"
                            id="account-size"
                            value={accountSize}
                            onChange={handleAccountSizeChange}
                            className="mt-1 block w-full bg-slate-100 dark:bg-brand-bg/70 border border-slate-300 dark:border-brand-border rounded-lg px-3 py-2 text-slate-900 dark:text-white font-mono text-lg focus:outline-none focus:ring-1 focus:ring-brand-accent focus:border-brand-accent"
                            inputMode="decimal"
                        />
                    </div>
                    <div>
                        <label htmlFor="risk-percent" className="block text-sm font-medium text-slate-700 dark:text-brand-text-secondary">Risk Per Trade (%)</label>
                        <input
                            type="text"
                            id="risk-percent"
                            value={riskPercent}
                            onChange={handleRiskChange}
                            className="mt-1 block w-full bg-slate-100 dark:bg-brand-bg/70 border border-slate-300 dark:border-brand-border rounded-lg px-3 py-2 text-slate-900 dark:text-white font-mono text-lg focus:outline-none focus:ring-1 focus:ring-brand-accent focus:border-brand-accent"
                            inputMode="decimal"
                        />
                    </div>
                </div>

                {/* Outputs */}
                <div className="bg-slate-50 dark:bg-brand-bg/50 border border-slate-200 dark:border-brand-border rounded-lg p-4 flex flex-col justify-center text-center space-y-4">
                    <div>
                        <p className="text-sm text-slate-500 dark:text-brand-text-secondary">Capital at Risk</p>
                        <p className="text-2xl font-bold font-mono text-brand-danger">
                            ${capitalAtRisk.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                    </div>
                    <div>
                        <p className="text-sm text-slate-500 dark:text-brand-text-secondary">Position Size</p>
                        <p className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                           {positionSize.toFixed(2)}
                           <span className="text-base font-medium text-slate-600 dark:text-brand-text-secondary ml-1">shares/lots</span>
                        </p>
                        <p className="text-xs text-slate-500 dark:text-brand-text-secondary mt-1">
                            Based on ${riskPerShare.toFixed(2)} risk per share.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PersonalizedRiskCalculator;