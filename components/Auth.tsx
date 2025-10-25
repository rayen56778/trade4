import React, { useState } from 'react';
import { LogoIcon, UserIcon, EmailIcon, PhoneIcon, LockIcon, EyeOpenIcon, EyeClosedIcon, GoogleIcon } from './icons';
import { ModernInputField } from './ui';
import CountryCodePicker from './CountryCodePicker';
import PasswordStrengthMeter from './PasswordStrengthMeter';

interface AuthProps {
  onLoginSuccess: (isAdmin: boolean, tier: 'free' | 'pro') => void;
  onTermsClick: () => void;
  onPrivacyClick: () => void;
}

const Auth: React.FC<AuthProps> = ({ onLoginSuccess, onTermsClick, onPrivacyClick }) => {
  const [isLogin, setIsLogin] = useState(true);
  
  // Shared fields
  const [password, setPassword] = useState('');
  
  // Login fields
  const [identifier, setIdentifier] = useState(''); // Can be email or phone

  // Sign Up fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+1');
  const [phone, setPhone] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setError(null);
    setAgreedToTerms(false);
  };

  const validateForm = () => {
    if (isLogin) {
      if (!identifier || !password) {
        setError('Email/Phone and password are required.');
        return false;
      }
    } else {
      if (!name || !email || !phone || !password) {
        setError('All fields are required for sign up.');
        return false;
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
          setError('Please enter a valid email address.');
          return false;
      }
      if (phone.length < 7 || phone.length > 15) {
          setError('Please enter a valid phone number (7-15 digits).');
          return false;
      }
      if (password.length < 8) {
          setError('Password must be at least 8 characters long.');
          return false;
      }
      if (!agreedToTerms) {
          setError('You must agree to the Terms of Service and Privacy Policy.');
          return false;
      }
    }
    setError(null);
    return true;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validateForm()) return;
    
    setLoading(true);

    const action = isLogin ? 'login' : 'signup';
    const apiEndpoint = `/api/auth?action=${action}`;
    
    let body;
    if (isLogin) {
      body = JSON.stringify({ identifier, password });
    } else {
      const fullPhoneNumber = `${countryCode}${phone}`;
      body = JSON.stringify({ name, email, phone: fullPhoneNumber, password });
    }

    try {
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body,
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('tradesignal-auth-token', data.token);
        onLoginSuccess(data.isAdmin || false, data.tier || 'free');
      } else {
        setError(data.message || 'An error occurred.');
      }
    } catch (err) {
      setError('Could not connect to the server. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto py-6 sm:py-10 px-4 sm:px-8">
        <div className="text-center mb-8">
            <LogoIcon className="h-10 w-10 mx-auto mb-3 text-brand-accent"/>
            <h1 className="text-3xl font-bold tracking-tight text-white">
                {isLogin ? 'Welcome Back' : 'Create an Account'}
            </h1>
            <p className="text-brand-text-secondary mt-2">
                {isLogin ? 'Enter your credentials to access your dashboard' : 'Join to get AI-powered trade signals'}
            </p>
        </div>

        <div className="space-y-4">
            <a 
                href="/api/auth/google" 
                className="w-full flex items-center justify-center gap-3 bg-slate-50 border border-brand-border text-slate-800 font-medium py-3 px-4 rounded-lg transition-all duration-300 hover:bg-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-surface focus:ring-brand-accent"
            >
                <GoogleIcon className="w-6 h-6"/>
                Sign in with Google
            </a>

            <div className="py-2 flex items-center">
                <div className="flex-grow border-t border-brand-border"></div>
                <span className="mx-4 text-xs font-medium uppercase text-brand-text-secondary">OR</span>
                <div className="flex-grow border-t border-brand-border"></div>
            </div>
        </div>

        {error && (
            <div className="bg-brand-danger/10 border border-brand-danger/30 text-brand-danger text-sm text-center p-3 rounded-lg my-4 animate-fade-in">
                {error}
            </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 mt-4">
            {isLogin ? (
                <ModernInputField id="identifier" icon={<UserIcon className="w-5 h-5"/>} type="text" label="Email or Phone" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required />
            ) : (
                <>
                    <ModernInputField id="name" icon={<UserIcon className="w-5 h-5"/>} type="text" label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
                    <ModernInputField id="email" icon={<EmailIcon className="w-5 h-5"/>} type="email" label="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    
                    <div className="relative flex items-stretch w-full bg-brand-bg-dark border border-brand-border rounded-lg focus-within:ring-2 focus-within:ring-brand-accent transition-all">
                        <CountryCodePicker
                            selectedCode={countryCode}
                            onSelectCode={setCountryCode}
                        />
                        <div className="w-px bg-brand-border my-2.5"></div>
                        <div className="relative flex-1">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-text-secondary pointer-events-none z-10"><PhoneIcon className="w-5 h-5"/></span>
                            <input 
                                type="tel"
                                id="phone"
                                placeholder=" "
                                value={phone}
                                onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ''))}
                                required
                                className="peer w-full bg-transparent pl-12 pr-4 py-3 text-brand-text placeholder-transparent focus:outline-none"
                            />
                            <label
                                htmlFor="phone"
                                className="absolute left-12 top-1/2 -translate-y-1/2 text-brand-text-secondary transition-all duration-300 pointer-events-none 
                                           peer-placeholder-shown:top-1/2 peer-placeholder-shown:text-base 
                                           peer-focus:top-2.5 peer-focus:text-xs peer-focus:text-brand-accent
                                           [&:not(peer-placeholder-shown)]:top-2.5 [&:not(peer-placeholder-shown)]:text-xs"
                            >
                                Phone Number
                            </label>
                        </div>
                    </div>
                </>
            )}

            <div>
              <ModernInputField id="password" icon={<LockIcon className="w-5 h-5"/>} type={showPassword ? 'text' : 'password'} label="Password" value={password} onChange={(e) => setPassword(e.target.value)} required>
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-brand-text-secondary hover:text-brand-text transition-colors z-10" aria-label="Toggle password visibility">
                      {showPassword ? <EyeOpenIcon className="w-5 h-5" /> : <EyeClosedIcon className="w-5 h-5" />}
                  </button>
              </ModernInputField>
              {!isLogin && password && <PasswordStrengthMeter password={password} />}
            </div>

            {!isLogin && (
                <div className="flex items-start">
                    <div className="flex items-center h-5">
                        <input
                            id="terms"
                            name="terms"
                            type="checkbox"
                            checked={agreedToTerms}
                            onChange={(e) => setAgreedToTerms(e.target.checked)}
                            className="h-4 w-4 rounded border-brand-border bg-brand-bg-dark text-brand-accent focus:ring-brand-accent"
                        />
                    </div>
                    <div className="ml-3 text-sm">
                        <label htmlFor="terms" className="text-brand-text-secondary">
                            I agree to the{' '}
                            <button type="button" onClick={onTermsClick} className="font-medium text-brand-accent hover:text-cyan-300 underline">
                                Terms of Service
                            </button>{' '}
                            and{' '}
                            <button type="button" onClick={onPrivacyClick} className="font-medium text-brand-accent hover:text-cyan-300 underline">
                                Privacy Policy
                            </button>
                            .
                        </label>
                    </div>
                </div>
            )}

            <button
                type="submit"
                disabled={loading || (!isLogin && !agreedToTerms)}
                className="w-full bg-brand-accent text-white font-bold py-3.5 px-4 rounded-lg transition-all duration-300 flex items-center justify-center text-lg disabled:bg-brand-surface-light disabled:text-brand-text-secondary disabled:cursor-not-allowed hover:enabled:bg-sky-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-bg focus:ring-brand-accent relative group overflow-hidden"
            >
                <span className="absolute w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shine -translate-x-full transition-transform duration-1000 group-hover:translate-x-full"></span>
                {loading ? <div className="w-6 h-6 border-2 border-white/50 border-t-white rounded-full animate-spin"></div> : (isLogin ? 'Sign In' : 'Create Account')}
            </button>
        </form>

        <div className="text-center mt-8">
            <p className="text-sm text-brand-text-secondary">
                {isLogin ? "Don't have an account?" : "Already have an account?"}
                <button onClick={toggleMode} className="font-semibold text-brand-accent hover:text-sky-300 ml-2 focus:outline-none transition-colors">
                    {isLogin ? 'Sign Up Now' : 'Sign In'}
                </button>
            </p>
        </div>
    </div>
  );
};

export default Auth;