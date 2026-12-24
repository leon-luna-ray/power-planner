import { db } from '@/app/db.ts';
import { v4 as uuidv4 } from 'uuid';
import { getDayInfo, getWeekDates } from '@/utils/date.ts';
import { getCurrentLanguage } from '@/utils/language.ts';
import type { DayEntry, User } from '@/types/schemas.ts';
import type { Date } from '@/types/Date.ts';

export const initializeDatabase = async (): Promise<void> => {
    try {
        await db.open();
    } catch (error) {
        console.error('Failed to initialize database:', error);
        throw error;
    }
};

export const getCurrentUser = async (): Promise<User> => {
    await initializeDatabase();
    // TODO refactor fetch user
    let user = await db.users.orderBy('created_at').first();
    if (!user) {
        user = await createLocalUser();
    }
    return user;
};

export const createLocalUser = async (): Promise<User> => {
    const timestamp = new Date().toISOString();
    const userId = uuidv4();

    const newUser = await db.users.add({
        user_id: userId,
        is_registered: false,
        created_at: timestamp,
        updated_at: timestamp
    });

    await db.userSettings.add({
        user_local_id: newUser,
        dark_mode: false,
        language: 'en',
        is_day_panel_open: {
            sunday: false,
            monday: false,
            tuesday: false,
            wednesday: false,
            thursday: false,
            friday: false,
            saturday: false
        },
        created_at: timestamp,
        updated_at: timestamp
    });

    return await db.users.get(newUser) as User;
};

const findEntry = async (userId: number, isoDate: string) => {
    return db.entries.where('[user_local_id+date]').equals([userId, isoDate]).first();
};

export const getEntry = async (isoDate: string): Promise<DayEntry | undefined> => {
    const user = await getCurrentUser();
    return findEntry(user.id!, isoDate);
};

export const saveEntry = async (isoDate: string, text: string): Promise<void> => {
    const textString = String(text ?? '');
    const user = await getCurrentUser();
    const timestamp = new Date().toISOString();
    const existing = await findEntry(user.id!, isoDate);

    if (existing) {
        await db.entries.update(existing.id!, { text: textString, updated_at: timestamp });
        return;
    }

    await db.entries.add({
        user_local_id: user.id!,
        date: isoDate,
        day: getDayInfo(isoDate).dayName,
        text: textString,
        created_at: timestamp,
        updated_at: timestamp
    });
};

export const deleteEntry = async (isoDate: string): Promise<void> => {
    const user = await getCurrentUser();
    await db.entries.where('[user_local_id+date]').equals([user.id!, isoDate]).delete();
};

export const getEntryDatesInRange = async (startIso: string, endIso: string): Promise<string[]> => {
    const user = await getCurrentUser();
    const entries = await db.entries
        .where('[user_local_id+date]')
        .between([user.id!, startIso], [user.id!, endIso], true, true)
        .toArray();
    return entries.filter((e: DayEntry) => e.text.trim() !== '').map((e: DayEntry) => e.date);
};

export const confirmDelete = (isoDate: string): boolean => {
    const language = getCurrentLanguage();
    const { localizedDay, formattedDate } = getDayInfo(isoDate, language);

    const msg = language === 'jp'
        ? `${formattedDate}（${localizedDay}）のエントリを削除してもよろしいですか？この操作は元に戻せません。`
        : `Are you sure you want to delete the entry for ${localizedDay}, ${formattedDate}? This action cannot be undone.`;

    return confirm(msg);
};

export const saveDayEntry = async (day: Date, text: string): Promise<void> => {
    await saveEntry(day.isoDate, text);
};

export const deleteDayEntry = async (day: Date, { skipReload = false } = {}): Promise<boolean> => {
    if (!confirmDelete(day.isoDate)) return false;

    await deleteEntry(day.isoDate);

    // TODO improve this to just update the relevant part of the UI
    if (!skipReload) window.location.reload();
    return true;
};

export const getInitializedEntries = async (): Promise<Record<string, { text: string }>> => {
    const week = getWeekDates();
    const user = await getCurrentUser();

    const entries = await db.entries
        .where('[user_local_id+date]')
        .between([user.id!, week[0]!.isoDate], [user.id!, week[6]!.isoDate], true, true)
        .toArray();

    const initialized: Record<string, { text: string }> = {};
    week.forEach(day => {
        const entry = entries.find((e: DayEntry) => e.date === day.isoDate);
        initialized[day.dayName] = { text: entry?.text || '' };
    });

    return initialized;
};
