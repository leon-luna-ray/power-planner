import { getLocalStorageItem, setLocalStorageItem } from '@/utils/localStorage.ts';
import type { Locale } from '@/utils/date.ts';

export const getCurrentLanguage = (): Locale => {
    return getLocalStorageItem('powerplanner-lang') as Locale || 'en';
};

export const setLanguage = (lang: Locale) => {
    setLocalStorageItem('powerplanner-lang', lang);
};
