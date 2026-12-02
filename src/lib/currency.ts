import RPIcon from '@/assets/RPIcon.png';
import MEIcon from '@/assets/MEIcon.png';
import BEIcon from '@/assets/BEIcon.png';

export type CurrencyDisplay = {
    icon: string;
    label: string;
    // Text color class for prices in this currency.
    text: string;
};

// Currency codes as they come from the League client. IP is Blue Essence.
export const CURRENCIES: Record<string, CurrencyDisplay> = {
    RP: { icon: RPIcon, label: 'RP', text: 'text-highlight' },
    ME: { icon: MEIcon, label: 'Mythic Essence', text: 'text-mythic' },
    IP: { icon: BEIcon, label: 'Blue Essence', text: 'text-essence' },
};

export function currencyDisplay(code: string | null | undefined) {
    return CURRENCIES[code ?? 'RP'] ?? CURRENCIES.RP;
}
