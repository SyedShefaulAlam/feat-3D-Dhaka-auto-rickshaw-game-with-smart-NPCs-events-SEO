import {
  CameraMode,
  DAILY_TASKS_POOL,
  GARAGE_ITEMS,
  GarageCategory,
  Lang,
  MostWantedEntry,
  QualitySetting,
  RACES,
  RADIO_STATIONS,
  RADIO_TRACKS,
  SEED_MONTHLY_WANTED,
  SEED_WEEKLY_WANTED,
  STANDS,
  TimeOfDay,
  WeatherMode,
} from '../data/catalog';
import {
  formatBanglaDate,
  formatNumber,
  formatTaka,
  getSatireComparison,
  NEWSPAPER_QUOTES,
  TICKER_ITEMS,
  UI_STRINGS,
  UiKey,
} from '../data/i18n';
import { sound } from '../audio/sound';
import { BaperRastaEngine, GameOverPayload, HudSnapshot } from '../game/engine';
import { createGarageThumbnail } from '../game/textures';
import { getTimeUntilDhakaMidnight, store } from '../state/store';
import { createRacePosterDataUrl, exportNewspaperPng, renderDagiPoster } from './dagiPoster';

function el<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

export class UiController {
  private engine: BaperRastaEngine;
  private garageCat: GarageCategory = 'board';
  private garageSelectedId = 'superhit';
  private wantedTab: 'week' | 'month' | 'hall' = 'week';
  private radioStation: (typeof RADIO_STATIONS)[number]['id'] = 'cassette';
  private lastGameOver: GameOverPayload | null = null;
  private dialogueTimer: number | null = null;
  private breakingTimer: number | null = null;
  private areaBannerTimer: number | null = null;
  private thumbCache = new Map<string, string>();
  private racePosterCache = new Map<string, string>();
  private openModalId: string | null = null;
  private controlsVisible = true;

  constructor() {
    this.engine = new BaperRastaEngine(
      el<HTMLCanvasElement>('c'),
      el<HTMLCanvasElement>('minimap'),
      {
        onHudUpdate: (hud) => this.renderHud(hud),
        onFloatingScore: (text, color) => this.spawnFloater(text, color),
        onDialogue: (text) => this.showDialogue(text),
        onBreakingNews: (bn, en) => this.triggerBreakingNews(bn, en),
        onAreaBanner: (standId) => this.showAreaBanner(standId),
        onCutsceneBanner: (kind) => this.showCutsceneBanner(kind),
        onGameOver: (payload) => this.showGameOver(payload),
        onTaskCompleted: (taskId) => this.onTaskCompleted(taskId),
      }
    );

    this.bindUI();
    if (window.innerWidth <= 780) {
      (el('help') as HTMLDetailsElement).open = false;
    }
    store.subscribe(() => this.syncStateToUi());
    this.syncStateToUi();
    sound.setEnabled(store.get().soundOn);
    sound.setRadioTrack(store.get().radioTrackId);
  }

  private t(key: UiKey): string {
    return UI_STRINGS[store.get().lang][key];
  }

