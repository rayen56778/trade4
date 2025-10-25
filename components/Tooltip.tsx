import React, { useState } from 'react';

interface TooltipProps {
  term: string;
  definition: string;
  children: React.ReactNode;
}

const Tooltip: React.FC<TooltipProps> = ({ term, definition, children }) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <span 
      className="relative inline-block"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
    >
      <span className="bg-brand-accent/10 text-brand-accent px-1 py-0.5 rounded-md cursor-pointer transition-colors hover:bg-brand-accent/20">
        {children}
      </span>
      {isVisible && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 rounded-lg shadow-lg z-20
                       bg-slate-900/90 backdrop-blur-md border border-brand-border
                       text-sm text-brand-text-secondary animate-fade-in"
             style={{ animationDuration: '200ms' }}>
          <strong className="font-bold text-brand-text block mb-1">{term}</strong>
          {definition}
        </div>
      )}
    </span>
  );
};

export default Tooltip;