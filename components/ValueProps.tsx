import React from 'react';
import AnimatedCounter from './AnimatedCounter';
import { ZapIcon, ScaleIcon, BrainIcon, GlobeAltIcon } from './icons';
import { Spotlight } from './Spotlight';

const stats = [
  {
    icon: <BrainIcon className="w-8 h-8" />,
    value: 50,
    suffix: '+',
    label: 'Data Points Analyzed',
    description: 'Each analysis synthesizes technicals, fundamentals, and sentiment.'
  },
  {
    icon: <ZapIcon className="w-8 h-8" />,
    value: 10,
    prefix: '<',
    suffix: 's',
    label: 'Average Analysis Time',
    description: 'Go from chart to actionable intelligence in seconds, not hours.'
  },
  {
    icon: <ScaleIcon className="w-8 h-8" />,
    value: 95,
    suffix: '%',
    label: 'Pattern Recognition',
    description: 'Our AI is trained on millions of data points to spot key patterns.'
  },
  {
    icon: <GlobeAltIcon className="w-8 h-8" />,
    value: 5,
    suffix: '+',
    label: 'Markets Covered',
    description: 'Get an edge in Stocks, Crypto, Forex, Commodities, and Indices.'
  },
];

const ValueProps = () => {
  return (
    <section className="py-16 sm:py-24">
      <div className="w-full max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <Spotlight key={index} className="h-full">
              <div className="relative p-6 bg-slate-50 dark:bg-[#1A202C]/60 border border-slate-200 dark:border-white/10 rounded-xl h-full text-center transition-all duration-300 hover:border-brand-accent/50">
                 <div className="flex-shrink-0 w-16 h-16 bg-white dark:bg-brand-bg mx-auto border border-slate-200 dark:border-white/10 rounded-2xl flex items-center justify-center text-brand-accent mb-4">
                    {stat.icon}
                </div>
                <div className="flex items-baseline justify-center">
                    <span className="text-5xl font-extrabold text-slate-900 dark:text-white">
                        {stat.prefix}
                        <AnimatedCounter endValue={stat.value} startDelay={200 + index * 100} />
                        {stat.suffix}
                    </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-2">{stat.label}</h3>
                <p className="text-sm text-slate-600 dark:text-brand-text-secondary mt-1">{stat.description}</p>
              </div>
            </Spotlight>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ValueProps;