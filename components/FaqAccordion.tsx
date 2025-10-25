import React, { useState } from 'react';
import { PlusIcon, MinusIcon } from './icons';

interface FaqAccordionProps {
  question: string;
  children: React.ReactNode;
}

const FaqAccordion: React.FC<FaqAccordionProps> = React.memo(({ question, children }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border border-slate-200 dark:border-brand-border rounded-lg bg-white dark:bg-brand-surface/30 overflow-hidden transition-all duration-300 hover:border-slate-300 dark:hover:border-brand-border-light hover:shadow-lg hover:shadow-slate-100 dark:hover:shadow-none">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex justify-between items-center text-left p-4 sm:p-5"
        aria-expanded={isOpen}
      >
        <span className="font-semibold text-slate-800 dark:text-brand-text text-base">{question}</span>
        <span className="flex-shrink-0 ml-4 p-1.5 bg-slate-100 dark:bg-brand-bg rounded-full text-slate-500 dark:text-brand-text-secondary">
          {isOpen ? <MinusIcon className="w-4 h-4" /> : <PlusIcon className="w-4 h-4" />}
        </span>
      </button>
      <div
        className={`grid transition-all duration-300 ease-in-out ${
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="text-slate-600 dark:text-brand-text-secondary px-4 sm:px-5 pb-5 leading-relaxed border-t border-slate-200 dark:border-brand-border pt-4">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
});

export default FaqAccordion;