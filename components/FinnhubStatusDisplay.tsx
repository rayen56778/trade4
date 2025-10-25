import React, { useState } from 'react';
import { FinnhubFetchStatus } from '../types';
import { CogIcon, WarningIcon, CheckCircleIcon } from './icons';
import { Modal } from './ui';

interface FinnhubStatusDisplayProps {
  status: FinnhubFetchStatus;
  serviceName: string;
}

const FinnhubStatusDisplay: React.FC<FinnhubStatusDisplayProps> = ({ status, serviceName }) => {
  const [isOpen, setIsOpen] = useState(false);
  
  const total = status.succeeded.length + status.failed.length;
  const successCount = status.succeeded.length;
  const failedCount = status.failed.length;
  const isHealthy = failedCount === 0;

  if (total === 0) return null;

  return (
    <>
      <div className="relative group">
        <button 
          onClick={() => setIsOpen(true)}
          className={`flex items-center gap-2 text-xs font-semibold px-2.5 py-1 rounded-md border transition-colors ${
            isHealthy 
            ? 'bg-brand-success/10 border-brand-success/20 text-brand-success hover:bg-brand-success/20'
            : 'bg-brand-warning/10 border-brand-warning/20 text-brand-warning hover:bg-brand-warning/20'
          }`}
        >
          <CogIcon className="w-4 h-4" />
          <span>Finnhub: {successCount}/{total} Fetched</span>
        </button>
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 bg-black text-white text-xs rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none border border-brand-border">
          Click for debug info
        </div>
      </div>

      {isOpen && (
        <Modal onClose={() => setIsOpen(false)} containerClassName="max-w-2xl">
          <div className="p-4 sm:p-6">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Finnhub Fetch Status</h3>
            <p className="text-sm text-slate-500 dark:text-brand-text-secondary mb-6">Admin debug information for the <span className="font-semibold text-slate-800 dark:text-white">{serviceName}</span> service.</p>

            <div className="space-y-6">
              <div>
                <h4 className="font-semibold text-brand-success flex items-center gap-2 mb-2"><CheckCircleIcon className="w-5 h-5" /> Succeeded ({successCount})</h4>
                {successCount > 0 ? (
                  <ul className="space-y-1 text-sm list-disc pl-5 text-slate-600 dark:text-brand-text-secondary">
                    {status.succeeded.map(item => <li key={`succ-${item}`}>{item}</li>)}
                  </ul>
                ) : <p className="text-sm text-slate-500 dark:text-brand-text-secondary italic pl-7">No endpoints succeeded.</p>}
              </div>
              
              <div>
                <h4 className="font-semibold text-brand-danger flex items-center gap-2 mb-2"><WarningIcon className="w-5 h-5" /> Failed ({failedCount})</h4>
                {failedCount > 0 ? (
                  <ul className="space-y-2 text-sm text-slate-600 dark:text-brand-text-secondary pl-7">
                    {status.errors?.map((err, i) => (
                      <li key={`err-${i}`} className="font-mono text-xs bg-slate-100 dark:bg-brand-bg p-2 rounded-md">{err}</li>
                    ))}
                  </ul>
                ) : <p className="text-sm text-slate-500 dark:text-brand-text-secondary italic pl-7">No endpoints failed. All systems operational.</p>}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
};

export default FinnhubStatusDisplay;
