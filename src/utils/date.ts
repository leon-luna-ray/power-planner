import type { Weekday } from '@/types/Date.ts';

export type Locale = 'en' | 'jp';

const toLocaleString = (locale: Locale) => locale === 'jp' ? 'ja-JP' : 'en-US';

// Locale-aware date formatting functions
export const getLocalizedDay = (locale: Locale = 'en') => {
    return new Date().toLocaleDateString(toLocaleString(locale), { weekday: 'long' }).toLowerCase();
};

export const getLocalizedDate = (locale: Locale = 'en') => {
    return new Date().toLocaleDateString(toLocaleString(locale), {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
    });
};

// Default exports for backward compatibility
export const day = getLocalizedDay('en');
export const date = getLocalizedDate('en');

export const weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export const isValidWeekday = (day: string): day is Weekday => {
    return weekdays.includes(day.toLowerCase());
};

export const getLocalizedWeekdays = (locale: Locale = 'en') => {
    if (locale === 'jp') {
        return ['月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日', '日曜日'];
    }
    return weekdays;
};

export const toLocalISODate = (d: Date): string => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

export const parseISODate = (isoDate: string): Date => {
    const [year, month, day] = isoDate.split('-').map(Number);
    return new Date(year!, month! - 1, day!);
};

export const isValidISODate = (value: string): boolean => {
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && toLocalISODate(parseISODate(value)) === value;
};

export const addDays = (isoDate: string, days: number): string => {
    const d = parseISODate(isoDate);
    d.setDate(d.getDate() + days);
    return toLocalISODate(d);
};

// Monday = 0 ... Sunday = 6
const mondayIndex = (d: Date) => (d.getDay() + 6) % 7;

export const formatDisplayDate = (d: Date, locale: Locale = 'en'): string => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return locale === 'jp' ? `${year}年${month}月${day}日` : `${month}-${day}-${year}`;
};

export const getDayInfo = (isoDate: string, locale: Locale = 'en') => {
    const d = parseISODate(isoDate);
    const index = mondayIndex(d);
    return {
        isoDate,
        dayName: weekdays[index]!,
        localizedDay: getLocalizedWeekdays(locale)[index]!,
        formattedDate: formatDisplayDate(d, locale),
    };
};

export const getWeekDates = (locale: Locale = 'en') => {
    const today = new Date();
    const monday = new Date(today);
    monday.setDate(today.getDate() - mondayIndex(today));

    const localizedWeekdays = getLocalizedWeekdays(locale);

    const weekDates = [];
    for (let i = 0; i < 7; i++) {
        const date = new Date(monday);
        date.setDate(monday.getDate() + i);

        weekDates.push({
            date: date,
            isoDate: toLocalISODate(date),
            dayName: weekdays[i]!,
            localizedDay: localizedWeekdays[i]!,
            formattedDate: formatDisplayDate(date, locale),
            isToday: date.toDateString() === today.toDateString(),
            isPast: date < today,
        });
    }

    return weekDates;
};

export const getLocalizedMonthLabel = (year: number, month: number, locale: Locale = 'en') => {
    return new Date(year, month, 1).toLocaleDateString(toLocaleString(locale), { year: 'numeric', month: 'long' });
};

export const getShortWeekdayLabels = (locale: Locale = 'en') => {
    return locale === 'jp'
        ? ['月', '火', '水', '木', '金', '土', '日']
        : ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
};

// Monday-first month grid; null cells pad the first and last weeks
export const getMonthGrid = (year: number, month: number): (string | null)[] => {
    const first = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (string | null)[] = Array(mondayIndex(first)).fill(null);

    for (let d = 1; d <= daysInMonth; d++) {
        cells.push(toLocalISODate(new Date(year, month, d)));
    }
    while (cells.length % 7 !== 0) cells.push(null);

    return cells;
};

export const year = new Date().getFullYear();
