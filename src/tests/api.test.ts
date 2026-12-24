import { describe, it, expect, beforeEach } from 'vitest';
import Dexie from 'dexie';
import {
  initializeDatabase,
  getCurrentUser,
  saveDayEntry,
  deleteDayEntry,
  getInitializedEntries,
  getEntry,
  saveEntry,
  deleteEntry,
  getEntryDatesInRange
} from '../app/api.js';
import { db, DB_NAME, legacyEntryDate } from '../app/db.js';
import { getWeekDates, getDayInfo, getMonthGrid, addDays } from '../utils/date.js';
import type { User } from '../types/schemas.js';
import type { Date } from '../types/Date.js';

const week = getWeekDates();
const thisWeek = (dayName: string): Date => {
  const d = week.find(w => w.dayName === dayName)!;
  return { date: d.isoDate, isoDate: d.isoDate, dayName, formattedDate: d.formattedDate, isToday: false };
};
const now = () => new globalThis.Date().toISOString();

describe('API', () => {
  let testUser: User;

  beforeEach(async () => {
    await db.delete();
    await db.open();
    testUser = await getCurrentUser();
  });

  it('initializes the database', async () => {
    await expect(initializeDatabase()).resolves.not.toThrow();
  });

  it('creates a local user once and reuses it', async () => {
    expect(testUser.user_id).toBe('mock-uuid-0');
    expect(testUser.is_registered).toBe(false);
    expect((await getCurrentUser()).id).toBe(testUser.id);
  });

  describe('date-keyed entries', () => {
    it('saves, reads, updates and deletes a past date', async () => {
      await saveEntry('2024-03-05', 'first');
      await saveEntry('2024-03-05', 'second');

      const entries = await db.entries.toArray();
      expect(entries).toHaveLength(1);
      expect(entries[0]).toMatchObject({ date: '2024-03-05', day: 'tuesday', text: 'second', user_local_id: testUser.id });
      expect((await getEntry('2024-03-05'))?.text).toBe('second');

      await deleteEntry('2024-03-05');
      expect(await getEntry('2024-03-05')).toBeUndefined();
    });

    it('lists dates with non-empty notes in a range', async () => {
      await saveEntry('2024-02-28', 'outside');
      await saveEntry('2024-03-01', 'a');
      await saveEntry('2024-03-15', '   ');
      await saveEntry('2024-03-31', 'b');

      expect(await getEntryDatesInRange('2024-03-01', '2024-03-31')).toEqual(['2024-03-01', '2024-03-31']);
    });
  });

  describe('current week wrappers', () => {
    it('saveDayEntry stores the real date', async () => {
      await saveDayEntry(thisWeek('monday'), 'Monday note');
      const entries = await db.entries.toArray();
      expect(entries[0]).toMatchObject({ date: week[0]!.isoDate, text: 'Monday note' });
    });

    it('getInitializedEntries only returns this week', async () => {
      await saveEntry(addDays(week[0]!.isoDate, -7), 'last week');
      await saveEntry(addDays(week[0]!.isoDate, 7), 'next week');
      await saveDayEntry(thisWeek('tuesday'), 'this week');

      const initialized = await getInitializedEntries();
      expect(initialized.monday?.text).toBe('');
      expect(initialized.tuesday?.text).toBe('this week');
      expect(Object.keys(initialized)).toHaveLength(7);
    });

    it('deleteDayEntry removes only that date', async () => {
      await saveEntry(addDays(week[0]!.isoDate, -7), 'last week monday');
      await saveDayEntry(thisWeek('monday'), 'this monday');

      expect(await deleteDayEntry(thisWeek('monday'), { skipReload: true })).toBe(true);

      const remaining = await db.entries.toArray();
      expect(remaining).toHaveLength(1);
      expect(remaining[0]!.text).toBe('last week monday');
    });
  });
});

describe('v1 → v2 migration', () => {
  it('maps legacy week_start_date + day to a date, fixing Sunday-stored Mondays', () => {
    expect(legacyEntryDate('2024-01-01', 'monday')).toBe('2024-01-01');
    expect(legacyEntryDate('2024-01-01', 'sunday')).toBe('2024-01-07');
    // UTC+ zones wrote the Sunday before
    expect(legacyEntryDate('2023-12-31', 'wednesday')).toBe('2024-01-03');
  });

  it('upgrades an existing v1 database', async () => {
    db.close();
    await Dexie.delete(DB_NAME);

    const v1 = new Dexie(DB_NAME);
    v1.version(1).stores({
      users: '++id, user_id, email, is_registered, created_at',
      userSettings: '++id, user_local_id, created_at',
      entries: '++id, user_local_id, day, text, created_at, updated_at'
    });
    await v1.table('entries').bulkAdd([
      { user_local_id: 1, day: 'friday', text: 'utc-', week_start_date: '2024-01-01', created_at: now(), updated_at: now() },
      { user_local_id: 1, day: 'monday', text: 'utc+', week_start_date: '2023-12-31', created_at: now(), updated_at: now() }
    ]);
    v1.close();

    await db.open();
    const entries = await db.entries.orderBy('id').toArray();
    expect(entries.map(e => e.date)).toEqual(['2024-01-05', '2024-01-01']);
    expect((await db.entries.where('[user_local_id+date]').equals([1, '2024-01-01']).first())?.text).toBe('utc+');
  });
});

describe('date utils', () => {
  it('getDayInfo describes any date', () => {
    expect(getDayInfo('2024-03-05')).toEqual({
      isoDate: '2024-03-05', dayName: 'tuesday', localizedDay: 'tuesday', formattedDate: '03-05-2024'
    });
    expect(getDayInfo('2024-03-05', 'jp').formattedDate).toBe('2024年03月05日');
  });

  it('getMonthGrid is Monday-first and padded to full weeks', () => {
    const grid = getMonthGrid(2024, 1); // Feb 2024 starts on a Thursday
    expect(grid.slice(0, 4)).toEqual([null, null, null, '2024-02-01']);
    expect(grid.length % 7).toBe(0);
    expect(grid.filter(Boolean)).toHaveLength(29);
  });
});
