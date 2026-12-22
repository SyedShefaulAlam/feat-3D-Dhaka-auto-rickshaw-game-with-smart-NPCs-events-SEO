import * as THREE from 'three';
import {
  CameraMode,
  PASSENGER_TYPES,
  PassengerType,
  QualitySetting,
  RaceId,
  RACES,
  StandId,
  TimeOfDay,
  WeatherMode,
} from '../data/catalog';
import { VOICE_MEMES } from '../data/i18n';
import { sound } from '../audio/sound';
import { store } from '../state/store';
import {
  AnimalRig,
  AutoRig,
  buildAmbulance,
  buildAutoRickshaw,
  buildBike,
  buildBus,
  buildCar,
  buildCNG,
  buildCow,
  buildGoat,
  buildHuman,
  buildLeguna,
  buildMicrobus,
  buildNpcRickshaw,
  buildPaintedTruck,
  buildWeddingCar,
  HumanRig,
  HumanStyle,
} from './models';
import {
  computeMobChaseTarget,
  createDefaultTrafficAiState,
  SmartPedEntity,
  SmartTrafficEntity,
  stepSmartPedestrian,
  stepSmartTraffic,
  TrafficKind,
  triggerCrashFilming,
  triggerSoundBombScatter,
} from './npcAi';
import {
  detectBestQuality,
  disposeHierarchy,
  QUALITY_PRESETS,
  QualityConfig,
  ResolvedQuality,
  stepDownTier,
} from './quality';
import {
  createGpuRainSystem,
  createSkyDome,
  GpuRainHandle,
  SkyDomeHandle,
} from './shaders';
import { createPassengerBadgeTexture, createSmokePuffTexture } from './textures';
import { DhakaWorld } from './world';

export type EngineMode = 'menu' | 'garage' | 'playing' | 'cutscene' | 'paused' | 'gameover';

export interface HudSnapshot {
  mode: EngineMode;
  nationalLoss: number;
  combo: number;
  batteryPct: number;
  charging: boolean;
  wrongWay: boolean;
  speedKmh: number;
  mobChasing: number;
  mobClinging: number;
  mamaCost: number;
  busDangerLeft: number; // 0..1
  busDangerRight: number; // 0..1
  busBehindAlert: boolean;
  blockadeAhead: number | null;
  waitingPaxHint: {
    distMeters: number;
    fare: number;
    side: 'left' | 'right';
  } | null;
  bombCooldown: number; // 0..9s
  fps: number;
  resolvedQuality: ResolvedQuality;
  navTarget: {
    kind: 'charge' | 'mama' | 'dropoff' | 'race';
    distMeters: number;
    angleRad: number;
  } | null;
  passenger: {
    type: PassengerType;
    timeLeft: number;
    currentFare: number;
    crashes: number;
  } | null;
  race: {
    id: RaceId;
    elapsed: number;
    progress: number;
    shutterPct?: number;
  } | null;
  blackoutActive: boolean;
  nearMissStreak: number;
  activeEventBanner: {
    icon: string;
    textBn: string;
    textEn: string;
    tone: 'gold' | 'red' | 'blue' | 'pink';
  } | null;
}

export interface GameOverPayload {
  cause: 'mob' | 'bus' | 'race_win' | 'race_fail';
  nationalLoss: number;
  casesCount: number;
  snapshotDataUrl: string;
  stand: StandId;
  raceId?: RaceId;
  raceTime?: number;
  raceStars?: number;
  earnedDailyBonus?: boolean;
  isNewRecord: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onFloatingScore: (text: string, color: string) => void;
  onDialogue: (text: string) => void;
  onBreakingNews?: (headlineBn: string, headlineEn: string) => void;
  onAreaBanner?: (standId: StandId) => void;
  onCutsceneBanner?: (kind: 'bus' | 'mob' | null) => void;
  onGameOver: (payload: GameOverPayload) => void;
  onTaskCompleted: (taskId: string) => void;
}

type TrafficEntity = SmartTrafficEntity;

type AmbientPed = SmartPedEntity;

interface AnimalEntity {
  rig: AnimalRig;
  x: number;
  z: number;
  vx: number;
  vz: number;
  phase: number;
  hitCooldown: number;
  nearMissed: boolean;
  honkPauseTimer: number;
  crossingDir: -1 | 1;
}

interface ExhaustPuff {
  sprite: THREE.Sprite;
  active: boolean;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface MobEntity {
  rig: HumanRig;
  x: number;
  z: number;
  clinging: boolean;
  clingSlot: number;
  stunTimer: number;
  spawnDelay: number;
  speed: number;
}

interface RoadsidePassenger {
  type: PassengerType;
  rig: HumanRig;
  ring: THREE.Mesh;
  badge: THREE.Sprite;
  x: number;
  z: number;
}

interface PooledParticle {
  mesh: THREE.Mesh;
  active: boolean;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

const MAX_PARTICLE_POOL = 140;
const MAX_EXHAUST_POOL = 42;

export class BaperRastaEngine {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private world: DhakaWorld;
  private auto: AutoRig;
  private skyDome: SkyDomeHandle;
  private gpuRain: GpuRainHandle;

  // Quality & Performance Monitoring
  private qualitySetting: QualitySetting = 'auto';
  private quality: QualityConfig;
  private fpsSmoothed = 60;
  private frameCounter = 0;
  private perfWindowTime = 0;
  private perfWindowFrames = 0;
  private lowFpsStrikes = 0;

  // Lighting & Atmosphere
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private baseHemiIntensity = 1.08;
  private baseSunIntensity = 1.5;
  private isNight = false;
  private activeWeather: 'sunny' | 'fog' | 'rain' = 'sunny';

  // Simulation State
  private mode: EngineMode = 'menu';
  private animId = 0;
  private lastTime = 0;
  private elapsed = 0;

  // Player Physics
  private px = -7.5;
  private py = 0;
  private pz = 0;
  private pvy = 0;
  private yaw = 0;
  private speed = 0;
  private steerAngle = 0;
  private leanAngle = 0;
  private shakeTime = 0;
  private shakeIntensity = 0;
  private superBoostTimer = 0;
  private wheeliePitch = 0;
  private convoyTimer = 22;

  // Smooth Camera state (framerate-independent)
  private camLookTarget = new THREE.Vector3(-7.5, 1.35, -9);

  // Gameplay Resources & Cooldowns
  private nationalLoss = 0;
  private casesCount = 0;
  private combo = 0;
  private comboTimer = 0;
  private battery = 100;
  private charging = false;
  private mamaBribeCount = 0;
  private mamaRejectCooldown = 0;
  private pillarHitCooldown = 0;
  private bombCooldown = 0;
  private stopBeatdownTimer = 0;
  private taskDriveAccum = 0;
  private taskFloodAccum = 0;

  // Entities & Pre-Allocated Pools (Zero GC spikes!)
  private traffic: TrafficEntity[] = [];
  private mobs: MobEntity[] = [];
  private ambientPeds: AmbientPed[] = [];
  private baraatPeds: AmbientPed[] = [];
  private animals: AnimalEntity[] = [];
  private particlePool: PooledParticle[] = [];
  private particleCursor = 0;
  private exhaustPool: ExhaustPuff[] = [];
  private exhaustCursor = 0;
  private exhaustEmitAccum = 0;
  private bombRingMesh: THREE.Mesh;
  private bombRingLife = 0;
  private silentHornCooldown = 0;

  // Dynamic Dhaka Street Events, Near-Miss KERS & Airtime Stunts
  private blackoutTimer = 0;
  private blackoutCooldown = 60;
  private nearMissStreak = 0;
  private nearMissStreakTimer = 0;
  private nearMissVoiceCooldown = 0;
  private filmingVoiceCooldown = 0;
  private wasaVoiceCooldown = 0;
  private airtimeAccum = 0;
  private wasAirborne = false;

  // Dramatic 1.25s Crash / Beatdown Cutscene state
  private cutsceneCause: 'bus' | 'mob' = 'bus';
  private cutsceneTimer = 0;
  private cutsceneVehicle: TrafficEntity | null = null;
  private driverOrigPos = new THREE.Vector3();

  private waitingPassenger: RoadsidePassenger | null = null;
  private activePassenger: {
    type: PassengerType;
    timeLeft: number;
    currentFare: number;
    crashes: number;
    dropX: number;
    dropZ: number;
    dropBeacon: THREE.Group;
    seatedRig: HumanRig;
  } | null = null;
  private rivalAuto: THREE.Group | null = null;

  // Race state
  private currentRaceId: RaceId | null = null;
  private raceElapsed = 0;

  // Controls & Camera Orbit
  private keys = new Set<string>();
  private touchInput = { throttle: 0, brake: 0, steer: 0, boost: false };
  private orbitYaw = 0;
  private orbitPitch = 0.25;
  private garageYaw = 0.55;
  private garagePitch = 0.22;
  private dragging = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private rearLook = false;
  private hudEmitAccum = 0;

  // Minimap
  private minimapCtx: CanvasRenderingContext2D | null = null;

  // Preview override in Garage
  private previewCustomization: {
    board: string;
    hood: string;
    lights: string;
    sticker: string;
    parts: string;
    customName?: string;
  } | null = null;

  constructor(
    private canvas: HTMLCanvasElement,
    minimapCanvas: HTMLCanvasElement | null,
    private callbacks: EngineCallbacks
  ) {
    // preserveDrawingBuffer: false -> BIG FPS win on potato & integrated GPUs!
    // We render synchronously right before canvas.toDataURL() on crash.
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: window.devicePixelRatio <= 1.5,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });

    this.qualitySetting = store.get().quality;
    const initialTier: ResolvedQuality =
      this.qualitySetting === 'auto'
        ? detectBestQuality(this.renderer.getContext())
        : this.qualitySetting;
    this.quality = QUALITY_PRESETS[initialTier];

    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xc9b498);
    this.scene.fog = new THREE.FogExp2(0xc9b498, 0.0052);

    this.camera = new THREE.PerspectiveCamera(
      62,
      window.innerWidth / window.innerHeight,
      0.22,
      this.quality.farPlane
    );

    // Custom GLSL Atmospheric Dhaka Sky Dome
    this.skyDome = createSkyDome();
    this.scene.add(this.skyDome.mesh);

    this.hemiLight = new THREE.HemisphereLight(0xfff4e0, 0x3b332b, 1.0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff0d4, 1.5);
    this.sunLight.position.set(28, 48, 22);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 145;
    const d = 38;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // 100% GPU-Animated Rain Shader
    this.gpuRain = createGpuRainSystem(1200);
    this.scene.add(this.gpuRain.points);

