import React, { useState } from 'react';
import { WarningIcon, ResetIcon, ChevronRightIcon, KeyIcon, CheckCircleIcon } from './icons';

interface ErrorDisplayProps {
  message: string;
  onRetry: () => void;
  details?: any;
}

const GeminiLogItem: React.FC<{ log: any }> = ({ log }) => {
  let parsedError = null;
  let errorMessage = log.error || 'No error details provided.';
  let retryDelay = null;

  try {
    if (typeof log.error === 'string') {
        parsedError = JSON.parse(log.error);
        if (parsedError?.error?.message) {
            errorMessage = parsedError.error.message.split('\n')[0]; // Get the main message line
        }
        const retryInfo = parsedError?.error?.details?.find((d: any) => d['@type'] === 'type.googleapis.com/google.rpc.RetryInfo');
        if (retryInfo?.retryDelay) {
            retryDelay = retryInfo.retryDelay;
        }
    }
  } catch (e) {
    // If parsing fails, just use the raw string.
    if (typeof log.error === 'string') {
        errorMessage = log.error;
    }
  }
  
  const isSuccess = log.status === 'success';

  return (
    <li className="flex items-start gap-3 p-2 bg-slate-100 dark:bg-brand-bg-dark/50 border border-slate-200 dark:border-brand-border rounded-md text-xs">
        {isSuccess ? (
            <CheckCircleIcon className="w-5 h-5 text-brand-success flex-shrink-0 mt-0.5" />
        ) : (
            <WarningIcon className="w-5 h-5 text-brand-danger flex-shrink-0 mt-0.5" />
        )}
        <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
                <KeyIcon className="w-4 h-4 text-slate-500 dark:text-brand-text-secondary"/>
                <span className="font-mono font-semibold text-slate-900 dark:text-white">Key ID: {log.keyId}</span>
                <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${isSuccess ? 'bg-brand-success/20 text-brand-success' : 'bg-brand-danger/20 text-brand-danger'}`}>{log.status}</span>
            </div>
            {!isSuccess && (
                <p className="font-mono text-slate-500 dark:text-brand-text-secondary mt-1 whitespace-pre-wrap break-words">{errorMessage}</p>
            )}
            {retryDelay && (
                <p className="font-mono text-amber-600 dark:text-amber-400 mt-1 font-semibold">Retry available in: {retryDelay}</p>
            )}
        </div>
    </li>
  );
};


const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ message, onRetry, details }) => {
  const [showDetails, setShowDetails] = useState(false);
  const isGeminiDebugLog = Array.isArray(details) && details.length > 0 && details[0]?.keyId !== undefined && details[0]?.status !== undefined;


  return (
    <div className="text-center text-brand-danger animate-fade-in flex flex-col items-center justify-center space-y-4 p-4 max-w-lg mx-auto">
      <WarningIcon className="w-16 h-16" />
      <p className="font-semibold text-xl text-slate-900 dark:text-white">Analysis Failed</p>
      <p className="text-sm text-slate-500 dark:text-brand-text-secondary">{message}</p>
      
      {details && (
        <div className="w-full text-left bg-slate-100 dark:bg-brand-bg-dark/50 border border-slate-200 dark:border-brand-border rounded-lg">
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="w-full flex justify-between items-center p-3 text-sm font-semibold text-slate-700 dark:text-brand-text-secondary"
          >
            <span>Show Debug Details</span>
            <ChevronRightIcon className={`w-5 h-5 transition-transform ${showDetails ? 'rotate-90' : ''}`} />
          </button>
          {showDetails && (
            <div className="border-t border-slate-200 dark:border-brand-border p-3">
              {isGeminiDebugLog ? (
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500 dark:text-brand-text-secondary tracking-wider mb-2">Gemini API Key Rotation Log:</p>
                  <ul className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar pr-1">
                    {details.map((log: any, index: number) => <GeminiLogItem key={index} log={log} />)}
                  </ul>
                </div>
              ) : (
                <pre className="text-xs text-slate-500 dark:text-brand-text-secondary whitespace-pre-wrap break-all bg-white dark:bg-brand-bg p-2 rounded-md max-h-48 overflow-auto custom-scrollbar">
                  {JSON.stringify(details, null, 2)}
                </pre>
              )}
            </div>
          )}
        </div>
      )}

      <button
        onClick={onRetry}
        className="bg-white dark:bg-brand-surface-light text-slate-800 dark:text-brand-text font-semibold py-2 px-4 rounded-lg transition-all duration-300 border border-slate-300 dark:border-brand-border hover:border-slate-400 dark:hover:border-brand-border-light hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center mx-auto"
      >
        <ResetIcon className="w-5 h-5 mr-2" />
        Retry Analysis
      </button>
    </div>
  );
};

export default ErrorDisplay;