  private bindUI() {
    // Main Menu buttons
    el('playBtn').addEventListener('click', () => {
      sound.playClick();
      this.startGame();
    });
    el('placeBtn').addEventListener('click', () => {
      sound.playClick();
      this.renderStandPicker();
      this.openModal('placePick');
    });
    el('raceBtn').addEventListener('click', () => {
      sound.playClick();
      this.renderRaces();
      this.openModal('races');
    });
    el('garageBtn').addEventListener('click', () => {
      sound.playClick();
      this.openGarage();
    });
    el('tasksBtn').addEventListener('click', () => {
      sound.playClick();
      this.renderTasksModal();
      this.openModal('tasksModal');
    });
    el('settingsOpen').addEventListener('click', () => {
      sound.playClick();
      this.renderSettings();
      this.openModal('settings');
    });
    el('wantedOpen').addEventListener('click', () => {
      sound.playClick();
      this.renderWanted();
      this.openModal('wanted');
    });
    el('acctOpen').addEventListener('click', () => {
      sound.playClick();
      this.openAcctModal();
    });
    el('menuSubOpen').addEventListener('click', () => {
      sound.playClick();
      el('subFeedback').textContent = '';
      this.openModal('subModal');
    });
    el('btnLangToggle').addEventListener('click', () => {
      sound.playClick();
      const next: Lang = store.get().lang === 'bn' ? 'en' : 'bn';
      store.update({ lang: next });
    });

    // Social / Info buttons
    el('btnSocialFb').addEventListener('click', () => this.openInfo('social'));
    el('btnSocialIg').addEventListener('click', () => this.openInfo('social'));
    el('btnSocialYt').addEventListener('click', () => this.openInfo('social'));
    el('btnSocialTea').addEventListener('click', () => this.openInfo('tea'));
    el('btnGuide').addEventListener('click', () => this.openInfo('guide'));
    el('btnDisclaimer').addEventListener('click', () => this.openInfo('disclaimer'));
    el('btnCredits').addEventListener('click', () => this.openInfo('credits'));
    const openFeedback = () => {
      sound.playClick();
      el('feedbackStatus').textContent = '';
      el<HTMLTextAreaElement>('feedbackInput').value = '';
      this.openModal('feedbackModal');
    };
    el('btnFeedback').addEventListener('click', openFeedback);
    el('setFeedbackOpen').addEventListener('click', openFeedback);
    el('pauseFeedbackOpen').addEventListener('click', openFeedback);
    el('feedbackSubmitBtn').addEventListener('click', () => {
      const msg = el<HTMLTextAreaElement>('feedbackInput').value.trim();
      if (!msg) return;
      sound.playCash();
      el('feedbackStatus').textContent =
        store.get().lang === 'bn'
          ? '✓ ধন্যবাদ! আপনার মতামত সংরক্ষণ করা হয়েছে।'
          : '✓ Thanks! Your feedback has been saved.';
      el<HTMLTextAreaElement>('feedbackInput').value = '';
    });
    el('raceBoardOpen').addEventListener('click', () => {
      sound.playClick();
      this.renderWeeklyRaceBoard();
      this.openModal('raceBoardModal');
    });
    el('paperWantedLink').addEventListener('click', () => {
      sound.playClick();
      el('newspaper').classList.add('hidden');
      this.returnHome();
      this.renderWanted();
      this.openModal('wanted');
    });
    el('paperSubLink').addEventListener('click', () => {
      sound.playClick();
      el('subFeedback').textContent = '';
      this.openModal('subModal');
    });

    // Close modal buttons & backdrop click
    document.querySelectorAll<HTMLElement>('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        this.closeModal(btn.dataset.close!);
      });
    });
    document.querySelectorAll<HTMLElement>('.modal-backdrop').forEach((bd) => {
      bd.addEventListener('click', (e) => {
        if (e.target === bd && bd.id !== 'newspaper' && bd.id !== 'pause') {
          sound.playClick();
          this.closeModal(bd.id);
        }
      });
    });

    // HUD Quick Buttons
    el('hudPauseBtn').addEventListener('click', () => this.togglePause());
    el('hudMuteBtn').addEventListener('click', () => {
      const next = !store.get().soundOn;
      store.update({ soundOn: next });
      sound.setEnabled(next);
    });
    el('hudRadioBtn').addEventListener('click', () => {
      sound.playClick();
      this.renderRadioModal();
      this.openModal('radioModal');
    });

    // Pause Modal
    el('pauseResume').addEventListener('click', () => {
      sound.playClick();
      this.resumeFromPause();
    });
    el('pauseHome').addEventListener('click', () => {
      sound.playClick();
      this.returnHome();
    });
    el('pauseSoundToggle').addEventListener('click', () => {
      const next = !store.get().soundOn;
      store.update({ soundOn: next });
      sound.setEnabled(next);
    });
    el('pauseRadioOpen').addEventListener('click', () => {
      sound.playClick();
      this.renderRadioModal();
      this.openModal('radioModal');
    });
    el('pauseCamSeg').querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        store.update({ camera: btn.dataset.cam as CameraMode });
      });
    });

    // Settings Modal
    el('setSoundBtn').addEventListener('click', () => {
      const next = !store.get().soundOn;
      store.update({ soundOn: next });
      sound.setEnabled(next);
    });
    el('setCamSeg').querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        store.update({ camera: btn.dataset.cam as CameraMode });
      });
    });
    el('setTimeSeg').querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        const timeOfDay = btn.dataset.time as TimeOfDay;
        store.update({ timeOfDay });
        this.engine.applyEnvironment(timeOfDay, store.get().weather);
      });
    });
    el('setWeatherSeg').querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        const weather = btn.dataset.weather as WeatherMode;
        store.update({ weather });
        this.engine.applyEnvironment(store.get().timeOfDay, weather);
      });
    });
    el('setQualitySeg').querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        const quality = btn.dataset.quality as QualitySetting;
        store.update({ quality });
        this.engine.setQuality(quality);
      });
    });
    el('setFpsBtn').addEventListener('click', () => {
      sound.playClick();
      store.update({ showFps: !store.get().showFps });
    });
    el('setLangSeg').querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        store.update({ lang: btn.dataset.lang as Lang });
      });
    });

    // Garage
    el('garageBack').addEventListener('click', () => {
      sound.playClick();
      this.closeGarage();
    });
    el('garageMute').addEventListener('click', () => {
      const next = !store.get().soundOn;
      store.update({ soundOn: next });
      sound.setEnabled(next);
    });
    el('garageTabs').querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        this.garageCat = btn.dataset.cat as GarageCategory;
        this.garageSelectedId = store.get().equipped[this.garageCat];
        this.renderGarage();
      });
    });
    el<HTMLInputElement>('customBoardInput').addEventListener('input', (e) => {
      const val = (e.target as HTMLInputElement).value;
      const label = val || 'আপনার নাম';
      store.update({ customBoardName: label });
      this.thumbCache.delete('board:custom_transport');
      this.engine.previewGarageItem({ board: 'custom_transport', customName: label });
      // Update only the custom thumbnail in-place so typing never loses input focus!
      const customImg = el('garageGrid').querySelector<HTMLImageElement>('img[data-item-id="custom_transport"]');
      if (customImg) {
        const fresh = createGarageThumbnail('board', 'custom_transport', label);
        this.thumbCache.set('board:custom_transport', fresh);
        customImg.src = fresh;
      }
    });
    el('garageActionBtn').addEventListener('click', () => {
      const res = store.buyOrEquip(this.garageSelectedId);
      if (res.ok) {
        if (res.bought) sound.playCash();
        else sound.playClick();
        this.engine.syncCustomizationFromStore();
        this.renderGarage();
      } else {
        sound.playCrash(false);
      }
    });
    el('garageRadioPlay').addEventListener('click', () => {
      const playing = sound.toggleRadio();
      store.update({ radioPlaying: playing });
      this.syncRadioUi();
    });
    el('garageRadioNext').addEventListener('click', () => {
      const idx = RADIO_TRACKS.findIndex((t) => t.id === store.get().radioTrackId);
      const next = RADIO_TRACKS[(idx + 1) % RADIO_TRACKS.length];
      store.update({ radioTrackId: next.id, radioPlaying: true });
      sound.setRadioTrack(next.id);
      sound.startRadio();
      this.syncRadioUi();
    });
    el('garageToggleDrawer').addEventListener('click', () => {
      sound.playClick();
      const drawer = el('garageDrawer');
      const collapsed = drawer.classList.toggle('collapsed');
      el('garageToggleDrawer').innerHTML = collapsed
        ? `❮ <span>${this.t('showGarage')}</span>`
        : `❯ <span>${this.t('justMusic')}</span>`;
    });

    // Most Wanted Tabs & Dagi Download
    el('wantedTabs').querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        this.wantedTab = btn.dataset.tab as 'week' | 'month' | 'hall';
        this.renderWanted();
      });
    });
    el('dagiDownload').addEventListener('click', () => {
      const canvas = el<HTMLCanvasElement>('dagiCanvas');
      const link = document.createElement('a');
      link.download = 'baper-rasta-hulia.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    });

    // Newspaper Actions
    el('paperRetry').addEventListener('click', () => {
      sound.playClick();
      el('newspaper').classList.add('hidden');
      if (this.lastGameOver?.raceId) {
        this.startRace(this.lastGameOver.raceId);
      } else {
        this.startGame();
      }
    });
    el('paperHome').addEventListener('click', () => {
      sound.playClick();
      el('newspaper').classList.add('hidden');
      this.returnHome();
    });
    el('paperShare').addEventListener('click', () => {
      sound.playClick();
      if (!this.lastGameOver) return;
      exportNewspaperPng({
        paperName: this.t('paperName'),
        dateStr: el('paperDate').textContent || '',
        headline: el('paperHeadline').textContent || '',
        snapshotDataUrl: this.lastGameOver.snapshotDataUrl,
        stampLabel: el('stampLabel').textContent || '',
        stampValue: el('stampValue').textContent || '',
        satireTitle: el('satireTitle').textContent || '',
        satireSub: el('satireSub').textContent || '',
        quoteText: el('witnessText').textContent || '',
        quoteAuthor: el('witnessAuthor').textContent || '',
        onReady: (pngDataUrl) => {
          const link = document.createElement('a');
          link.download = `doinik-janjot-${this.lastGameOver?.nationalLoss ?? 0}.png`;
          link.href = pngDataUrl;
          link.click();
        },
      });
    });

    // Driver Account / Plate
    el('saveDriverBtn').addEventListener('click', () => {
      const name = el<HTMLInputElement>('driverNameInput').value.trim();
      if (!name) return;
      store.registerDriver(name);
      sound.playCash();
      this.closeModal('acctModal');
    });

    // Subscribe
    el('subSubmitBtn').addEventListener('click', () => {
      const email = el<HTMLInputElement>('subEmailInput').value.trim();
      if (!email || !email.includes('@')) {
        el('subFeedback').textContent = store.get().lang === 'bn' ? 'সঠিক ইমেইল দিন!' : 'Please enter a valid email!';
        return;
      }
      store.update({ subscribedEmail: email });
      sound.playCash();
      el('subFeedback').textContent =
        store.get().lang === 'bn'
          ? '✓ সাবস্ক্রাইব সম্পন্ন! নতুন গেম এলেই জানিয়ে দেবো।'
          : '✓ Subscribed! You will hear first about the next game.';
    });

    // Global Keyboard Shortcuts (Pause / Esc / ? Controls toggle)
    window.addEventListener('keydown', (e) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        if (this.openModalId) {
          this.closeModal(this.openModalId);
          return;
        }
        if (!el('newspaper').classList.contains('hidden')) {
          el('newspaper').classList.add('hidden');
          this.returnHome();
          return;
        }
        if (this.engine.getMode() === 'garage') {
          this.closeGarage();
          return;
        }
        if (this.engine.getMode() === 'playing' || this.engine.getMode() === 'paused') {
          this.togglePause();
        }
      } else if (e.code === 'KeyP') {
        if (!this.openModalId && (this.engine.getMode() === 'playing' || this.engine.getMode() === 'paused')) {
          this.togglePause();
        }
      } else if (e.key === '?' || e.code === 'Slash') {
        if (this.engine.getMode() === 'playing') {
          this.controlsVisible = !this.controlsVisible;
          el('controlsOverlay').classList.toggle('hidden', !this.controlsVisible);
        }
      }
    });

    // Mobile Touch Controls with safe pointer release
    this.bindTouchHold('tcLeft', () => this.engine.setTouchInput({ steer: 1 }), () => this.engine.setTouchInput({ steer: 0 }));
    this.bindTouchHold('tcRight', () => this.engine.setTouchInput({ steer: -1 }), () => this.engine.setTouchInput({ steer: 0 }));
    this.bindTouchHold('tcGas', () => this.engine.setTouchInput({ throttle: 1 }), () => this.engine.setTouchInput({ throttle: 0 }));
    this.bindTouchHold('tcBrake', () => this.engine.setTouchInput({ brake: 1 }), () => this.engine.setTouchInput({ brake: 0 }));
    this.bindTouchHold('tcBoost', () => this.engine.setTouchInput({ boost: true }), () => this.engine.setTouchInput({ boost: false }));
    el('tcHorn').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.engine.triggerHorn();
    });
    el('tcBomb').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.engine.triggerSoundBomb();
    });
  }

  private bindTouchHold(id: string, down: () => void, up: () => void) {
    const btn = el(id);
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      down();
    });
    const end = () => up();
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('lostpointercapture', end);
  }

  private openModal(id: string) {
    if (this.openModalId && this.openModalId !== id) {
      el(this.openModalId).classList.add('hidden');
    }
    this.openModalId = id;
    el(id).classList.remove('hidden');
  }

  private closeModal(id: string) {
    el(id).classList.add('hidden');
    if (this.openModalId === id) this.openModalId = null;
  }

  private startGame() {
    el('menu').classList.add('hidden');
    el('garage').classList.add('hidden');
    el('hud').classList.remove('hidden');
    this.controlsVisible = store.get().totalRuns === 0;
    el('controlsOverlay').classList.toggle('hidden', !this.controlsVisible);
    this.refreshTicker();
    this.engine.startFreeRoam();
  }

  private startRace(raceId: (typeof RACES)[number]['id']) {
    if (this.openModalId) this.closeModal(this.openModalId);
    el('menu').classList.add('hidden');
    el('garage').classList.add('hidden');
    el('hud').classList.remove('hidden');
    this.controlsVisible = false;
    el('controlsOverlay').classList.add('hidden');
    this.refreshTicker();
    this.engine.startRace(raceId);
  }

  private togglePause() {
    if (this.engine.getMode() === 'playing') {
      this.engine.pause();
      this.renderPauseTasks();
      this.syncStateToUi();
      el('pause').classList.remove('hidden');
    } else if (this.engine.getMode() === 'paused') {
      this.resumeFromPause();
    }
  }

  private resumeFromPause() {
    el('pause').classList.add('hidden');
    this.engine.resume();
  }

  private returnHome() {
    el('pause').classList.add('hidden');
    el('newspaper').classList.add('hidden');
    el('hud').classList.add('hidden');
    el('garage').classList.add('hidden');
    el('rearGlowL').style.opacity = '0';
    el('rearGlowR').style.opacity = '0';
    el('cutsceneBanner').classList.add('hidden');
    el('menu').classList.remove('hidden');
    this.engine.enterMenu();
    this.syncStateToUi();
  }

  private openGarage() {
    el('menu').classList.add('hidden');
    el('hud').classList.add('hidden');
    el('garage').classList.remove('hidden');
    el('garageDrawer').classList.remove('collapsed');
    this.garageSelectedId = store.get().equipped[this.garageCat];
    this.engine.enterGarage();
    this.renderGarage();
    this.syncRadioUi();
  }

  private closeGarage() {
    this.engine.syncCustomizationFromStore();
    this.returnHome();
  }

  private syncStateToUi() {
    const st = store.get();
    document.documentElement.lang = st.lang;
    document.title =
      st.lang === 'bn'
        ? 'বাপের রাস্তা — Baper Rasta | 3D Dhaka Auto-Rickshaw Game'
        : 'Baper Rasta (বাপের রাস্তা) — 3D Dhaka Auto-Rickshaw Game';

    // Static i18n bindings
    document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((node) => {
      const k = node.dataset.i18n as UiKey;
      if (UI_STRINGS[st.lang][k]) node.textContent = UI_STRINGS[st.lang][k];
    });

    // Account button / Deshi Metro plate
    if (st.driverName && st.plateNumber) {
      el('acctLabel').textContent = st.driverName;
      const tag = el('noPapersTag');
      tag.textContent = st.plateNumber;
      tag.classList.add('has-plate');
    } else {
      el('acctLabel').textContent = this.t('login');
      const tag = el('noPapersTag');
      tag.textContent = this.t('noPapers');
      tag.classList.remove('has-plate');
    }

    // Rules panel summary & Best Loss
    const bestChip = el('bestLossSummary');
    if (st.bestLoss > 0) {
      bestChip.classList.remove('hidden');
      bestChip.textContent = `${this.t('bestLoss')}: ${formatTaka(st.bestLoss, st.lang)}`;
      if (st.totalRuns > 0 || window.innerWidth <= 780) {
        (el('help') as HTMLDetailsElement).open = false;
      }
    } else {
      bestChip.classList.add('hidden');
    }

    // Dock sublabels
    const stand = STANDS.find((s) => s.id === st.stand) ?? STANDS[0];
    el('standSubLabel').textContent = `${st.lang === 'bn' ? stand.bn : stand.en} ▾`;
    el('garagePocketSub').textContent = formatTaka(st.pocket, st.lang);

    // Task dots on menu dock
    const dots = el('menuTaskDots').querySelectorAll('i');
    st.dailyTasks.forEach((tp, i) => {
      if (dots[i]) dots[i].classList.toggle('done', tp.completed);
    });

    // Sound icons
    const soundIcon = st.soundOn ? '🔊' : '🔇';
    el('hudMuteBtn').textContent = soundIcon;
    el('garageMute').textContent = soundIcon;
    el('pauseSoundVal').textContent = st.soundOn ? this.t('soundOn') : this.t('soundOff');
    el('setSoundLabel').textContent = st.soundOn ? this.t('soundOn') : this.t('soundOff');

    // Active segmented controls in Settings & Pause
    ['pauseCamSeg', 'setCamSeg'].forEach((id) => {
      el(id).querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.cam === st.camera));
    });
    el('setTimeSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.time === st.timeOfDay));
    el('setWeatherSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.weather === st.weather));
    el('setQualitySeg').querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.quality === st.quality));
    el('setFpsVal').textContent = st.showFps ? this.t('on') : this.t('off');
    el('hudFps').classList.toggle('hidden', !st.showFps);
    el('setLangSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.lang === st.lang));

    this.syncRadioUi();
  }

  private syncRadioUi() {
    const st = store.get();
    const tr = RADIO_TRACKS.find((t) => t.id === st.radioTrackId) ?? RADIO_TRACKS[0];
    const playing = sound.isRadioPlaying();
    el('garageRadioPlay').textContent = playing ? '⏸' : '▶';
    el('garageTrackTitle').textContent = st.lang === 'bn' ? tr.titleBn : tr.titleEn;
    el('garageTrackArtist').textContent = st.lang === 'bn' ? tr.artistBn : tr.artistEn;
    el('hudRadioBtn').classList.toggle('playing', playing);
    el('pauseRadioName').textContent = playing
      ? `♪ ${st.lang === 'bn' ? tr.titleBn : tr.titleEn}`
      : `${this.t('chooseSong')} ›`;
    el('garagePlateHint').textContent = st.plateNumber
      ? `🪪 দেশি মেট্রো - খ ${st.plateNumber}`
      : st.lang === 'bn'
        ? '⚠ লগইন করলে আপনার অটো পাবে দেশি মেট্রো প্লেট'
        : '⚠ Log in and your auto gets a Deshi Metro plate';
  }

  private refreshTicker() {
    const lang = store.get().lang;
    const list = TICKER_ITEMS[lang];
    const tag = el('tickerTag');
    tag.textContent = `● ${this.t('latest')}`;
    tag.classList.remove('is-breaking');
    el('tickerScroll').textContent = list.join('   ★   ') + '   ★   ' + list.join('   ★   ');
  }

  private triggerBreakingNews(headlineBn: string, headlineEn: string) {
    const lang = store.get().lang;
    const tag = el('tickerTag');
    tag.textContent = `● ${this.t('breaking')}`;
    tag.classList.add('is-breaking');
    const txt = lang === 'bn' ? headlineBn : headlineEn;
    el('tickerScroll').textContent = `${txt}   ★   ${txt}   ★   ${TICKER_ITEMS[lang].join('   ★   ')}`;
    if (this.breakingTimer) clearTimeout(this.breakingTimer);
    this.breakingTimer = window.setTimeout(() => this.refreshTicker(), 10000);
  }

  private showAreaBanner(standId: string) {
    const standObj = STANDS.find((s) => s.id === standId) ?? STANDS[4];
    const lang = store.get().lang;
    const banner = el('areaBanner');
    banner.textContent = lang === 'bn' ? standObj.bn : standObj.en;
    banner.classList.remove('hidden');
    // Restart CSS fade animation cleanly
    banner.style.animation = 'none';
    void banner.offsetWidth;
    banner.style.animation = '';
    if (this.areaBannerTimer) clearTimeout(this.areaBannerTimer);
    this.areaBannerTimer = window.setTimeout(() => banner.classList.add('hidden'), 3500);
  }

  private showCutsceneBanner(kind: 'bus' | 'mob' | null) {
    const banner = el('cutsceneBanner');
    if (!kind) {
      banner.classList.add('hidden');
      return;
    }
    const lang = store.get().lang;
    const title = el('cutsceneTitle');
    const bursts = el('cutsceneBursts');
    if (kind === 'bus') {
      title.textContent = lang === 'bn' ? 'কি একটা অবস্থা!' : 'WHAT A SITUATION!';
      bursts.classList.add('hidden');
    } else {
      title.textContent = lang === 'bn' ? 'মার! মার! ড্রাইভার কই গেল?' : 'GET HIM! WHERE IS THE DRIVER?';
      bursts.classList.remove('hidden');
    }
    banner.classList.remove('hidden');
  }

  private renderHud(hud: HudSnapshot) {
    const st = store.get();
    const lang = st.lang;

    el('hudLoss').textContent = formatTaka(hud.nationalLoss, lang);
    el('hudPocket').textContent = `💵 ${formatTaka(st.pocket, lang)}`;
    if (st.showFps) {
      el('hudFps').textContent = `${hud.fps} FPS · ${hud.resolvedQuality.toUpperCase()}`;
    }

    // Combo, Wrong-way, Blackout & Near-Miss KERS chips
    const comboEl = el('hudCombo');
    if (hud.combo >= 2) {
      comboEl.classList.remove('hidden');
      comboEl.textContent = `×${formatNumber(hud.combo, lang)} ${this.t('combo')}`;
    } else {
      comboEl.classList.add('hidden');
    }
    el('hudWrongWay').classList.toggle('hidden', !hud.wrongWay);

    const blackoutEl = el('blackoutChip');
    if (hud.blackoutActive) {
      blackoutEl.classList.remove('hidden');
      blackoutEl.textContent = lang === 'bn' ? '💡 লোডশেডিং ×২' : '💡 BLACKOUT ×2';
    } else {
      blackoutEl.classList.add('hidden');
    }

    const nearMissEl = el('nearMissChip');
    if (hud.nearMissStreak > 0) {
      nearMissEl.classList.remove('hidden');
      nearMissEl.textContent =
        lang === 'bn'
          ? `⚡ ঘেঁষে গেল ×${formatNumber(hud.nearMissStreak, lang)}`
          : `⚡ NEAR MISS ×${hud.nearMissStreak}`;
    } else {
      nearMissEl.classList.add('hidden');
    }

    // Battery meter
    const bar = el('battBar');
    bar.style.width = `${hud.batteryPct}%`;
    bar.style.background =
      hud.batteryPct > 40
        ? 'linear-gradient(90deg, #1f8a4c, #37c46a)'
        : hud.batteryPct > 18
          ? 'linear-gradient(90deg, #d97706, #ffcb1f)'
          : 'linear-gradient(90deg, #b91c1c, #ef4444)';
    el('battPercent').textContent = `⚡ ${formatNumber(hud.batteryPct, lang)}%`;
    el('chargingBanner').classList.toggle('hidden', !hud.charging);

    // Mob alert & Mama Bribe Guide
    const mobEl = el('mobAlert');
    const mamaEl = el('mamaGuide');
    if (hud.mobChasing > 0) {
      mobEl.classList.remove('hidden');
      mobEl.textContent =
        hud.mobClinging > 0
          ? `${this.t('mobBehind')} ${formatNumber(hud.mobClinging, lang)} ${this.t('mobHold')} ${this.t('mobBoost')}`
          : `${this.t('mobBehind')} ${formatNumber(hud.mobChasing, lang)} · ${this.t('mobBoost')}`;
      if (!hud.race) {
        mamaEl.classList.remove('hidden');
        mamaEl.textContent = `${this.t('mamaGuidePrefix')} ${formatTaka(hud.mamaCost, lang)} ${this.t('mamaGuideSuffix')}`;
      } else {
        mamaEl.classList.add('hidden');
      }
    } else {
      mobEl.classList.add('hidden');
      mamaEl.classList.add('hidden');
    }

    // Navigation pill (Charge / Mama / Passenger Drop / Race)
    const navHint = el('navHint');
    if (hud.navTarget) {
      navHint.classList.remove('hidden');
      navHint.classList.toggle('mama-mode', hud.navTarget.kind === 'mama');
      navHint.classList.toggle('drop-mode', hud.navTarget.kind === 'dropoff');
      const deg = (hud.navTarget.angleRad * 180) / Math.PI - 90;
      el('navArrow').style.transform = `rotate(${deg}deg)`;
      const kindLabel =
        hud.navTarget.kind === 'charge'
          ? `⚡ ${this.t('chargeAhead')}`
          : hud.navTarget.kind === 'mama'
            ? `☕ ${this.t('mamaAhead')}`
            : hud.navTarget.kind === 'dropoff'
              ? `📍 ${this.t('dropAhead')}`
              : `🏁 ${this.t('raceFinish')}`;
      el('navText').textContent = `${kindLabel} ${formatNumber(hud.navTarget.distMeters, lang)} ${this.t('metersAhead')}`;
    } else {
      navHint.classList.add('hidden');
    }

    // Bus rear danger glows + Rear Bus Pill + Blockade Alert + Waiting Passenger Hint
    el('rearGlowL').style.opacity = String(hud.busDangerLeft);
    el('rearGlowR').style.opacity = String(hud.busDangerRight);

    const busBehindEl = el('busBehindPill');
    if (hud.busBehindAlert) {
      busBehindEl.classList.remove('hidden');
      busBehindEl.textContent = lang === 'bn' ? '▲ বাস/ট্রাক পেছনে!' : '▲ BUS / TRUCK BEHIND!';
    } else {
      busBehindEl.classList.add('hidden');
    }

    const blkEl = el('blockadeAlert');
    if (hud.blockadeAhead !== null) {
      blkEl.classList.remove('hidden');
      blkEl.textContent =
        lang === 'bn'
          ? `🚧 অবরোধ ${formatNumber(hud.blockadeAhead, lang)} মি সামনে! র‍্যাম্প দিয়ে উড়ে যান!`
          : `🚧 PROTEST BLOCKADE ${hud.blockadeAhead}m AHEAD! HIT THE RAMP!`;
    } else {
      blkEl.classList.add('hidden');
    }

    const eventBannerEl = el('eventAlertBanner');
    if (hud.activeEventBanner) {
      eventBannerEl.classList.remove('hidden', 'tone-gold', 'tone-red', 'tone-blue', 'tone-pink');
      eventBannerEl.classList.add(`tone-${hud.activeEventBanner.tone}`);
      const evText = lang === 'bn' ? hud.activeEventBanner.textBn : hud.activeEventBanner.textEn;
      eventBannerEl.textContent = `${hud.activeEventBanner.icon} ${evText}`;
    } else {
      eventBannerEl.classList.add('hidden');
    }

    const paxPromptEl = el('paxPickupPrompt');
    if (hud.waitingPaxHint && !hud.passenger) {
      paxPromptEl.classList.remove('hidden');
      const sideWord =
        lang === 'bn'
          ? hud.waitingPaxHint.side === 'left'
            ? 'বামে'
            : 'ডানে'
          : hud.waitingPaxHint.side;
      paxPromptEl.textContent =
        lang === 'bn'
          ? `✋ যাত্রী ${formatNumber(hud.waitingPaxHint.distMeters, lang)} মি ${sideWord} · ${formatTaka(hud.waitingPaxHint.fare, lang)} · ধীরে চলুন`
          : `✋ Passenger ${hud.waitingPaxHint.distMeters}m ${sideWord} · ${formatTaka(hud.waitingPaxHint.fare, lang)} · Slow down`;
    } else {
      paxPromptEl.classList.add('hidden');
    }

    // Passenger card
    const paxCard = el('hudPassenger');
    if (hud.passenger) {
      paxCard.classList.remove('hidden');
      el('paxName').textContent = lang === 'bn' ? hud.passenger.type.bn : hud.passenger.type.en;
      el('paxTimer').textContent = `${formatNumber(hud.passenger.timeLeft, lang)}s`;
      el('paxFare').textContent = `${lang === 'bn' ? 'ভাড়া' : 'Fare'}: ${formatTaka(hud.passenger.currentFare, lang)}`;
      el('paxHint').textContent = lang === 'bn' ? 'সবুজ দাগে নামান' : 'Drop at green zone';
    } else {
      paxCard.classList.add('hidden');
    }

    // Race HUD
    const raceHud = el('hudRace');
    if (hud.race) {
      raceHud.classList.remove('hidden');
      const info = RACES.find((r) => r.id === hud.race!.id)!;
      el('hudRaceTitle').textContent = lang === 'bn' ? info.bn : info.en;
      el('hudRaceTime').textContent = `${hud.race.elapsed.toFixed(1)}s`;
      el('hudRaceFill').style.width = `${Math.round(hud.race.progress * 100)}%`;
      el('hudShutterWrap').classList.toggle('hidden', hud.race.shutterPct === undefined || hud.race.shutterPct < 0.55);
    } else {
      raceHud.classList.add('hidden');
    }
  }

  private spawnFloater(text: string, color: string) {
    const f = document.createElement('div');
    f.className = 'floater-item';
    f.style.color = color;
    f.style.left = `${44 + Math.random() * 12}%`;
    f.textContent = text;
    el('floaters').appendChild(f);
    window.setTimeout(() => f.remove(), 1100);
  }

  private showDialogue(text: string) {
    const toast = el('dialogue');
    toast.textContent = text;
    toast.classList.remove('hidden');
    if (this.dialogueTimer) clearTimeout(this.dialogueTimer);
    this.dialogueTimer = window.setTimeout(() => toast.classList.add('hidden'), 2600);
  }

  private onTaskCompleted(taskId: string) {
    const def = DAILY_TASKS_POOL.find((d) => d.id === taskId);
    if (!def) return;
    const lang = store.get().lang;
    this.spawnFloater(`✓ +${formatTaka(def.reward, lang)}`, '#37c46a');
    this.showDialogue(lang === 'bn' ? `আজকের কাজ সম্পন্ন: ${def.bn}!` : `Task done: ${def.en}!`);
  }

  private showGameOver(payload: GameOverPayload) {
    this.lastGameOver = payload;
    el('rearGlowL').style.opacity = '0';
    el('rearGlowR').style.opacity = '0';
    const st = store.get();
    const lang = st.lang;

    el('paperDate').textContent = formatBanglaDate(lang);
    const headlineMap: Record<GameOverPayload['cause'], UiKey> = {
      mob: 'headlineMob',
      bus: 'headlineBus',
      race_win: 'headlineRaceWin',
      race_fail: 'headlineRaceFail',
    };
    el('paperHeadline').textContent = this.t(headlineMap[payload.cause]);
    el<HTMLImageElement>('crashPhoto').src = payload.snapshotDataUrl;

    // Stamp value (National Loss or Race Time + Stars!)
    if (payload.cause === 'race_win' && payload.raceTime !== undefined) {
      el('stampLabel').textContent = '★'.repeat(payload.raceStars ?? 1) + '☆'.repeat(3 - (payload.raceStars ?? 1));
      el('stampValue').textContent = `${payload.raceTime.toFixed(1)}s`;
    } else {
      el('stampLabel').textContent = this.t('nationalLoss');
      el('stampValue').textContent = formatTaka(payload.nationalLoss, lang);
    }

    // Satirical budget comparison
    const satire = getSatireComparison(Math.max(600, payload.nationalLoss), lang);
    el('satireTitle').textContent = satire.title;
    el('satireSub').textContent = satire.sub;

    // Witness quote
    const quotes = NEWSPAPER_QUOTES[lang];
    const q = quotes[Math.floor(Math.random() * quotes.length)];
    el('witnessText').textContent = `“${q.quote}”`;
    el('witnessAuthor').textContent = `— ${q.author}`;

    // Satirical news article
    const standObj = STANDS.find((s) => s.id === payload.stand) ?? STANDS[4];
    const place = lang === 'bn' ? standObj.bn : standObj.en;
    el('paperArticle').textContent =
      lang === 'bn'
        ? `নিজস্ব প্রতিবেদক, ${place}: শেষ পর্যন্ত উত্তেজিত জনতা ও ট্রাফিক বিশৃঙ্খলার মাঝে অটোটি আটকে যায়। চালক গামছা মাথায় দিয়ে ভিড়ের মধ্যেই মিলিয়ে যান। পুলিশ আসে সব শেষ হওয়ার পর, এবং জানতে চায়, “কী হইছে এখানে?” সিন্ডিকেট নিয়ে প্রশ্নে এক মন্ত্রী বলেন, “তদন্ত কমিটি হয়েছে, কমিটিতে অটো মালিক সমিতির তিনজন আছেন।”`
        : `Staff Correspondent, ${place}: Chaos unfolded today as an unbraked Banglar Tesla tore through traffic before coming to a dramatic halt. The driver vanished into the crowd wearing a gamcha. Officials arrived twenty minutes after everything ended to ask, "What happened here?" A probe committee has been formed immediately.`;

    const recBadge = el('paperRecordBadge');
    if (payload.isNewRecord) {
      recBadge.classList.remove('hidden');
      recBadge.textContent = `🏆 ${this.t('newRecord')} ${formatTaka(payload.nationalLoss, lang)}`;
    } else if (payload.earnedDailyBonus) {
      recBadge.classList.remove('hidden');
      recBadge.textContent = lang === 'bn' ? '🎉 প্রথম জয়ে +৳২০ পকেটে!' : '🎉 First win today: +৳20!';
    } else {
      recBadge.classList.add('hidden');
    }

    const gap = Math.max(0, SEED_WEEKLY_WANTED[SEED_WEEKLY_WANTED.length - 1].loss - payload.nationalLoss);
    el('paperWantedLink').textContent =
      gap > 0
        ? lang === 'bn'
          ? `মোস্ট ওয়ান্টেড তালিকায় উঠতে আরও ${formatTaka(gap, 'bn')} ক্ষতি লাগবে`
          : `${formatTaka(gap, 'en')} more loss to enter Most Wanted`
        : lang === 'bn'
          ? '🏆 আপনি এখন মোস্ট ওয়ান্টেড তালিকায়!'
          : '🏆 You made the Most Wanted board!';

    el('newspaper').classList.remove('hidden');
  }

  private renderStandPicker() {
    const st = store.get();
    const lang = st.lang;
    const list = el('standList');
    const pins = el('dhakaMapPins');
    list.innerHTML = '';
    pins.innerHTML = '';

    for (const s of STANDS) {
      const active = st.stand === s.id;
      const btn = document.createElement('button');
      btn.className = `stand-row ${active ? 'active' : ''}`;
      btn.innerHTML = `
        <span class="s-ico">${s.icon}</span>
        <div>
          <strong>${lang === 'bn' ? s.bn : s.en}</strong>
          <small>${lang === 'bn' ? s.descBn : s.descEn}</small>
        </div>
      `;
      btn.addEventListener('click', () => {
        sound.playClick();
        store.update({ stand: s.id });
        this.engine.enterMenu();
        this.closeModal('placePick');
      });
      list.appendChild(btn);

      // SVG map pin for actual Dhaka locations
      if (s.mapX > 0) {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('class', 'map-pin');
        const label = lang === 'bn' ? s.bn : s.en;
        const labelX = s.mapX > 175 ? s.mapX - 74 : s.mapX < 130 ? s.mapX - 72 : s.mapX + 12;
        g.innerHTML = `
          <circle cx="${s.mapX}" cy="${s.mapY}" r="${active ? 8 : 6}" fill="${active ? '#ff3fa4' : '#ffcb1f'}" stroke="#15110e" stroke-width="2" />
          <rect x="${labelX}" y="${s.mapY - 11}" width="66" height="20" rx="10" fill="rgba(16,14,12,0.88)" stroke="${active ? '#ffcb1f' : 'rgba(255,255,255,0.22)'}" />
          <text x="${labelX + 33}" y="${s.mapY + 3}" text-anchor="middle" fill="#f7efe0" font-size="10.5" font-weight="700">${label}</text>
        `;
        g.addEventListener('click', () => {
          sound.playClick();
          store.update({ stand: s.id });
          this.engine.enterMenu();
          this.closeModal('placePick');
        });
        pins.appendChild(g);
      }
    }
  }

  private renderRaces() {
    const st = store.get();
    const lang = st.lang;
    const container = el('racesCards');
    container.innerHTML = '';

    RACES.forEach((race) => {
      const rec = st.raceRecords[race.id];
      const starsStr = '★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars);
      let posterUrl = this.racePosterCache.get(race.id);
      if (!posterUrl) {
        posterUrl = createRacePosterDataUrl(race.id);
        this.racePosterCache.set(race.id, posterUrl);
      }
      const card = document.createElement('div');
      card.className = 'race-poster';
      card.innerHTML = `
        <div class="race-art">
          <img src="${posterUrl}" alt="${race.en}" />
          <span class="ribbon-now">${this.t('nowShowing')}</span>
          ${race.isNew ? `<span class="badge-new">${this.t('newBadge')}</span>` : ''}
        </div>
        <div class="race-info">
          <h3>${lang === 'bn' ? race.bn : race.en}</h3>
          <div class="race-place">📍 ${lang === 'bn' ? race.placeBn : race.placeEn}</div>
          <p class="muted">${lang === 'bn' ? race.descBn : race.descEn}</p>
          <div class="race-stars">${starsStr}</div>
          <div class="race-champ">🏆 ${race.championName} · ${race.championTime}s</div>
          <div class="race-chips">
            <span class="race-chip">${this.t('firstWinReward')}</span>
            <span class="race-chip mine">${rec.bestTime ? `⏱ ${rec.bestTime}s` : lang === 'bn' ? 'প্রথম শো আপনার' : 'First run yours'}</span>
          </div>
          <button class="race-go-btn">${this.t('enterRace')}</button>
        </div>
      `;
      card.querySelector('.race-go-btn')!.addEventListener('click', () => {
        sound.playClick();
        this.startRace(race.id);
      });
      container.appendChild(card);
    });
  }

  private renderWeeklyRaceBoard() {
    const st = store.get();
    const lang = st.lang;
    const list = el('raceBoardList');
    list.innerHTML = '';
    for (const r of RACES) {
      const rec = st.raceRecords[r.id];
      const item = document.createElement('div');
      item.className = 'task-item';
      item.innerHTML = `
        <div class="task-top">
          <span class="task-desc">${lang === 'bn' ? r.bn : r.en}</span>
          <span class="task-reward">🏆 ${r.championTime}s</span>
        </div>
        <div class="task-prog">
          ${lang === 'bn' ? 'চ্যাম্পিয়ন' : 'Champion'}: <strong>${r.championName}</strong> ·
          ${lang === 'bn' ? 'আপনার সেরা' : 'Your best'}: <strong>${rec.bestTime ? `${rec.bestTime}s (${'★'.repeat(rec.stars)})` : '—'}</strong>
        </div>
      `;
      list.appendChild(item);
    }
  }

  private renderGarage() {
    const st = store.get();
    const lang = st.lang;
    el('garagePocketVal').textContent = formatTaka(st.pocket, lang);

    // Highlight active category tab
    el('garageTabs').querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.cat === this.garageCat);
    });

    const items = GARAGE_ITEMS.filter((i) => i.category === this.garageCat);
    if (!items.some((i) => i.id === this.garageSelectedId)) {
      this.garageSelectedId = st.equipped[this.garageCat];
    }

    // Custom transport input visibility
    const showCustom = this.garageSelectedId === 'custom_transport';
    el('customNameWrap').classList.toggle('hidden', !showCustom);
    if (showCustom) {
      el<HTMLInputElement>('customBoardInput').value = st.customBoardName;
    }

    const grid = el('garageGrid');
    grid.innerHTML = '';

    for (const item of items) {
      const owned = st.owned.includes(item.id);
      const equipped = st.equipped[item.category] === item.id;
      const selected = this.garageSelectedId === item.id;

      const cacheKey = `${item.category}:${item.id}`;
      let thumb = this.thumbCache.get(cacheKey);
      if (!thumb) {
        thumb = createGarageThumbnail(item.category, item.id, st.customBoardName);
        this.thumbCache.set(cacheKey, thumb);
      }

      const card = document.createElement('button');
      card.className = `g-card ${selected ? 'selected' : ''}`;
      card.innerHTML = `
        ${item.stats?.badge ? `<span class="g-stat-tag">${item.stats.badge}</span>` : ''}
        <img src="${thumb}" alt="${item.en}" data-item-id="${item.id}" />
        <span class="g-card-name">${lang === 'bn' ? item.bn : item.en}</span>
        ${
          equipped
            ? `<span class="g-badge-on">${lang === 'bn' ? 'চালু' : 'On'}</span>`
            : owned
              ? `<span class="g-price">${lang === 'bn' ? 'কেনা আছে' : 'Owned'}</span>`
              : `<span class="g-price">${formatTaka(item.price, lang)}</span>`
        }
      `;
      card.addEventListener('click', () => {
        sound.playClick();
        this.garageSelectedId = item.id;
        this.engine.previewGarageItem({ [item.category]: item.id });
        this.renderGarage();
      });
      grid.appendChild(card);
    }

    // Selected item details + Buy/Equip CTA
    const selItem = items.find((i) => i.id === this.garageSelectedId) ?? items[0];
    el('garageItemNote').textContent = lang === 'bn' ? selItem.noteBn : selItem.noteEn;
    el('garageItemSubNote').textContent = (lang === 'bn' ? selItem.subNoteBn : selItem.subNoteEn) ?? '';

    const statsWrap = el('garagePartsStats');
    if (selItem.stats) {
      statsWrap.classList.remove('hidden');
      statsWrap.innerHTML = `
        <span>⚡ ${lang === 'bn' ? 'চার্জ' : 'Charge'} ${formatNumber(selItem.stats.chargePct, lang)}%</span>
        <span>» ${lang === 'bn' ? 'স্পিড' : 'Speed'} ${formatNumber(selItem.stats.speedPct, lang)}%</span>
        <span>⏱ ${lang === 'bn' ? 'পিক-আপ' : 'Pick-up'} ${formatNumber(selItem.stats.pickupPct, lang)}%</span>
      `;
    } else {
      statsWrap.classList.add('hidden');
    }

    const actionBtn = el('garageActionBtn');
    const isEquipped = st.equipped[selItem.category] === selItem.id;
    const isOwned = st.owned.includes(selItem.id);
    actionBtn.classList.remove('buy', 'disabled');
    if (isEquipped) {
      actionBtn.textContent = this.t('onTheAuto');
    } else if (isOwned) {
      actionBtn.textContent = this.t('equipNow');
      actionBtn.classList.add('buy');
    } else if (st.pocket >= selItem.price) {
      actionBtn.textContent = `${this.t('buyFor')} · ${formatTaka(selItem.price, lang)}`;
      actionBtn.classList.add('buy');
    } else {
      actionBtn.textContent = `${this.t('notEnoughPocket')} (${formatTaka(selItem.price, lang)})`;
      actionBtn.classList.add('disabled');
    }
  }

  private renderWanted() {
    const st = store.get();
    const lang = st.lang;
    el('wantedTabs').querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === this.wantedTab);
    });

    const baseList: MostWantedEntry[] =
      this.wantedTab === 'month' ? [...SEED_MONTHLY_WANTED] : [...SEED_WEEKLY_WANTED];

    // Inject player's own best record into the leaderboard!
    if (st.bestLoss > 0) {
      baseList.push({
        rank: 99,
        name: st.driverName || (lang === 'bn' ? 'আপনি (বেনামী চালক)' : 'You (No Papers)'),
        aliasBn: 'ওরফে বাংলার টেসলা',
        aliasEn: 'a.k.a. Banglar Tesla',
        loss: st.bestLoss,
        cases: Math.max(1, st.totalCases),
        escapeBn: '১২ মিনিট',
        escapeEn: '12 min',
        isUser: true,
      });
    }
    baseList.sort((a, b) => b.loss - a.loss);
    baseList.forEach((e, i) => (e.rank = i + 1));

    const container = el('wantedList');
    container.innerHTML = '';
    for (const entry of baseList) {
      const row = document.createElement('div');
      row.className = `wanted-row ${entry.rank === 1 ? 'top1' : ''} ${entry.isUser ? 'is-me' : ''}`;
      row.innerHTML = `
        <span class="w-rank">${formatNumber(entry.rank, lang)}</span>
        <div class="w-info">
          <strong>${entry.name}</strong>
          ${
            entry.rank === 1
              ? `<span class="w-stamp">${lang === 'bn' ? 'প্রধান আসামি' : 'PRIME SUSPECT'}</span>`
              : this.wantedTab === 'hall'
                ? `<span class="w-alias">${lang === 'bn' ? entry.aliasBn : entry.aliasEn}</span>`
                : ''
          }
        </div>
        <span class="w-loss">${formatTaka(entry.loss, lang)}</span>
      `;
      row.addEventListener('click', () => {
        sound.playClick();
        renderDagiPoster(el<HTMLCanvasElement>('dagiCanvas'), entry, lang);
        this.openModal('dagi');
      });
      container.appendChild(row);
    }
  }

  private renderTasksModal() {
    const st = store.get();
    const lang = st.lang;
    const list = el('tasksList');
    list.innerHTML = '';

    for (const tp of st.dailyTasks) {
      const def = DAILY_TASKS_POOL.find((d) => d.id === tp.taskId);
      if (!def) continue;
      const pct = Math.min(100, Math.round((tp.progress / def.target) * 100));
      const item = document.createElement('div');
      item.className = 'task-item';
      item.innerHTML = `
        <div class="task-top">
          <span class="tier-pill ${def.tier}">${this.t(def.tier)}</span>
          <span class="task-desc">${lang === 'bn' ? def.bn : def.en}</span>
          <span class="task-reward">${tp.completed ? this.t('done') : `+${formatTaka(def.reward, lang)}`}</span>
        </div>
        <div class="task-bar ${tp.completed ? 'done' : ''}"><div style="width:${pct}%"></div></div>
        <div class="task-prog">${formatNumber(tp.progress, lang)} / ${formatNumber(def.target, lang)} ${lang === 'bn' ? def.unitBn : def.unitEn}</div>
      `;
      list.appendChild(item);
    }
    el('tasksResetTimer').textContent = getTimeUntilDhakaMidnight(lang);
  }

  private renderPauseTasks() {
    const st = store.get();
    const lang = st.lang;
    const box = el('pauseTasksList');
    box.innerHTML = '';
    for (const tp of st.dailyTasks) {
      const def = DAILY_TASKS_POOL.find((d) => d.id === tp.taskId);
      if (!def) continue;
      const row = document.createElement('div');
      row.textContent = `${tp.completed ? '✅' : '⬜'} ${lang === 'bn' ? def.bn : def.en} (${formatNumber(tp.progress, lang)}/${formatNumber(def.target, lang)})`;
      box.appendChild(row);
    }
  }

  private renderSettings() {
    this.syncStateToUi();
  }

  private renderRadioModal() {
    const st = store.get();
    const lang = st.lang;
    const stWrap = el('radioStations');
    stWrap.innerHTML = '';
    for (const station of RADIO_STATIONS) {
      const btn = document.createElement('button');
      btn.className = this.radioStation === station.id ? 'active' : '';
      btn.textContent = lang === 'bn' ? station.bn : station.en;
      btn.addEventListener('click', () => {
        sound.playClick();
        this.radioStation = station.id;
        this.renderRadioModal();
      });
      stWrap.appendChild(btn);
    }

    const trWrap = el('radioTracks');
    trWrap.innerHTML = '';
    const tracks = RADIO_TRACKS.filter((t) => t.station === this.radioStation);
    for (const tr of tracks) {
      const active = st.radioTrackId === tr.id && sound.isRadioPlaying();
      const btn = document.createElement('button');
      btn.className = `track-row ${active ? 'playing' : ''}`;
      btn.innerHTML = `
        <div>
          <strong>${lang === 'bn' ? tr.titleBn : tr.titleEn}</strong>
          <small>${lang === 'bn' ? tr.artistBn : tr.artistEn}</small>
        </div>
        <span>${active ? '⏸' : '▶'}</span>
      `;
      btn.addEventListener('click', () => {
        if (active) {
          sound.stopRadio();
          store.update({ radioPlaying: false });
        } else {
          store.update({ radioTrackId: tr.id, radioPlaying: true });
          sound.setRadioTrack(tr.id);
          sound.startRadio();
        }
        this.syncRadioUi();
        this.renderRadioModal();
      });
      trWrap.appendChild(btn);
    }
  }

  private openAcctModal() {
    const st = store.get();
    el('platePreviewNum').textContent = st.plateNumber ?? '??-????';
    el<HTMLInputElement>('driverNameInput').value = st.driverName;
    this.openModal('acctModal');
  }

  private openInfo(kind: 'guide' | 'disclaimer' | 'credits' | 'social' | 'tea') {
    sound.playClick();
    const bn = store.get().lang === 'bn';
    const title = el('infoTitle');
    const body = el('infoBody');

    if (kind === 'guide') {
      title.textContent = bn ? 'বাপের রাস্তা — গাইড' : 'Baper Rasta — Official Guide';
      body.innerHTML = bn
        ? `
          <p><strong>১. জাতীয় ক্ষতি বাড়ান:</strong> গাড়ি, সিএনজি, বাইক ও রাস্তার দোকান ভাঙলে আপনার জাতীয় ক্ষতি (৳) বাড়বে। উল্টা লেনে (ডান পাশে) চালালে প্রতিটি ধাক্কায় <strong>১.৫× বোনাস</strong> পাবেন!</p>
          <p><strong>২. লাল আলো = বাস/ট্রাক:</strong> বাসের নিচে লাল রিং জ্বলে — ছুঁলেই গেম ওভার!</p>
          <p><strong>৩. পাবলিক ধোলাই ও মামা:</strong> ভাঙচুর করলে পাবলিক পেছনে দৌড়াবে। ৩ জন ঝুললে বা থামলে ধোলাই! পালানোর জন্য <strong>Space/Shift</strong> চাপুন, <strong>B</strong> দিয়ে শব্দবোমা মারুন, অথবা গোলাপি দাগে ঢুকে মামাকে চা-পানি দিয়ে মামলা ক্লোজ করুন।</p>
          <p><strong>৪. অবৈধ চার্জ ও যাত্রী:</strong> হলুদ দাগে থামলে সরাসরি মেইন লাইন থেকে চার্জ হবে (আশপাশের বাতি নিভে যাবে!)। হাত নাড়া যাত্রী তুললে পকেট টাকা পাবেন — তা দিয়ে গ্যারেজ থেকে বোর্ড, হুড, লাইট ও লিথিয়াম ব্যাটারি কিনুন!</p>
        `
        : `
          <p><strong>1. Raise National Loss:</strong> Smash cars, CNGs, bikes, and hawker stalls to score. Drive on the right-hand oncoming lane for a <strong>1.5× Wrong-Way bonus</strong>!</p>
          <p><strong>2. Avoid Buses:</strong> Buses glow red underneath — touching one ends your run instantly.</p>
          <p><strong>3. Outrun the Mob or Bribe Mama:</strong> Crashing alerts pedestrians who chase and latch onto your auto. Shake them off with Boost + swerve, fire the Sound Bomb (<strong>B</strong>), or roll into a pink bay to pay Traffic Mama tea-water.</p>
          <p><strong>4. Charge & Passengers:</strong> Stop on yellow bays to charge straight from overhead mains. Pick up waving passengers to earn Pocket ৳ for Garage upgrades!</p>
        `;
    } else if (kind === 'disclaimer') {
      title.textContent = bn ? 'ডিসক্লেইমার' : 'Disclaimer';
      body.innerHTML = bn
        ? `<p>বাপের রাস্তা সম্পূর্ণ একটি রম্য ও ব্যঙ্গাত্মক আর্কেড গেম। বাস্তব জীবনে ট্রাফিক আইন মেনে চলুন, বেপরোয়া গাড়ি চালানো ও মব জাস্টিস থেকে বিরত থাকুন।</p>`
        : `<p>Baper Rasta is purely a satirical arcade parody of city traffic chaos. Please follow real road safety rules and never engage in reckless driving or mob violence.</p>`;
    } else if (kind === 'credits') {
      title.textContent = bn ? 'ক্রেডিট' : 'Credits';
      body.innerHTML = bn
        ? `<p>মূল কনসেপ্ট অনুপ্রেরণা: <strong>বাপের রাস্তা (BaperRasta.com)</strong>।</p><p>এই ৩ডি ওয়েব ভার্সনটি Three.js, TypeScript, প্রসিডিউরাল ক্যানভাস রিকশা-আর্ট এবং Web Audio API সিন্থেসাইজার দিয়ে তৈরি।</p><p>🌐 লাইভ খেলুন: <a href="https://baper-rasta-xi.vercel.app/" target="_blank" rel="noopener noreferrer" style="color:#b3121b;font-weight:700">baper-rasta-xi.vercel.app ↗</a><br/>💻 সোর্স কোড: <a href="https://github.com/SyedShefaulAlam/feat-3D-Dhaka-auto-rickshaw-game-with-smart-NPCs-events-SEO" target="_blank" rel="noopener noreferrer" style="color:#b3121b;font-weight:700">GitHub Repository ↗</a></p>`
        : `<p>Inspired by <strong>Baper Rasta (BaperRasta.com)</strong>.</p><p>Built with Three.js, TypeScript, procedural 2D Canvas Dhaka Rickshaw Art textures, and a Web Audio API sound & retro radio synthesizer.</p><p>🌐 Live App: <a href="https://baper-rasta-xi.vercel.app/" target="_blank" rel="noopener noreferrer" style="color:#b3121b;font-weight:700">baper-rasta-xi.vercel.app ↗</a><br/>💻 Source Code: <a href="https://github.com/SyedShefaulAlam/feat-3D-Dhaka-auto-rickshaw-game-with-smart-NPCs-events-SEO" target="_blank" rel="noopener noreferrer" style="color:#b3121b;font-weight:700">GitHub Repository ↗</a></p>`;
    } else {
      title.textContent = bn ? 'এক কাপ মালাই চা!' : 'One Cup of Malai Tea!';
      body.innerHTML = bn
        ? `<p>ঢাকার রাস্তায় জ্যামে বসে খেলার জন্য তৈরি! রাস্তায় নামুন, যাত্রী নামিয়ে লিথিয়াম ব্যাটারি আর সুন্দরবনের বাঘ হুড আনলক করুন।</p>`
        : `<p>Built for surviving Dhaka gridlock! Hit the road, drop off passengers, and unlock the Lithium pack & Sundarbans Tiger hood in the Garage.</p>`;
    }
    this.openModal('infoModal');
  }
}
