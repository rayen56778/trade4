import React from 'react';
import { FinnhubFetchStatus, MoralisFetchStatus } from '../types';
import { BrainIcon, CogIcon, KeyIcon, CheckCircleIcon, WarningIcon, CubeIcon } from './icons';
import { Section } from './TitanReport';


interface DebugInfoPanelProps {
    debugContext?: any;
    finnhubStatus?: FinnhubFetchStatus;
    moralisFetchStatus?: MoralisFetchStatus;
    analysisTier: string;
}

const GeminiLog: React.FC<{ logData: any[], title: string }> = ({ logData, title }) => {
    if (!logData || logData.length === 0) {
        return <p className="text-sm text-slate-500 dark:text-brand-text-secondary italic">No log data available for this operation.</p>;
    }
    
    return (
        <div>
            <h4 className="font-semibold text-slate-800 dark:text-white mb-2">{title}</h4>
            <ul className="space-y-2">
                {logData.map((log, index) => (
                    <li key={index} className="flex items-start gap-3 p-2 bg-slate-100 dark:bg-brand-bg-dark/50 border border-slate-200 dark:border-brand-border rounded-md">
                        {log.status === 'success' ? (
                            <CheckCircleIcon className="w-5 h-5 text-brand-success flex-shrink-0 mt-0.5" />
                        ) : (
                            <WarningIcon className="w-5 h-5 text-brand-danger flex-shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                                <KeyIcon className="w-4 h-4 text-slate-500 dark:text-brand-text-secondary"/>
                                <span className="font-mono text-sm text-slate-900 dark:text-white">Key ID: {log.keyId}</span>
                                <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${log.status === 'success' ? 'bg-brand-success/20 text-brand-success' : 'bg-brand-danger/20 text-brand-danger'}`}>{log.status}</span>
                            </div>
                            {log.status === 'failed' && log.error && (
                                <p className="text-xs font-mono text-slate-500 dark:text-brand-text-secondary mt-1 whitespace-pre-wrap break-all">{log.error}</p>
                            )}
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
};

const DebugInfoPanel: React.FC<DebugInfoPanelProps> = ({ debugContext, finnhubStatus, moralisFetchStatus, analysisTier }) => {
    const mainAnalysisLog = debugContext?.mainAnalysisLog;
    const webSearchLog = debugContext?.webSearchLog;

    return (
        <div className="space-y-6">
            <Section title="Gemini AI Analysis Log" icon={<BrainIcon className="w-6 h-6 text-brand-accent" />}>
                <div className="space-y-4">
                    <div className="text-sm">
                        <span className="font-semibold text-slate-800 dark:text-white">Analysis Tier: </span>
                        <span className="font-mono px-2 py-1 bg-slate-200 dark:bg-brand-bg text-slate-700 dark:text-brand-text rounded-md capitalize">{analysisTier}</span>
                    </div>
                     <div className="text-sm">
                        <span className="font-semibold text-slate-800 dark:text-white">Model Used: </span>
                        <span className="font-mono px-2 py-1 bg-slate-200 dark:bg-brand-bg text-slate-700 dark:text-brand-text rounded-md">gemini-2.5-flash</span>
                    </div>

                    {mainAnalysisLog && <GeminiLog logData={mainAnalysisLog} title="Main Analysis Execution" />}
                    {webSearchLog && <GeminiLog logData={webSearchLog} title="Web Intelligence Search" />}

                    {!mainAnalysisLog && !webSearchLog && (
                        <p className="text-sm text-slate-500 dark:text-brand-text-secondary italic">No Gemini execution logs were recorded for this analysis.</p>
                    )}
                </div>
            </Section>

            <Section title="Finnhub Data Fetch Log" icon={<CogIcon className="w-6 h-6 text-indigo-400" />}>
                {finnhubStatus ? (
                    <div className="space-y-4">
                        <div>
                            <h4 className="font-semibold text-slate-800 dark:text-white flex items-center gap-2 mb-2"><CheckCircleIcon className="w-5 h-5 text-brand-success" /> Succeeded ({finnhubStatus.succeeded.length})</h4>
                            {finnhubStatus.succeeded.length > 0 ? (
                                <ul className="space-y-1 text-sm list-disc pl-5 text-slate-600 dark:text-brand-text-secondary">
                                    {finnhubStatus.succeeded.map(item => <li key={`succ-${item}`}>{item}</li>)}
                                </ul>
                            ) : <p className="text-sm text-slate-500 dark:text-brand-text-secondary italic pl-7">No endpoints succeeded.</p>}
                        </div>
                        <div>
                            <h4 className="font-semibold text-slate-800 dark:text-white flex items-center gap-2 mb-2"><WarningIcon className="w-5 h-5 text-brand-danger" /> Failed ({finnhubStatus.failed.length})</h4>
                            {finnhubStatus.failed.length > 0 ? (
                                <ul className="space-y-2 text-sm text-slate-600 dark:text-brand-text-secondary pl-7">
                                    {finnhubStatus.errors?.map((err, i) => (
                                        <li key={`err-${i}`} className="font-mono text-xs bg-slate-100 dark:bg-brand-bg p-2 rounded-md">{err}</li>
                                    ))}
                                </ul>
                            ) : <p className="text-sm text-slate-500 dark:text-brand-text-secondary italic pl-7">No endpoints failed.</p>}
                        </div>
                    </div>
                ) : (
                    <p className="text-sm text-slate-500 dark:text-brand-text-secondary italic">No Finnhub data fetching was performed for this analysis tier.</p>
                )}
            </Section>

            <Section title="Moralis On-Chain Data Log" icon={<CubeIcon className="w-6 h-6 text-purple-400" />}>
                 {moralisFetchStatus ? (
                    <div className="space-y-4">
                        <div>
                            <h4 className="font-semibold text-slate-800 dark:text-white flex items-center gap-2 mb-2"><CheckCircleIcon className="w-5 h-5 text-brand-success" /> Succeeded ({moralisFetchStatus.succeeded.length})</h4>
                            {moralisFetchStatus.succeeded.length > 0 ? (
                                <ul className="space-y-1 text-sm list-disc pl-5 text-slate-600 dark:text-brand-text-secondary">
                                    {moralisFetchStatus.succeeded.map(item => <li key={`succ-moralis-${item}`}>{item}</li>)}
                                </ul>
                            ) : <p className="text-sm text-slate-500 dark:text-brand-text-secondary italic pl-7">No endpoints succeeded.</p>}
                        </div>
                        <div>
                            <h4 className="font-semibold text-slate-800 dark:text-white flex items-center gap-2 mb-2"><WarningIcon className="w-5 h-5 text-brand-danger" /> Failed ({moralisFetchStatus.failed.length})</h4>
                            {moralisFetchStatus.failed.length > 0 ? (
                                <ul className="space-y-2 text-sm text-slate-600 dark:text-brand-text-secondary pl-7">
                                    {moralisFetchStatus.errors?.map((err, i) => (
                                        <li key={`err-moralis-${i}`} className="font-mono text-xs bg-slate-100 dark:bg-brand-bg p-2 rounded-md">{err}</li>
                                    ))}
                                </ul>
                            ) : <p className="text-sm text-slate-500 dark:text-brand-text-secondary italic pl-7">No endpoints failed. All systems operational.</p>}
                        </div>
                    </div>
                ) : (
                    <p className="text-sm text-slate-500 dark:text-brand-text-secondary italic">No Moralis on-chain data fetching was performed for this analysis.</p>
                )}
            </Section>
        </div>
    );
};

export default DebugInfoPanel;