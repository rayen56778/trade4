import React, { useEffect, useRef } from 'react';

interface AnimatedCounterProps {
  endValue: number;
  duration?: number;
  className?: string;
  startDelay?: number;
}

const AnimatedCounter: React.FC<AnimatedCounterProps> = ({ endValue, duration = 1200, className = '', startDelay = 500 }) => {
  const countRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let animationFrameId: number;
    const startValue = 0;
    // performance.now() is a high-resolution timestamp
    const startTime = performance.now() + startDelay;

    const animateCount = (timestamp: number) => {
      if (timestamp < startTime) {
        animationFrameId = requestAnimationFrame(animateCount);
        return;
      }
      
      const elapsedTime = timestamp - startTime;
      const progress = Math.min(elapsedTime / duration, 1);
      // Ease-out quad function for smoother animation ending
      const easedProgress = progress * (2 - progress);
      const currentValue = startValue + easedProgress * (endValue - startValue);

      if (countRef.current) {
        countRef.current.textContent = Math.round(currentValue).toString();
      }

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animateCount);
      }
    };

    animationFrameId = requestAnimationFrame(animateCount);

    return () => cancelAnimationFrame(animationFrameId);
  }, [endValue, duration, startDelay]);

  return <span ref={countRef} className={className}>0</span>;
};

export default AnimatedCounter;