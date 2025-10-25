import React, { useState } from 'react';
import { Modal } from './ui';
import { StarIcon, CheckCircleIcon, SpinnerIcon, CheckmarkIcon } from './icons';
import { upgradeTier } from '../services/userService';
import { useAuth } from '../hooks/useAuth';
import { Spotlight } from './Spotlight';

interface UpgradeModalProps {
    onClose: () => void;
    onUpgradeSuccess: (newTier: 'pro' | 'ultimate') => void;
}

const planFeatures = {
    free: [
        'Standard AI Analysis',
        'Live Market Data',
        '5 Analyses per 24 hours'
    ],
    pro: [
        'Everything in Free, plus:',
        'Unlimited AI Analysis',
        'Pro Intelligence Briefings',
        'Real-time News & Fundamentals',
        'Daily AI Market Scanner',
        'Interactive AI Chat',
    ],
    ultimate: [
        'Everything in Pro, plus:',
        'Titan Forge Analysis Engine',
        'Adversarial Stress Testing',
        'Historical Precedent Scanning',
        'Priority Support & Feature Access'
    ],
};

const BillingToggle: React.FC<{ billingCycle: 'monthly' | 'annual', setBillingCycle: React.Dispatch<React.SetStateAction<'monthly' | 'annual'>> }> = ({ billingCycle, setBillingCycle }) => (
    <div className="flex items-center justify-center gap-4 mb-8">
        <span className={`font-semibold transition-colors ${billingCycle === 'monthly' ? 'text-white' : 'text-brand-text-secondary'}`}>Monthly</span>
        <button
            onClick={() => setBillingCycle(prev => prev === 'monthly' ? 'annual' : 'monthly')}
            className="relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent bg-brand-surface-light transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2 focus:ring-offset-brand-surface"
            role="switch"
            aria-checked={billingCycle === 'annual'}
        >
            <span
                aria-hidden="true"
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${billingCycle === 'annual' ? 'translate-x-6' : 'translate-x-1'}`}
            />
        </button>
        <div className="relative">
            <span className={`font-semibold transition-colors ${billingCycle === 'annual' ? 'text-white' : 'text-brand-text-secondary'}`}>Annual</span>
            <span className={`absolute -top-4 -right-[4.5rem] text-xs font-bold text-brand-success bg-brand-success/10 px-2 py-0.5 rounded-full transition-opacity duration-300 ${billingCycle === 'annual' ? 'opacity-100' : 'opacity-0'}`}>Save ~16%</span>
        </div>
    </div>
);


const Plan: React.FC<{
    title: string;
    price: string;
    features: string[];
    tier: 'free' | 'pro' | 'ultimate';
    currentTier: 'free' | 'pro' | 'ultimate';
    onUpgrade: (tier: 'pro' | 'ultimate') => void;
    isUpgrading: 'pro' | 'ultimate' | null;
    billingCycle: 'monthly' | 'annual';
    isPopular?: boolean;
}> = ({ title, price, features, tier, currentTier, onUpgrade, isUpgrading, billingCycle, isPopular }) => {
    
    const isCurrent = tier === currentTier;
    const isLowerTier = (tier === 'free' && (currentTier === 'pro' || currentTier === 'ultimate')) || (tier === 'pro' && currentTier === 'ultimate');
    const isLoading = isUpgrading === tier;

    const isAnnual = billingCycle === 'annual';
    let displayPrice = price;
    let priceSuffix = '/mo';

    if (isAnnual) {
        if (tier === 'pro') {
            displayPrice = '$99.99';
            priceSuffix = '/yr';
        } else if (tier === 'ultimate') {
            displayPrice = '$299.99';
            priceSuffix = '/yr';
        }
    }

    return (
        <div className={`relative flex flex-col p-6 rounded-[15px] h-full transition-all duration-300 ${isPopular ? 'bg-brand-surface' : 'bg-gradient-to-br from-brand-surface/70 to-brand-surface/40'}`}>
             {isPopular && <div className="absolute top-0 -translate-y-1/2 left-1/2 -translate-x-1/2 px-3 py-1 bg-brand-accent text-slate-900 text-xs font-bold rounded-full uppercase tracking-wider">Most Popular</div>}
            <h3 className="text-2xl font-bold text-white text-center">{title}</h3>
            <p className="text-center mt-4">
                <span className="text-5xl font-extrabold text-white">{displayPrice}</span>
                <span className="text-brand-text-secondary">{priceSuffix}</span>
            </p>
            <ul className="space-y-3 my-6 flex-grow">
                {features.map((feature, i) => (
                    <li key={i} className={`flex items-start text-brand-text ${feature.startsWith('Everything') ? 'text-brand-text-secondary italic' : ''}`}>
                        <CheckCircleIcon className="w-5 h-5 mr-3 text-brand-accent flex-shrink-0 mt-0.5" />
                        <span>{feature}</span>
                    </li>
                ))}
            </ul>
            <button
                onClick={() => tier !== 'free' && onUpgrade(tier)}
                disabled={isCurrent || isLowerTier || isLoading}
                className={`w-full font-bold py-3.5 px-4 rounded-lg transition-all duration-300 flex items-center justify-center text-lg disabled:cursor-not-allowed relative overflow-hidden group
                    ${isCurrent || isLowerTier ? 'bg-brand-surface-light text-brand-text-secondary' :
                     isPopular ? 'bg-brand-accent text-white hover:enabled:bg-sky-500' :
                     'bg-yellow-400 text-slate-900 hover:enabled:bg-yellow-300'}
                `}
            >
                <span className={`absolute w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shine -translate-x-full transition-transform duration-1000 ${(isCurrent || isLowerTier) ? 'hidden' : 'group-hover:translate-x-full'}`}></span>
                <span className="relative flex items-center justify-center">
                    {isLoading ? <SpinnerIcon className="w-6 h-6" /> : isCurrent ? 'Your Current Plan' : (isLowerTier && tier === 'free') ? 'Basic Plan' : `Upgrade to ${title}`}
                </span>
            </button>
        </div>
    );
};


const SuccessView = () => (
    <div className="relative text-center p-6 sm:p-12 animate-fade-in overflow-hidden">
        {[...Array(20)].map((_, i) => (
            <div key={i} className="absolute rounded-full bg-brand-success/50" style={{
                width: `${Math.random() * 5 + 2}px`,
                height: `${Math.random() * 5 + 2}px`,
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animation: `confetti-fall ${Math.random() * 3 + 2}s ease-out infinite`,
                animationDelay: `${Math.random() * 2}s`,
            }}></div>
        ))}
        <div className="relative z-10">
            <div className="w-20 h-20 bg-brand-success/10 border-4 border-brand-success/20 rounded-full mx-auto flex items-center justify-center mb-5 animate-pulse-subtle">
                <CheckmarkIcon className="w-12 h-12 text-brand-success" />
            </div>
            <h2 className="text-2xl font-bold text-white">Upgrade Successful!</h2>
            <p className="text-brand-text-secondary mt-2">Welcome to your new plan. All premium features are now unlocked.</p>
        </div>
    </div>
);

const UpgradeModal: React.FC<UpgradeModalProps> = ({ onClose, onUpgradeSuccess }) => {
    const { tier: currentTier } = useAuth();
    const [isUpgrading, setIsUpgrading] = useState<'pro' | 'ultimate' | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isSuccess, setIsSuccess] = useState(false);
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');

    const handleUpgrade = async (targetTier: 'pro' | 'ultimate') => {
        setIsUpgrading(targetTier);
        setError(null);
        try {
            await upgradeTier(targetTier);
            setIsSuccess(true);
            onUpgradeSuccess(targetTier);
            setTimeout(() => {
                onClose();
            }, 2500);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
        } finally {
            setIsUpgrading(null);
        }
    };

    if (isSuccess) {
        return <Modal onClose={onClose} containerClassName="max-w-md"><SuccessView /></Modal>;
    }
    
    return (
        <Modal onClose={onClose} containerClassName="max-w-6xl">
            <div className="p-6 sm:p-8 relative overflow-hidden">
                <div className="absolute inset-0 -z-10 bg-grid-pattern-dark opacity-20"></div>
                <div className="text-center mb-8">
                    <h2 className="text-3xl font-bold text-white">Choose Your Plan</h2>
                    <p className="text-brand-text-secondary mt-2 max-w-sm mx-auto">Unlock the full power of TradeSignal AI and gain your institutional edge.</p>
                </div>
                
                <BillingToggle billingCycle={billingCycle} setBillingCycle={setBillingCycle} />
                
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
                    <Spotlight className="rounded-2xl h-full">
                         <Plan 
                            title="Free"
                            price="$0"
                            features={planFeatures.free}
                            tier="free"
                            currentTier={currentTier || 'free'}
                            onUpgrade={() => {}}
                            isUpgrading={isUpgrading}
                            billingCycle={billingCycle}
                        />
                    </Spotlight>
                    <div className="rounded-2xl animated-gradient-border p-0.5 shadow-2xl shadow-brand-accent/20 transform lg:scale-105">
                         <Plan 
                            title="Pro"
                            price="$9.99"
                            features={planFeatures.pro}
                            tier="pro"
                            currentTier={currentTier || 'free'}
                            onUpgrade={handleUpgrade}
                            isUpgrading={isUpgrading}
                            isPopular
                            billingCycle={billingCycle}
                        />
                    </div>
                     <Spotlight className="rounded-2xl h-full">
                         <Plan 
                            title="Ultimate"
                            price="$29.99"
                            features={planFeatures.ultimate}
                            tier="ultimate"
                            currentTier={currentTier || 'free'}
                            onUpgrade={handleUpgrade}
                            isUpgrading={isUpgrading}
                            billingCycle={billingCycle}
                        />
                    </Spotlight>
                </div>

                {error && (
                    <div className="bg-brand-danger/10 text-brand-danger text-sm text-center p-3 rounded-lg my-4 animate-fade-in">
                        {error}
                    </div>
                )}
                
                <p className="text-xs text-brand-text-secondary text-center mt-8">Payments are simulated for demonstration purposes.</p>
            </div>
        </Modal>
    );
};

export default UpgradeModal;