    // Pre-allocated Particle Pool & Pooled Sound Bomb Ring (zero runtime GPU allocations!)
    const pGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    pGeo.userData.shared = true;
    for (let i = 0; i < MAX_PARTICLE_POOL; i++) {
      const m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: 0xffcb1f }));
      m.visible = false;
      this.scene.add(m);
      this.particlePool.push({ mesh: m, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
    }

    // Pre-allocated Soft Billowing Diesel Smoke Sprite Pool for Buses & Painted Trucks (Zero GC!)
    const smokeTex = createSmokePuffTexture();
    for (let i = 0; i < MAX_EXHAUST_POOL; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: smokeTex,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        })
      );
      sp.visible = false;
      this.scene.add(sp);
      this.exhaustPool.push({ sprite: sp, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
    }

    const ringGeo = new THREE.RingGeometry(1.4, 2.3, 24);
    ringGeo.userData.shared = true;
    this.bombRingMesh = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0x2ee6ff, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    this.bombRingMesh.rotation.x = -Math.PI / 2;
    this.bombRingMesh.visible = false;
    this.scene.add(this.bombRingMesh);

    this.world = new DhakaWorld(this.scene, this.quality);
    this.auto = buildAutoRickshaw();
    this.driverOrigPos.copy(this.auto.driverGroup.position);
    this.scene.add(this.auto.root);

    if (minimapCanvas) {
      this.minimapCtx = minimapCanvas.getContext('2d');
    }

    this.applyQualityConfig(this.quality, false);
    this.syncCustomizationFromStore();
    this.applyEnvironment(store.get().timeOfDay, store.get().weather);
    this.enterMenu();
    this.bindEvents();

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  setQuality(setting: QualitySetting) {
    this.qualitySetting = setting;
    this.lowFpsStrikes = 0;
    const tier: ResolvedQuality =
      setting === 'auto' ? detectBestQuality(this.renderer.getContext()) : setting;
    this.applyQualityConfig(QUALITY_PRESETS[tier], true);
  }

  getResolvedQuality(): ResolvedQuality {
    return this.quality.tier;
  }

  private applyQualityConfig(q: QualityConfig, rebuildRoadIfNeeded: boolean) {
    const prevTier = this.quality.tier;
    this.quality = q;

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.maxDpr));
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    this.renderer.shadowMap.enabled = q.shadows;
    this.renderer.shadowMap.type = q.shadowType;
    this.sunLight.castShadow = q.shadows;
    if (q.shadows) {
      if (this.sunLight.shadow.mapSize.width !== q.shadowMapSize) {
        this.sunLight.shadow.mapSize.set(q.shadowMapSize, q.shadowMapSize);
        this.sunLight.shadow.map?.dispose();
        this.sunLight.shadow.map = null;
      }
    }

    this.camera.far = q.farPlane;
    this.camera.updateProjectionMatrix();

    this.skyDome.mesh.visible = q.useSkyShader;
    this.gpuRain.setActiveCount(q.rainCount);
    this.world.applyQuality(q);

    // If quality changed while on Menu/Garage, refresh world materials cleanly
    if (rebuildRoadIfNeeded && prevTier !== q.tier && (this.mode === 'menu' || this.mode === 'garage')) {
      if (this.mode === 'menu') this.enterMenu();
      else this.enterGarage();
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  private onResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality.maxDpr));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  private onBlur = () => {
    this.keys.clear();
    this.touchInput = { throttle: 0, brake: 0, steer: 0, boost: false };
    this.dragging = false;
    this.rearLook = false;
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.onBlur();
      sound.updateMotor(0, false, false);
    } else {
      this.lastTime = performance.now();
    }
  };

  private onPointerDown = (e: PointerEvent) => {
    sound.unlock();
    this.dragging = true;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.dragging) return;
    const dx = e.clientX - this.lastDragX;
    const dy = e.clientY - this.lastDragY;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;

    if (this.mode === 'garage') {
      this.garageYaw -= dx * 0.0085;
      this.garagePitch = Math.max(0.08, Math.min(0.68, this.garagePitch + dy * 0.005));
    } else if (this.mode === 'playing') {
      this.orbitYaw -= dx * 0.006;
      this.orbitPitch = Math.max(0.08, Math.min(0.7, this.orbitPitch + dy * 0.004));
    }
  };

  private onPointerUp = () => {
    this.dragging = false;
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    sound.unlock();
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      if (this.mode === 'playing') e.preventDefault();
    }
    this.keys.add(code);

    if (this.mode !== 'playing') return;

    if (code === 'KeyH') this.triggerHorn();
    if (code === 'KeyB') this.triggerSoundBomb();
    if (code === 'KeyV') this.rearLook = true;
    if (code === 'KeyC') {
      const order: CameraMode[] = ['mid', 'far', 'fpv'];
      const cur = store.get().camera;
      const next = order[(order.indexOf(cur) + 1) % order.length];
      store.update({ camera: next });
      sound.playClick();
    }
    if (code === 'KeyM') {
      const next = !store.get().soundOn;
      store.update({ soundOn: next });
      sound.setEnabled(next);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    if (e.code === 'KeyV') this.rearLook = false;
  };

  setTouchInput(patch: Partial<typeof this.touchInput>) {
    this.touchInput = { ...this.touchInput, ...patch };
  }

  triggerHorn() {
    if (this.mode !== 'playing') return;
    sound.playHorn();
    const lang = store.get().lang;

    // 1. Nudge nearby lighter traffic out of the lane
    for (const t of this.traffic) {
      const dz = t.z - this.pz;
      const dx = t.x - this.px;
      if (Math.abs(dz) < 26 && Math.abs(dx) < 6 && t.kind !== 'bus' && t.kind !== 'truck') {
        t.vx += (dx >= 0 ? 1 : -1) * 3.5;
      }
    }

    // 2. Make nearby jaywalkers flinch/leap back toward the footpath!
    for (const ped of this.ambientPeds) {
      if (ped.knockedDown) continue;
      if (Math.abs(ped.z - this.pz) < 24 && Math.abs(ped.x - this.px) < 6.5) {
        ped.vx = ped.x >= this.px ? 5.2 : -5.2;
        ped.rig.leftArm.rotation.x = -2.6;
        ped.rig.rightArm.rotation.x = -2.6;
      }
    }

    // 3. Silent Zone Footbridge Violation ("নীরব এলাকায় হর্ন বাজানো নিষেধ!")
    if (this.silentHornCooldown <= 0 && !this.currentRaceId) {
      for (const c of this.world.chunks) {
        for (const sz of c.silentZoneZs) {
          if (Math.abs(this.pz - sz) < 18) {
            this.silentHornCooldown = 5.0;
            this.addDamageScore(500, this.px, this.pz, '🔇 ');
            this.callbacks.onDialogue(
              lang === 'bn'
                ? 'নীরব এলাকায় হর্ন বাজানো নিষেধ! আরও জোরে বাজান!'
                : 'No-Horn Silent Zone violated! Honk louder!'
            );
            break;
          }
        }
      }
    }

    // 4. Protest Blockade Reaction ("হর্ন দিলে দাবি দ্বিগুণ!")
    for (const c of this.world.chunks) {
      for (const blk of c.blockades) {
        if (!blk.smashed && !blk.hornTriggered && Math.abs(this.pz - blk.z) < 34) {
          blk.hornTriggered = true;
          this.callbacks.onDialogue(
            lang === 'bn'
              ? 'আন্দোলনকারী: হর্ন দিলে দাবি দ্বিগুণ! চা দুই কাপ চাই!'
              : 'Protesters: Honk again and our demands double!'
          );
          this.callbacks.onFloatingScore(lang === 'bn' ? '📢 দাবি দ্বিগুণ!' : '📢 DEMANDS ×2!', '#ffcb1f');
        }
      }
    }

    // 5. Cow / Goat Honk Reaction (pause & shake head + "মোওও!")
    for (const a of this.animals) {
      if (Math.abs(a.z - this.pz) < 26 && Math.abs(a.x - this.px) < 10) {
        a.honkPauseTimer = 1.8;
        this.emitVoice('cow');
        break;
      }
    }

    // 6. Wedding Baraat Horn Salute (+৳500 cheer!)
    let baraatSaluted = false;
    for (const bp of this.baraatPeds) {
      if (!bp.knockedDown && !bp.cheered && Math.abs(bp.z - this.pz) < 34) {
        bp.cheered = true;
        baraatSaluted = true;
      }
    }
    if (!baraatSaluted) {
      for (const t of this.traffic) {
        if (t.kind === 'wedding' && !t.nearMissed && Math.abs(t.z - this.pz) < 32) {
          t.nearMissed = true;
          baraatSaluted = true;
          break;
        }
      }
    }
    if (baraatSaluted) {
      sound.playCash();
      this.addDamageScore(500, this.px, this.pz, lang === 'bn' ? '🎺 বরযাত্রী সালাম! ' : '🎺 BARAAT SALUTE! ');
      this.callbacks.onDialogue(
        lang === 'bn'
          ? 'বরযাত্রী: শাবাশ! বিয়েবাড়ির কাচ্চি খেয়ে যাইও ভাই!'
          : 'Baraat: Bravo! Stay for the wedding kacchi!'
      );
    }
  }

  triggerSoundBomb() {
    if (this.mode !== 'playing' || this.bombCooldown > 0) return;
    this.bombCooldown = 9;
    sound.playSoundBomb();
    this.shakeTime = 0.45;
    this.shakeIntensity = 0.42;
    this.emitVoice('bomb');

    // Reuse pooled Sound Bomb shockwave ring!
    this.bombRingMesh.visible = true;
    this.bombRingMesh.position.set(this.px, 0.35, this.pz);
    this.bombRingMesh.scale.setScalar(1);
    (this.bombRingMesh.material as THREE.MeshBasicMaterial).opacity = 0.9;
    this.bombRingLife = 0.45;

    let shook = 0;
    for (const m of this.mobs) {
      const dist = Math.hypot(m.x - this.px, m.z - this.pz);
      if (m.clinging || dist < 18) {
        if (m.clinging) shook++;
        m.clinging = false;
        m.stunTimer = 4.0;
        const angle = Math.atan2(m.z - this.pz, m.x - this.px);
        m.x += Math.cos(angle) * 5;
        m.z += Math.sin(angle) * 5;
      }
    }
    this.stopBeatdownTimer = 0;
    if (shook > 0) this.progressTask('shakeOffMob', 1);

    // Scatter nearby ambient & baraat pedestrians away from the Sound Bomb blast!
    triggerSoundBombScatter(this.ambientPeds, this.px, this.pz, 24);
    triggerSoundBombScatter(this.baraatPeds, this.px, this.pz, 24);
  }

  syncCustomizationFromStore() {
    const st = store.get();
    this.previewCustomization = null;
    this.auto.applyCustomization({
      ...st.equipped,
      customName: st.customBoardName || st.driverName || 'আপনার নাম',
    });
  }

  previewGarageItem(
    patch: Partial<{ board: string; hood: string; lights: string; sticker: string; parts: string; customName: string }>
  ) {
    const st = store.get();
    this.previewCustomization = {
      ...st.equipped,
      customName: st.customBoardName || st.driverName || 'আপনার নাম',
      ...patch,
    };
    this.auto.applyCustomization(this.previewCustomization);
  }

  applyEnvironment(timeSetting: TimeOfDay, weatherSetting: WeatherMode) {
    const actualTime: Exclude<TimeOfDay, 'auto'> =
      timeSetting === 'auto'
        ? (['morning', 'afternoon', 'evening', 'night'] as const)[Math.floor(Math.random() * 4)]
        : timeSetting;
    const actualWeather: Exclude<WeatherMode, 'auto'> =
      weatherSetting === 'auto'
        ? (['sunny', 'sunny', 'fog', 'rain'] as const)[Math.floor(Math.random() * 4)]
        : weatherSetting;

    this.activeWeather = actualWeather;
    this.isNight = actualTime === 'night';

    const skyMap: Record<
      Exclude<TimeOfDay, 'auto'>,
      {
        bg: number;
        top: number;
        horizon: number;
        sunCol: number;
        sunDir: [number, number, number];
        hemiSky: number;
        hemiGround: number;
        sunInt: number;
      }
    > = {
      morning: {
        bg: 0xd4e2ec,
        top: 0x5da4e0,
        horizon: 0xf4f0e4,
        sunCol: 0xfffaf0,
        sunDir: [0.55, 0.48, -0.68],
        hemiSky: 0xffffff,
        hemiGround: 0x7a7e82,
        sunInt: 1.9,
      },
      afternoon: {
        bg: 0xcad8e2,
        top: 0x5c9cd8,
        horizon: 0xede6d8,
        sunCol: 0xfff4dd,
        sunDir: [0.35, 0.68, -0.64],
        hemiSky: 0xfffaf2,
        hemiGround: 0x767a80,
        sunInt: 1.95,
      },
      evening: {
        bg: 0x585e78,
        top: 0x2d3559,
        horizon: 0xd8968c,
        sunCol: 0xffc494,
        sunDir: [-0.45, 0.24, -0.86],
        hemiSky: 0xd8d6ec,
        hemiGround: 0x5c5e68,
        sunInt: 1.48,
      },
      night: {
        bg: 0x162034,
        top: 0x0b1224,
        horizon: 0x2a3958,
        sunCol: 0xc0d8ff,
        sunDir: [0.35, 0.55, -0.76],
        hemiSky: 0x627da8,
        hemiGround: 0x2c3038,
        sunInt: 0.85,
      },
    };

    const p = skyMap[actualTime];
    let bgColor = p.bg;
    let fogDensity = actualTime === 'night' ? 0.0068 : 0.0042;
    let cloudCover = 0.38;

    if (actualWeather === 'fog') {
      bgColor = actualTime === 'night' ? 0x1c2430 : 0xc6cdc6;
      fogDensity = 0.0135;
      cloudCover = 0.68;
    } else if (actualWeather === 'rain') {
      bgColor = actualTime === 'night' ? 0x0d131f : 0x6f7f8c;
      fogDensity = 0.0085;
      cloudCover = 0.82;
    }

    // Update GLSL Sky Dome uniforms
    this.skyDome.uniforms.uTopColor.value.setHex(actualWeather === 'rain' ? bgColor : p.top);
    this.skyDome.uniforms.uHorizonColor.value.setHex(actualWeather === 'fog' ? bgColor : p.horizon);
    this.skyDome.uniforms.uSunColor.value.setHex(p.sunCol);
    this.skyDome.uniforms.uSunDir.value.set(...p.sunDir).normalize();
    this.skyDome.uniforms.uNight.value = actualTime === 'night' ? 1.0 : actualTime === 'evening' ? 0.25 : 0.0;
    this.skyDome.uniforms.uCloudCover.value = cloudCover;

    this.scene.background = new THREE.Color(bgColor);
    this.scene.fog = new THREE.FogExp2(bgColor, fogDensity);
    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = actualTime === 'night' ? 0.68 : 1.08;
    this.sunLight.color.setHex(p.sunCol);
    this.sunLight.intensity = actualWeather === 'rain' ? p.sunInt * 0.65 : p.sunInt;
    this.baseHemiIntensity = this.hemiLight.intensity;
    this.baseSunIntensity = this.sunLight.intensity;
    this.gpuRain.points.visible = actualWeather === 'rain';
  }

  private clearDynamicEntities() {
    for (const t of this.traffic) {
      disposeHierarchy(t.mesh, true);
      this.scene.remove(t.mesh);
    }
    this.traffic = [];
    for (const m of this.mobs) {
      disposeHierarchy(m.rig.group, true);
      this.scene.remove(m.rig.group);
    }
    this.mobs = [];
    for (const ped of this.ambientPeds) {
      disposeHierarchy(ped.rig.group, true);
      disposeHierarchy(ped.starsGroup, true);
      this.scene.remove(ped.rig.group);
      this.scene.remove(ped.starsGroup);
    }
    this.ambientPeds = [];
    for (const bp of this.baraatPeds) {
      disposeHierarchy(bp.rig.group, true);
      disposeHierarchy(bp.starsGroup, true);
      this.scene.remove(bp.rig.group);
      this.scene.remove(bp.starsGroup);
    }
    this.baraatPeds = [];
    for (const a of this.animals) {
      disposeHierarchy(a.rig.group, true);
      this.scene.remove(a.rig.group);
    }
    this.animals = [];
    for (const p of this.particlePool) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const ex of this.exhaustPool) {
      ex.active = false;
      ex.sprite.visible = false;
    }
    this.cutsceneVehicle = null;
    this.callbacks.onCutsceneBanner?.(null);
    this.auto.driverGroup.position.copy(this.driverOrigPos);
    this.auto.driverGroup.rotation.set(0, 0, 0);
    this.bombRingMesh.visible = false;
    this.bombRingLife = 0;

    if (this.waitingPassenger) {
      disposeHierarchy(this.waitingPassenger.rig.group, true);
      disposeHierarchy(this.waitingPassenger.ring, true);
      (this.waitingPassenger.badge.material as THREE.SpriteMaterial).map?.dispose();
      this.waitingPassenger.badge.material.dispose();
      this.scene.remove(this.waitingPassenger.rig.group);
      this.scene.remove(this.waitingPassenger.ring);
      this.scene.remove(this.waitingPassenger.badge);
      this.waitingPassenger = null;
    }
    if (this.activePassenger) {
      disposeHierarchy(this.activePassenger.dropBeacon, true);
      disposeHierarchy(this.activePassenger.seatedRig.group, true);
      this.scene.remove(this.activePassenger.dropBeacon);
      this.auto.passengerSeatAnchor.remove(this.activePassenger.seatedRig.group);
      this.activePassenger = null;
    }
    if (this.rivalAuto) {
      disposeHierarchy(this.rivalAuto, true);
      this.scene.remove(this.rivalAuto);
      this.rivalAuto = null;
    }
  }

  enterMenu() {
    this.mode = 'menu';
    this.currentRaceId = null;
    this.rearLook = false;
    this.auto.driverGroup.visible = true;
    this.camera.fov = 62;
    this.camera.updateProjectionMatrix();
    this.clearDynamicEntities();
    this.syncCustomizationFromStore();
    this.world.buildDhaka(store.get().stand);
    this.px = -7.5;
    this.py = 0;
    this.pz = 0;
    this.pvy = 0;
    this.yaw = 0;
    this.speed = 11;
    this.auto.hoodPivot.rotation.x = 0;
    this.auto.body.rotation.set(0, 0, 0);
    this.spawnInitialTraffic(this.quality.trafficCount);
    sound.updateMotor(0, false, false);
  }

  enterGarage() {
    this.mode = 'garage';
    this.currentRaceId = null;
    this.rearLook = false;
    this.auto.driverGroup.visible = true;
    this.camera.fov = 56;
    this.camera.updateProjectionMatrix();
    this.clearDynamicEntities();
    this.world.buildDhaka(store.get().stand);
    this.px = -7.5;
    this.py = 0;
    this.pz = 0;
    this.yaw = 0;
    this.speed = 0;
    this.garageYaw = 0.65;
    this.garagePitch = 0.24;
    this.auto.hoodPivot.rotation.x = 0;
    this.auto.body.rotation.set(0, 0, 0);
    this.auto.root.position.set(this.px, 0, this.pz);
    this.auto.root.rotation.set(0, 0, 0);
    this.applyEnvironment('evening', 'sunny');
    sound.updateMotor(0, false, false);
  }

  startFreeRoam() {
    sound.unlock();
    this.mode = 'playing';
    this.currentRaceId = null;
    this.rearLook = false;
    this.clearDynamicEntities();
    this.syncCustomizationFromStore();
    const st = store.get();
    this.applyEnvironment(st.timeOfDay, st.weather);
    this.world.buildDhaka(st.stand);
    this.resetRunVars(-7.5);
    this.spawnInitialTraffic(this.quality.trafficCount);
    this.spawnAmbientPedestrians();
    this.spawnAnimals();
    this.spawnWaitingPassenger();
    this.callbacks.onAreaBanner?.(this.world.stand);
    this.emitHud();
  }

  startRace(raceId: RaceId) {
    sound.unlock();
    const raceInfo = RACES.find((r) => r.id === raceId)!;
    this.mode = 'playing';
    this.currentRaceId = raceId;
    this.raceElapsed = 0;
    this.rearLook = false;
    this.clearDynamicEntities();
    this.syncCustomizationFromStore();
    const st = store.get();
    this.applyEnvironment(
      raceId === 'future_park' ? 'morning' : st.timeOfDay,
      raceId === 'future_park' ? 'sunny' : st.weather
    );
    this.world.buildRace(raceId, raceInfo.lengthMeters);
    this.resetRunVars(raceId === 'don_vs_mama' ? -7.5 : raceId === 'tesla_vs_plane' ? -6.5 : 0);

    if (raceId === 'don_vs_mama') {
      this.spawnInitialTraffic(Math.min(14, this.quality.trafficCount));
      this.rivalAuto = buildNpcRickshaw(3);
      this.rivalAuto.position.set(-4.2, 0, -14);
      this.scene.add(this.rivalAuto);
    } else if (raceId === 'future_park') {
      // Spawn mall mob 14m behind so player has fair runway to accelerate!
      for (let i = 0; i < 4; i++) {
        this.spawnMobChaser(-2.4 + i * 1.6, 14 + i * 2.4, 1.2);
      }
    }
    this.emitHud();
  }

  private resetRunVars(startX: number) {
    this.px = startX;
    this.py = 0;
    this.pz = 0;
    this.pvy = 0;
    this.yaw = 0;
    this.speed = 0;
    this.steerAngle = 0;
    this.leanAngle = 0;
    this.orbitYaw = 0;
    this.orbitPitch = 0.25;
    this.nationalLoss = 0;
    this.casesCount = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.battery = 100;
    this.charging = false;
    this.mamaBribeCount = 0;
    this.mamaRejectCooldown = 0;
    this.pillarHitCooldown = 0;
    this.silentHornCooldown = 0;
    this.bombCooldown = 0;
    this.stopBeatdownTimer = 0;
    this.superBoostTimer = 0;
    this.wheeliePitch = 0;
    this.convoyTimer = 18;
    this.blackoutTimer = 0;
    this.blackoutCooldown = 55 + Math.random() * 20;
    this.nearMissStreak = 0;
    this.nearMissStreakTimer = 0;
    this.nearMissVoiceCooldown = 0;
    this.filmingVoiceCooldown = 0;
    this.wasaVoiceCooldown = 0;
    this.airtimeAccum = 0;
    this.wasAirborne = false;
    this.taskDriveAccum = 0;
    this.taskFloodAccum = 0;
    this.cutsceneVehicle = null;
    this.callbacks.onCutsceneBanner?.(null);
    this.auto.driverGroup.visible = true;
    this.auto.driverGroup.position.copy(this.driverOrigPos);
    this.auto.driverGroup.rotation.set(0, 0, 0);
    this.auto.hoodPivot.rotation.x = 0;
    this.auto.body.rotation.set(0, 0, 0);
    this.auto.root.position.set(this.px, 0, this.pz);
    this.auto.root.rotation.set(0, 0, 0);
    this.camera.fov = 62;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(this.px, 3.6, this.pz + 6.4);
    this.camLookTarget.set(this.px, 1.35, this.pz - 9);
  }

  pause() {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    sound.updateMotor(0, false, false);
  }

  resume() {
    if (this.mode !== 'paused') return;
    this.mode = 'playing';
    this.lastTime = performance.now();
  }

  getMode(): EngineMode {
    return this.mode;
  }

  private findClearSpawnZ(laneX: number, preferredZ: number, minGap = 18): number {
    let z = preferredZ;
    for (let attempt = 0; attempt < 6; attempt++) {
      let conflict = false;
      for (const other of this.traffic) {
        if (Math.abs(other.x - laneX) < 2.2 && Math.abs(other.z - z) < minGap) {
          conflict = true;
          break;
        }
      }
      if (!conflict) return z;
      z -= minGap + 6;
    }
    return z;
  }

  private spawnInitialTraffic(count = 16) {
    for (let i = 0; i < count; i++) {
      this.spawnTrafficVehicle(this.pz - 42 - i * 24 - Math.random() * 12);
    }
  }

  private attachPoliceStrobes(mesh: THREE.Group) {
    const strobes: THREE.Mesh[] = [];
    for (const c of mesh.children) {
      if (c instanceof THREE.Mesh && c.position.y > 1.95 && Math.abs(c.position.x) > 0.2) {
        strobes.push(c);
      }
    }
    if (strobes.length >= 2) {
      strobes.sort((a, b) => a.position.x - b.position.x);
      strobes[0].material = new THREE.MeshBasicMaterial({ color: 0xff1e27 });
      strobes[1].material = new THREE.MeshBasicMaterial({ color: 0x2e7bff });
      mesh.userData.strobeL = strobes[0];
      mesh.userData.strobeR = strobes[1];
    }
  }

  private spawnTrafficVehicle(preferredZ: number) {
    const isOncoming = Math.random() < 0.44;
    const laneChoices = isOncoming ? [3.6, 7.4, 10.8] : [-10.8, -7.4, -3.6];
    const x = laneChoices[Math.floor(Math.random() * laneChoices.length)];
    const zPos = this.findClearSpawnZ(x, preferredZ, 20);
    const r = Math.random();

    let kind: TrafficKind = 'car';
    let mesh: THREE.Group;
    let dangerRing: THREE.Mesh | undefined;
    let halfW = 1.05;
    let halfL = 2.15;
    let baseSpeed = 12 + Math.random() * 6;
    let baseValue = 350;

    if (r < 0.11) {
      kind = 'bus';
      const b = buildBus(Math.floor(Math.random() * 4));
      mesh = b.group;
      dangerRing = b.dangerRing;
      halfW = 1.42;
      halfL = 4.35;
      baseSpeed = 14.5 + Math.random() * 4.5;
      baseValue = 0;
    } else if (r < 0.18) {
      kind = 'truck';
      const tr = buildPaintedTruck();
      mesh = tr.group;
      dangerRing = tr.dangerRing;
      halfW = 1.42;
      halfL = 4.35;
      baseSpeed = 13.5 + Math.random() * 3.8;
      baseValue = 0;
    } else if (r < 0.26) {
      kind = 'leguna';
      mesh = buildLeguna();
      halfW = 1.02;
      halfL = 2.45;
      baseSpeed = 13 + Math.random() * 5;
      baseValue = 600;
    } else if (r < 0.34) {
      kind = 'microbus';
      mesh = buildMicrobus(false);
      halfW = 1.08;
      halfL = 2.35;
      baseSpeed = 14.5 + Math.random() * 4.5;
      baseValue = 550;
    } else if (r < 0.39) {
      kind = 'police';
      mesh = buildMicrobus(true);
      this.attachPoliceStrobes(mesh);
      halfW = 1.08;
      halfL = 2.35;
      baseSpeed = 16 + Math.random() * 4;
      baseValue = 1000;
    } else if (r < 0.44) {
      kind = 'ambulance';
      mesh = buildAmbulance();
      halfW = 1.08;
      halfL = 2.45;
      baseSpeed = 19 + Math.random() * 4;
      baseValue = 1100;
    } else if (r < 0.5) {
      kind = 'vip';
      mesh = buildCar(0x14161b, true);
      baseSpeed = 18 + Math.random() * 4;
      baseValue = 1200;
    } else if (r < 0.65) {
      kind = 'car';
      const cols = [0xe8e4dc, 0x9aa4b0, 0x2a4d8f, 0x8f2424, 0x3b3e42];
      mesh = buildCar(cols[Math.floor(Math.random() * cols.length)]);
      baseValue = 450;
    } else if (r < 0.8) {
      kind = 'cng';
      mesh = buildCNG();
      halfW = 0.85;
      halfL = 1.4;
      baseSpeed = 11 + Math.random() * 4;
      baseValue = 300;
    } else if (r < 0.91) {
      kind = 'bike';
      mesh = buildBike(Math.random() < 0.5 ? 0xc81c2b : 0x1a1c22);
      halfW = 0.55;
      halfL = 0.95;
      baseSpeed = 15 + Math.random() * 5;
      baseValue = 250;
      // 20% chance of iconic Dhaka Wrong-Way Motorbike rider heading straight at you on YOUR left side!
      if (!isOncoming && Math.random() < 0.2) {
        mesh.rotation.y = Math.PI;
        mesh.position.set(x, 0, zPos);
        this.scene.add(mesh);
        this.traffic.push({
          kind,
          mesh,
          x,
          z: zPos,
          speed: baseSpeed * 0.9,
          halfW,
          halfL,
          hitCount: 0,
          hitCooldown: 0,
          vx: 0,
          vz: 0,
          rotVel: 0,
          baseValue: 400,
          ...createDefaultTrafficAiState(x, kind),
        });
        return;
      }
    } else {
      kind = 'rickshaw';
      mesh = buildNpcRickshaw(Math.floor(Math.random() * 5));
      halfW = 0.78;
      halfL = 1.2;
      baseSpeed = 6 + Math.random() * 3;
      baseValue = 200;
    }

    mesh.position.set(x, 0, zPos);
    if (isOncoming) mesh.rotation.y = Math.PI;
    this.scene.add(mesh);

    this.traffic.push({
      kind,
      mesh,
      dangerRing,
      x,
      z: zPos,
      speed: isOncoming ? baseSpeed : -baseSpeed,
      halfW,
      halfL,
      hitCount: 0,
      hitCooldown: 0,
      vx: 0,
      vz: 0,
      rotVel: 0,
      baseValue,
      ...createDefaultTrafficAiState(x, kind),
    });
  }

  private spawnVipConvoy() {
    const zLead = this.pz - 150;
    const convoyLane = -7.4;
    const vipMesh = buildCar(0x14161b, true);
    vipMesh.position.set(convoyLane, 0, zLead);
    this.scene.add(vipMesh);
    this.traffic.push({
      kind: 'vip',
      mesh: vipMesh,
      x: convoyLane,
      z: zLead,
      speed: -22,
      halfW: 1.05,
      halfL: 2.15,
      hitCount: 0,
      hitCooldown: 0,
      vx: 0,
      vz: 0,
      rotVel: 0,
      baseValue: 2000,
      ...createDefaultTrafficAiState(convoyLane, 'vip'),
    });
    // 4 escort bikes flanking the VIP black SUV!
    [
      [-2.2, -5.5],
      [2.2, -5.5],
      [-2.2, 5.5],
      [2.2, 5.5],
    ].forEach(([ox, oz]) => {
      const bm = buildBike(0x1a345c);
      bm.position.set(convoyLane + ox, 0, zLead + oz);
      this.scene.add(bm);
      this.traffic.push({
        kind: 'bike',
        mesh: bm,
        x: convoyLane + ox,
        z: zLead + oz,
        speed: -22,
        halfW: 0.55,
        halfL: 0.95,
        hitCount: 0,
        hitCooldown: 0,
        vx: 0,
        vz: 0,
        rotVel: 0,
        baseValue: 500,
        ...createDefaultTrafficAiState(convoyLane + ox, 'bike'),
      });
    });
    this.callbacks.onBreakingNews?.(
      'সড়কে ভিআইপি প্রটোকল বহর! সাধারণ জনগণকে সাইড দেওয়ার অনুরোধ!',
      'VIP protocol convoy speeding down the avenue — clear the lane!'
    );
  }

  private spawnMobChaser(
    x: number,
    z: number,
    spawnDelay = 0.85,
    asProtester = false,
    customStyle?: HumanStyle
  ) {
    if (this.mobs.length >= 8) return;
    const shirts = [0xd8432b, 0x2665b8, 0xf2ebd9, 0x1c7a48, 0x9c32a8, 0xd49b1a];
    const pants = [0x1c2838, 0x165e39, 0x453930, 0x242428];
    const isCop = customStyle === 'cop';
    const style: HumanStyle = customStyle ?? (asProtester ? 'protester' : 'normal');
    const rig = buildHuman(
      shirts[Math.floor(Math.random() * shirts.length)],
      pants[Math.floor(Math.random() * pants.length)],
      isCop,
      style,
      Math.floor(Math.random() * 4)
    );
    rig.group.position.set(x, 0, z);
    this.scene.add(rig.group);
    this.mobs.push({
      rig,
      x,
      z,
      clinging: false,
      clingSlot: (this.mobs.length % 3) - 1,
      stunTimer: 0,
      spawnDelay,
      speed: 14.0 + Math.random() * 2.8,
    });
  }

  private createKnockdownStars(): THREE.Group {
    const g = new THREE.Group();
    const starGeo = new THREE.OctahedronGeometry(0.18, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffe01b });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const s = new THREE.Mesh(starGeo, starMat);
      s.position.set(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45);
      g.add(s);
    }
    g.visible = false;
    return g;
  }

  private spawnAmbientPedestrians() {
    if (this.currentRaceId) return;
    const count =
      this.quality.tier === 'potato'
        ? 6
        : this.quality.tier === 'low'
        ? 9
        : this.quality.tier === 'medium'
        ? 13
        : 16;
    const styles: HumanStyle[] = ['normal', 'tupi', 'burqa', 'umbrella', 'hawker', 'normal'];
    const shirts = [0xe8961c, 0x2665b8, 0xf2ebd9, 0x1c7a48, 0xd8432b, 0x8e44ad];
    const pants = [0x1c2838, 0x165e39, 0x3b3530, 0x242428];

    for (let i = 0; i < count; i++) {
      const jaywalker = i % 4 === 0;
      const side = i % 2 === 0 ? -1 : 1;
      const style = styles[i % styles.length];
      const rig = buildHuman(
        shirts[i % shirts.length],
        pants[i % pants.length],
        false,
        style
      );
      const x = jaywalker ? (side < 0 ? -12.6 : 12.6) : side * (14.4 + (i % 3) * 0.65);
      const z = this.pz - 26 - i * 16 - Math.random() * 10;
      rig.group.position.set(x, jaywalker ? 0 : 0.26, z);
      this.scene.add(rig.group);

      const starsGroup = this.createKnockdownStars();
      this.scene.add(starsGroup);

      this.ambientPeds.push({
        rig,
        style,
        x,
        z,
        vx: jaywalker ? (side < 0 ? 1.8 : -1.8) : 0,
        vz: jaywalker ? 0 : (i % 3 === 0 ? 1.8 : -1.8),
        jaywalker,
        knockedDown: false,
        knockTimer: 0,
        starsGroup,
        phase: Math.random() * Math.PI * 2,
        filmingTimer: 0,
        filmTargetX: 0,
        filmTargetZ: 0,
        scatterTimer: 0,
      });
    }
  }

  private spawnAnimals() {
    if (this.currentRaceId) return;
    const count = this.quality.tier === 'potato' || this.quality.tier === 'low' ? 2 : 4;
    for (let i = 0; i < count; i++) {
      const isCow = i % 2 === 0;
      const rig = isCow ? buildCow(i) : buildGoat(i);
      const fromLeft = i % 2 === 0;
      const x = fromLeft ? -11.6 : 11.6;
      const z = this.pz - 52 - i * 52 - Math.random() * 20;
      const crossingDir: -1 | 1 = fromLeft ? 1 : -1;
      rig.group.position.set(x, 0.02, z);
      rig.group.rotation.y = crossingDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      this.scene.add(rig.group);
      this.animals.push({
        rig,
        x,
        z,
        vx: crossingDir * (isCow ? 1.55 : 2.15),
        vz: (Math.random() - 0.5) * 0.6,
        phase: Math.random() * Math.PI * 2,
        hitCooldown: 0,
        nearMissed: false,
        honkPauseTimer: 0,
        crossingDir,
      });
    }
  }

  private notifyCrashFilming(x: number, z: number) {
    if (this.currentRaceId) return;
    const filmers = triggerCrashFilming(this.ambientPeds, x, z, 22);
    if (filmers > 0 && this.filmingVoiceCooldown <= 0 && Math.random() < 0.45) {
      this.filmingVoiceCooldown = 8.0;
      this.emitVoice('filming');
    }
  }

  private spawnExhaustPuff(x: number, y: number, z: number, vz: number) {
    const cap = this.quality.tier === 'potato' ? 16 : MAX_EXHAUST_POOL;
    const slot = this.exhaustPool[this.exhaustCursor % cap];
    this.exhaustCursor = (this.exhaustCursor + 1) % cap;
    slot.active = true;
    slot.sprite.visible = true;
    slot.sprite.position.set(x, y, z);
    slot.sprite.scale.set(1.25, 1.25, 1);
    (slot.sprite.material as THREE.SpriteMaterial).opacity = 0.78;
    slot.vx = (Math.random() - 0.5) * 1.1;
    slot.vy = 1.4 + Math.random() * 1.2;
    slot.vz = vz;
    slot.life = 1.1 + Math.random() * 0.4;
    slot.maxLife = slot.life;
  }

  private spawnWaitingPassenger() {
    if (this.waitingPassenger || this.activePassenger || this.currentRaceId) return;
    const type = PASSENGER_TYPES[Math.floor(Math.random() * PASSENGER_TYPES.length)];
    const rig = buildHuman(type.shirtColor, 0x232d3b);
    const x = -13.1;
    const z = this.pz - 65 - Math.random() * 65;
    rig.group.position.set(x, 0.25, z);
    rig.group.rotation.y = Math.PI / 2;
    this.scene.add(rig.group);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 2.0, 18),
      new THREE.MeshBasicMaterial({ color: 0x37c46a, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(-11.4, 0.06, z);
    this.scene.add(ring);

    // Floating 3D Torn Taka Banknote Pickup Badge above the waiting passenger!
    const badgeTex = createPassengerBadgeTexture(type.fare);
    const badge = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: badgeTex, transparent: true, depthWrite: false })
    );
    badge.position.set(x, 3.15, z);
    badge.scale.set(2.4, 1.5, 1);
    this.scene.add(badge);

    this.waitingPassenger = { type, rig, ring, badge, x: -11.4, z };
  }

  private spawnBurstParticles(x: number, y: number, z: number, colorHex: number, count = 8) {
    const cap = Math.min(count, Math.ceil(this.quality.maxParticles / 8));
    for (let i = 0; i < cap; i++) {
      const slot = this.particlePool[this.particleCursor % this.quality.maxParticles];
      this.particleCursor = (this.particleCursor + 1) % this.quality.maxParticles;
      slot.active = true;
      slot.mesh.visible = true;
      slot.mesh.position.set(x, y, z);
      slot.mesh.scale.setScalar(0.85 + Math.random() * 0.45);
      (slot.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
      slot.vx = (Math.random() - 0.5) * 14;
      slot.vy = 4 + Math.random() * 8;
      slot.vz = (Math.random() - 0.5) * 14;
      slot.life = 0.5 + Math.random() * 0.35;
      slot.maxLife = slot.life;
    }
  }

  private emitVoice(category: keyof typeof VOICE_MEMES) {
    const lang = store.get().lang;
    const arr = VOICE_MEMES[category][lang];
    const line = arr[Math.floor(Math.random() * arr.length)];
    this.callbacks.onDialogue(line);
  }

  private progressTask(metric: string, delta: number) {
    const doneIds = store.addTaskProgress(metric, delta);
    for (const id of doneIds) {
      sound.playCash();
      this.callbacks.onTaskCompleted(id);
    }
  }

  private addDamageScore(rawValue: number, x: number, z: number, labelPrefix = '') {
    this.combo = Math.min(8, this.combo + 1);
    this.comboTimer = 4.2;
    const wrongWayMult = this.px > 1.5 && !this.currentRaceId ? 1.5 : 1.0;
    const blackoutMult = this.blackoutTimer > 0 && !this.currentRaceId ? 2.0 : 1.0;
    const comboMult = 1 + (this.combo - 1) * 0.25;
    const gained = Math.round((rawValue * wrongWayMult * blackoutMult * comboMult) / 50) * 50;
    this.nationalLoss += gained;
    this.casesCount++;
    this.progressTask('smashCount', 1);

    const col = blackoutMult > 1 ? '#2ee6ff' : wrongWayMult > 1 ? '#ff3fa4' : '#ffcb1f';
    const multTag = `${wrongWayMult > 1 ? ' ×1.5' : ''}${blackoutMult > 1 ? ' ×2' : ''}`;
    const txt = `${labelPrefix}+৳${gained}${multTag}`;
    this.callbacks.onFloatingScore(txt, col);
    this.spawnBurstParticles(x, 1.0, z, blackoutMult > 1 ? 0x2ee6ff : wrongWayMult > 1 ? 0xff3fa4 : 0xffcb1f, 9);
  }

  private getMamaBribeCost(): number {
    if (this.nationalLoss < 500) return 500;
    const pct = Math.min(0.6, 0.2 + this.mamaBribeCount * 0.1);
    return Math.max(500, Math.round((this.nationalLoss * pct) / 50) * 50);
  }

  private startCrashCutscene(cause: 'bus' | 'mob', hitVehicle: TrafficEntity | null = null) {
    if (this.mode === 'cutscene' || this.mode === 'gameover') return;
    this.mode = 'cutscene';
    this.cutsceneCause = cause;
    this.cutsceneTimer = 1.25;
    this.cutsceneVehicle = hitVehicle;
    this.rearLook = false;
    this.auto.driverGroup.visible = true;
    sound.updateMotor(0, false, false);
    sound.playCrash(true);

    this.callbacks.onCutsceneBanner?.(cause);

    if (cause === 'bus') {
      this.spawnBurstParticles(this.px, 1.3, this.pz, 0xff2b2b, 22);
      this.callbacks.onBreakingNews?.(
        'ভয়াবহ সংঘর্ষ! বাসের ধাক্কায় অটো আকাশে, চালক গিয়ে পড়লেন ছাদে!',
        'Crash chaos! Bus launches Banglar Tesla — driver lands on the roof!'
      );
      this.callbacks.onDialogue(store.get().lang === 'bn' ? 'কি একটা অবস্থা!' : 'What a situation!');
    } else {
      // Surround the auto with angry mobsters for the comic Dhaka beatdown!
      while (this.mobs.length < 4) {
        const a = (this.mobs.length / 4) * Math.PI * 2;
        this.spawnMobChaser(this.px + Math.cos(a) * 2.1, this.pz + Math.sin(a) * 2.1, 0);
      }
      this.mobs.forEach((m, idx) => {
        const a = (idx / this.mobs.length) * Math.PI * 2;
        m.clinging = false;
        m.stunTimer = 0;
        m.spawnDelay = 0;
        m.x = this.px + Math.cos(a) * 1.95;
        m.z = this.pz + Math.sin(a) * 1.95;
        m.rig.group.position.set(m.x, 0, m.z);
        m.rig.group.rotation.set(0, Math.atan2(this.px - m.x, this.pz - m.z), 0);
      });
      this.callbacks.onDialogue(
        store.get().lang === 'bn' ? 'মার! মার! ড্রাইভার কই গেল?' : 'Get him! Where did the driver go?'
      );
    }
  }

  private stepCutscene(dt: number) {
    this.cutsceneTimer -= dt;
    const progress = 1 - Math.max(0, this.cutsceneTimer / 1.25);

    if (this.cutsceneCause === 'bus') {
      // Auto tumbles back & driver gets hilariously flung up onto bus/truck roof height!
      this.auto.body.rotation.z = Math.sin(progress * Math.PI * 2) * 0.45 + 0.55 * progress;
      this.auto.body.rotation.x = -0.35 * progress;
      this.auto.driverGroup.position.set(
        this.driverOrigPos.x + Math.sin(progress * 4) * 0.35,
        this.driverOrigPos.y + Math.sin(progress * Math.PI) * 2.8 + 1.45 * progress,
        this.driverOrigPos.z - progress * 1.6
      );
      this.auto.driverGroup.rotation.x = -Math.PI * 0.45 * progress;
      if (this.cutsceneVehicle) {
        this.cutsceneVehicle.z += this.cutsceneVehicle.speed * dt * 0.15;
        this.cutsceneVehicle.mesh.position.z = this.cutsceneVehicle.z;
      }
    } else {
      // Mob beatdown! Crowd furiously punches the rocking auto with dust clouds!
      this.auto.body.rotation.z = Math.sin(this.elapsed * 32) * 0.14;
      this.auto.body.rotation.x = Math.cos(this.elapsed * 26) * 0.08;
      if (Math.random() < dt * 10) {
        this.spawnBurstParticles(
          this.px + (Math.random() - 0.5) * 1.8,
          1.1,
          this.pz + (Math.random() - 0.5) * 1.8,
          0xf4e3b8,
          3
        );
      }
      this.mobs.forEach((m, idx) => {
        const punch = Math.sin(this.elapsed * 24 + idx * 1.7);
        m.rig.rightArm.rotation.x = -1.6 + punch * 1.1;
        m.rig.leftArm.rotation.x = -1.6 - punch * 1.1;
        m.rig.group.position.y = Math.abs(Math.sin(this.elapsed * 14 + idx)) * 0.18;
      });
    }

    // Dramatic orbiting camera around the scene
    const camSide = this.px > 0 ? -1 : 1;
    const angle = camSide * (0.45 + progress * 0.55);
    const camX = Math.max(-11.5, Math.min(11.5, this.px + Math.sin(angle) * 6.2));
    const camZ = this.pz + Math.cos(angle) * 6.2;
    this.camera.position.lerp(new THREE.Vector3(camX, 3.25 + progress * 0.6, camZ), Math.min(1, dt * 8));
    this.camera.lookAt(this.px, 1.35, this.pz);

    this.updateParticles(dt);
    this.updateExhaustPuffs(dt);

    if (this.cutsceneTimer <= 0) {
      this.callbacks.onCutsceneBanner?.(null);
      this.triggerGameOver(this.cutsceneCause);
    }
  }

  private triggerGameOver(cause: GameOverPayload['cause'], raceStars = 0, earnedDaily = false) {
    if (this.mode === 'gameover') return;
    this.mode = 'gameover';
    this.rearLook = false;
    this.auto.driverGroup.visible = true;
    sound.updateMotor(0, false, false);
    if (cause === 'race_win') sound.playCash();
    else sound.playGameOver();

    // Place crash snapshot camera safely toward open road center (never inside buildings or pillars!)
    const camSide = this.px > 0 ? -1 : 1;
    const safeCamX = Math.max(-11.5, Math.min(11.5, this.px + camSide * 5.2));
    this.camera.fov = 58;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(safeCamX, 3.2, this.pz + 5.4);
    this.camera.lookAt(this.px, 1.15, this.pz);
    this.renderer.render(this.scene, this.camera);
    const snapshotDataUrl = this.canvas.toDataURL('image/jpeg', 0.88);

    const isNewRecord = this.currentRaceId
      ? false
      : store.recordRunEnd(this.nationalLoss, this.casesCount);

    this.callbacks.onGameOver({
      cause,
      nationalLoss: this.nationalLoss,
      casesCount: this.casesCount,
      snapshotDataUrl,
      stand: this.world.stand,
      raceId: this.currentRaceId ?? undefined,
      raceTime: this.currentRaceId ? Number(this.raceElapsed.toFixed(1)) : undefined,
      raceStars,
      earnedDailyBonus: earnedDaily,
      isNewRecord,
    });
  }

  private readInputs() {
    let throttle = this.touchInput.throttle;
    let brake = this.touchInput.brake;
    let steer = this.touchInput.steer;
    let boost = this.touchInput.boost;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) throttle = 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) brake = 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) steer += 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) steer -= 1;
    if (this.keys.has('Space') || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) boost = true;

    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads[0];
    if (gp) {
      if (Math.abs(gp.axes[0]) > 0.15) steer = -gp.axes[0];
      if (gp.buttons[7]?.pressed || gp.buttons[0]?.pressed) throttle = 1;
      if (gp.buttons[6]?.pressed || gp.buttons[1]?.pressed) brake = 1;
      if (gp.buttons[2]?.pressed || gp.buttons[5]?.pressed) boost = true;
    }

    if (boost && throttle === 0 && brake === 0) throttle = 1;
    return { throttle, brake, steer: Math.max(-1, Math.min(1, steer)), boost };
  }

  private updateAutoPerformance(dt: number) {
    if (dt <= 0) return;
    const instantFps = Math.min(240, 1 / dt);
    this.fpsSmoothed += (instantFps - this.fpsSmoothed) * 0.08;

    this.perfWindowTime += dt;
    this.perfWindowFrames++;
    if (this.perfWindowTime >= 2.0) {
      const avgFps = this.perfWindowFrames / this.perfWindowTime;
      this.perfWindowTime = 0;
      this.perfWindowFrames = 0;

      // Auto-step down smoothly if struggling on a low-end / potato PC
      if (this.qualitySetting === 'auto' && this.mode === 'playing') {
        if (avgFps < 36 && this.quality.tier !== 'potato') {
          this.lowFpsStrikes++;
          if (this.lowFpsStrikes >= 2) {
            this.lowFpsStrikes = 0;
            const nextTier = stepDownTier(this.quality.tier);
            this.applyQualityConfig(QUALITY_PRESETS[nextTier], false);
          }
        } else {
          this.lowFpsStrikes = 0;
        }
      }
    }
  }

  private loop = (now: number) => {
    this.animId = requestAnimationFrame(this.loop);
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.max(0.001, Math.min(0.05, rawDt));
    this.elapsed += dt;
    this.frameCounter++;

    this.updateAutoPerformance(rawDt > 0 ? Math.min(0.25, rawDt) : 0.016);

    if (this.mode === 'menu') {
      this.stepMenuAutopilot(dt);
    } else if (this.mode === 'garage') {
      this.stepGarage(dt);
    } else if (this.mode === 'playing') {
      this.stepGameplay(dt);
    } else if (this.mode === 'cutscene') {
      this.stepCutscene(dt);
    }

    // Update sky dome, GPU rain, and auto LED lights
    this.skyDome.mesh.position.set(this.px, 0, this.pz);
    this.skyDome.uniforms.uTime.value = this.elapsed;

    if (this.gpuRain.points.visible) {
      this.gpuRain.uniforms.uTime.value = this.elapsed;
      this.gpuRain.uniforms.uOrigin.value.set(this.px, 0, this.pz);
    }

    const lightsTheme = this.previewCustomization?.lights ?? store.get().equipped.lights;
    this.auto.updateLights(
      this.elapsed,
      lightsTheme,
      this.isNight || this.blackoutTimer > 0,
      this.quality.useSpotLight
    );

    this.renderer.render(this.scene, this.camera);
  };

  private stepMenuAutopilot(dt: number) {
    this.speed = 11;
    this.pz -= this.speed * dt;
    let targetX = -7.5 + Math.sin(this.elapsed * 0.45) * 2.2;
    for (const t of this.traffic) {
      if (t.z < this.pz && t.z > this.pz - 24 && Math.abs(t.x - this.px) < 2.8) {
        targetX = t.x > -7.5 ? -10.5 : -4.2;
      }
    }
    const smooth = 1 - Math.exp(-3.2 * dt);
    this.px += (targetX - this.px) * smooth;
    this.yaw = (targetX - this.px) * -0.05;
    this.auto.root.position.set(this.px, 0, this.pz);
    this.auto.root.rotation.y = this.yaw;
    for (const w of this.auto.wheels) w.rotation.x -= this.speed * dt * 1.8;

    this.world.updateInfiniteScroll(this.pz, dt, this.elapsed, false, this.isNight, this.activeWeather === 'rain');
    this.updateTrafficMenu(dt);

    this.camera.position.set(this.px + Math.sin(this.elapsed * 0.25) * 2.4, 4.3, this.pz + 8.8);
    this.camera.lookAt(this.px, 1.5, this.pz - 12);
  }

  private updateTrafficMenu(dt: number) {
    for (const t of this.traffic) {
      t.z += t.speed * dt;
      t.mesh.position.set(t.x, 0, t.z);
      if (t.dangerRing) {
        (t.dangerRing.material as THREE.MeshBasicMaterial).opacity = 0.45 + 0.3 * Math.sin(this.elapsed * 7);
      }
      if (t.z > this.pz + 40 || t.z < this.pz - 360) {
        t.z = this.findClearSpawnZ(t.x, this.pz - 240 - Math.random() * 80, 22);
      }
    }
  }

  private stepGarage(dt: number) {
    if (!this.dragging) {
      this.garageYaw += dt * 0.22;
    }
    const dist = 5.25;
    const isDesktop = window.innerWidth > 780;
    const targetX = this.px + (isDesktop ? 1.35 : 0);
    const targetY = 1.05;
    const targetZ = this.pz + 0.1;
    this.camera.position.set(
      this.px + Math.sin(this.garageYaw) * Math.cos(this.garagePitch) * dist + (isDesktop ? 0.65 : 0),
      targetY + Math.sin(this.garagePitch) * dist,
      this.pz + Math.cos(this.garageYaw) * Math.cos(this.garagePitch) * dist
    );
    this.camera.lookAt(targetX, targetY, targetZ);
    this.world.updateInfiniteScroll(this.pz, dt, this.elapsed, false, true, false);
  }

  private stepGameplay(dt: number) {
    const inputs = this.readInputs();
    const stats = store.getEquippedStats();
    const speedMult = stats.speedPct / 100;
    const accelMult = (stats.pickupPct / 100) * (this.activePassenger?.type.heavyLoad ? 0.84 : 1.0);
    const battCapMult = stats.chargePct / 100;

    if (this.bombCooldown > 0) this.bombCooldown = Math.max(0, this.bombCooldown - dt);
    if (this.mamaRejectCooldown > 0) this.mamaRejectCooldown = Math.max(0, this.mamaRejectCooldown - dt);
    if (this.pillarHitCooldown > 0) this.pillarHitCooldown = Math.max(0, this.pillarHitCooldown - dt);
    if (this.silentHornCooldown > 0) this.silentHornCooldown = Math.max(0, this.silentHornCooldown - dt);
    if (this.superBoostTimer > 0) this.superBoostTimer = Math.max(0, this.superBoostTimer - dt);
    if (this.nearMissVoiceCooldown > 0) this.nearMissVoiceCooldown = Math.max(0, this.nearMissVoiceCooldown - dt);
    if (this.filmingVoiceCooldown > 0) this.filmingVoiceCooldown = Math.max(0, this.filmingVoiceCooldown - dt);
    if (this.wasaVoiceCooldown > 0) this.wasaVoiceCooldown = Math.max(0, this.wasaVoiceCooldown - dt);
    if (this.nearMissStreakTimer > 0) {
      this.nearMissStreakTimer -= dt;
      if (this.nearMissStreakTimer <= 0) this.nearMissStreak = 0;
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Sudden Dhaka Load-Shedding Blackout in Free Roam (every 55-75s for 9s -> ×2 Darkness Risk Bonus!)
    if (!this.currentRaceId) {
      if (this.blackoutTimer > 0) {
        this.blackoutTimer = Math.max(0, this.blackoutTimer - dt);
      } else {
        this.blackoutCooldown -= dt;
        if (this.blackoutCooldown <= 0) {
          this.blackoutTimer = 9.0;
          this.blackoutCooldown = 55 + Math.random() * 20;
          this.emitVoice('blackout');
          this.callbacks.onBreakingNews?.(
            'রাজধানীতে হঠাৎ লোডশেডিং! অন্ধকারে অটো চালালে ×২ ডার্কনেস বোনাস!',
            'Sudden Dhaka load-shedding blackout! ×2 darkness chaos bonus active!'
          );
        }
      }
    }
    const targetHemi = this.blackoutTimer > 0 ? this.baseHemiIntensity * 0.2 : this.baseHemiIntensity;
    const targetSun = this.blackoutTimer > 0 ? this.baseSunIntensity * 0.12 : this.baseSunIntensity;
    const lightLerp = 1 - Math.exp(-6.5 * dt);
    this.hemiLight.intensity += (targetHemi - this.hemiLight.intensity) * lightLerp;
    this.sunLight.intensity += (targetSun - this.sunLight.intensity) * lightLerp;

    // Check hazards
    let inMud = false;
    let inPothole = false;
    for (const c of this.world.chunks) {
      for (const h of c.hazards) {
        if (Math.abs(this.px - h.x) < h.rx && Math.abs(this.pz - h.z) < h.rz) {
          if (h.type === 'mud') inMud = true;
          if (h.type === 'pothole') {
            inPothole = true;
            if (this.elapsed - h.triggeredAt > 3.5) {
              h.triggeredAt = this.elapsed;
              this.spawnBurstParticles(this.px, 0.3, this.pz, 0x5cc4ff, 10);
              this.emitVoice('pothole');
            }
          }
          if (h.type === 'bump' && this.py <= 0.1 && Math.abs(this.speed) > 9 && this.elapsed - h.triggeredAt > 1.2) {
            h.triggeredAt = this.elapsed;
            this.pvy = Math.min(7.5, Math.abs(this.speed) * 0.32);
            sound.playJump();
            if (Math.random() < 0.45) this.emitVoice('bump');
          }
          if (h.type === 'ramp' && this.py <= 0.12 && this.speed > 10 && this.elapsed - h.triggeredAt > 2.5) {
            h.triggeredAt = this.elapsed;
            this.pvy = 11.5;
            sound.playJump();
            this.addDamageScore(3000, this.px, this.pz, '🚀 ');
            this.emitVoice('ramp');
          }
          if (h.type === 'boostpad' && this.elapsed - h.triggeredAt > 1.5) {
            h.triggeredAt = this.elapsed;
            this.superBoostTimer = 2.4;
            this.battery = Math.min(100, this.battery + 15);
            sound.playCash();
            this.callbacks.onFloatingScore('⚡ SUPER BOOST!', '#2ee6ff');
          }
          if (h.type === 'manhole' && this.py < 0.7 && this.elapsed - h.triggeredAt > 2.2) {
            h.triggeredAt = this.elapsed;
            this.pvy = 6.8;
            this.speed *= 0.72;
            sound.playCrash(false);
            this.shakeTime = 0.24;
            this.shakeIntensity = 0.25;
            this.spawnBurstParticles(h.x, 0.9, h.z, 0x2ea034, 10);
            this.addDamageScore(350, h.x, h.z, '🍌 ');
            this.callbacks.onDialogue(
              store.get().lang === 'bn'
                ? 'সাবধান! গর্তে কলাগাছ দেখে চালান!'
                : 'Watch out! Banana tree planted in open manhole!'
            );
          }
        }
      }
    }

    // Battery & Speed calculation
    const canBoost = (inputs.boost && this.battery > 0.5) || this.superBoostTimer > 0;
    const baseMax = 21.5 * speedMult;
    const boostMax = (this.superBoostTimer > 0 ? 44 : 33.5) * speedMult;
    let maxSpeed = canBoost ? boostMax : baseMax;
    if (this.battery <= 0.1 && !this.currentRaceId) maxSpeed = 6.0;
    if (inMud) maxSpeed *= 0.54;
    if (inPothole) maxSpeed *= 0.74;

    const accel = (canBoost ? 29 : 17) * accelMult;
    if (inputs.throttle > 0) {
      if (this.speed > maxSpeed) {
        // Smooth deceleration back from super-boost
        this.speed += (maxSpeed - this.speed) * (1 - Math.exp(-3.5 * dt));
      } else {
        this.speed = Math.min(maxSpeed, this.speed + accel * dt);
      }
    } else if (inputs.brake > 0) {
      if (this.speed > 0.5) {
        this.speed = Math.max(0, this.speed - 30 * dt);
      } else {
        this.speed = Math.max(-7.5, this.speed - 14 * dt);
      }
    } else {
      this.speed *= Math.exp(-1.4 * dt);
      if (Math.abs(this.speed) < 0.15) this.speed = 0;
    }

    // Drain battery in Free Roam
    if (!this.currentRaceId && !this.charging && Math.abs(this.speed) > 0.4) {
      const drainRate = (canBoost ? 3.0 : 0.82) / battCapMult;
      this.battery = Math.max(0, this.battery - drainRate * dt);
    }

    // Framerate-independent arcade steering + gentle straight-road stability assist
    const steerEffectiveness = Math.min(1, Math.abs(this.speed) / 4.0);
    const steerDir = this.speed >= -0.1 ? 1 : -1;
    if (Math.abs(inputs.steer) > 0.02) {
      this.yaw += inputs.steer * 2.3 * steerEffectiveness * steerDir * dt;
    } else if (this.speed > 3) {
      // Gently straighten back toward road axis when player lets go of A/D
      this.yaw *= Math.exp(-1.25 * dt);
    }
    this.yaw = Math.max(-1.25, Math.min(1.25, this.yaw));

    const smoothSteer = 1 - Math.exp(-14 * dt);
    const smoothLean = 1 - Math.exp(-11 * dt);
    this.steerAngle += (inputs.steer * 0.52 - this.steerAngle) * smoothSteer;
    this.leanAngle += (-inputs.steer * Math.min(1, Math.abs(this.speed) / 18) * 0.21 - this.leanAngle) * smoothLean;

    // Horizontal motion
    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    this.px += fwdX * this.speed * dt;
    this.pz += fwdZ * this.speed * dt;

    // Clean non-sticky footpath curb bounds
    const maxRoadX =
      this.currentRaceId === 'future_park' ? 10.6 : this.currentRaceId === 'tesla_vs_plane' ? 16.5 : 15.6;
    if (this.px < -maxRoadX) {
      this.px = -maxRoadX;
      if (this.yaw > 0) this.yaw *= Math.exp(-8 * dt);
    } else if (this.px > maxRoadX) {
      this.px = maxRoadX;
      if (this.yaw < 0) this.yaw *= Math.exp(-8 * dt);
    }

    // Solid Metro Pillar collision (no phasing through concrete pillars!)
    if (!this.currentRaceId && Math.abs(this.px) < 1.65) {
      for (const c of this.world.chunks) {
        for (const pZ of c.pillarWorldZs) {
          if (Math.abs(this.pz - pZ) < 1.75) {
            const pushSide = this.px < 0 ? -1.85 : 1.85;
            this.px = pushSide;
            this.yaw = pushSide < 0 ? Math.min(0, this.yaw) : Math.max(0, this.yaw);
            this.speed *= 0.55;
            if (this.pillarHitCooldown <= 0) {
              this.pillarHitCooldown = 0.6;
              sound.playCrash(false);
              this.shakeTime = 0.22;
              this.shakeIntensity = 0.26;
              this.spawnBurstParticles(0, 1.0, pZ, 0xffcb1f, 7);
            }
          }
        }
      }
    }

    // Smooth ground-height solver (fixes median hover / negative pvy bug!)
    const groundY = !this.currentRaceId && Math.abs(this.px) < 1.35 ? 0.28 : 0;
    if (this.py > groundY || this.pvy > 0) {
      this.pvy -= 26 * dt;
      this.py += this.pvy * dt;
      if (this.py <= groundY) {
        this.py = groundY;
        this.pvy = 0;
      }
    } else {
      this.py += (groundY - this.py) * (1 - Math.exp(-18 * dt));
      this.pvy = 0;
    }

    // Airtime Stunt Fun Loop: track py > 0.65 and award clean landing after >= 0.55s!
    if (this.py > 0.65) {
      this.airtimeAccum += dt;
      this.wasAirborne = true;
    } else if (this.wasAirborne && this.py <= groundY + 0.06) {
      if (this.airtimeAccum >= 0.55) {
        sound.playCash();
        const lang = store.get().lang;
        this.addDamageScore(
          1200,
          this.px,
          this.pz,
          lang === 'bn' ? '🚀 এয়ারটাইম ' : '🚀 AIRTIME '
        );
      }
      this.airtimeAccum = 0;
      this.wasAirborne = false;
    }

    // Apply transform to auto-rickshaw + cheeky Boost Wheelie + grounded contact shadow
    const targetWheelie = canBoost && this.speed > 4 && this.speed < 24 && this.py <= groundY + 0.05 ? 0.19 : 0;
    this.wheeliePitch += (targetWheelie - this.wheeliePitch) * (1 - Math.exp(-9 * dt));
    this.auto.root.position.set(this.px, this.py, this.pz);
    this.auto.root.rotation.y = this.yaw;
    this.auto.body.rotation.z = this.leanAngle;
    this.auto.body.rotation.x = Math.max(-0.22, Math.min(0.32, this.pvy * 0.024 + this.wheeliePitch));
    this.auto.frontFork.rotation.y = this.steerAngle;
    for (const w of this.auto.wheels) w.rotation.x -= this.speed * dt * 2.1;

    // Occasional VIP Black SUV + 4 Police Escort Bikes Convoy in Free Roam!
    if (!this.currentRaceId) {
      this.convoyTimer -= dt;
      if (this.convoyTimer <= 0) {
        this.convoyTimer = 38 + Math.random() * 20;
        this.spawnVipConvoy();
      }
    }

    // Keep contact shadow pinned to road surface and scale down slightly during big jumps!
    const airHeight = Math.max(0, this.py - groundY);
    this.auto.contactShadow.position.y = 0.035 - airHeight;
    const shadowScale = Math.max(0.45, 1 - airHeight * 0.14);
    this.auto.contactShadow.scale.set(2.1 * shadowScale, 3.2 * shadowScale, 1);

    // Smooth hood fold when passenger onboard
    const targetHoodRot = this.activePassenger ? 1.15 : 0;
    this.auto.hoodPivot.rotation.x += (targetHoodRot - this.auto.hoodPivot.rotation.x) * (1 - Math.exp(-7 * dt));

    sound.updateMotor(this.speed / 24, canBoost, true);

    // Daily tasks timers
    this.taskDriveAccum += dt;
    if (this.taskDriveAccum >= 1) {
      this.progressTask('driveSeconds', 1);
      this.taskDriveAccum -= 1;
    }
    if (inPothole) {
      this.taskFloodAccum += dt;
      if (this.taskFloodAccum >= 1) {
        this.progressTask('floodSeconds', 1);
        this.taskFloodAccum -= 1;
      }
    }

    // Charging & Mama Bribe Bays
    this.charging = false;
    for (const c of this.world.chunks) {
      for (const b of c.bays) {
        const inside = Math.abs(this.px - b.x) < b.width / 2 && Math.abs(this.pz - b.z) < b.length / 2;
        if (b.type === 'charge' && inside && Math.abs(this.speed) < 5.0 && this.battery < 99.5) {
          this.charging = true;
          const prev = this.battery;
          this.battery = Math.min(100, this.battery + 38 * dt);
          if (Math.floor(prev / 15) !== Math.floor(this.battery / 15)) {
            sound.playZap();
            this.spawnBurstParticles(b.x - 1.1, 1.4, b.z, 0xffea00, 5);
          }
          if (prev < 99 && this.battery >= 99) {
            this.emitVoice('charge');
            this.callbacks.onBreakingNews?.(
              'মেইন লাইন থেকে অবৈধ অটো চার্জিংয়ের ফলে পুরো এলাকায় হঠাৎ ব্ল্যাকআউট!',
              'Sudden neighbourhood blackout caused by illegal auto mains-charging!'
            );
          }
        }
        if (b.type === 'mama' && inside && Math.abs(this.speed) < 9.5 && this.mobs.length > 0) {
          if (this.nationalLoss < 500) {
            if (this.mamaRejectCooldown <= 0) {
              this.mamaRejectCooldown = 3.5;
              this.emitVoice('mamaReject');
            }
          } else {
            const cost = this.getMamaBribeCost();
            this.nationalLoss = Math.max(0, this.nationalLoss - cost);
            this.mamaBribeCount++;
            for (const m of this.mobs) {
              disposeHierarchy(m.rig.group, true);
              this.scene.remove(m.rig.group);
            }
            this.mobs = [];
            this.stopBeatdownTimer = 0;
            sound.playCash();
            this.emitVoice('mama');
            this.callbacks.onFloatingScore(`☕ -৳${cost} মামলা ক্লোজ!`, '#ff3fa4');
            this.progressTask('mamaBribes', 1);
          }
        }
      }
    }

    // Destructible roadside stalls
    for (const c of this.world.chunks) {
      for (const st of c.stalls) {
        if (!st.smashed && Math.abs(this.px - st.x) < 1.65 && Math.abs(this.pz - st.z) < 1.65) {
          st.smashed = true;
          st.vx = (st.x < this.px ? -1 : 1) * (5 + Math.random() * 5);
          st.vy = 7 + Math.random() * 4;
          st.vz = -Math.max(8, this.speed * 0.9);
          st.rotVel = 6 + Math.random() * 6;
          sound.playCrash(false);
          this.shakeTime = 0.2;
          this.shakeIntensity = 0.22;
          this.addDamageScore(300, st.x, st.z, '🥭 ');
          this.emitVoice('crash');
          this.notifyCrashFilming(st.x, st.z);
          if (!this.currentRaceId) this.spawnMobChaser(st.x, st.z + 6.0);
          this.handlePassengerCrash();
        }
      }
    }

    // Update Traffic, Blockades, Street Events, Animals, Ambient Pedestrians, Mob, Passengers, Races, Particles, World, Camera
    this.updateTrafficGameplay(dt);
    if (this.mode !== 'playing') return;

    this.updateBlockades();
    this.updateStreetEvents(dt);
    this.updateAnimals(dt);
    this.updateAmbientPedestrians(dt);

    this.updateMobs(dt, canBoost && Math.abs(inputs.steer) > 0.55);
    if (this.mode !== 'playing') return;

    this.updatePassengers(dt);
    this.updateRaceLogic(dt);
    if (this.mode !== 'playing') return;

    this.updateParticles(dt);
    this.updateExhaustPuffs(dt);
    this.world.updateInfiniteScroll(
      this.pz,
      dt,
      this.elapsed,
      this.charging || this.blackoutTimer > 0,
      this.isNight || this.blackoutTimer > 0,
      this.activeWeather === 'rain'
    );
    this.updateGameplayCamera(dt, canBoost);

    // Throttled Minimap & HUD updates
    if (this.frameCounter % this.quality.minimapEveryNFrames === 0) {
      this.drawMinimap();
    }
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private handlePassengerCrash() {
    if (!this.activePassenger) return;
    this.activePassenger.crashes++;
    if (this.activePassenger.type.zeroCrashOnly) {
      this.callbacks.onDialogue(
        store.get().lang === 'bn' ? 'ধাক্কা খেল! নিরাপদ সড়ক স্যার নেমে গেলেন!' : 'Crash! Road-safety man walked out!'
      );
      this.clearActivePassenger();
      return;
    }
    if (this.activePassenger.type.crashPenalty > 0) {
      this.activePassenger.currentFare = Math.max(5, this.activePassenger.currentFare - this.activePassenger.type.crashPenalty);
    }
  }

  private clearActivePassenger() {
    if (!this.activePassenger) return;
    disposeHierarchy(this.activePassenger.dropBeacon, true);
    disposeHierarchy(this.activePassenger.seatedRig.group, true);
    this.scene.remove(this.activePassenger.dropBeacon);
    this.auto.passengerSeatAnchor.remove(this.activePassenger.seatedRig.group);
    this.activePassenger = null;
  }

  private updateTrafficGameplay(dt: number) {
    // Run Smart Traffic AI (lane changes + blinkers, Dhaka bus racing, Leguna curb stops, ambulance parting, brake lights & strobes)
    stepSmartTraffic(this.traffic, dt, this.elapsed);
    const lang = store.get().lang;

    for (let i = this.traffic.length - 1; i >= 0; i--) {
      const t = this.traffic[i];

      if (t.dangerRing) {
        (t.dangerRing.material as THREE.MeshBasicMaterial).opacity = 0.45 + 0.35 * Math.sin(this.elapsed * 9);
      }

      // Emit iconic Dhaka thick black diesel exhaust from Buses & Painted Trucks!
      if ((t.kind === 'bus' || t.kind === 'truck') && Math.abs(t.z - this.pz) < 95) {
        this.exhaustEmitAccum += dt;
        const rate = this.quality.tier === 'potato' ? 0.28 : 0.11;
        if (this.exhaustEmitAccum >= rate) {
          this.exhaustEmitAccum = 0;
          const tailZ = t.speed < 0 ? t.z + t.halfL + 0.3 : t.z - t.halfL - 0.3;
          this.spawnExhaustPuff(t.x - 0.85, 0.58, tailZ, t.speed < 0 ? 1.8 : -1.8);
        }
      }

      const dxAbs = Math.abs(this.px - t.x);
      const dzAbs = Math.abs(this.pz - t.z);
      const hitW = t.halfW + 0.72;
      const hitL = t.halfL + 1.05;

      // Collision check against Player Auto
      if (this.py < 1.65 && dxAbs < hitW && dzAbs < hitL) {
        if (t.kind === 'bus' || t.kind === 'truck') {
          this.startCrashCutscene('bus', t);
          return;
        }
        if (t.hitCooldown <= 0) {
          t.hitCooldown = 0.75;
          t.hitCount++;
          t.nearMissed = true;
          sound.playCrash(
            t.kind === 'car' ||
              t.kind === 'vip' ||
              t.kind === 'microbus' ||
              t.kind === 'police' ||
              t.kind === 'ambulance' ||
              t.kind === 'wedding' ||
              t.kind === 'leguna'
          );
          this.shakeTime = 0.28;
          this.shakeIntensity = 0.28;

          const pushDir = t.x >= this.px ? 1 : -1;
          t.vx += pushDir * (7 + Math.abs(this.speed) * 0.35);
          t.vz -= Math.abs(this.speed) * 0.45;
          t.rotVel = pushDir * (3.5 + Math.random() * 2);
          this.speed *= 0.76;
          this.handlePassengerCrash();
          this.notifyCrashFilming(t.x, t.z);

          if (t.hitCount === 1) {
            const tag =
              t.kind === 'vip'
                ? '👑 VIP '
                : t.kind === 'police'
                  ? '🚓 '
                  : t.kind === 'ambulance'
                    ? '🚑 '
                    : t.kind === 'wedding'
                      ? '💐 '
                      : t.kind === 'leguna'
                        ? '🚐 '
                        : '';
            this.addDamageScore(t.baseValue, t.x, t.z, tag);
            if (typeof navigator.vibrate === 'function') navigator.vibrate(45);
            if (t.kind === 'vip') {
              this.callbacks.onBreakingNews?.(
                'ব্রেকহীন বাংলার টেসলার ধাক্কায় ভিআইপি প্রটোকল গাড়ি ক্ষতিগ্রস্ত, তদন্ত কমিটি গঠন!',
                'Unbraked Banglar Tesla smashes VIP protocol SUV — probe committee formed!'
              );
            } else if (t.kind === 'police') {
              this.callbacks.onBreakingNews?.(
                'পুলিশ ভ্যানে অটোর সজোরে ধাক্কা! সারা ঢাকায় রেড অ্যালার্ট জারি!',
                'Auto-rickshaw slams police patrol van — citywide red alert!'
              );
              if (!this.currentRaceId) this.spawnMobChaser(t.x - pushDir * 1.8, this.pz + 5.5, 0.55, false, 'cop');
            } else if (t.kind === 'wedding') {
              // Scatter bright marigold confetti & trigger angry baraat chasers!
              this.spawnBurstParticles(t.x, 1.3, t.z, 0xff7b00, 10);
              this.spawnBurstParticles(t.x, 1.4, t.z, 0xffd000, 8);
              this.spawnBurstParticles(t.x, 1.2, t.z, 0xff3fa4, 6);
              this.emitVoice('wedding');
              this.callbacks.onBreakingNews?.(
                'বরযাত্রীর সাজানো গাড়িতে অটোর সজোরে ধাক্কা! বর ও ব্যান্ডপার্টি ধাওয়া দিয়েছে!',
                'Auto smashes decorated wedding car — groom & baraat band give chase!'
              );
              if (!this.currentRaceId) {
                this.spawnMobChaser(t.x - 1.6, this.pz + 5.5, 0.45, false, 'baraat');
                this.spawnMobChaser(t.x + 1.6, this.pz + 6.8, 0.55, false, 'baraat');
              }
            }
            if (t.kind !== 'wedding') {
              if (this.px > 1.5 && Math.random() < 0.4) this.emitVoice('wrongWay');
              else this.emitVoice('crash');
              if (!this.currentRaceId) {
                this.spawnMobChaser(t.x + pushDir * 1.8, this.pz + 6.5);
              }
            }
          } else {
            this.emitVoice('sameCar');
            this.callbacks.onFloatingScore('৳0', '#c7bfb0');
          }
        }
      } else if (!t.nearMissed && Math.abs(this.speed) > 14 && this.py < 1.65) {
        // Near-Miss KERS: high-speed graze within 1.5m of vehicle edge without colliding!
        const edgeX = Math.max(0, dxAbs - hitW);
        const edgeZ = Math.max(0, dzAbs - hitL);
        const edgeDist = Math.hypot(edgeX, edgeZ);
        if (edgeDist > 0.01 && edgeDist < 1.5) {
          t.nearMissed = true;
          this.nearMissStreak++;
          this.nearMissStreakTimer = 7.5;
          this.comboTimer = Math.max(this.comboTimer, 4.2);
          this.battery = Math.min(100, this.battery + 4);
          sound.playZap();
          this.addDamageScore(
            500,
            this.px,
            this.pz,
            lang === 'bn' ? '⚡ ঘেঁষে গেল! ' : '⚡ NEAR MISS! '
          );
          if (this.nearMissVoiceCooldown <= 0 && (this.nearMissStreak === 1 || Math.random() < 0.45)) {
            this.nearMissVoiceCooldown = 5.5;
            this.emitVoice('nearMiss');
          }
        }
      }

      // Recycle traffic safely with zero overlap (despawn on-demand wedding cars!)
      if (t.z > this.pz + 55 || t.z < this.pz - 330) {
        if (t.kind === 'wedding') {
          disposeHierarchy(t.mesh, true);
          this.scene.remove(t.mesh);
          this.traffic.splice(i, 1);
          continue;
        }
        const oncoming = t.speed > 0;
        const lanes = oncoming ? [3.6, 7.4, 10.8] : [-10.8, -7.4, -3.6];
        const nextX = lanes[Math.floor(Math.random() * lanes.length)];
        t.x = nextX;
        t.z = this.findClearSpawnZ(nextX, this.pz - 190 - Math.random() * 110, 22);
        t.hitCount = 0;
        t.hitCooldown = 0;
        t.vx = 0;
        t.vz = 0;
        t.rotVel = 0;
        t.targetLaneX = nextX;
        t.laneChangeTimer = 0;
        t.blinkerDir = 0;
        t.braking = false;
        t.racingBoost = 0;
        t.nearMissed = false;
        t.curbStopTimer = t.kind === 'leguna' ? -(5 + Math.random() * 7) : 0;
        t.mesh.rotation.y = oncoming ? Math.PI : 0;
      }
    }
  }

  private updateBlockades() {
    if (this.currentRaceId) return;
    const lang = store.get().lang;
    for (const c of this.world.chunks) {
      for (const blk of c.blockades) {
        if (blk.smashed || blk.jumped) continue;
        // Player crosses blockade Z on the left carriageway
        if (Math.abs(this.pz - blk.z) < 1.9 && this.px < -1.2 && this.px > -13.5) {
          if (this.py >= 1.1) {
            // Soared right over the protest blockade using the handcart ramp!
            blk.jumped = true;
            sound.playCash();
            this.addDamageScore(4000, this.px, this.pz, '🚀 ');
            this.callbacks.onDialogue(
              lang === 'bn'
                ? 'অবরোধের উপর দিয়ে উড়াল! আন্দোলনকারীরা অবাক!'
                : 'Flew right over the protest blockade!'
            );
            this.callbacks.onBreakingNews?.(
              'অবরোধের উপর দিয়ে উড়ে গেল বাংলার টেসলা! অবাক আন্দোলনকারীরা!',
              'Banglar Tesla vaults clean over Dhaka protest blockade!'
            );
          } else {
            // Smashed straight through the yellow barricades!
            blk.smashed = true;
            sound.playCrash(true);
            this.speed *= 0.55;
            this.shakeTime = 0.36;
            this.shakeIntensity = 0.34;
            blk.barricades.forEach((bar, idx) => {
              bar.position.z -= 4.5 + (idx % 2) * 2.5;
              bar.position.x += (idx < 2 ? -1.4 : 1.4);
              bar.rotation.set(0.9, (idx - 1.5) * 0.7, 0.5);
            });
            this.spawnBurstParticles(this.px, 1.0, blk.z, 0xf4c41c, 16);
            this.addDamageScore(1500, this.px, blk.z, '🚧 ');
            this.callbacks.onDialogue(
              lang === 'bn'
                ? 'ধর! ধর! আন্দোলনে হামলা! চা দুই কাপ এখন তিন কাপ!'
                : 'Grab him! He smashed the protest blockade!'
            );
            this.callbacks.onBreakingNews?.(
              'অবরোধে ঢুকে পড়ল এক অটো, ব্যারিকেড ভেঙে ধাওয়া দিচ্ছেন আন্দোলনকারীরা!',
              'Rogue auto smashes protest blockade — demonstrators give chase!'
            );
            for (let k = 0; k < 3; k++) {
              this.spawnMobChaser(this.px - 2.2 + k * 2.2, blk.z + 5.5 + k * 1.4, 0.45, true);
            }
          }
        }
      }
    }
  }

  private updateStreetEvents(dt: number) {
    if (this.currentRaceId) return;
    const lang = store.get().lang;
    const equippedSticker = store.get().equipped.sticker;

    for (const c of this.world.chunks) {
      // 1. WASA Digging Zones (smashable cones + dirt trench slow / jump bonus)
      if (c.wasaZones) {
        for (const wz of c.wasaZones) {
          for (const cone of wz.cones) {
            if (
              !cone.smashed &&
              this.py < 0.95 &&
              Math.abs(this.px - cone.x) < 1.15 &&
              Math.abs(this.pz - cone.z) < 1.25
            ) {
              cone.smashed = true;
              cone.vx = (cone.x >= this.px ? 1 : -1) * (4.5 + Math.random() * 4.5);
              cone.vy = 6.5 + Math.random() * 3.5;
              cone.vz = -Math.max(8, Math.abs(this.speed) * 0.9);
              cone.rotVel = (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 6);
              sound.playClick();
              this.addDamageScore(200, cone.x, cone.z, '🚧 ');
              this.spawnBurstParticles(cone.x, 0.5, cone.z, 0xff5a12, 5);
              if (this.wasaVoiceCooldown <= 0) {
                this.wasaVoiceCooldown = 6.0;
                this.emitVoice('wasa');
              }
            }
          }

          if (
            Math.abs(this.px - wz.trenchX) < wz.trenchHalfW + 0.65 &&
            Math.abs(this.pz - wz.z) < wz.trenchHalfL + 0.7
          ) {
            if (this.py > 0.85) {
              if (!wz.jumped) {
                wz.jumped = true;
                sound.playCash();
                this.addDamageScore(
                  2000,
                  this.px,
                  this.pz,
                  lang === 'bn' ? '🚀 ওয়াসা ট্রেঞ্চ জাম্প! ' : '🚀 WASA TRENCH JUMP! '
                );
                this.emitVoice('wasa');
              }
            } else {
              // Hitting the open WASA dirt trench slows the auto & splashes dirt!
              this.speed *= Math.exp(-3.4 * dt);
              if (this.wasaVoiceCooldown <= 0) {
                this.wasaVoiceCooldown = 4.5;
                this.spawnBurstParticles(this.px, 0.4, this.pz, 0x5c422a, 10);
                this.shakeTime = 0.2;
                this.shakeIntensity = 0.2;
                this.emitVoice('wasa');
              }
            }
          }
        }
      }

      // 2. BRTA Mobile Court Checkpoints (VIP Salute Pass for Press/Doctor sticker, else bust through!)
      if (c.checkpoints) {
        for (const cp of c.checkpoints) {
          if (!cp.triggered && this.px < -1.5 && Math.abs(this.pz - cp.z) < 4.5) {
            if (equippedSticker === 'press' || equippedSticker === 'doctor') {
              cp.triggered = true;
              this.emitVoice('checkpointVip');
              sound.playCash();
              this.addDamageScore(1500, this.px, this.pz, '🎖️ VIP ');
            } else if (Math.abs(this.speed) > 7) {
              cp.triggered = true;
              this.emitVoice('checkpoint');
              this.callbacks.onBreakingNews?.(
                'মোবাইল কোর্ট ভেঙে পালিয়েছে লাইসেন্সবিহীন বাংলার টেসলা!',
                'Unlicensed Banglar Tesla blasts straight past BRTA Mobile Court!'
              );
              this.spawnMobChaser(cp.x + 2.0, cp.z + 2.5, 0.35, false, 'cop');
              this.spawnMobChaser(cp.x + 3.8, cp.z + 4.5, 0.5, false, 'cop');
            }
          }
        }
      }

      // 3. Wedding Baraat Procession Gates (spawn decorated wedding car + 3 dancing baraat guests!)
      if (c.weddingGates) {
        for (const wg of c.weddingGates) {
          const ahead = this.pz - wg.z;
          if (!wg.triggered && ahead > 0 && ahead < 70) {
            wg.triggered = true;
            const carZ = wg.z - 16;
            const carX = -7.4;
            const weddingMesh = buildWeddingCar();
            weddingMesh.position.set(carX, 0, carZ);
            this.scene.add(weddingMesh);
            this.traffic.push({
              kind: 'wedding',
              mesh: weddingMesh,
              x: carX,
              z: carZ,
              speed: -8.5,
              halfW: 1.05,
              halfL: 2.15,
              hitCount: 0,
              hitCooldown: 0,
              vx: 0,
              vz: 0,
              rotVel: 0,
              baseValue: 1800,
              ...createDefaultTrafficAiState(carX, 'wedding'),
            });

            const dancerCoords: [number, number][] = [
              [-9.8, wg.z - 8],
              [-5.2, wg.z - 10],
              [-7.5, wg.z - 6],
            ];
            dancerCoords.forEach(([bx, bz], idx) => {
              const rig = buildHuman(0xc8146b, 0xf5e8c8, false, 'baraat', idx);
              rig.group.position.set(bx, 0.03, bz);
              this.scene.add(rig.group);
              const starsGroup = this.createKnockdownStars();
              this.scene.add(starsGroup);
              this.baraatPeds.push({
                rig,
                style: 'baraat',
                x: bx,
                z: bz,
                vx: 0,
                vz: -3.2,
                jaywalker: false,
                knockedDown: false,
                knockTimer: 0,
                starsGroup,
                phase: idx * 1.9,
                filmingTimer: 0,
                filmTargetX: 0,
                filmTargetZ: 0,
                scatterTimer: 0,
                baraatDance: true,
                cheered: false,
              });
            });
          }
        }
      }
    }
  }

  private updateAnimals(dt: number) {
    if (this.currentRaceId) return;
    const lang = store.get().lang;

    for (const a of this.animals) {
      if (a.hitCooldown > 0) a.hitCooldown = Math.max(0, a.hitCooldown - dt);

      const isCow = a.rig.kind === 'cow';
      const hitW = isCow ? 0.82 : 0.48;
      const hitL = isCow ? 1.05 : 0.62;

      if (a.honkPauseTimer > 0) {
        a.honkPauseTimer = Math.max(0, a.honkPauseTimer - dt);
        a.rig.head.rotation.y = Math.sin(this.elapsed * 18 + a.phase) * 0.45;
        a.rig.tail.rotation.z = Math.sin(this.elapsed * 14 + a.phase) * 0.55;
        for (const leg of a.rig.legs) leg.rotation.x *= Math.exp(-8 * dt);
      } else {
        a.x += a.vx * dt;
        a.z += a.vz * dt;
        if (a.x > 12.6) {
          a.x = 12.6;
          a.crossingDir = -1;
          a.vx = -(isCow ? 1.55 : 2.15);
        } else if (a.x < -12.6) {
          a.x = -12.6;
          a.crossingDir = 1;
          a.vx = isCow ? 1.55 : 2.15;
        }
        a.rig.group.position.set(a.x, 0.02, a.z);
        a.rig.group.rotation.y = Math.atan2(a.vx, a.vz);
        a.rig.head.rotation.y = Math.sin(this.elapsed * 2.2 + a.phase) * 0.16;
        a.rig.tail.rotation.z = Math.sin(this.elapsed * 7.5 + a.phase) * 0.35;

        const stride = Math.sin(this.elapsed * (isCow ? 5.5 : 8.2) + a.phase) * 0.48;
        if (a.rig.legs.length >= 4) {
          a.rig.legs[0].rotation.x = stride;
          a.rig.legs[3].rotation.x = stride;
          a.rig.legs[1].rotation.x = -stride;
          a.rig.legs[2].rotation.x = -stride;
        }
      }

      const dxAbs = Math.abs(this.px - a.x);
      const dzAbs = Math.abs(this.pz - a.z);

      // Collision with cow/goat -> jolt auto, scatter hay particles (0xe8c96b), +৳450, emitVoice('cow')
      if (this.py < 1.3 && dxAbs < hitW + 0.72 && dzAbs < hitL + 0.95) {
        if (a.hitCooldown <= 0) {
          a.hitCooldown = 1.5;
          a.nearMissed = true;
          this.speed *= 0.68;
          sound.playCrash(false);
          this.shakeTime = 0.25;
          this.shakeIntensity = 0.26;
          this.spawnBurstParticles(a.x, 0.95, a.z, 0xe8c96b, 12);
          this.addDamageScore(450, a.x, a.z, isCow ? '🐄 ' : '🐐 ');
          this.emitVoice('cow');
          const pushDir = a.x >= this.px ? 1 : -1;
          a.x = Math.max(-12.6, Math.min(12.6, a.x + pushDir * 2.4));
          a.honkPauseTimer = 1.0;
          this.handlePassengerCrash();
        }
      } else if (!a.nearMissed && Math.abs(this.speed) > 13 && this.py < 1.5) {
        // High-speed animal near-miss within 2.2m without hitting -> 🐄 গরু বাঁচাও! +৳১,০০০
        const edgeX = Math.max(0, dxAbs - (hitW + 0.72));
        const edgeZ = Math.max(0, dzAbs - (hitL + 0.95));
        const edgeDist = Math.hypot(edgeX, edgeZ);
        if (edgeDist > 0.01 && edgeDist < 2.2) {
          a.nearMissed = true;
          sound.playCash();
          this.addDamageScore(
            1000,
            a.x,
            a.z,
            lang === 'bn' ? '🐄 গরু বাঁচাও! ' : '🐄 SAVED THE COW! '
          );
        }
      }

      // Recycle animal ahead of player
      if (a.z > this.pz + 42 || a.z < this.pz - 260) {
        a.z = this.pz - 140 - Math.random() * 105;
        const fromLeft = Math.random() < 0.5;
        a.x = fromLeft ? -11.8 : 11.8;
        a.crossingDir = fromLeft ? 1 : -1;
        a.vx = a.crossingDir * (isCow ? 1.55 : 2.15);
        a.vz = (Math.random() - 0.5) * 0.6;
        a.hitCooldown = 0;
        a.nearMissed = false;
        a.honkPauseTimer = 0;
      }
    }
  }

  private updateAmbientPedestrians(dt: number) {
    if (this.currentRaceId) return;
    const lang = store.get().lang;
    for (const ped of this.ambientPeds) {
      stepSmartPedestrian(ped, dt, this.elapsed, this.activeWeather);

      if (!ped.knockedDown) {
        // Player auto hits pedestrian / jaywalker -> Knockdown flat + spinning 3D yellow stars!
        if (this.py < 1.1 && Math.abs(this.px - ped.x) < 1.25 && Math.abs(this.pz - ped.z) < 1.35) {
          ped.knockedDown = true;
          ped.knockTimer = 0;
          ped.filmingTimer = 0;
          ped.scatterTimer = 0;
          ped.x += ped.x >= this.px ? 1.1 : -1.1;
          sound.playCrash(false);
          this.shakeTime = 0.18;
          this.shakeIntensity = 0.2;
          this.addDamageScore(400, ped.x, ped.z, '⭐ ');
          this.callbacks.onDialogue(
            lang === 'bn' ? 'আহ! আমার কোমরটা গেল রে! চোখ বন্ধ করে চালাস?' : 'Ow! My back! Are you driving blind?'
          );
          this.notifyCrashFilming(ped.x, ped.z);
          this.spawnMobChaser(ped.x, this.pz + 7.0);
          this.handlePassengerCrash();
        }
      }

      // Recycle pedestrian ahead of player
      if (ped.z > this.pz + 42 || ped.z < this.pz - 250) {
        ped.z = this.pz - 140 - Math.random() * 90;
        ped.knockedDown = false;
        ped.knockTimer = 0;
        ped.filmingTimer = 0;
        ped.scatterTimer = 0;
        ped.rig.group.rotation.x = 0;
        ped.starsGroup.visible = false;
        if (ped.jaywalker) {
          const fromLeft = Math.random() < 0.5;
          ped.x = fromLeft ? -12.6 : 12.6;
          ped.vx = fromLeft ? 1.9 : -1.9;
        }
      }
    }

    // Update temporary Wedding Baraat procession dancers
    for (let i = this.baraatPeds.length - 1; i >= 0; i--) {
      const bp = this.baraatPeds[i];
      stepSmartPedestrian(bp, dt, this.elapsed, this.activeWeather);

      if (!bp.knockedDown && this.py < 1.1 && Math.abs(this.px - bp.x) < 1.25 && Math.abs(this.pz - bp.z) < 1.35) {
        bp.knockedDown = true;
        bp.knockTimer = 0;
        bp.x += bp.x >= this.px ? 1.1 : -1.1;
        sound.playCrash(false);
        this.shakeTime = 0.18;
        this.shakeIntensity = 0.22;
        this.spawnBurstParticles(bp.x, 1.1, bp.z, 0xff7b00, 10);
        this.addDamageScore(550, bp.x, bp.z, '🎺 ');
        this.emitVoice('wedding');
        this.spawnMobChaser(bp.x, this.pz + 6.5, 0.45, false, 'baraat');
        this.handlePassengerCrash();
      }

      if (bp.z > this.pz + 42 || bp.z < this.pz - 260) {
        disposeHierarchy(bp.rig.group, true);
        disposeHierarchy(bp.starsGroup, true);
        this.scene.remove(bp.rig.group);
        this.scene.remove(bp.starsGroup);
        this.baraatPeds.splice(i, 1);
      }
    }
  }

  private updateExhaustPuffs(dt: number) {
    const cap = this.quality.tier === 'potato' ? 16 : MAX_EXHAUST_POOL;
    for (let i = 0; i < cap; i++) {
      const ex = this.exhaustPool[i];
      if (!ex.active) continue;
      ex.life -= dt;
      if (ex.life <= 0) {
        ex.active = false;
        ex.sprite.visible = false;
        continue;
      }
      ex.sprite.position.x += ex.vx * dt;
      ex.sprite.position.y += ex.vy * dt;
      ex.sprite.position.z += ex.vz * dt;
      const t = 1 - ex.life / ex.maxLife;
      const sz = 1.25 + t * 3.1;
      ex.sprite.scale.set(sz, sz, 1);
      (ex.sprite.material as THREE.SpriteMaterial).opacity = Math.max(0, 0.75 * (1 - t));
    }
  }

  private updateMobs(dt: number, shakingSwerve: boolean) {
    let clingingCount = 0;
    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const m = this.mobs[i];
      if (m.spawnDelay > 0) {
        m.spawnDelay -= dt;
        m.rig.leftArm.rotation.x = -2.2;
        m.rig.rightArm.rotation.x = -2.2;
        continue;
      }
      if (m.stunTimer > 0) {
        m.stunTimer -= dt;
        m.rig.group.rotation.x = 1.2;
        continue;
      }
      m.rig.group.rotation.x = 0;

      if (m.clinging) {
        if (shakingSwerve && this.speed > 19 && Math.random() < dt * 2.4) {
          m.clinging = false;
          m.stunTimer = 3.0;
          m.x += Math.random() < 0.5 ? -3.2 : 3.2;
          this.progressTask('shakeOffMob', 1);
          this.callbacks.onFloatingScore('💨 ঝেড়ে ফেললেন!', '#2ee6ff');
          continue;
        }
        clingingCount++;
        const offsetX = m.clingSlot * 0.55;
        const backZ = 1.45;
        const cos = Math.cos(this.yaw);
        const sin = Math.sin(this.yaw);
        m.x = this.px + offsetX * cos + backZ * sin;
        m.z = this.pz - offsetX * sin + backZ * cos;
        m.rig.group.position.set(m.x, this.py + 0.15, m.z);
        m.rig.group.rotation.y = this.yaw + Math.PI;
        m.rig.leftArm.rotation.x = -2.4;
        m.rig.rightArm.rotation.x = -2.4;
        m.rig.leftLeg.rotation.x = Math.sin(this.elapsed * 16 + i) * 0.7;
        m.rig.rightLeg.rotation.x = -Math.sin(this.elapsed * 16 + i) * 0.7;
      } else {
        const directDist = Math.hypot(this.px - m.x, this.pz - m.z);

        if (directDist > 64 && this.currentRaceId !== 'future_park') {
          disposeHierarchy(m.rig.group, true);
          this.scene.remove(m.rig.group);
          this.mobs.splice(i, 1);
          continue;
        }

        const target = computeMobChaseTarget(i, this.px, this.pz, fwdX, fwdZ, m.x, m.z);
        const dx = target.x - m.x;
        const dz = target.z - m.z;
        const dist = Math.hypot(dx, dz);

        const chaseSpeed =
          this.currentRaceId === 'future_park'
            ? Math.min(22, Math.max(10.5, this.speed * 0.88 + 2.5))
            : m.speed;
        m.x += (dx / Math.max(0.1, dist)) * chaseSpeed * dt;
        m.z += (dz / Math.max(0.1, dist)) * chaseSpeed * dt;
        m.rig.group.position.set(m.x, 0, m.z);
        m.rig.group.rotation.y = Math.atan2(dx, dz);

        const swing = Math.sin(this.elapsed * 14 + i * 2) * 0.8;
        m.rig.leftLeg.rotation.x = swing;
        m.rig.rightLeg.rotation.x = -swing;
        m.rig.leftArm.rotation.x = -2.1 + swing * 0.3;
        m.rig.rightArm.rotation.x = -2.1 - swing * 0.3;

        if (directDist < 1.85 && this.py < 0.8) {
          m.clinging = true;
          sound.playCrash(false);
          clingingCount++;
        }
      }
    }

    // Fair mob beatdown logic: 3 clinging = beatdown cutscene; stopped while clinging = 1.4s panic grace window!
    if (clingingCount >= 3) {
      this.startCrashCutscene('mob');
      return;
    }
    if (clingingCount >= 1 && Math.abs(this.speed) < 1.6 && this.py < 0.35) {
      this.stopBeatdownTimer += dt;
      if (this.stopBeatdownTimer >= 1.35) {
        this.startCrashCutscene('mob');
      }
    } else {
      this.stopBeatdownTimer = Math.max(0, this.stopBeatdownTimer - dt * 2);
    }
  }

  private updatePassengers(dt: number) {
    if (this.currentRaceId) return;

    if (!this.activePassenger) {
      if (!this.waitingPassenger) {
        this.spawnWaitingPassenger();
      } else {
        const wp = this.waitingPassenger;
        wp.rig.rightArm.rotation.x = -2.6 + Math.sin(this.elapsed * 8) * 0.35;
        wp.ring.scale.setScalar(1 + 0.1 * Math.sin(this.elapsed * 5));
        wp.badge.position.y = 3.25 + Math.sin(this.elapsed * 4.5) * 0.25;

        const dist = Math.hypot(this.px - wp.x, this.pz - wp.z);
        if (dist < 3.6 && Math.abs(this.speed) < 10.5) {
          disposeHierarchy(wp.rig.group, true);
          disposeHierarchy(wp.ring, true);
          (wp.badge.material as THREE.SpriteMaterial).map?.dispose();
          wp.badge.material.dispose();
          this.scene.remove(wp.rig.group);
          this.scene.remove(wp.ring);
          this.scene.remove(wp.badge);
          const type = wp.type;
          this.waitingPassenger = null;

          const dropDist = type.distanceMin + Math.random() * (type.distanceMax - type.distanceMin);
          const dropX = -11.4;
          const dropZ = this.pz - dropDist;

          const beacon = new THREE.Group();
          const pad = new THREE.Mesh(
            new THREE.CircleGeometry(2.6, 18),
            new THREE.MeshBasicMaterial({ color: 0x37c46a, transparent: true, opacity: 0.6, side: THREE.DoubleSide })
          );
          pad.rotation.x = -Math.PI / 2;
          pad.position.y = 0.06;
          const col = new THREE.Mesh(
            new THREE.CylinderGeometry(2.4, 2.4, 9, 14, 1, true),
            new THREE.MeshBasicMaterial({ color: 0x37c46a, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })
          );
          col.position.y = 4.5;
          beacon.add(pad, col);
          beacon.position.set(dropX, 0, dropZ);
          this.scene.add(beacon);

          const seatedRig = buildHuman(type.shirtColor, 0x222938);
          seatedRig.group.scale.setScalar(0.82);
          seatedRig.group.position.set(0, -0.45, 0);
          seatedRig.group.rotation.y = Math.PI;
          this.auto.passengerSeatAnchor.add(seatedRig.group);

          this.activePassenger = {
            type,
            timeLeft: type.timeLimit,
            currentFare: type.fare,
            crashes: 0,
            dropX,
            dropZ,
            dropBeacon: beacon,
            seatedRig,
          };
          sound.playCash();
          const lang = store.get().lang;
          this.callbacks.onDialogue(lang === 'bn' ? type.quoteBn : type.quoteEn);
        } else if (wp.z > this.pz + 30) {
          disposeHierarchy(wp.rig.group, true);
          disposeHierarchy(wp.ring, true);
          (wp.badge.material as THREE.SpriteMaterial).map?.dispose();
          wp.badge.material.dispose();
          this.scene.remove(wp.rig.group);
          this.scene.remove(wp.ring);
          this.scene.remove(wp.badge);
          this.waitingPassenger = null;
        }
      }
    } else {
      const ap = this.activePassenger;
      ap.timeLeft -= dt;
      if (ap.timeLeft <= 0) {
        this.callbacks.onDialogue(
          store.get().lang === 'bn' ? 'দেরি হয়ে গেল! যাত্রী ভাড়া না দিয়েই নেমে গেছে!' : 'Too late! Passenger left without paying!'
        );
        this.clearActivePassenger();
        return;
      }
      const dist = Math.hypot(this.px - ap.dropX, this.pz - ap.dropZ);
      if (dist < 4.6 && Math.abs(this.speed) < 12.5) {
        let earned = ap.currentFare;
        if (ap.type.speedBonusMax) {
          earned += Math.round((ap.timeLeft / ap.type.timeLimit) * ap.type.speedBonusMax);
        }
        store.addPocket(earned);
        sound.playCash();
        this.callbacks.onFloatingScore(`💵 +৳${earned} ভাড়া!`, '#37c46a');
        this.progressTask('passengersDropped', 1);
        this.clearActivePassenger();
      }
    }
  }

  private updateRaceLogic(dt: number) {
    if (!this.currentRaceId) return;
    const raceInfo = RACES.find((r) => r.id === this.currentRaceId)!;
    this.raceElapsed += dt;

    if (this.currentRaceId === 'don_vs_mama' && this.rivalAuto) {
      this.rivalAuto.position.z -= 26.5 * dt;
      this.rivalAuto.position.x = -5.5 + Math.sin(this.raceElapsed * 1.4) * 3.0;
    }

    if (this.currentRaceId === 'future_park' && this.world.raceShutter) {
      const pct = Math.min(1, this.raceElapsed / 42);
      this.world.raceShutter.position.y = 9.5 - pct * 5.2;
      if (pct >= 1) {
        this.triggerGameOver('race_fail');
        return;
      }
    }

    if (this.currentRaceId === 'tesla_vs_plane' && this.world.racePlane) {
      const planeSpeed = Math.min(48, 12 + this.raceElapsed * 1.5);
      this.world.racePlane.position.z -= planeSpeed * dt;
      if (this.world.racePlane.position.z < this.world.raceFinishZ + 120) {
        this.world.racePlane.position.y = Math.min(14, this.world.racePlane.position.y + 4 * dt);
        this.world.racePlane.rotation.x = 0.14;
      }
    }

    if (this.pz <= this.world.raceFinishZ) {
      const [t1, t2, t3] = raceInfo.starTimes;
      const stars = this.raceElapsed <= t3 ? 3 : this.raceElapsed <= t2 ? 2 : this.raceElapsed <= t1 ? 1 : 1;
      const res = store.recordRaceFinish(
        this.currentRaceId,
        Number(this.raceElapsed.toFixed(1)),
        stars,
        raceInfo.dailyReward
      );
      this.triggerGameOver('race_win', stars, res.earnedDaily);
    }
  }

  private updateParticles(dt: number) {
    if (this.bombRingLife > 0) {
      this.bombRingLife -= dt;
      if (this.bombRingLife <= 0) {
        this.bombRingMesh.visible = false;
      } else {
        this.bombRingMesh.scale.addScalar(18 * dt);
        (this.bombRingMesh.material as THREE.MeshBasicMaterial).opacity = this.bombRingLife / 0.45;
      }
    }

    for (let i = 0; i < this.quality.maxParticles; i++) {
      const p = this.particlePool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 21 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.1, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += 8 * dt;
      p.mesh.rotation.y += 5 * dt;
    }
  }

  private updateGameplayCamera(dt: number, boosting: boolean) {
    if (!this.dragging) {
      this.orbitYaw *= Math.exp(-3.5 * dt);
      this.orbitPitch += (0.25 - this.orbitPitch) * (1 - Math.exp(-5.5 * dt));
    }

    // Dynamic arcade FOV kick when boosting!
    const targetFov = boosting && this.speed > 18 ? (this.superBoostTimer > 0 ? 76 : 70) : 62;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-7 * dt));
      this.camera.updateProjectionMatrix();
    }

    const camMode = store.get().camera;
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      const damp = Math.max(0, this.shakeTime / 0.35);
      shakeX = (Math.random() - 0.5) * this.shakeIntensity * damp;
      shakeY = (Math.random() - 0.5) * this.shakeIntensity * damp;
    }

    if (camMode === 'fpv' && !this.rearLook) {
      this.auto.driverGroup.visible = false;
      const sin = Math.sin(this.yaw);
      const cos = Math.cos(this.yaw);
      this.camera.position.set(
        this.px + sin * 0.35 + shakeX * 0.3,
        this.py + 1.68 + shakeY * 0.3,
        this.pz + cos * 0.35
      );
      const lookYaw = this.yaw + this.orbitYaw;
      this.camera.lookAt(
        this.px - Math.sin(lookYaw) * 18,
        this.py + 1.42 + this.pvy * 0.06,
        this.pz - Math.cos(lookYaw) * 18
      );
    } else {
      this.auto.driverGroup.visible = true;
      const dist = camMode === 'far' ? 9.6 : 6.4;
      const height = camMode === 'far' ? 4.35 : 3.25;
      const baseAngle = this.yaw + this.orbitYaw + (this.rearLook ? Math.PI : 0);
      const targetCamX = this.px + Math.sin(baseAngle) * dist;
      const targetCamZ = this.pz + Math.cos(baseAngle) * dist;
      const targetCamY = this.py + height + this.orbitPitch * 2.2;

      const followAlpha = 1 - Math.exp(-11 * dt);
      this.camera.position.x += (targetCamX - this.camera.position.x) * followAlpha;
      this.camera.position.y += (targetCamY - this.camera.position.y) * followAlpha;
      this.camera.position.z += (targetCamZ - this.camera.position.z) * followAlpha;
      this.camera.position.x += shakeX;
      this.camera.position.y += shakeY;

      const lookAhead = this.rearLook ? 10 : -9.5;
      const desiredLookX = this.px + Math.sin(this.yaw) * lookAhead;
      const desiredLookY = this.py + 1.35;
      const desiredLookZ = this.pz + Math.cos(this.yaw) * lookAhead;
      const lookAlpha = 1 - Math.exp(-14 * dt);
      this.camLookTarget.x += (desiredLookX - this.camLookTarget.x) * lookAlpha;
      this.camLookTarget.y += (desiredLookY - this.camLookTarget.y) * lookAlpha;
      this.camLookTarget.z += (desiredLookZ - this.camLookTarget.z) * lookAlpha;
      this.camera.lookAt(this.camLookTarget);
    }

    if (this.quality.shadows) {
      this.sunLight.position.set(this.px + 28, 48, this.pz + 22);
      this.sunLight.target.position.set(this.px, 0, this.pz - 12);
      this.sunLight.target.updateMatrixWorld();
    }
  }

  private computeBusDanger(): { left: number; right: number; behindAlert: boolean } {
    let left = 0;
    let right = 0;
    let behindAlert = false;
    for (const t of this.traffic) {
      if (t.kind !== 'bus' && t.kind !== 'truck') continue;
      const dz = t.z - this.pz;
      const dx = t.x - this.px;
      if (dz > -5 && dz < 42 && Math.abs(dx) < 9) {
        const intensity = Math.max(0, 1 - dz / 42);
        if (dx <= 0) left = Math.max(left, intensity);
        else right = Math.max(right, intensity);
        if (dz > 2 && dz < 28 && Math.abs(dx) < 4.8) behindAlert = true;
      }
    }
    return { left, right, behindAlert };
  }

  private computeNearestBlockade(): number | null {
    if (this.currentRaceId) return null;
    let best: number | null = null;
    for (const c of this.world.chunks) {
      for (const blk of c.blockades) {
        if (blk.smashed || blk.jumped) continue;
        const ahead = this.pz - blk.z;
        if (ahead > 4 && ahead < 88) {
          if (best === null || ahead < best) best = Math.round(ahead);
        }
      }
    }
    return best;
  }

  private computeActiveEventBanner(): HudSnapshot['activeEventBanner'] {
    if (this.currentRaceId) return null;

    // 1. Sudden Dhaka Load-Shedding Blackout
    if (this.blackoutTimer > 0) {
      return {
        icon: '💡',
        textBn: 'হঠাৎ লোডশেডিং! অন্ধকারে ×২ ডার্কনেস বোনাস!',
        textEn: 'SUDDEN LOAD-SHEDDING! ×2 DARKNESS BONUS!',
        tone: 'gold',
      };
    }

    // 2. Approaching Ambulance (<65m)
    for (const t of this.traffic) {
      if (t.kind === 'ambulance' && Math.abs(t.z - this.pz) < 65) {
        return {
          icon: '🚑',
          textBn: 'অ্যাম্বুলেন্স আসছে! সাইড দিন!',
          textEn: 'AMBULANCE APPROACHING! MAKE WAY!',
          tone: 'red',
        };
      }
    }

    // 3. Approaching BRTA Mobile Court Checkpoint (<70m)
    for (const c of this.world.chunks) {
      if (c.checkpoints) {
        for (const cp of c.checkpoints) {
          if (cp.triggered) continue;
          const ahead = this.pz - cp.z;
          if (ahead > 2 && ahead < 70) {
            return {
              icon: '🚓',
              textBn: 'মোবাইল কোর্ট চেকপয়েন্ট সামনে! প্রেস/ডাক্তার স্টিকার = VIP পাস',
              textEn: 'BRTA MOBILE COURT AHEAD! Press/Doctor sticker = VIP Pass',
              tone: 'blue',
            };
          }
        }
      }
    }

    // 4. Approaching Wedding Baraat (<75m)
    for (const c of this.world.chunks) {
      if (c.weddingGates) {
        for (const wg of c.weddingGates) {
          const ahead = this.pz - wg.z;
          if (ahead > -18 && ahead < 75) {
            return {
              icon: '🎺',
              textBn: 'বরযাত্রী সামনে! হর্ন (H) বাজিয়ে সালাম দিন!',
              textEn: 'WEDDING BARAAT AHEAD! HONK (H) FOR SALUTE!',
              tone: 'pink',
            };
          }
        }
      }
    }
    for (const t of this.traffic) {
      if (t.kind === 'wedding' && this.pz - t.z > -8 && this.pz - t.z < 65) {
        return {
          icon: '💐',
          textBn: 'বরযাত্রীর গাড়ি সামনে! হর্ন (H) বাজিয়ে সালাম দিন!',
          textEn: 'WEDDING CAR AHEAD! HONK (H) TO SALUTE!',
          tone: 'pink',
        };
      }
    }

    // 5. Approaching WASA Digging Zone (<70m)
    for (const c of this.world.chunks) {
      if (c.wasaZones) {
        for (const wz of c.wasaZones) {
          if (wz.jumped) continue;
          const ahead = this.pz - wz.z;
          if (ahead > 2 && ahead < 70) {
            return {
              icon: '🚧',
              textBn: 'ওয়াসার খোঁড়াখুঁড়ি সামনে! কোন ভাঙুন বা ট্রেঞ্চ জাম্প!',
              textEn: 'WASA DIGGING ZONE AHEAD! SMASH CONES OR JUMP TRENCH!',
              tone: 'gold',
            };
          }
        }
      }
    }

    return null;
  }

  private computeNavTarget(): HudSnapshot['navTarget'] {
    if (this.currentRaceId) {
      const dist = Math.max(0, Math.round(this.pz - this.world.raceFinishZ));
      return { kind: 'race', distMeters: dist, angleRad: -this.yaw };
    }

    let target: { kind: 'charge' | 'mama' | 'dropoff'; x: number; z: number } | null = null;
    if (this.activePassenger) {
      target = { kind: 'dropoff', x: this.activePassenger.dropX, z: this.activePassenger.dropZ };
    } else {
      const desiredType = this.mobs.length > 0 ? 'mama' : 'charge';
      let bestDist = Infinity;
      for (const c of this.world.chunks) {
        for (const b of c.bays) {
          if (b.type !== desiredType) continue;
          const d = Math.hypot(b.x - this.px, b.z - this.pz);
          if (d < bestDist) {
            bestDist = d;
            target = { kind: desiredType, x: b.x, z: b.z };
          }
        }
      }
    }
    if (!target) return null;
    const dx = target.x - this.px;
    const dz = target.z - this.pz;
    const distMeters = Math.round(Math.hypot(dx, dz));
    const worldAngle = Math.atan2(dx, -dz);
    const relAngle = worldAngle + this.yaw;
    return { kind: target.kind, distMeters, angleRad: relAngle };
  }

  private drawMinimap() {
    const ctx = this.minimapCtx;
    if (!ctx) return;
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = 1.4;

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = '#241f1c';
    ctx.fillRect(0, 0, w, h);

    const roadCenterX = cx - this.px * scale;
    ctx.fillStyle = '#474542';
    ctx.fillRect(roadCenterX - 14 * scale, 0, 28 * scale, h);
    ctx.fillStyle = '#ffcb1f';
    ctx.fillRect(roadCenterX - 1.5 * scale, 0, 3 * scale, h);

    const toMap = (wx: number, wz: number): [number, number] => [
      cx + (wx - this.px) * scale,
      cy + (wz - this.pz) * scale,
    ];

    for (const c of this.world.chunks) {
      for (const b of c.bays) {
        const [mx, my] = toMap(b.x, b.z);
        if (my < -14 || my > h + 14) continue;
        ctx.fillStyle = b.type === 'charge' ? '#ffcb1f' : '#ff3fa4';
        ctx.beginPath();
        ctx.arc(mx, my, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#15110e';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.type === 'charge' ? '⚡' : '৳', mx, my + 4);
      }
      for (const blk of c.blockades) {
        if (blk.smashed || blk.jumped) continue;
        const [bx, by] = toMap(-7.4, blk.z);
        if (by < -14 || by > h + 14) continue;
        ctx.fillStyle = '#f4c41c';
        ctx.fillRect(bx - 12, by - 3, 24, 6);
      }
      if (c.wasaZones) {
        for (const wz of c.wasaZones) {
          const [wx, wy] = toMap(wz.trenchX, wz.z);
          if (wy < -14 || wy > h + 14) continue;
          ctx.fillStyle = '#ff7b1c';
          ctx.fillRect(wx - 7, wy - 5, 14, 10);
        }
      }
      if (c.checkpoints) {
        for (const cp of c.checkpoints) {
          if (cp.triggered) continue;
          const [cxp, cyp] = toMap(cp.x, cp.z);
          if (cyp < -14 || cyp > h + 14) continue;
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(cxp, cyp, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (c.weddingGates) {
        for (const wg of c.weddingGates) {
          const [wgx, wgy] = toMap(-7.4, wg.z);
          if (wgy < -14 || wgy > h + 14) continue;
          ctx.fillStyle = '#ff3fa4';
          ctx.fillRect(wgx - 10, wgy - 2, 20, 4);
        }
      }
    }

    if (this.waitingPassenger) {
      const [mx, my] = toMap(this.waitingPassenger.x, this.waitingPassenger.z);
      ctx.fillStyle = '#37c46a';
      ctx.beginPath();
      ctx.arc(mx, my, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (this.activePassenger) {
      const [mx, my] = toMap(this.activePassenger.dropX, this.activePassenger.dropZ);
      ctx.fillStyle = '#37c46a';
      ctx.beginPath();
      ctx.arc(mx, my, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    for (const t of this.traffic) {
      const [mx, my] = toMap(t.x, t.z);
      if (mx < -12 || mx > w + 12 || my < -12 || my > h + 12) continue;
      const lethal = t.kind === 'bus' || t.kind === 'truck';
      ctx.fillStyle = lethal
        ? '#ff242b'
        : t.kind === 'police'
          ? '#38bdf8'
          : t.kind === 'ambulance'
            ? '#ffffff'
            : t.kind === 'wedding'
              ? '#ff66b2'
              : '#f59e0b';
      ctx.fillRect(mx - (lethal ? 4 : 3), my - (lethal ? 7 : 4), lethal ? 8 : 6, lethal ? 14 : 8);
    }

    for (const a of this.animals) {
      const [ax, ay] = toMap(a.x, a.z);
      if (ax < -10 || ax > w + 10 || ay < -10 || ay > h + 10) continue;
      ctx.fillStyle = '#e8c96b';
      ctx.beginPath();
      ctx.arc(ax, ay, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-this.yaw);
    ctx.fillStyle = '#ff3fa4';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(8, 9);
    ctx.lineTo(0, 5);
    ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  private emitHud() {
    const danger = this.computeBusDanger();
    const clinging = this.mobs.filter((m) => m.clinging).length;
    const raceInfo = this.currentRaceId ? RACES.find((r) => r.id === this.currentRaceId) : null;

    let waitingPaxHint: HudSnapshot['waitingPaxHint'] = null;
    if (this.waitingPassenger && !this.activePassenger) {
      const ahead = this.pz - this.waitingPassenger.z;
      if (ahead > -4 && ahead < 68) {
        waitingPaxHint = {
          distMeters: Math.max(1, Math.round(Math.abs(ahead))),
          fare: this.waitingPassenger.type.fare,
          side: this.waitingPassenger.x < this.px ? 'left' : 'right',
        };
      }
    }

    this.callbacks.onHudUpdate({
      mode: this.mode,
      nationalLoss: this.nationalLoss,
      combo: this.combo,
      batteryPct: Math.round(this.battery),
      charging: this.charging,
      wrongWay: !this.currentRaceId && this.px > 1.5,
      speedKmh: Math.round(Math.abs(this.speed) * 2.4),
      mobChasing: this.mobs.length,
      mobClinging: clinging,
      mamaCost: this.getMamaBribeCost(),
      busDangerLeft: danger.left,
      busDangerRight: danger.right,
      busBehindAlert: danger.behindAlert,
      blockadeAhead: this.computeNearestBlockade(),
      waitingPaxHint,
      bombCooldown: this.bombCooldown,
      fps: Math.round(this.fpsSmoothed),
      resolvedQuality: this.quality.tier,
      navTarget: this.computeNavTarget(),
      passenger: this.activePassenger
        ? {
            type: this.activePassenger.type,
            timeLeft: Math.max(0, Math.ceil(this.activePassenger.timeLeft)),
            currentFare: this.activePassenger.currentFare,
            crashes: this.activePassenger.crashes,
          }
        : null,
      race: raceInfo
        ? {
            id: raceInfo.id,
            elapsed: this.raceElapsed,
            progress: Math.max(0, Math.min(1, -this.pz / raceInfo.lengthMeters)),
            shutterPct: raceInfo.id === 'future_park' ? Math.min(1, this.raceElapsed / 42) : undefined,
          }
        : null,
      blackoutActive: this.blackoutTimer > 0,
      nearMissStreak: this.nearMissStreak,
      activeEventBanner: this.computeActiveEventBanner(),
    });
  }

  dispose() {
    cancelAnimationFrame(this.animId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.clearDynamicEntities();
    this.world.clear();
    this.renderer.dispose();
  }
}
