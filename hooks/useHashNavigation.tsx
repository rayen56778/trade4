import { useState, useEffect } from 'react';
import { AppView } from '../types';

const useHashNavigation = () => {
    const [currentView, setCurrentView] = useState<AppView>(() => {
        const hash = window.location.hash.replace('#/', '');
        return (['analysis', 'scanner', 'market'].includes(hash) ? hash : 'analysis') as AppView;
    });

    useEffect(() => {
        const handleHashChange = () => {
            const hash = window.location.hash.replace('#/', '');
            setCurrentView((['analysis', 'scanner', 'market'].includes(hash) ? hash : 'analysis') as AppView);
        };

        window.addEventListener('hashchange', handleHashChange);
        // Set initial hash if none exists
        if (!window.location.hash) {
            window.location.hash = '#/analysis';
        }

        return () => {
            window.removeEventListener('hashchange', handleHashChange);
        };
    }, []);

    return currentView;
};

export default useHashNavigation;
