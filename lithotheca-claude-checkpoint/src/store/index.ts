import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Rarity } from '@/data/types';
import { SPECIMEN_BY_ID } from '@/data';
import { CRAFT_COST, DUST_ON_DUPLICATE, DUST_PER_TICKET, openPack, type PackDef, type Pull } from '@/lib/gacha';

export type Lang = 'zh' | 'en';
export type Theme = 'dark' | 'light';

/* ---------- Settings ---------- */
interface SettingsState {
  theme: Theme;
  lang: Lang;
  studyMode: boolean;
  setTheme: (t: Theme) => void;
  setLang: (l: Lang) => void;
  toggleStudy: () => void;
}
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'dark',
      lang: 'zh',
      studyMode: false,
      setTheme: (theme) => set({ theme }),
      setLang: (lang) => set({ lang }),
      toggleStudy: () => set((s) => ({ studyMode: !s.studyMode })),
    }),
    { name: 'lithotheca.settings', version: 1 },
  ),
);

/* ---------- Collection & progression ---------- */
export interface PullResult extends Pull { isNew: boolean; dust: number }
export interface ErrorItem { box: number; due: number; misses: number; last: number }

const today = () => new Date().toISOString().slice(0, 10);
const DAY = 864e5;
const LEITNER = [0, 1, 2, 4, 7, 14];

interface GameState {
  owned: Record<string, number>;
  acquiredAt: Record<string, number>;
  tickets: number;
  dust: number;
  pity: number;
  totalPulls: number;
  lastDaily: string | null;
  recent: string[];
  visitedProvinces: string[];
  viewed: string[];
  birth: { date: string; id: string } | null;
  crafted: number;
  recycled: number;
  shared: number;
  errors: Record<string, ErrorItem>;
  quiz: { answered: number; correct: number; streak: number; best: number };

  open: (pack: PackDef, count: 1 | 10) => PullResult[] | null;
  claimDaily: () => boolean;
  exchange: () => boolean;
  craft: (id: string) => boolean;
  recycleDuplicates: () => number;
  visitProvince: (id: string) => void;
  markViewed: (id: string) => void;
  setBirth: (date: string, id: string) => void;
  recordShare: () => void;
  answer: (id: string, correct: boolean, points: number) => void;
  reset: () => void;
}

