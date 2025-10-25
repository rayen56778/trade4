export const formatLargeNumber = (num: number | null | undefined): string => {
    if (num === null || typeof num === 'undefined' || !isFinite(num)) return 'N/A';
    if (Math.abs(num) >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
    if (Math.abs(num) >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
    if (Math.abs(num) >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
    return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export const formatVolume = (num: number | null | undefined): string => {
    if (num === null || typeof num === 'undefined' || !isFinite(num)) return 'N/A';
    if (Math.abs(num) >= 1e9) return `${(num / 1e9).toFixed(2)}B`;
    if (Math.abs(num) >= 1e6) return `${(num / 1e6).toFixed(2)}M`;
    if (Math.abs(num) >= 1e3) return `${(num / 1e3).toFixed(1)}K`;
    return num.toLocaleString('en-US', { maximumFractionDigits: 0 });
};

export const formatPercent = (change: number | string): string => {
    const num = typeof change === 'string' ? parseFloat(change.replace(/[()%+]/g, '')) : change;
    if (typeof num !== 'number' || isNaN(num)) return '0.00%';
    const sign = num > 0 ? '+' : '';
    return `${sign}${num.toFixed(2)}%`;
};

export const formatPrice = (price: number): string => {
    if (typeof price !== 'number' || isNaN(price)) return '0.00';
    if (price < 1) return price.toPrecision(4);
    if (price > 1000) return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return price.toFixed(2);
};
