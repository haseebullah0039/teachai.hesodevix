/** Fallback WhatsApp number (HesoDevixStudio) used until an admin sets one in Admin → Website content. */
export const DEFAULT_WHATSAPP = '+923420401494';
export const waDigits = (n?: string | null) => (n || DEFAULT_WHATSAPP).replace(/[^\d]/g, '');
