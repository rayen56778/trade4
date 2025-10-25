import React, { useState, useEffect, useCallback, createContext, useContext } from 'react';

export interface AuthState {
  isAuthenticated: boolean;
  isAdmin: boolean;
  tier: 'free' | 'pro' | 'ultimate' | null;
  viewAsAdmin: boolean;
}

interface AuthContextType extends AuthState {
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  handleLoginSuccess: (isAdmin: boolean, tier: 'free' | 'pro' | 'ultimate') => void;
  handleLogout: () => void;
  updateTier: (newTier: 'pro' | 'ultimate') => void;
  setViewAsAdmin: (viewAs: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    isAdmin: false,
    tier: null,
    viewAsAdmin: true,
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  useEffect(() => {
    // 1. Check for token from OAuth redirect
    const urlParams = new URLSearchParams(window.location.search);
    const tokenFromUrl = urlParams.get('token');
    const isAdminFromUrl = urlParams.get('isAdmin') === 'true';
    const tierFromUrl = urlParams.get('tier') as 'free' | 'pro' | 'ultimate' | null;


    if (tokenFromUrl) {
      localStorage.setItem('tradesignal-auth-token', tokenFromUrl);
      localStorage.setItem('tradesignal-is-admin', isAdminFromUrl ? 'true' : 'false');
      localStorage.setItem('tradesignal-user-tier', tierFromUrl || 'free');
      setAuthState({ isAuthenticated: true, isAdmin: isAdminFromUrl, tier: tierFromUrl || 'free', viewAsAdmin: true });
      setIsAuthModalOpen(false);
      
      // Clean up the URL
      window.history.replaceState({}, document.title, window.location.pathname);
      return; 
    }

    // 2. Check for existing token in localStorage
    const token = localStorage.getItem('tradesignal-auth-token');
    const adminStatus = localStorage.getItem('tradesignal-is-admin');
    const viewAsAdminStatus = localStorage.getItem('tradesignal-view-as-admin');
    const tier = localStorage.getItem('tradesignal-user-tier') as 'free' | 'pro' | 'ultimate' | null;
    if (token) {
        setAuthState({
            isAuthenticated: true,
            isAdmin: adminStatus === 'true',
            tier: tier || 'free',
            viewAsAdmin: adminStatus === 'true' ? viewAsAdminStatus !== 'false' : true // Default to true for admins unless explicitly false
        });
    }
  }, []);

  const openAuthModal = useCallback(() => setIsAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setIsAuthModalOpen(false), []);

  const handleLoginSuccess = useCallback((isAdminUser: boolean, userTier: 'free' | 'pro' | 'ultimate') => {
    localStorage.setItem('tradesignal-is-admin', isAdminUser ? 'true' : 'false');
    localStorage.setItem('tradesignal-user-tier', userTier);
    setAuthState({ isAuthenticated: true, isAdmin: isAdminUser, tier: userTier, viewAsAdmin: true });
    setIsAuthModalOpen(false);
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('tradesignal-auth-token');
    localStorage.removeItem('tradesignal-is-admin');
    localStorage.removeItem('tradesignal-user-tier');
    localStorage.removeItem('tradesignal-view-as-admin');
    setAuthState({ isAuthenticated: false, isAdmin: false, tier: null, viewAsAdmin: true });
  }, []);
  
  const updateTier = useCallback((newTier: 'pro' | 'ultimate') => {
    setAuthState(prev => ({ ...prev, tier: newTier }));
    localStorage.setItem('tradesignal-user-tier', newTier);
  }, []);

  const setViewAsAdmin = useCallback((viewAs: boolean) => {
    setAuthState(prev => ({ ...prev, viewAsAdmin: viewAs }));
    localStorage.setItem('tradesignal-view-as-admin', String(viewAs));
  }, []);

  const value = {
    ...authState,
    isAuthModalOpen,
    openAuthModal,
    closeAuthModal,
    handleLoginSuccess,
    handleLogout,
    updateTier,
    setViewAsAdmin,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};