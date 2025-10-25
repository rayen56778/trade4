import { apiClient } from './analysisService';

export const upgradeTier = async (tier: 'pro' | 'ultimate'): Promise<{ success: boolean, tier: 'pro' | 'ultimate' }> => {
    // The apiClient automatically handles the token.
    try {
        return await apiClient<{ success: boolean, tier: 'pro' | 'ultimate' }>('user/upgrade', {
            method: 'POST',
            body: JSON.stringify({ tier }),
        });
    } catch (error) {
        // apiClient throws an error with a message, so rethrow it
        throw error;
    }
};