const initial = {
  owned: {} as Record<string, number>,
  acquiredAt: {} as Record<string, number>,
  tickets: 12,
  dust: 0,
  pity: 0,
  totalPulls: 0,
  lastDaily: null as string | null,
  recent: [] as string[],
  visitedProvinces: [] as string[],
  viewed: [] as string[],
  birth: null as { date: string; id: string } | null,
  crafted: 0,
  recycled: 0,
  shared: 0,
  errors: {} as Record<string, ErrorItem>,
  quiz: { answered: 0, correct: 0, streak: 0, best: 0 },
};

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      ...initial,
      open: (pack, count) => {
        const cost = pack.cost * count;
        const s = get();
        if (s.tickets < cost) return null;
        const { pulls, pity } = openPack(pack, count, s.pity, Math.random, { birthId: s.birth?.id });
        const owned = { ...s.owned };
        const acquiredAt = { ...s.acquiredAt };
        let dust = s.dust;
        const now = Date.now();
        const results: PullResult[] = pulls.map((p) => {
          const isNew = !owned[p.id];
          owned[p.id] = (owned[p.id] || 0) + 1;
          if (isNew) acquiredAt[p.id] = now;
          const d = isNew ? 0 : DUST_ON_DUPLICATE[p.rarity];
          dust += d;
          return { ...p, isNew, dust: d };
        });
        set({
          owned, acquiredAt, dust, pity,
          tickets: s.tickets - cost,
          totalPulls: s.totalPulls + count,
          recent: [...pulls.map((p) => p.id), ...s.recent.filter((id) => !pulls.some((p) => p.id === id))].slice(0, 24),
        });
        return results;
      },
      claimDaily: () => {
        if (get().lastDaily === today()) return false;
        set((s) => ({ lastDaily: today(), tickets: s.tickets + 5 }));
        return true;
      },
      exchange: () => {
        if (get().dust < DUST_PER_TICKET) return false;
        set((s) => ({ dust: s.dust - DUST_PER_TICKET, tickets: s.tickets + 1 }));
        return true;
      },
      craft: (id) => {
        const sp = SPECIMEN_BY_ID.get(id);
        if (!sp) return false;
        const cost = CRAFT_COST[sp.rarity];
        const s = get();
        if (s.dust < cost || s.owned[id]) return false;
        set({ dust: s.dust - cost, owned: { ...s.owned, [id]: 1 }, acquiredAt: { ...s.acquiredAt, [id]: Date.now() }, crafted: s.crafted + 1, recent: [id, ...s.recent].slice(0, 24) });
        return true;
      },
      recycleDuplicates: () => {
        const s = get();
        let gained = 0;
        const owned = { ...s.owned };
        for (const [id, n] of Object.entries(owned)) {
          if (n > 1) {
            const r = SPECIMEN_BY_ID.get(id)?.rarity as Rarity;
            gained += (n - 1) * Math.round(DUST_ON_DUPLICATE[r] * 0.5);
            owned[id] = 1;
          }
        }
        if (gained) set({ owned, dust: s.dust + gained, recycled: s.recycled + 1 });
        return gained;
      },
      visitProvince: (id) => set((s) => (s.visitedProvinces.includes(id) ? s : { visitedProvinces: [...s.visitedProvinces, id] })),
      markViewed: (id) => set((s) => (s.viewed.includes(id) ? s : { viewed: [...s.viewed, id] })),
      setBirth: (date, id) => set({ birth: { date, id } }),
      recordShare: () => set((s) => ({ shared: s.shared + 1 })),
      answer: (id, correct, points) =>
        set((s) => {
          const errors = { ...s.errors };
          const cur = errors[id];
          const now = Date.now();
          if (!correct) errors[id] = { box: 1, due: now, misses: (cur?.misses || 0) + 1, last: now };
          else if (cur) {
            const box = cur.box + 1;
            if (box > 5) delete errors[id];
            else errors[id] = { ...cur, box, due: now + LEITNER[box] * DAY, last: now };
          }
          const streak = correct ? s.quiz.streak + 1 : 0;
          const bonusTicket = correct && streak > 0 && streak % 5 === 0 ? 1 : 0;
          return {
            errors,
            dust: s.dust + (correct ? points * 5 : 0),
            tickets: s.tickets + bonusTicket,
            quiz: { answered: s.quiz.answered + 1, correct: s.quiz.correct + (correct ? 1 : 0), streak, best: Math.max(s.quiz.best, streak) },
          };
        }),
      reset: () => set({ ...initial }),
    }),
    { name: 'lithotheca.game', version: 1 },
  ),
);

export const dueErrors = (errors: Record<string, ErrorItem>) => Object.entries(errors).filter(([, e]) => e.due <= Date.now()).map(([id]) => id);

/* ---------- Ephemeral UI ---------- */
interface UIState {
  loupe: { id: string; view: 'hand' | 'micro' } | null;
  searchOpen: boolean;
  toast: { id: number; text: string } | null;
  openLoupe: (id: string, view?: 'hand' | 'micro') => void;
  closeLoupe: () => void;
  setSearch: (v: boolean) => void;
  notify: (text: string) => void;
}
export const useUI = create<UIState>()((set) => ({
  loupe: null,
  searchOpen: false,
  toast: null,
  openLoupe: (id, view = 'hand') => set({ loupe: { id, view } }),
  closeLoupe: () => set({ loupe: null }),
  setSearch: (searchOpen) => set({ searchOpen }),
  notify: (text) => set({ toast: { id: Date.now(), text } }),
}));

/** Is a world specimen visible in full (owned, or study mode)? Study volumes are always open. */
export function useUnlocked() {
  const owned = useGame((s) => s.owned);
  const study = useSettings((s) => s.studyMode);
  return (id: string) => !id.startsWith('ug_') ? study || !!owned[id] : true;
}
