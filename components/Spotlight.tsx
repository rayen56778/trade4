import React, { useRef, useEffect } from 'react';

interface SpotlightProps {
  children: React.ReactNode;
  className?: string;
}

export const Spotlight: React.FC<SpotlightProps> = ({ children, className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current || !spotlightRef.current) return;

      const { left, top } = containerRef.current.getBoundingClientRect();
      const x = e.clientX - left;
      const y = e.clientY - top;

      spotlightRef.current.style.setProperty('--x', `${x}px`);
      spotlightRef.current.style.setProperty('--y', `${y}px`);
    };

    const container = containerRef.current;
    container?.addEventListener('mousemove', handleMouseMove);

    return () => {
      container?.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return (
    <div ref={containerRef} className={`relative group ${className}`}>
      <div
        ref={spotlightRef}
        className="
          pointer-events-none
          absolute -inset-px rounded-[inherit] opacity-0 transition-opacity duration-300
          group-hover:opacity-100
          bg-[radial-gradient(400px_circle_at_var(--x)_var(--y),_rgba(59,130,246,0.2)_0%,_transparent_80%)]
        "
      />
      {children}
    </div>
  );
};
