import "@/assets/css/main.css";
import Alpine from "alpinejs";

import { saveDayEntry, deleteDayEntry, getInitializedEntries, getEntry, saveEntry, deleteEntry, confirmDelete, getEntryDatesInRange } from "@/app/api.ts";
import {
    day, date, getWeekDates, getLocalizedDay, getLocalizedDate, year, isValidWeekday,
    getDayInfo, getMonthGrid, getLocalizedMonthLabel, getShortWeekdayLabels, isValidISODate, toLocalISODate,
} from "@/utils/date.ts";
import { getQueryParam, setQueryParam, removeQueryParam } from "@/utils/query.ts";
import { getCurrentLanguage, setLanguage } from "@/utils/language.ts";
import type { Locale } from '@/utils/date.ts';
import type { Date as DayInfo, Weekday } from '@/types/Date.ts';

type OpenedNote = ReturnType<typeof getDayInfo> & { text: string };

declare global {
    interface Window {
        Alpine: typeof Alpine;
    }
}

window.Alpine = Alpine;

const content = {
    en: {
        title: 'Power Planner 95 | Retro Weekly Planner',
        logoText: 'POWER PLANNER 95',
        subtitle: 'Digital Organization System',
        label: `🗓️ Power Planner v${__APP_VERSION__}`,
        description: 'A Windows 95-style weekly planner. Open a window for each day, write your notes and find them again on the calendar. Saved in your browser.',
        today: 'Today:',
        deleteBtn: 'Delete',
        saveBtn: 'Save',
        fileMenu: 'File',
        openDate: 'Open date…',
        optionsMenu: 'Options',
        closeWindow: 'Close window',
        previousMonth: 'Previous month',
        nextMonth: 'Next month',
        savedMsg: 'Saved',
        deletedMsg: 'Deleted',
    },
    jp: {
        title: 'パワープランナー95 | レトロな週間プランナー',
        logoText: 'パワープランナー95',
        subtitle: 'デジタル組織システム',
        label: `🗓️ パワープランナー v${__APP_VERSION__}`,
        description: 'あなたの週を計画するためのシンプルなアプリ',
        today: '今日:',
        deleteBtn: '削除',
        saveBtn: '保存',
        fileMenu: 'ファイル',
        openDate: '日付を開く…',
        optionsMenu: 'オプション',
        closeWindow: 'ウィンドウを閉じる',
        previousMonth: '前の月',
        nextMonth: '次の月',
        savedMsg: '保存しました',
        deletedMsg: '削除しました',
    }
} as const;

const languageOptions: { code: Locale; label: string }[] = [
    { code: 'en', label: '🇺🇸 English' },
    { code: 'jp', label: '🇯🇵 日本語' },
];

const initializeContentForLanguage = (lang: 'en' | 'jp') => {
    const selectedContent = content[lang];
    return {
        currentLanguage: lang,
        htmlLangCode: lang === 'en' ? 'en-US' : 'ja-JP',
        title: selectedContent.title,
        logoText: selectedContent.logoText,
        subtitle: selectedContent.subtitle,
        label: selectedContent.label,
        description: selectedContent.description,
        today: selectedContent.today,
        deleteBtn: selectedContent.deleteBtn,
        saveBtn: selectedContent.saveBtn,
        fileMenu: selectedContent.fileMenu,
        openDate: selectedContent.openDate,
        optionsMenu: selectedContent.optionsMenu,
        closeWindow: selectedContent.closeWindow,
        previousMonth: selectedContent.previousMonth,
        nextMonth: selectedContent.nextMonth,
        savedMsg: selectedContent.savedMsg,
        deletedMsg: selectedContent.deletedMsg,
        day: getLocalizedDay(lang),
        date: getLocalizedDate(lang),
        weekdays: getWeekDates(lang)
    };
};

const currentLang = getCurrentLanguage();
const initialContent = initializeContentForLanguage(currentLang);
const userEntries = await getInitializedEntries() || {};
const now = new Date();
let statusTimer: number | undefined;

