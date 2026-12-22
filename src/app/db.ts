import Dexie, { type EntityTable, type Transaction } from 'dexie';
import type { DayEntry, User, UserSettings } from '@/types/schemas.ts';
import { addDays, parseISODate, weekdays } from '@/utils/date.ts';

export const DB_NAME = 'PowerPlannerDb';

const db = new Dexie(DB_NAME) as Dexie & {
    users: EntityTable<User>;
    userSettings: EntityTable<UserSettings>;
    entries: EntityTable<DayEntry>;
};

// v1 computed week_start_date with toISOString, so UTC+ zones stored the Sunday before the real Monday
export const legacyEntryDate = (weekStartDate: string, day: string): string => {
    const monday = parseISODate(weekStartDate).getDay() === 0 ? addDays(weekStartDate, 1) : weekStartDate;
    return addDays(monday, Math.max(weekdays.indexOf(day), 0));
};

db.version(1).stores({
    users: '++id, user_id, email, is_registered, created_at',
    userSettings: '++id, user_local_id, created_at',
    entries: '++id, user_local_id, day, text, created_at, updated_at'
});

db.version(2).stores({
    entries: '++id, user_local_id, date, [user_local_id+date], created_at, updated_at'
}).upgrade((tx: Transaction) => {
    return tx.table('entries').toCollection().modify((entry: DayEntry) => {
        if (!entry.date && entry.week_start_date) {
            entry.date = legacyEntryDate(entry.week_start_date, entry.day);
        }
    });
});

export { db };
