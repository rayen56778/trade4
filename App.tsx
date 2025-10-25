import React, { useState, useCallback, Suspense, useEffect } from 'react';
import { useAppStore } from './appStore';
import { useAuth } from './hooks/useAuth';
import useHashNavigation from './hooks/useHashNavigation';
import { Modal } from './components/ui';
import Loader from './components/Loader';
import Auth from './components/Auth';
import HomePage from './components/HomePage';

const AdminPanel = React.lazy(() => import('./components/AdminPanel'));
const TermsOfService = React.lazy(() => import('./components/TermsOfService'));
const PrivacyPolicy = React.lazy(() => import('./components/PrivacyPolicy'));
const Dashboard = React.lazy(() => import('./components/Dashboard'));

// --- Main App Component (Shell) ---

const App: React.FC = () => {
  const { isAuthenticated, isAdmin, isAuthModalOpen, openAuthModal, closeAuthModal, handleLoginSuccess, handleLogout: performLogout } = useAuth();
  
  const { errorLog, clearErrorLog, resetAnalysis, resetScanner } = useAppStore(state => ({
      errorLog: state.errorLog,
      clearErrorLog: state.clearErrorLog,
      resetAnalysis: state.resetAnalysis,
      resetScanner: state.resetScanner,
  }));

  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [policyModal, setPolicyModal] = useState<'terms' | 'privacy' | null>(null);
  const currentView = useHashNavigation();

  const openPolicyModal = useCallback((type: 'terms' | 'privacy') => {
    if (isAuthModalOpen) closeAuthModal();
    setPolicyModal(type);
  }, [isAuthModalOpen, closeAuthModal]);

  const handleLogout = useCallback(() => {
    performLogout();
    resetAnalysis();
    resetScanner();
    clearErrorLog();
    window.location.hash = ''; // Clear hash on logout
  }, [performLogout, resetAnalysis, resetScanner, clearErrorLog]);

  const renderContent = () => {
    if (!isAuthenticated) {
      return <HomePage onGetStartedClick={openAuthModal} onTermsClick={() => openPolicyModal('terms')} onPrivacyClick={() => openPolicyModal('privacy')} />;
    }
        
    if (isAdmin && isAdminPanelOpen) {
      return (
         <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader /></div>}>
             <div className="w-full max-w-7xl mx-auto py-6">
                 <AdminPanel onBack={() => setIsAdminPanelOpen(false)} errorLog={errorLog} onClearErrorLog={clearErrorLog} />
             </div>
         </Suspense>
      );
    }

    return (
        <Suspense fallback={<div className="flex items-center justify-center flex-1"><Loader /></div>}>
            <Dashboard currentView={currentView} handleLogout={handleLogout} openAdminPanel={() => setIsAdminPanelOpen(true)} />
        </Suspense>
    );
  };

  return (
    <>
      <div className="h-screen bg-transparent flex flex-col items-center px-4 sm:px-6">
        <div className="w-full flex-1 flex flex-col min-h-0 pt-4 pb-24 lg:pb-6">
          {renderContent()}
          
          {isAuthenticated && !isAdminPanelOpen && (
             <footer className="text-center pt-4 text-slate-500 dark:text-brand-text-secondary text-xs">
                <p>
                    &copy; {new Date().getFullYear()} TradeSignal AI. All rights reserved. | <button onClick={() => openPolicyModal('terms')} className="underline hover:text-brand-accent transition-colors">Terms of Service</button> | <button onClick={() => openPolicyModal('privacy')} className="underline hover:text-brand-accent transition-colors">Privacy Policy</button>
                </p>
            </footer>
          )}
        </div>
      </div>
      
      {isAuthModalOpen && (
        <Modal onClose={closeAuthModal}>
          <Auth onLoginSuccess={handleLoginSuccess} onTermsClick={() => openPolicyModal('terms')} onPrivacyClick={() => openPolicyModal('privacy')} />
        </Modal>
      )}
      
      {policyModal && (
          <Modal onClose={() => setPolicyModal(null)} containerClassName="max-w-4xl">
              <Suspense fallback={<div className="p-8 flex items-center justify-center"><Loader /></div>}>
                  {policyModal === 'terms' && <TermsOfService />}
                  {policyModal === 'privacy' && <PrivacyPolicy />}
              </Suspense>
          </Modal>
      )}
    </>
  );
};

export default App;
