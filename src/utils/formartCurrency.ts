/**
 * A price for display. Whole amounts show no decimals ($55); amounts with
 * cents keep them ($49.50) so a patient sees exactly what they'll be charged.
 * Large converted amounts (₦82,537.12) are rounded, where cents are noise.
 */
export const formatCurrency = (amount: number, currency: string) => {
    const cents = Math.round(amount * 100) % 100 !== 0;
    const digits = cents && Math.abs(amount) < 1000 ? 2 : 0;
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
    }).format(amount);
};
