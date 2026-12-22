import {
  CameraMode,
  DAILY_TASKS_POOL,
  GARAGE_ITEMS,
  GarageCategory,
  Lang,
  QualitySetting,
  RaceId,
  StandId,
  TimeOfDay,
  WeatherMode,
} from '../data/catalog';

export interface DailyTaskProgress {
  taskId: string;
  progress: number;
  completed: boolean;
}

export interface RaceRecord {
  bestTime: number | null;
  stars: number;
  dailyClaimedDate: string | null;
}

export interface PlayerState {
  lang: Lang;
  soundOn: boolean;
  camera: CameraMode;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  quality: QualitySetting;
  showFps: boolean;
  stand: StandId;
  driverName: string;
  plateNumber: string | null;
  customBoardName: string;
  pocket: number;
  bestLoss: number;
  totalRuns: number;
  totalCases: number;
  owned: string[];
  equipped: Record<GarageCategory, string>;
  dailyDate: string;
  dailyTasks: DailyTaskProgress[];
  raceRecords: Record<RaceId, RaceRecord>;
  subscribedEmail: string | null;
  radioTrackId: string;
  radioPlaying: boolean;
}

const STORAGE_KEY = 'baper_rasta_state_v1';

function getDhakaDateKey(): string {
  const now = new Date();
  const dhakaMs = now.getTime() + 6 * 60 * 60 * 1000;
  const d = new Date(dhakaMs);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

function pickDailyTasks(dateKey: string): DailyTaskProgress[] {
  // Deterministic 1 easy, 1 medium, 1 hard per day
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) hash = (hash * 31 + dateKey.charCodeAt(i)) | 0;
  const easy = DAILY_TASKS_POOL.filter((t) => t.tier === 'easy');
  const med = DAILY_TASKS_POOL.filter((t) => t.tier === 'medium');
  const hard = DAILY_TASKS_POOL.filter((t) => t.tier === 'hard');
  const picks = [
    easy[Math.abs(hash) % easy.length],
    med[Math.abs(hash >> 2) % med.length],
    hard[Math.abs(hash >> 4) % hard.length],
  ];
  return picks.map((t) => ({ taskId: t.id, progress: 0, completed: false }));
}

function defaultState(): PlayerState {
  const today = getDhakaDateKey();
  return {
    lang: 'bn',
    soundOn: true,
    camera: 'mid',
    timeOfDay: 'auto',
    weather: 'auto',
    quality: 'auto',
    showFps: false,
    stand: 'random',
    driverName: '',
    plateNumber: null,
    customBoardName: 'আপনার নাম',
    pocket: 650, // starter pocket money so players can test buying a Garage item quickly!
    bestLoss: 0,
    totalRuns: 0,
    totalCases: 0,
    owned: ['superhit', 'red_flowers', 'four_colours', 'none', 'batt_4'],
    equipped: {
      board: 'superhit',
      hood: 'red_flowers',
      lights: 'four_colours',
      sticker: 'none',
      parts: 'batt_4',
    },
    dailyDate: today,
    dailyTasks: pickDailyTasks(today),
    raceRecords: {
      don_vs_mama: { bestTime: null, stars: 0, dailyClaimedDate: null },
      future_park: { bestTime: null, stars: 0, dailyClaimedDate: null },
      tesla_vs_plane: { bestTime: null, stars: 0, dailyClaimedDate: null },
    },
    subscribedEmail: null,
    radioTrackId: 'aaj_shonibar',
    radioPlaying: false,
  };
}

type Listener = (state: PlayerState) => void;

class Store {
  private state: PlayerState;
  private listeners = new Set<Listener>();

  constructor() {
    this.state = this.load();
    this.ensureDailyFresh();
  }