const store = Alpine.reactive({
    ...initialContent,
    currentLanguage: getCurrentLanguage(),
    year,
    userEntries,
    isDayPanelOpen: {
        sunday: false,
        monday: false,
        tuesday: false,
        wednesday: false,
        thursday: false,
        friday: false,
        saturday: false
    },
    isFileMenuOpen: false,
    isLanguageMenuOpen: false,
    languageOptions,
    calendarMonth: { year: now.getFullYear(), month: now.getMonth() },
    calendarNoteDates: [] as string[],
    openedNotes: [] as OpenedNote[],
    todayIso: toLocalISODate(now),
    status: { isoDate: '', text: '' },
    deleteDayEntry,
    async saveDayEntry(day: DayInfo, text: string) {
        await saveDayEntry(day, text);
        this.showStatus(day.isoDate, this.savedMsg);
    },
    showStatus(isoDate: string, text: string) {
        clearTimeout(statusTimer);
        this.status = { isoDate, text };
        statusTimer = window.setTimeout(() => { this.status = { isoDate: '', text: '' }; }, 3000);
    },
    statusFor(isoDate: string): string {
        return this.status.isoDate === isoDate ? this.status.text : '';
    },
    calendarDayLabel(isoDate: string): string {
        const { localizedDay, formattedDate } = getDayInfo(isoDate, this.currentLanguage);
        return `${Number(isoDate.slice(8))}, ${localizedDay} ${formattedDate}`;
    },
    get calendarLabel(): string {
        return getLocalizedMonthLabel(this.calendarMonth.year, this.calendarMonth.month, this.currentLanguage);
    },
    get calendarWeekdays(): string[] {
        return getShortWeekdayLabels(this.currentLanguage);
    },
    get calendarCells(): (string | null)[] {
        return getMonthGrid(this.calendarMonth.year, this.calendarMonth.month);
    },
    async refreshCalendarNoteDates() {
        const cells = this.calendarCells.filter((c): c is string => c !== null);
        this.calendarNoteDates = await getEntryDatesInRange(cells[0]!, cells[cells.length - 1]!);
    },
    toggleFileMenu() {
        this.isFileMenuOpen = !this.isFileMenuOpen;
        if (this.isFileMenuOpen) this.refreshCalendarNoteDates();
    },
    closeFileMenu() {
        this.isFileMenuOpen = false;
    },
    toggleLanguageMenu() {
        this.isLanguageMenuOpen = !this.isLanguageMenuOpen;
    },
    closeLanguageMenu() {
        this.isLanguageMenuOpen = false;
    },
    shiftMonth(delta: number) {
        const d = new Date(this.calendarMonth.year, this.calendarMonth.month + delta, 1);
        this.calendarMonth = { year: d.getFullYear(), month: d.getMonth() };
        this.refreshCalendarNoteDates();
    },
    async openDateNote(isoDate: string) {
        this.closeFileMenu();

        const weekDay = this.weekdays.find(d => d.isoDate === isoDate);
        if (weekDay) {
            const dayName = weekDay.dayName as Weekday;
            if (!this.isDayPanelOpen[dayName]) this.toggleDayPanel(dayName);
            return;
        }

        const existingIndex = this.openedNotes.findIndex(n => n.isoDate === isoDate);
        if (existingIndex >= 0) {
            const [note] = this.openedNotes.splice(existingIndex, 1);
            this.openedNotes.unshift(note!);
        } else {
            const entry = await getEntry(isoDate);
            this.openedNotes.unshift({ ...getDayInfo(isoDate, this.currentLanguage), text: entry?.text || '' });
        }
        this.updateQueryFromNotes();
    },
    closeDateNote(isoDate: string) {
        this.openedNotes = this.openedNotes.filter(n => n.isoDate !== isoDate);
        this.updateQueryFromNotes();
    },
    async saveDateNote(note: OpenedNote) {
        await saveEntry(note.isoDate, note.text);
        this.showStatus(note.isoDate, this.savedMsg);
    },
    async deleteDateNote(note: OpenedNote) {
        if (!confirmDelete(note.isoDate)) return;
        await deleteEntry(note.isoDate);
        note.text = '';
        this.showStatus(note.isoDate, this.deletedMsg);
    },
    updateQueryFromNotes() {
        if (this.openedNotes.length > 0) {
            setQueryParam('date', this.openedNotes.map(n => n.isoDate).join(','));
        } else {
            removeQueryParam('date');
        }
    },
    async initializeNotesFromQuery() {
        const dateQuery = getQueryParam('date');
        if (!dateQuery) return;

        const dates = dateQuery.split(',').map(d => d.trim()).filter(isValidISODate);
        for (const isoDate of [...dates].reverse()) {
            await this.openDateNote(isoDate);
        }
        if (dates.length === 0) removeQueryParam('date');
    },
    toggleDayPanel(dayName: Weekday) {
        this.isDayPanelOpen[dayName] = !this.isDayPanelOpen[dayName];
        this.updateQueryFromPanels();
    },
    updateQueryFromPanels() {
        const openPanels = Object.entries(this.isDayPanelOpen)
            .filter(([_, isOpen]) => isOpen)
            .map(([dayName, _]) => dayName);

        if (openPanels.length > 0) {
            setQueryParam('day', openPanels.join('-'));
        } else {
            removeQueryParam('day');
        }
    },
    initializePanelsFromQuery() {
        const dayQuery = getQueryParam('day');

        if (dayQuery) {
            const dayNames = dayQuery.split('-').map(d => d.trim());

            dayNames.forEach(dayName => {
                if (!isValidWeekday(dayName)) return;
                this.isDayPanelOpen[dayName] = true;
            });

            const hasValidDays = dayNames.some(dayName => isValidWeekday(dayName));

            if (!hasValidDays) {
                this.isDayPanelOpen[day as keyof typeof this.isDayPanelOpen] = true;
                setQueryParam('day', day);
            }
        } else {
            this.isDayPanelOpen[day as keyof typeof this.isDayPanelOpen] = true;
            setQueryParam('day', day);
        }
    },
    selectLanguage(newLang: Locale) {
        this.closeLanguageMenu();
        if (newLang === this.currentLanguage) return;

        this.currentLanguage = newLang;
        this.htmlLangCode = newLang === 'en' ? 'en-US' : 'ja-JP';

        const newContent = content[newLang];
        this.title = newContent.title;
        this.logoText = newContent.logoText;
        this.subtitle = newContent.subtitle;
        this.label = newContent.label;
        this.description = newContent.description;
        this.today = newContent.today;
        this.deleteBtn = newContent.deleteBtn;
        this.saveBtn = newContent.saveBtn;
        this.fileMenu = newContent.fileMenu;
        this.openDate = newContent.openDate;
        this.optionsMenu = newContent.optionsMenu;
        this.closeWindow = newContent.closeWindow;
        this.previousMonth = newContent.previousMonth;
        this.nextMonth = newContent.nextMonth;
        this.savedMsg = newContent.savedMsg;
        this.deletedMsg = newContent.deletedMsg;

        this.day = getLocalizedDay(newLang);
        this.date = getLocalizedDate(newLang);
        this.weekdays = getWeekDates(newLang);
        this.openedNotes.forEach(note => Object.assign(note, getDayInfo(note.isoDate, newLang)));

        setLanguage(newLang);
    }
});


const init = () => {
    Alpine.store("data", store);
    Alpine.start();
    store.initializePanelsFromQuery();
    store.initializeNotesFromQuery();
}

init();
