export interface Date {
    date: string | globalThis.Date;
    isoDate: string;
    dayName: string;
    formattedDate: string;
    isToday: boolean;
}

export type Weekday = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