  private load(): PlayerState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw) as Partial<PlayerState>;
      const def = defaultState();
      const merged: PlayerState = {
        ...def,
        ...parsed,
        equipped: { ...def.equipped, ...(parsed.equipped ?? {}) },
        raceRecords: { ...def.raceRecords, ...(parsed.raceRecords ?? {}) },
      };
      // Check URL ?lang=en override
      const params = new URLSearchParams(window.location.search);
      if (params.get('lang') === 'en') merged.lang = 'en';
      if (params.get('lang') === 'bn') merged.lang = 'bn';
      return merged;
    } catch {
      return defaultState();
    }
  }

  private ensureDailyFresh() {
    const today = getDhakaDateKey();
    if (this.state.dailyDate !== today || this.state.dailyTasks.length !== 3) {
      this.state.dailyDate = today;
      this.state.dailyTasks = pickDailyTasks(today);
      this.save();
    }
  }

  get(): PlayerState {
    this.ensureDailyFresh();
    return this.state;
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    this.save();
    for (const fn of this.listeners) fn(this.state);
  }

  private save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore storage quota errors
    }
  }

  update(patch: Partial<PlayerState>) {
    this.state = { ...this.state, ...patch };
    this.emit();
  }

  addPocket(amount: number) {
    if (amount <= 0) return;
    this.state = { ...this.state, pocket: this.state.pocket + Math.round(amount) };
    this.emit();
  }

  recordRunEnd(loss: number, casesCount: number): boolean {
    const isNewRecord = loss > this.state.bestLoss && loss > 0;
    this.state = {
      ...this.state,
      totalRuns: this.state.totalRuns + 1,
      totalCases: this.state.totalCases + casesCount,
      bestLoss: Math.max(this.state.bestLoss, Math.round(loss)),
    };
    this.emit();
    return isNewRecord;
  }

  recordRaceFinish(raceId: RaceId, timeSec: number, stars: number, reward: number): { earnedDaily: boolean } {
    const today = getDhakaDateKey();
    const prev = this.state.raceRecords[raceId];
    const earnedDaily = prev.dailyClaimedDate !== today && stars > 0;
    const nextRec: RaceRecord = {
      bestTime: prev.bestTime === null ? timeSec : Math.min(prev.bestTime, timeSec),
      stars: Math.max(prev.stars, stars),
      dailyClaimedDate: earnedDaily ? today : prev.dailyClaimedDate,
    };
    this.state = {
      ...this.state,
      pocket: this.state.pocket + (earnedDaily ? reward : 0),
      raceRecords: { ...this.state.raceRecords, [raceId]: nextRec },
    };
    this.emit();
    return { earnedDaily };
  }

  buyOrEquip(itemId: string): { ok: boolean; bought: boolean; reason?: string } {
    const item = GARAGE_ITEMS.find((i) => i.id === itemId);
    if (!item) return { ok: false, bought: false, reason: 'missing' };

    const owned = this.state.owned.includes(itemId);
    if (owned) {
      this.state = {
        ...this.state,
        equipped: { ...this.state.equipped, [item.category]: itemId },
      };
      this.emit();
      return { ok: true, bought: false };
    }

    if (this.state.pocket < item.price) {
      return { ok: false, bought: false, reason: 'funds' };
    }

    this.state = {
      ...this.state,
      pocket: this.state.pocket - item.price,
      owned: [...this.state.owned, itemId],
      equipped: { ...this.state.equipped, [item.category]: itemId },
    };
    this.emit();
    return { ok: true, bought: true };
  }

  addTaskProgress(metric: string, delta: number): string[] {
    this.ensureDailyFresh();
    let changed = false;
    const newlyCompleted: string[] = [];
    const nextTasks = this.state.dailyTasks.map((tp) => {
      if (tp.completed) return tp;
      const def = DAILY_TASKS_POOL.find((d) => d.id === tp.taskId);
      if (!def || def.metric !== metric) return tp;
      const nextProg = Math.min(def.target, tp.progress + delta);
      if (nextProg === tp.progress) return tp;
      changed = true;
      const done = nextProg >= def.target;
      if (done) newlyCompleted.push(def.id);
      return { ...tp, progress: nextProg, completed: done };
    });

    if (changed) {
      let bonus = 0;
      for (const id of newlyCompleted) {
        const def = DAILY_TASKS_POOL.find((d) => d.id === id);
        if (def) bonus += def.reward;
      }
      this.state = {
        ...this.state,
        pocket: this.state.pocket + bonus,
        dailyTasks: nextTasks,
      };
      this.emit();
    }
    return newlyCompleted;
  }

  registerDriver(name: string) {
    const clean = name.trim().slice(0, 22);
    if (!clean) return;
    let hash = 1337;
    for (let i = 0; i < clean.length; i++) hash = (hash * 37 + clean.charCodeAt(i)) % 9000;
    const two = String(11 + (hash % 88));
    const four = String(1000 + (hash % 8999));
    this.state = {
      ...this.state,
      driverName: clean,
      customBoardName: clean,
      plateNumber: `${two}-${four}`,
    };
    this.emit();
  }

  getEquippedStats() {
    const part = GARAGE_ITEMS.find((i) => i.id === this.state.equipped.parts);
    return part?.stats ?? { chargePct: 100, speedPct: 100, pickupPct: 100 };
  }
}

export const store = new Store();

export function getTimeUntilDhakaMidnight(lang: Lang): string {
  const now = new Date();
  const dhakaNow = new Date(now.getTime() + 6 * 60 * 60 * 1000);
  const secsPassed =
    dhakaNow.getUTCHours() * 3600 + dhakaNow.getUTCMinutes() * 60 + dhakaNow.getUTCSeconds();
  const rem = Math.max(60, 86400 - secsPassed);
  const h = Math.floor(rem / 3600);
  const m = Math.floor((rem % 3600) / 60);
  if (lang === 'bn') {
    const bn = (n: number) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
    return `রাত ১২টায় নতুন কাজ, বাকি ${bn(h)} ঘ ${bn(m)} মি`;
  }
  return `New tasks at midnight, in ${h} h ${m} min`;
}
