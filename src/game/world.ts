import * as THREE from 'three';
import { RaceId, StandId, STANDS } from '../data/catalog';
import {
  buildBkashBooth,
  buildCableCoil,
  buildCharukolaSculptures,
  buildDhakaBalcony,
  buildDiggerSetPiece,
  buildHuman,
  buildPlane,
  buildStall,
  buildTongTeaStall,
  buildTrafficPoliceBox,
  buildTrafficSignalPole,
  buildWasaCone,
  HumanRig,
  TrafficSignalRig,
} from './models';
import { disposeHierarchy, QualityConfig } from './quality';
import {
  createBayBeamMaterial,
  createEnhancedRoadMaterial,
  createWaterShaderMaterial,
} from './shaders';
import {
  createBananaSignTexture,
  createBillboardTexture,
  createBuildingFacadeTexture,
  createChargeSignTexture,
  createCheckpointSignTexture,
  createCurbTexture,
  createFestoonPosterTexture,
  createFootpathTexture,
  createLampHaloTexture,
  createMamaSignTexture,
  createMetroPillarArtTexture,
  createRoadTexture,
  createShopSignTexture,
  createSilentZoneBannerTexture,
  createStationSignTexture,
  createVerticalBladeSignTexture,
  createWasaSignTexture,
  createWeddingBannerTexture,
} from './textures';

export interface ZoneBay {
  type: 'charge' | 'mama';
  x: number;
  z: number;
  width: number;
  length: number;
  mesh: THREE.Group;
  mamaRig?: HumanRig;
  sparkMesh?: THREE.Mesh;
}

export interface HazardObj {
  type: 'bump' | 'pothole' | 'mud' | 'ramp' | 'boostpad' | 'manhole';
  x: number;
  z: number;
  rx: number;
  rz: number;
  mesh: THREE.Object3D;
  triggeredAt: number;
}

export interface BlockadeEvent {
  z: number;
  origLocalZ: number;
  group: THREE.Group;
  barricades: THREE.Mesh[];
  protesters: HumanRig[];
  smashed: boolean;
  jumped: boolean;
  hornTriggered: boolean;
}

export interface SmashableStall {
  x: number;
  z: number;
  origLocalZ: number;
  mesh: THREE.Group;
  smashed: boolean;
  vx: number;
  vy: number;
  vz: number;
  rotVel: number;
}

export interface WasaConeItem {
  x: number;
  z: number;
  origLocalX: number;
  origLocalZ: number;
  mesh: THREE.Mesh;
  smashed: boolean;
  vx: number;
  vy: number;
  vz: number;
  rotVel: number;
}

export interface WasaZoneEvent {
  z: number;
  trenchX: number;
  trenchHalfW: number;
  trenchHalfL: number;
  beaconMesh: THREE.Mesh;
  cones: WasaConeItem[];
  jumped: boolean;
}

export interface CheckpointEvent {
  x: number;
  z: number;
  officers: HumanRig[];
  triggered: boolean;
}

export interface WeddingGateEvent {
  z: number;
  triggered: boolean;
}

export interface WorldChunk {
  index: number;
  zStart: number; // chunk spans [zStart - CHUNK_LEN, zStart]
  group: THREE.Group;
  bays: ZoneBay[];
  hazards: HazardObj[];
  stalls: SmashableStall[];
  blockades: BlockadeEvent[];
  wasaZones: WasaZoneEvent[];
  checkpoints: CheckpointEvent[];
  weddingGates: WeddingGateEvent[];
  trafficSignals: TrafficSignalRig[];
  silentZoneZs: number[];
  stinkMeshes: THREE.Mesh[];
  pillarWorldZs: number[];
  streetLamps: THREE.PointLight[];
  lampBulbMat: THREE.MeshBasicMaterial | null;
}

export const CHUNK_LEN = 120;
export const NUM_CHUNKS = 7;

function markShared<T extends THREE.BufferGeometry | THREE.Material>(obj: T): T {
  obj.userData.shared = true;
  return obj;
}

export class DhakaWorld {
  public root = new THREE.Group();
  public chunks: WorldChunk[] = [];
  public metroTrain: THREE.Group | null = null;
  public overheadPlane: THREE.Group | null = null;
  public racePlane: THREE.Group | null = null;
  public raceShutter: THREE.Mesh | null = null;
  public raceFinishZ = -950;
  public mode: 'dhaka' | RaceId = 'dhaka';
  public stand: StandId = 'shahbag';

  // Shared Shader Uniforms (updated once per frame!)
  public readonly uTime = { value: 0 };
  public readonly uRain = { value: 0 };
  public readonly uWetness = { value: 0 };

  // Shared Textures
  private roadTex = createRoadTexture();
  private footpathTex = createFootpathTexture();
  private curbTex = createCurbTexture();
  private mamaSignTex = createMamaSignTexture();
  private chargeSignTex = createChargeSignTexture();
  private pillarArts = [createMetroPillarArtTexture(0), createMetroPillarArtTexture(1)];
  private shopTexs = Array.from({ length: 10 }, (_, i) => createShopSignTexture(i));
  private buildingTexs = Array.from({ length: 8 }, (_, i) => createBuildingFacadeTexture(i));
  private billboardTexs = Array.from({ length: 4 }, (_, i) => createBillboardTexture(i));
  private bladeSignTexs = Array.from({ length: 5 }, (_, i) => createVerticalBladeSignTexture(i));
  private festoonTexs = Array.from({ length: 4 }, (_, i) => createFestoonPosterTexture(i));
  private wasaSignTex = createWasaSignTexture();
  private checkpointSignTex = createCheckpointSignTexture();
  private weddingBannerTex = createWeddingBannerTexture();
  private silentBannerTex = createSilentZoneBannerTexture();
  private bananaSignTex = createBananaSignTexture();
  private lampHaloTex = createLampHaloTexture();
  private stationSignMats = new Map<string, THREE.MeshBasicMaterial>();

  // Shared Geometries & Materials (eliminates hundreds of redundant allocations)
  private roadGeo = markShared(new THREE.PlaneGeometry(12, CHUNK_LEN));
  private medianGeo = markShared(new THREE.BoxGeometry(3.0, 0.28, CHUNK_LEN - 14));
  private crossGeo = markShared(new THREE.PlaneGeometry(3.2, 16));
  private zebraGeo = markShared(new THREE.PlaneGeometry(0.8, 3.2));
  private bushGeo = markShared(new THREE.DodecahedronGeometry(0.65, 0));
  private fpGeo = markShared(new THREE.BoxGeometry(6, 0.26, CHUNK_LEN));
  private curbGeo = markShared(new THREE.BoxGeometry(0.32, 0.3, CHUNK_LEN));
  private deckGeo = markShared(new THREE.BoxGeometry(7.2, 1.4, CHUNK_LEN));
  private pillarGeo = markShared(new THREE.BoxGeometry(2.1, 9.2, 2.2));
  private capGeo = markShared(new THREE.BoxGeometry(5.8, 0.9, 2.6));
  private pillarArtGeo = markShared(new THREE.PlaneGeometry(1.9, 4.2));
  private shopSignGeo = markShared(new THREE.PlaneGeometry(10.5, 2.2));
  private poleGeo = markShared(new THREE.CylinderGeometry(0.14, 0.2, 8.2, 6));
  private armGeo = markShared(new THREE.BoxGeometry(2.2, 0.12, 0.12));
  private bulbGeo = markShared(new THREE.SphereGeometry(0.22, 6, 5));
  private trunkGeo = markShared(new THREE.CylinderGeometry(0.24, 0.34, 3.2, 6));
  private crownGeo = markShared(new THREE.DodecahedronGeometry(1.9, 0));
  private bumpGeo = markShared(new THREE.CylinderGeometry(0.28, 0.28, 11.4, 8, 1, false, 0, Math.PI));
  private waterGeo = markShared(new THREE.CircleGeometry(2.8, 16));
  private rimGeo = markShared(new THREE.RingGeometry(2.55, 2.95, 16));
  private mudGeo = markShared(new THREE.CircleGeometry(3.2, 12));

  private roadMat: THREE.Material;
  private fpMat = markShared(new THREE.MeshLambertMaterial({ map: this.footpathTex }));
  private curbMat = markShared(new THREE.MeshLambertMaterial({ map: this.curbTex }));
  private medianMat = markShared(new THREE.MeshLambertMaterial({ color: 0x3b3d3a }));
  private crossMat = markShared(new THREE.MeshLambertMaterial({ color: 0x4b4d50 }));
  private zebraMat = markShared(new THREE.MeshBasicMaterial({ color: 0xf4f0e4 }));
  private bushMat = markShared(new THREE.MeshLambertMaterial({ color: 0x226e37 }));
  private concreteMat = markShared(new THREE.MeshLambertMaterial({ color: 0xc2b8a8 }));
  private poleMat = markShared(new THREE.MeshLambertMaterial({ color: 0x5c5852 }));
  private wireMat = markShared(new THREE.LineBasicMaterial({ color: 0x161412 }));
  private trunkMat = markShared(new THREE.MeshLambertMaterial({ color: 0x5d3d28 }));
  private leafMat = markShared(new THREE.MeshLambertMaterial({ color: 0x206e32 }));
  private mudMat = markShared(new THREE.MeshLambertMaterial({ color: 0x4d3722 }));
  private rimMat = markShared(new THREE.MeshLambertMaterial({ color: 0x453b31 }));
  private waterFallbackMat = markShared(new THREE.MeshLambertMaterial({ color: 0x2675a6 }));
  private waterShaderMat: THREE.ShaderMaterial;
  private mamaBeamShaderMat: THREE.ShaderMaterial;
  private chargeBeamShaderMat: THREE.ShaderMaterial;
  private mamaBeamCheapMat = markShared(
    new THREE.MeshBasicMaterial({ color: 0xff5db8, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide })
  );
  private lampBulbMat = markShared(new THREE.MeshBasicMaterial({ color: 0xffe49c }));
  private lampHaloMat = markShared(
    new THREE.SpriteMaterial({
      map: this.lampHaloTex,
      color: 0xffdf90,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  private waterTankGeo = markShared(new THREE.CylinderGeometry(0.95, 0.95, 1.55, 8));
  private waterTankMat = markShared(new THREE.MeshLambertMaterial({ color: 0x16191e }));
  private awningPoleGeo = markShared(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 5));
  private awningGeo = markShared(new THREE.BoxGeometry(2.4, 0.16, 10.2));
  private medianCurbGeo = markShared(new THREE.BoxGeometry(0.24, 0.3, CHUNK_LEN - 14));
  private unitBoxGeo = markShared(new THREE.BoxGeometry(1, 1, 1));
  private bladeSignGeo = markShared(new THREE.PlaneGeometry(1.15, 4.6));
  private bladeBracketGeo = markShared(new THREE.BoxGeometry(1.15, 0.08, 0.08));
  private dishMastGeo = markShared(new THREE.CylinderGeometry(0.06, 0.08, 1.2, 6));
  private dishBowlGeo = markShared(new THREE.CylinderGeometry(0.78, 0.16, 0.24, 10));
  private dishFeedGeo = markShared(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 5));
  private dishMat = markShared(new THREE.MeshLambertMaterial({ color: 0xdce2e8 }));
  private roofPlanterGeo = markShared(new THREE.BoxGeometry(1.3, 0.52, 6.2));
  private festoonGeo = markShared(new THREE.PlaneGeometry(1.75, 1.32));
  private dustbinBodyGeo = markShared(new THREE.CylinderGeometry(0.3, 0.24, 0.72, 8));
  private dustbinBandGeo = markShared(new THREE.CylinderGeometry(0.305, 0.285, 0.14, 8));
  private dustbinLidGeo = markShared(new THREE.CylinderGeometry(0.18, 0.31, 0.18, 8));
  private dustbinStandGeo = markShared(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 5));
  private dustbinGreenMat = markShared(new THREE.MeshLambertMaterial({ color: 0x148244 }));
  private dustbinWhiteMat = markShared(new THREE.MeshLambertMaterial({ color: 0xf4f5f0 }));

  // Set-piece shared geometries & materials (WASA, BRTA Checkpoint, Wedding Gate)
  private wasaTrenchGeo = markShared(new THREE.BoxGeometry(3.8, 0.08, 6.4));
  private wasaTrenchRimGeo = markShared(new THREE.BoxGeometry(4.3, 0.18, 6.9));
  private wasaDirtMoundGeo = markShared(new THREE.DodecahedronGeometry(0.9, 0));
  private wasaPipeGeo = markShared(new THREE.CylinderGeometry(0.32, 0.32, 2.2, 8));
  private wasaSignGeo = markShared(new THREE.PlaneGeometry(2.6, 1.3));
  private wasaPostGeo = markShared(new THREE.CylinderGeometry(0.05, 0.05, 2.15, 6));
  private wasaBeaconGeo = markShared(new THREE.SphereGeometry(0.24, 8, 6));
  private wasaPitMat = markShared(new THREE.MeshLambertMaterial({ color: 0x261a10 }));
  private wasaDirtMat = markShared(new THREE.MeshLambertMaterial({ color: 0x614426 }));
  private wasaPipeMat = markShared(new THREE.MeshLambertMaterial({ color: 0x9ca3ab }));

  private cpTentPoleGeo = markShared(new THREE.CylinderGeometry(0.045, 0.045, 2.45, 6));
  private cpCanopyRoofGeo = markShared(new THREE.BoxGeometry(2.7, 0.16, 3.8));
  private cpCanopyStripeGeo = markShared(new THREE.BoxGeometry(2.74, 0.12, 0.55));
  private cpCanopyPeakGeo = markShared(new THREE.ConeGeometry(1.9, 0.72, 4));
  private cpDeskGeo = markShared(new THREE.BoxGeometry(1.15, 0.78, 0.72));
  private cpLedgerGeo = markShared(new THREE.BoxGeometry(0.36, 0.08, 0.28));
  private cpSignGeo = markShared(new THREE.PlaneGeometry(2.7, 1.35));
  private cpBlueMat = markShared(new THREE.MeshLambertMaterial({ color: 0x0f4799 }));
  private cpWhiteMat = markShared(new THREE.MeshLambertMaterial({ color: 0xf4f7fb }));

  private wedColGeo = markShared(new THREE.BoxGeometry(0.85, 7.6, 0.85));
  private wedColBaseGeo = markShared(new THREE.BoxGeometry(1.3, 0.65, 1.3));
  private wedColCapGeo = markShared(new THREE.BoxGeometry(1.25, 0.45, 1.25));
  private wedBeamGeo = markShared(new THREE.BoxGeometry(28.6, 0.9, 0.72));
  private wedTrimGeo = markShared(new THREE.BoxGeometry(28.8, 0.24, 0.82));
  private wedCrownGeo = markShared(new THREE.ConeGeometry(1.2, 1.1, 4));
  private wedBannerGeo = markShared(new THREE.PlaneGeometry(9.6, 3.0));
  private wedSideDrapeGeo = markShared(new THREE.BoxGeometry(8.8, 0.65, 0.3));
  private wedGarlandGeo = markShared(new THREE.SphereGeometry(0.24, 6, 5));
  private wedBulbGeo = markShared(new THREE.SphereGeometry(0.14, 6, 5));
  private wedCrimsonMat = markShared(new THREE.MeshLambertMaterial({ color: 0x9c0f28 }));
  private wedGoldMat = markShared(new THREE.MeshLambertMaterial({ color: 0xffc61a }));
  private wedMarigoldMat = markShared(new THREE.MeshLambertMaterial({ color: 0xff8412 }));
  private wedFairyMat = markShared(new THREE.MeshBasicMaterial({ color: 0xffe680 }));

  private pillarArtMats: THREE.MeshLambertMaterial[];
  private shopSignMats: THREE.MeshBasicMaterial[];
  private buildingMats: THREE.MeshLambertMaterial[];
  private billboardMats: THREE.MeshBasicMaterial[];
  private bladeSignMats: THREE.MeshBasicMaterial[];
  private festoonMats: THREE.MeshBasicMaterial[];
  private awningMats: THREE.MeshLambertMaterial[];
  private wasaSignMat = markShared(new THREE.MeshBasicMaterial({ map: this.wasaSignTex, side: THREE.DoubleSide }));
  private checkpointSignMat = markShared(new THREE.MeshBasicMaterial({ map: this.checkpointSignTex, side: THREE.DoubleSide }));
  private weddingBannerMat = markShared(new THREE.MeshBasicMaterial({ map: this.weddingBannerTex, side: THREE.DoubleSide }));
  private silentBannerMat = markShared(new THREE.MeshBasicMaterial({ map: this.silentBannerTex, side: THREE.DoubleSide }));
  private bananaSignMat = markShared(new THREE.MeshBasicMaterial({ map: this.bananaSignTex, side: THREE.DoubleSide }));
  private stinkMat = markShared(
    new THREE.MeshBasicMaterial({ color: 0x86e03b, transparent: true, opacity: 0.58, side: THREE.DoubleSide, depthWrite: false })
  );
  private barricadeMat = markShared(new THREE.MeshLambertMaterial({ color: 0xf4c41c }));
  private barricadeStripeMat = markShared(new THREE.MeshBasicMaterial({ color: 0x15110e }));
  private mamaSignMat = markShared(new THREE.MeshBasicMaterial({ map: this.mamaSignTex, side: THREE.DoubleSide }));
  private chargeSignMat = markShared(new THREE.MeshBasicMaterial({ map: this.chargeSignTex, side: THREE.DoubleSide }));

  private quality: QualityConfig;

  constructor(private scene: THREE.Scene, quality: QualityConfig) {
    this.quality = quality;
    this.waterShaderMat = createWaterShaderMaterial(this.uTime, this.uRain);
    this.mamaBeamShaderMat = createBayBeamMaterial(0xff3fa4, this.uTime);
    this.chargeBeamShaderMat = createBayBeamMaterial(0xffcb1f, this.uTime);
    this.roadMat = createEnhancedRoadMaterial(this.roadTex, this.uWetness, quality.useWetRoadShader);

    this.pillarArtMats = this.pillarArts.map((t) => markShared(new THREE.MeshLambertMaterial({ map: t })));
    this.shopSignMats = this.shopTexs.map((t) => markShared(new THREE.MeshBasicMaterial({ map: t })));
    this.buildingMats = this.buildingTexs.map((t) => markShared(new THREE.MeshLambertMaterial({ map: t })));
    this.billboardMats = this.billboardTexs.map((t) => markShared(new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })));
    this.bladeSignMats = this.bladeSignTexs.map((t) => markShared(new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })));
    this.festoonMats = this.festoonTexs.map((t) => markShared(new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })));
    this.awningMats = [0x1c65b8, 0xb8242b, 0x187a44, 0xd4851c].map((c) =>
      markShared(new THREE.MeshLambertMaterial({ color: c }))
    );

    this.applyAnisotropy(quality.anisotropy);
    this.scene.add(this.root);
  }

  applyQuality(q: QualityConfig) {
    const roadModeChanged = this.quality.useWetRoadShader !== q.useWetRoadShader;
    this.quality = q;
    this.applyAnisotropy(q.anisotropy);
    if (roadModeChanged) {
      this.roadMat.dispose();
      this.roadMat = createEnhancedRoadMaterial(this.roadTex, this.uWetness, q.useWetRoadShader);
    }
    // Toggle point lights immediately
    for (const c of this.chunks) {
      for (const pl of c.streetLamps) {
        pl.visible = q.usePointLights;
      }
    }
  }

  private applyAnisotropy(aniso: number) {
    const texs = [
      this.roadTex,
      this.footpathTex,
      this.curbTex,
      ...this.pillarArts,
      ...this.buildingTexs,
      ...this.bladeSignTexs,
      ...this.festoonTexs,
      this.wasaSignTex,
      this.checkpointSignTex,
      this.weddingBannerTex,
    ];
    for (const t of texs) {
      t.anisotropy = aniso;
      t.needsUpdate = true;
    }
  }

  clear() {
    disposeHierarchy(this.root, true);
    while (this.root.children.length > 0) {
      this.root.remove(this.root.children[0]);
    }
    this.chunks = [];
    this.metroTrain = null;
    this.overheadPlane = null;
    this.racePlane = null;
    this.raceShutter = null;
  }

  buildDhaka(standId: StandId) {
    this.clear();
    this.mode = 'dhaka';
    const effectiveStand: StandId =
      standId === 'random'
        ? (['uttara', 'mirpur10', 'mohammadpur', 'shahbag', 'gulistan', 'jatrabari'] as StandId[])[
            Math.floor(Math.random() * 6)
          ]
        : standId;
    this.stand = effectiveStand;

    const info = STANDS.find((s) => s.id === effectiveStand) ?? STANDS[4];

    for (let i = 0; i < NUM_CHUNKS; i++) {
      const zStart = CHUNK_LEN - i * CHUNK_LEN;
      const chunk = this.createDhakaChunk(i, zStart, info);
      this.chunks.push(chunk);
      this.root.add(chunk.group);
    }

    if (info.hasMetro) {
      this.metroTrain = this.buildMetroTrain();
      this.metroTrain.position.set(0, 10.6, -240);
      this.root.add(this.metroTrain);
    }

    if (info.hasPlanes) {
      this.overheadPlane = buildPlane();
      this.overheadPlane.scale.setScalar(1.3);
      this.overheadPlane.position.set(-14, 28, -260);
      this.root.add(this.overheadPlane);
    }
  }

  buildRace(raceId: RaceId, lengthMeters: number) {
    this.clear();
    this.mode = raceId;
    this.raceFinishZ = -lengthMeters;

    if (raceId === 'don_vs_mama') {
      const info = STANDS.find((s) => s.id === 'shahbag')!;
      const count = Math.ceil((lengthMeters + 240) / CHUNK_LEN);
      for (let i = 0; i < count; i++) {
        const zStart = CHUNK_LEN - i * CHUNK_LEN;
        const chunk = this.createDhakaChunk(i, zStart, info, true);
        this.chunks.push(chunk);
        this.root.add(chunk.group);
      }
      this.addFinishGantry(this.raceFinishZ, 28);
    } else if (raceId === 'future_park') {
      this.buildMallArena(lengthMeters);
    } else if (raceId === 'tesla_vs_plane') {
      this.buildAirportArena(lengthMeters);
    }
  }

  private createDhakaChunk(
    index: number,
    zStart: number,
    standInfo: (typeof STANDS)[number],
    isRace = false
  ): WorldChunk {
    const group = new THREE.Group();
    const zCenter = zStart - CHUNK_LEN / 2;
    group.position.set(0, 0, zCenter);

    const bays: ZoneBay[] = [];
    const hazards: HazardObj[] = [];
    const stalls: SmashableStall[] = [];
    const blockades: BlockadeEvent[] = [];
    const wasaZones: WasaZoneEvent[] = [];
    const checkpoints: CheckpointEvent[] = [];
    const weddingGates: WeddingGateEvent[] = [];
    const trafficSignals: TrafficSignalRig[] = [];
    const silentZoneZs: number[] = [];
    const stinkMeshes: THREE.Mesh[] = [];
    const pillarWorldZs: number[] = [];
    const streetLamps: THREE.PointLight[] = [];

    // Left & Right road carriageways
    const leftRoad = new THREE.Mesh(this.roadGeo, this.roadMat);
    leftRoad.rotation.x = -Math.PI / 2;
    leftRoad.position.set(-7.5, 0, 0);
    leftRoad.receiveShadow = true;
    group.add(leftRoad);

    const rightRoad = new THREE.Mesh(this.roadGeo, this.roadMat);
    rightRoad.rotation.x = -Math.PI / 2;
    rightRoad.position.set(7.5, 0, 0);
    rightRoad.receiveShadow = true;
    group.add(rightRoad);

    // Median + iconic black-and-yellow painted concrete curbs on BOTH sides + crosswalk gap!
    const median = new THREE.Mesh(this.medianGeo, this.medianMat);
    median.position.set(0, 0.14, 0);
    median.receiveShadow = true;
    group.add(median);

    [-1.42, 1.42].forEach((mx) => {
      const mCurb = new THREE.Mesh(this.medianCurbGeo, this.curbMat);
      mCurb.position.set(mx, 0.15, 0);
      group.add(mCurb);
    });

    const cross = new THREE.Mesh(this.crossGeo, this.crossMat);
    cross.rotation.x = -Math.PI / 2;
    cross.position.set(0, 0.01, CHUNK_LEN / 2 - 4);
    group.add(cross);

    // INSTANCED Zebra Crosswalk Stripes (1 draw call instead of 14!)
    const dummy = new THREE.Object3D();
    const zebraXs: number[] = [];
    for (let zx = -12.5; zx <= 12.5; zx += 1.6) {
      if (Math.abs(zx) >= 1.8) zebraXs.push(zx);
    }
    const zebraInst = new THREE.InstancedMesh(this.zebraGeo, this.zebraMat, zebraXs.length);
    zebraXs.forEach((zx, idx) => {
      dummy.position.set(zx, 0.025, CHUNK_LEN / 2 - 4);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      zebraInst.setMatrixAt(idx, dummy.matrix);
    });
    zebraInst.instanceMatrix.needsUpdate = true;
    group.add(zebraInst);

    // INSTANCED Median Bushes (1 draw call instead of 13!)
    const bushZs: number[] = [];
    for (let bz = -CHUNK_LEN / 2 + 12; bz < CHUNK_LEN / 2 - 12; bz += 8) bushZs.push(bz);
    const bushInst = new THREE.InstancedMesh(this.bushGeo, this.bushMat, bushZs.length);
    bushZs.forEach((bz, idx) => {
      dummy.position.set(0, 0.55, bz);
      dummy.rotation.set(0, idx * 0.7, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bushInst.setMatrixAt(idx, dummy.matrix);
    });
    bushInst.instanceMatrix.needsUpdate = true;
    group.add(bushInst);

    // Footpaths + Curbs
    [-16.5, 16.5].forEach((fx) => {
      const fp = new THREE.Mesh(this.fpGeo, this.fpMat);
      fp.position.set(fx, 0.13, 0);
      fp.receiveShadow = true;
      group.add(fp);

      const curb = new THREE.Mesh(this.curbGeo, this.curbMat);
      curb.position.set(fx < 0 ? -13.65 : 13.65, 0.15, 0);
      group.add(curb);
    });

    // MRT-6 Elevated Metro Rail Viaduct
    if (standInfo.hasMetro) {
      const deck = new THREE.Mesh(this.deckGeo, this.concreteMat);
      deck.position.set(0, 9.6, 0);
      deck.castShadow = true;
      group.add(deck);

      for (let pz = -40; pz <= 40; pz += 40) {
        const pillar = new THREE.Mesh(this.pillarGeo, this.concreteMat);
        pillar.position.set(0, 4.6, pz);
        pillar.castShadow = true;
        group.add(pillar);
        pillarWorldZs.push(zCenter + pz);

        const cap = new THREE.Mesh(this.capGeo, this.concreteMat);
        cap.position.set(0, 8.7, pz);
        group.add(cap);

        const artMat = this.pillarArtMats[Math.abs(index + Math.round(pz)) % this.pillarArtMats.length];
        const frontArt = new THREE.Mesh(this.pillarArtGeo, artMat);
        frontArt.position.set(0, 3.6, pz + 1.12);
        group.add(frontArt);
        const leftArt = new THREE.Mesh(this.pillarArtGeo, artMat);
        leftArt.rotation.y = -Math.PI / 2;
        leftArt.position.set(-1.07, 3.6, pz);
        group.add(leftArt);

        // Dual-side overhead green Metro station signboards on center pillar (e.g. মিরপুর ১০ | মিরপুর ১০)
        if (pz === 0) {
          let stMat = this.stationSignMats.get(standInfo.bn);
          if (!stMat) {
            stMat = markShared(new THREE.MeshBasicMaterial({ map: createStationSignTexture(standInfo.bn), side: THREE.DoubleSide }));
            this.stationSignMats.set(standInfo.bn, stMat);
          }
          const stBoardGeo = markShared(new THREE.PlaneGeometry(4.6, 1.25));
          [-3.4, 3.4].forEach((sx) => {
            const stBoard = new THREE.Mesh(stBoardGeo, stMat);
            stBoard.position.set(sx, 8.15, pz + 1.35);
            group.add(stBoard);
          });
        }
      }
    }

    // Buildings & Shop Signs + Instanced Poles, Arms, Bulbs, Trees + Batched Wires!
    const poleCount = 8; // 2 sides × 4 per side
    const poleInst = new THREE.InstancedMesh(this.poleGeo, this.poleMat, poleCount);
    const armInst = new THREE.InstancedMesh(this.armGeo, this.poleMat, poleCount);
    const bulbInst = new THREE.InstancedMesh(this.bulbGeo, this.lampBulbMat, poleCount);
    const trunkInst = new THREE.InstancedMesh(this.trunkGeo, this.trunkMat, poleCount);
    const crownInst = new THREE.InstancedMesh(this.crownGeo, this.leafMat, poleCount);
    crownInst.castShadow = true;

    const wireVerts: number[] = [];
    let pIdx = 0;

    const isPotato = this.quality.tier === 'potato';

    for (const side of [-1, 1]) {
      for (let bz = -48; bz <= 48; bz += 24) {
        const seed = Math.abs(index * 17 + Math.round(bz) + (side > 0 ? 7 : 0));
        const h = 11 + (seed % 5) * 4.5;
        const w = 9 + (seed % 3) * 1.5;
        const d = 19.5;
        const facadeMat = this.buildingMats[seed % this.buildingMats.length];
        const isSetback = seed % 3 === 0;

        let topY = h;
        let roofInnerX = side * 19.5;
        let balcWallX = side * 19.5;

        if (isSetback) {
          // Terraced setback Dhaka commercial complex: wider ground podium + narrower upper tower
          const podiumH = 5.6;
          const podium = new THREE.Mesh(this.unitBoxGeo, facadeMat);
          podium.scale.set(w, podiumH, d);
          podium.position.set(side * (19.5 + w / 2), podiumH / 2, bz);
          podium.receiveShadow = true;
          group.add(podium);

          const cornice = new THREE.Mesh(this.unitBoxGeo, this.concreteMat);
          cornice.scale.set(w + 0.4, 0.34, d + 0.4);
          cornice.position.set(side * (19.5 + w / 2), podiumH + 0.17, bz);
          group.add(cornice);

          const towerW = w * 0.76;
          const towerD = d * 0.74;
          const towerH = h - podiumH + 3.8;
          const tower = new THREE.Mesh(this.unitBoxGeo, facadeMat);
          tower.scale.set(towerW, towerH, towerD);
          tower.position.set(side * (20.6 + towerW / 2), podiumH + towerH / 2, bz);
          tower.receiveShadow = true;
          group.add(tower);

          topY = podiumH + towerH;
          roofInnerX = side * 20.6;
          balcWallX = side * 20.6;
        } else {
          const bldg = new THREE.Mesh(this.unitBoxGeo, facadeMat);
          bldg.scale.set(w, h, d);
          bldg.position.set(side * (19.5 + w / 2), h / 2, bz);
          bldg.receiveShadow = true;
          group.add(bldg);
        }

        // Rooftop variety: black water tanks, angled satellite dishes, and green rooftop garden shrubs
        const roofStyle = seed % 3;
        if (roofStyle === 0) {
          const tank = new THREE.Mesh(this.waterTankGeo, this.waterTankMat);
          tank.position.set(roofInnerX + side * 2.4, topY + 0.78, bz - 3.0);
          group.add(tank);
          if (seed % 6 === 0) {
            const tank2 = new THREE.Mesh(this.waterTankGeo, this.waterTankMat);
            tank2.scale.setScalar(0.8);
            tank2.position.set(roofInnerX + side * 2.6, topY + 0.62, bz - 0.6);
            group.add(tank2);
          }
        } else if (roofStyle === 1) {
          const dish = this.buildSatelliteDish();
          dish.position.set(roofInnerX + side * 1.8, topY, bz + 2.4);
          dish.rotation.y = side < 0 ? 0.65 : -2.45;
          group.add(dish);
        } else {
          const garden = this.buildRooftopGarden();
          garden.position.set(roofInnerX + side * 1.1, topY, bz);
          group.add(garden);
        }

        // Protruding 3D Dhaka balconies with hanging laundry (skip on potato tier for FPS)
        if (!isPotato) {
          const balc1 = buildDhakaBalcony(3.4, seed % 2 === 0);
          balc1.position.set(balcWallX, isSetback ? 7.2 : 6.4, bz + (seed % 2 === 0 ? -3.8 : 3.8));
          balc1.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
          group.add(balc1);

          if (this.quality.tier !== 'low' && h >= 15.5) {
            const balc2 = buildDhakaBalcony(3.4, seed % 2 === 1);
            balc2.position.set(balcWallX, isSetback ? 11.6 : 10.8, bz + (seed % 2 === 0 ? 3.4 : -3.4));
            balc2.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
            group.add(balc2);
          }
        }

        // Vertical neon/painted Dhaka blade signs jutting perpendicularly over the footpath!
        if (seed % 2 === 0) {
          const blade = new THREE.Mesh(this.bladeSignGeo, this.bladeSignMats[seed % this.bladeSignMats.length]);
          blade.position.set(side * 18.4, 7.8, bz + 6.4);
          group.add(blade);
          for (const by of [6.3, 9.3]) {
            const bracket = new THREE.Mesh(this.bladeBracketGeo, this.poleMat);
            bracket.position.set(side * 19.05, by, bz + 6.4);
            group.add(bracket);
          }
        }

        const sign = new THREE.Mesh(this.shopSignGeo, this.shopSignMats[seed % this.shopSignMats.length]);
        sign.position.set(side * 19.1, 3.7, bz);
        sign.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
        group.add(sign);

        // Colored overhanging Dhaka corrugated shop awning + thin metal corner support poles!
        if (seed % 2 === 0) {
          const awning = new THREE.Mesh(this.awningGeo, this.awningMats[seed % this.awningMats.length]);
          awning.position.set(side * 18.0, 2.55, bz);
          awning.rotation.z = side < 0 ? -0.22 : 0.22;
          group.add(awning);

          [-4.6, 4.6].forEach((oz) => {
            const sp = new THREE.Mesh(this.awningPoleGeo, this.poleMat);
            sp.position.set(side * 16.95, 1.3, bz + oz);
            group.add(sp);
          });
        }
      }

      for (let pz = -45; pz <= 45; pz += 30) {
        const px = side * 14.3;

        dummy.position.set(px, 4.1, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poleInst.setMatrixAt(pIdx, dummy.matrix);

        dummy.position.set(px - side * 1.0, 7.9, pz);
        dummy.updateMatrix();
        armInst.setMatrixAt(pIdx, dummy.matrix);

        dummy.position.set(px - side * 1.9, 7.75, pz);
        dummy.updateMatrix();
        bulbInst.setMatrixAt(pIdx, dummy.matrix);

        // Iconic Dhaka tangled utility cable coils on poles (skip on potato tier)
        if (!isPotato && (this.quality.tier !== 'low' || pz === -15 || pz === 45)) {
          const coil = buildCableCoil();
          coil.position.set(px, 6.0, pz);
          coil.rotation.y = pIdx * 1.1;
          group.add(coil);
        }

        // Soft warm radial streetlamp glow sprite (zero PointLight GPU cost!)
        if (pz === -15 || pz === 15) {
          const halo = new THREE.Sprite(this.lampHaloMat);
          halo.position.set(px - side * 1.9, 7.65, pz);
          halo.scale.set(4.6, 4.6, 1);
          group.add(halo);
        }

        // Tree trunk & crown
        dummy.position.set(side * 16.8, 1.85, pz + 14);
        dummy.updateMatrix();
        trunkInst.setMatrixAt(pIdx, dummy.matrix);

        dummy.position.set(side * 16.8, 4.45, pz + 14);
        dummy.rotation.set(0, pIdx * 0.9, 0);
        dummy.updateMatrix();
        crownInst.setMatrixAt(pIdx, dummy.matrix);

        pIdx++;

        // Only 1 PointLight per chunk (only enabled on Medium/High!)
        if (pz === -15 && side === -1) {
          const pl = new THREE.PointLight(0xffd27a, 0, 34, 1.5);
          pl.position.set(px - side * 1.9, 7.4, pz);
          pl.visible = this.quality.usePointLights;
          group.add(pl);
          streetLamps.push(pl);
        }

        // Batch sagging overhead wires (alongside street + criss-crossing across Dhaka road!)
        for (let w = 0; w < 3; w++) {
          const yBase = 6.2 + w * 0.42;
          for (let s = 0; s < 5; s++) {
            const t0 = s / 5;
            const t1 = (s + 1) / 5;
            const sag0 = Math.sin(t0 * Math.PI) * (0.9 + w * 0.25);
            const sag1 = Math.sin(t1 * Math.PI) * (0.9 + w * 0.25);
            wireVerts.push(px, yBase - sag0, pz + t0 * 30, px, yBase - sag1, pz + t1 * 30);
          }
        }
        // Overhead street-crossing Dhaka cable to center median
        if (pz === -15 || pz === 15) {
          for (let s = 0; s < 4; s++) {
            const t0 = s / 4;
            const t1 = (s + 1) / 4;
            const x0 = px * (1 - t0);
            const x1 = px * (1 - t1);
            const y0 = 7.1 - Math.sin(t0 * Math.PI) * 1.1;
            const y1 = 7.1 - Math.sin(t1 * Math.PI) * 1.1;
            wireVerts.push(x0, y0, pz, x1, y1, pz);
          }
        }
      }
    }

    poleInst.instanceMatrix.needsUpdate = true;
    armInst.instanceMatrix.needsUpdate = true;
    bulbInst.instanceMatrix.needsUpdate = true;
    trunkInst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    group.add(poleInst, armInst, bulbInst, trunkInst, crownInst);

    const wireGeo = new THREE.BufferGeometry();
    wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(wireVerts, 3));
    group.add(new THREE.LineSegments(wireGeo, this.wireMat));

    // Micro Dhaka Street Detailing: Tong Tea Stall, bKash Booth, Traffic Police Box, Traffic Signals, Festoons & DNCC Dustbins
    const tongSide = index % 2 === 0 ? 1 : -1;
    const tong = buildTongTeaStall(index);
    tong.position.set(tongSide * 16.8, 0.26, -38);
    tong.rotation.y = tongSide < 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(tong);

    const bkashSide = index % 2 === 0 ? -1 : 1;
    const bkash = buildBkashBooth();
    bkash.position.set(bkashSide * 16.4, 0.26, bkashSide < 0 ? 6 : -8);
    bkash.rotation.y = bkashSide < 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(bkash);

    if (index % 2 === 0) {
      const pbSide = (index / 2) % 2 === 0 ? -1 : 1;
      const policeBox = buildTrafficPoliceBox();
      policeBox.position.set(pbSide * 15.6, 0.26, CHUNK_LEN / 2 - 9);
      group.add(policeBox);

      // Overhead cantilevered Dhaka traffic signals at crosswalk intersection (hilariously ignored by Dhaka traffic!)
      const sigL = buildTrafficSignalPole();
      sigL.group.position.set(-14.0, 0.26, CHUNK_LEN / 2 - 6);
      group.add(sigL.group);
      trafficSignals.push(sigL);

      const sigR = buildTrafficSignalPole();
      sigR.group.position.set(14.0, 0.26, CHUNK_LEN / 2 - 6);
      sigR.group.rotation.y = Math.PI;
      group.add(sigR.group);
      trafficSignals.push(sigR);
    }

    // Colorful hanging overhead Dhaka festoon poster strings draped across the street every 3rd chunk
    if (index % 3 === 0) {
      const festoons = this.buildFestoonString(index);
      festoons.position.set(0, 0, 15);
      group.add(festoons);
    }

    // Green DNCC dustbins tucked cleanly beside footpaths
    const binL = this.buildDnccDustbin();
    binL.position.set(-14.6, 0.26, 2);
    const binR = this.buildDnccDustbin();
    binR.position.set(14.6, 0.26, -24);
    group.add(binL, binR);

    // Stand-specific Dhaka cultural landmarks
    if (standInfo.hasCharukola && index % 2 === 0) {
      const sculpt = buildCharukolaSculptures();
      sculpt.position.set(-16.5, 0.3, -12);
      group.add(sculpt);
    }
    if (standInfo.hasShapla && index % 3 === 1) {
      const shapla = this.buildShaplaMonument();
      shapla.position.set(0, 0.25, 0);
      group.add(shapla);
    }
    if (standInfo.hasStadium && index % 2 === 0) {
      const tower = this.buildStadiumFloodlight();
      tower.position.set(27, 0, -10);
      group.add(tower);
    }
    // Iconic WASA Excavator + Watching Dhaka Crowd on footpath!
    if (!isRace && index % 3 === 2) {
      const digger = buildDiggerSetPiece();
      digger.position.set(16.2, 0.25, 16);
      group.add(digger);
    }

    // Iconic Dhaka Mosque Minaret silhouette rising in the skyline every 3rd chunk!
    if (index % 3 === 1) {
      const minaret = this.buildMosqueMinaret();
      minaret.position.set(27.5, 0, -24);
      group.add(minaret);
    }

    // Elevated Satirical Dhaka Billboard (ধোলাই পাউডার, ঋণসহজ ব্যাংক, দুঃস্বপ্ন নিবাস, শুভ বিবাহ)
    const bbSide = index % 2 === 0 ? -1 : 1;
    const bb = this.buildRoadsideBillboard(index);
    bb.position.set(bbSide * 17.5, 0, -28);
    bb.rotation.y = bbSide < 0 ? Math.PI * 0.28 : -Math.PI * 0.28;
    group.add(bb);

    // Overhead Pedestrian Footbridge + Silent Zone Banner ("হর্ন বাজানো নিষেধ · নীরব এলাকা")!
    if (!isRace && index % 2 === 1) {
      const fbZ = 28;
      const footbridge = this.buildFootbridge();
      footbridge.position.set(0, 0, fbZ);
      group.add(footbridge);
      silentZoneZs.push(zCenter + fbZ);
    }

    // Curbside Garbage Pile + Animated Wavy Green Stink Lines!
    const garbageSide = index % 2 === 0 ? -1 : 1;
    const { pileGroup, ribbons } = this.buildGarbagePile();
    pileGroup.position.set(garbageSide * 13.8, 0.25, 36);
    group.add(pileGroup);
    stinkMeshes.push(...ribbons);

    // Open Manhole + Planted 3D Banana Tree + "সাবধান! গর্তে কলাগাছ" Warning Board!
    if (!isRace && index % 2 === 0) {
      const mhX = -4.0 - (index % 3) * 2.2;
      const mhZ = 8;
      const manhole = this.buildManholeBananaTree();
      manhole.position.set(mhX, 0.03, mhZ);
      group.add(manhole);
      hazards.push({
        type: 'manhole',
        x: mhX,
        z: zCenter + mhZ,
        rx: 1.55,
        rz: 1.65,
        mesh: manhole,
        triggeredAt: -10,
      });
    }

    // Protest Blockade (অবরোধ / মিছিল) on every 3rd chunk (with a handcart ramp 13m ahead to jump over!)
    if (!isRace && index > 0 && index % 3 === 0) {
      const blkLocalZ = -48;
      const blk = this.buildProtestBlockade(blkLocalZ, zCenter + blkLocalZ);
      group.add(blk.group);
      blockades.push(blk);

      // Guaranteed handcart jump ramp right before the blockade so players can soar over it!
      const rX = -7.4;
      const rZ = blkLocalZ + 14;
      const ramp = this.buildHandcartRamp();
      ramp.position.set(rX, 0, rZ);
      group.add(ramp);
      hazards.push({
        type: 'ramp',
        x: rX,
        z: zCenter + rZ,
        rx: 1.9,
        rz: 2.4,
        mesh: ramp,
        triggeredAt: -10,
      });
    }

    // WASA Road-Digging Zone ("সাবধান! ওয়াসার কাজ চলিতেছে") on index % 3 === 1 (Free Roam only)
    if (!isRace && index % 3 === 1) {
      const wz = this.buildWasaZone(group, zCenter, -4.2, -10);
      wasaZones.push(wz);
    }

    // BRTA Mobile Court Checkpoint ("মোবাইল কোর্ট · কাগজপত্র চেকিং") on index % 3 === 2 (Free Roam only)
    if (!isRace && index % 3 === 2) {
      const cp = this.buildCheckpoint(group, zCenter, -12.2, 14);
      checkpoints.push(cp);
    }

    // Ornate Dhaka Wedding Gate ("শুভ বিবাহ · বরযাত্রী যাচ্ছে") on index > 0 && index % 4 === 0 (Free Roam only)
    if (!isRace && index > 0 && index % 4 === 0) {
      const wgLocalZ = 28;
      const gate = this.buildWeddingGate();
      gate.position.set(0, 0, wgLocalZ);
      group.add(gate);
      weddingGates.push({ z: zCenter + wgLocalZ, triggered: false });
    }

    // Charging Bay or Mama Bribe Bay alternating per chunk
    if (!isRace) {
      if (index % 2 === 0) {
        const bayLocalZ = -22;
        const bayGroup = this.buildChargeBay();
        bayGroup.position.set(-11.3, 0, bayLocalZ);
        group.add(bayGroup);
        bays.push({
          type: 'charge',
          x: -11.3,
          z: zCenter + bayLocalZ,
          width: 4.4,
          length: 9.0,
          mesh: bayGroup,
          sparkMesh: bayGroup.userData.spark as THREE.Mesh,
        });
      } else {
        const bayLocalZ = -18;
        const { bayGroup, mama } = this.buildMamaBay();
        bayGroup.position.set(-11.1, 0, bayLocalZ);
        group.add(bayGroup);
        bays.push({
          type: 'mama',
          x: -11.1,
          z: zCenter + bayLocalZ,
          width: 4.6,
          length: 9.2,
          mesh: bayGroup,
          mamaRig: mama,
        });
      }
    }

    // Destructible roadside stalls
    const stallCount = standInfo.hawkerBias > 0.7 ? 4 : 2;
    for (let s = 0; s < stallCount; s++) {
      const sz = -44 + s * (88 / stallCount) + (index % 3) * 4;
      const sx = s % 2 === 0 ? -12.6 : 12.6;
      const stMesh = buildStall(index + s);
      stMesh.position.set(sx, 0, sz);
      group.add(stMesh);
      stalls.push({
        x: sx,
        z: zCenter + sz,
        origLocalZ: sz,
        mesh: stMesh,
        smashed: false,
        vx: 0,
        vy: 0,
        vz: 0,
        rotVel: 0,
      });
    }

    // Speed breaker
    const bumpZ = 22;
    const bump = new THREE.Mesh(this.bumpGeo, this.curbMat);
    bump.rotation.z = Math.PI / 2;
    bump.rotation.x = Math.PI / 2;
    bump.position.set(-7.5, 0.02, bumpZ);
    group.add(bump);
    hazards.push({
      type: 'bump',
      x: -7.5,
      z: zCenter + bumpZ,
      rx: 5.8,
      rz: 1.0,
      mesh: bump,
      triggeredAt: -10,
    });

    // Flooded Pothole + Fisherman with GLSL Ripple Shader!
    if (Math.random() < standInfo.potholeBias + 0.35) {
      const phX = -5.2 - Math.random() * 4.5;
      const phZ = -34;
      const pothole = this.buildFloodedPothole();
      pothole.position.set(phX, 0.035, phZ);
      group.add(pothole);
      hazards.push({
        type: 'pothole',
        x: phX,
        z: zCenter + phZ,
        rx: 2.6,
        rz: 3.4,
        mesh: pothole,
        triggeredAt: -10,
      });
    }

    // Mud patch
    if (Math.random() < standInfo.mudBias + 0.25) {
      const mX = -9.0 + Math.random() * 4.0;
      const mZ = 4;
      const mud = new THREE.Mesh(this.mudGeo, this.mudMat);
      mud.rotation.x = -Math.PI / 2;
      mud.scale.set(1.0, 1.7, 1);
      mud.position.set(mX, 0.025, mZ);
      group.add(mud);
      hazards.push({
        type: 'mud',
        x: mX,
        z: zCenter + mZ,
        rx: 3.0,
        rz: 5.0,
        mesh: mud,
        triggeredAt: -10,
      });
    }

    // Protester Handcart Ramp (skip if this chunk already has a blockade launch ramp!)
    if (index % 2 === 1 && blockades.length === 0) {
      const rX = -6.2;
      const rZ = -40;
      const ramp = this.buildHandcartRamp();
      ramp.position.set(rX, 0, rZ);
      group.add(ramp);
      hazards.push({
        type: 'ramp',
        x: rX,
        z: zCenter + rZ,
        rx: 1.6,
        rz: 2.2,
        mesh: ramp,
        triggeredAt: -10,
      });
    }

    return {
      index,
      zStart,
      group,
      bays,
      hazards,
      stalls,
      blockades,
      wasaZones,
      checkpoints,
      weddingGates,
      trafficSignals,
      silentZoneZs,
      stinkMeshes,
      pillarWorldZs,
      streetLamps,
      lampBulbMat: this.lampBulbMat,
    };
  }

  private buildSatelliteDish(): THREE.Group {
    const g = new THREE.Group();
    const mast = new THREE.Mesh(this.dishMastGeo, this.poleMat);
    mast.position.y = 0.6;
    const bowl = new THREE.Mesh(this.dishBowlGeo, this.dishMat);
    bowl.position.set(0, 1.32, 0.14);
    bowl.rotation.x = 0.72;
    const feed = new THREE.Mesh(this.dishFeedGeo, this.poleMat);
    feed.position.set(0, 1.48, 0.34);
    feed.rotation.x = 0.72;
    g.add(mast, bowl, feed);
    return g;
  }

  private buildRooftopGarden(): THREE.Group {
    const g = new THREE.Group();
    const planter = new THREE.Mesh(this.roofPlanterGeo, this.concreteMat);
    planter.position.y = 0.26;
    g.add(planter);
    for (let i = -1; i <= 1; i++) {
      const shrub = new THREE.Mesh(this.bushGeo, i === 0 ? this.leafMat : this.bushMat);
      shrub.position.set(0, 0.72, i * 2.0);
      shrub.scale.set(0.95, 0.85, 1.05);
      g.add(shrub);
    }
    return g;
  }

  private buildFestoonString(seed: number): THREE.Group {
    const g = new THREE.Group();
    // Sagging cable spanning between utility poles across the road
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const x = -14.3 + t * 28.6;
      const y = 7.05 - Math.sin(t * Math.PI) * 0.75;
      pts.push(new THREE.Vector3(x, y, 0));
    }
    const stringLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), this.wireMat);
    g.add(stringLine);

    const xs = [-10.5, -6.5, -2.5, 2.5, 6.5, 10.5];
    xs.forEach((px, idx) => {
      const t = (px + 14.3) / 28.6;
      const wireY = 7.05 - Math.sin(t * Math.PI) * 0.75;
      const poster = new THREE.Mesh(this.festoonGeo, this.festoonMats[(seed + idx) % this.festoonMats.length]);
      poster.position.set(px, wireY - 0.7, 0);
      poster.rotation.z = idx % 2 === 0 ? 0.045 : -0.045;
      g.add(poster);
    });
    return g;
  }

  private buildDnccDustbin(): THREE.Group {
    const g = new THREE.Group();
    [-0.34, 0.34].forEach((sx) => {
      const leg = new THREE.Mesh(this.dustbinStandGeo, this.poleMat);
      leg.position.set(sx, 0.48, 0);
      g.add(leg);
    });
    const body = new THREE.Mesh(this.dustbinBodyGeo, this.dustbinGreenMat);
    body.position.y = 0.56;
    const band = new THREE.Mesh(this.dustbinBandGeo, this.dustbinWhiteMat);
    band.position.y = 0.64;
    const lid = new THREE.Mesh(this.dustbinLidGeo, this.dustbinGreenMat);
    lid.position.y = 1.0;
    g.add(body, band, lid);
    return g;
  }

  private buildWasaZone(
    chunkGroup: THREE.Group,
    zCenter: number,
    trenchX: number,
    localZ: number
  ): WasaZoneEvent {
    const trenchHalfW = 1.9;
    const trenchHalfL = 3.2;

    const trenchGroup = new THREE.Group();
    trenchGroup.position.set(trenchX, 0, localZ);

    // Dug-out dirt rim + dark open trench + piled dirt mounds + exposed concrete drainage pipe
    const rim = new THREE.Mesh(this.wasaTrenchRimGeo, this.wasaDirtMat);
    rim.position.y = 0.05;
    const pit = new THREE.Mesh(this.wasaTrenchGeo, this.wasaPitMat);
    pit.position.y = 0.12;
    trenchGroup.add(rim, pit);

    const moundSpecs: [number, number, number, number][] = [
      [1.7, 0.42, -1.6, 1.05],
      [1.85, 0.35, 0.6, 0.92],
      [1.55, 0.3, 2.2, 0.8],
    ];
    for (const [mx, my, mz, ms] of moundSpecs) {
      const mound = new THREE.Mesh(this.wasaDirtMoundGeo, this.wasaDirtMat);
      mound.position.set(mx, my, mz);
      mound.scale.set(ms, ms * 0.62, ms * 1.15);
      trenchGroup.add(mound);
    }

    const pipe = new THREE.Mesh(this.wasaPipeGeo, this.wasaPipeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.rotation.z = 0.18;
    pipe.position.set(0.3, 0.32, -1.1);
    trenchGroup.add(pipe);

    // Yellow-black WASA hazard sign ("সাবধান! ওয়াসার কাজ চলিতেছে / শুরু: ২০১৮ · শেষ: আল্লাহ জানে")
    const signZ = trenchHalfL + 0.55;
    [-0.95, 0.95].forEach((px) => {
      const post = new THREE.Mesh(this.wasaPostGeo, this.trunkMat);
      post.position.set(px, 1.08, signZ);
      trenchGroup.add(post);
    });
    const sign = new THREE.Mesh(this.wasaSignGeo, this.wasaSignMat);
    sign.position.set(0, 1.48, signZ + 0.05);
    trenchGroup.add(sign);

    // Blinking amber hazard beacon sphere (non-shared material so each zone blinks cleanly & disposes on clear)
    const beaconMesh = new THREE.Mesh(
      this.wasaBeaconGeo,
      new THREE.MeshBasicMaterial({ color: 0xffaa00 })
    );
    beaconMesh.position.set(0, 2.34, signZ);
    trenchGroup.add(beaconMesh);

    chunkGroup.add(trenchGroup);

    // 5 smashable WASA orange cones lining the detour chicane (placed directly in chunkGroup like stalls)
    const coneCoords: [number, number][] = [
      [trenchX + 2.0, localZ + 5.8],
      [trenchX, localZ + 4.6],
      [trenchX - 2.0, localZ + 3.2],
      [trenchX - 2.3, localZ],
      [trenchX - 2.0, localZ - 3.2],
    ];
    const cones: WasaConeItem[] = coneCoords.map(([cx, cz]) => {
      const coneMesh = buildWasaCone();
      coneMesh.position.set(cx, 0, cz);
      chunkGroup.add(coneMesh);
      return {
        x: cx,
        z: zCenter + cz,
        origLocalX: cx,
        origLocalZ: cz,
        mesh: coneMesh,
        smashed: false,
        vx: 0,
        vy: 0,
        vz: 0,
        rotVel: 0,
      };
    });

    return {
      z: zCenter + localZ,
      trenchX,
      trenchHalfW,
      trenchHalfL,
      beaconMesh,
      cones,
      jumped: false,
    };
  }

  private buildCheckpoint(
    chunkGroup: THREE.Group,
    zCenter: number,
    x: number,
    localZ: number
  ): CheckpointEvent {
    const g = new THREE.Group();
    g.position.set(x, 0, localZ);

    // Blue-and-white BRTA Mobile Court tent/canopy on left shoulder
    const tentX = -0.55;
    [
      [tentX - 1.15, -1.65],
      [tentX + 1.15, -1.65],
      [tentX - 1.15, 1.65],
      [tentX + 1.15, 1.65],
    ].forEach(([px, pz]) => {
      const pole = new THREE.Mesh(this.cpTentPoleGeo, this.poleMat);
      pole.position.set(px, 1.22, pz);
      g.add(pole);
    });

    const canopy = new THREE.Mesh(this.cpCanopyRoofGeo, this.cpWhiteMat);
    canopy.position.set(tentX, 2.5, 0);
    g.add(canopy);
    for (const sz of [-1.2, 0, 1.2]) {
      const stripe = new THREE.Mesh(this.cpCanopyStripeGeo, this.cpBlueMat);
      stripe.position.set(tentX, 2.56, sz);
      g.add(stripe);
    }
    const peak = new THREE.Mesh(this.cpCanopyPeakGeo, this.cpBlueMat);
    peak.position.set(tentX, 2.94, 0);
    peak.rotation.y = Math.PI / 4;
    g.add(peak);

    // Folding magistrate desk + challan ledger
    const desk = new THREE.Mesh(this.cpDeskGeo, this.cpWhiteMat);
    desk.position.set(tentX, 0.39, -0.2);
    const ledger = new THREE.Mesh(this.cpLedgerGeo, this.cpBlueMat);
    ledger.position.set(tentX + 0.12, 0.82, -0.1);
    g.add(desk, ledger);

    // "মোবাইল কোর্ট · কাগজপত্র চেকিং" sign board facing oncoming drivers
    const signX = 0.75;
    const signZ = 2.35;
    [-0.95, 0.95].forEach((ox) => {
      const sp = new THREE.Mesh(this.wasaPostGeo, this.poleMat);
      sp.position.set(signX + ox, 1.08, signZ);
      g.add(sp);
    });
    const sign = new THREE.Mesh(this.cpSignGeo, this.checkpointSignMat);
    sign.position.set(signX, 1.56, signZ + 0.05);
    sign.rotation.y = 0.16;
    g.add(sign);

    // 2 traffic police officers waving stop-arms!
    const officers: HumanRig[] = [];
    const officerSpecs: [number, number, number][] = [
      [1.35, 1.2, 0.32],
      [1.05, -1.2, 0.52],
    ];
    for (const [ox, oz, yaw] of officerSpecs) {
      const off = buildHuman(0x9ef01a, 0xa38b61, true);
      off.group.position.set(ox, 0, oz);
      off.group.rotation.y = yaw;
      g.add(off.group);
      officers.push(off);
    }

    chunkGroup.add(g);
    return {
      x,
      z: zCenter + localZ,
      officers,
      triggered: false,
    };
  }

  private buildWeddingGate(): THREE.Group {
    const g = new THREE.Group();

    // Ornate crimson-and-gold twin columns framing the entire avenue
    [-13.9, 13.9].forEach((cx) => {
      const base = new THREE.Mesh(this.wedColBaseGeo, this.wedGoldMat);
      base.position.set(cx, 0.325, 0);
      const col = new THREE.Mesh(this.wedColGeo, this.wedCrimsonMat);
      col.position.set(cx, 3.8, 0);
      const cap = new THREE.Mesh(this.wedColCapGeo, this.wedGoldMat);
      cap.position.set(cx, 7.65, 0);
      const crown = new THREE.Mesh(this.wedCrownGeo, this.wedGoldMat);
      crown.position.set(cx, 8.35, 0);
      crown.rotation.y = Math.PI / 4;
      g.add(base, col, cap, crown);

      // Vertical fairy-light bulbs down each column
      for (let by = 1.4; by <= 6.8; by += 1.35) {
        const bulb = new THREE.Mesh(this.wedBulbGeo, this.wedFairyMat);
        bulb.position.set(cx, by, 0.48);
        g.add(bulb);
      }
    });

    // Overhead crimson-gold arch beam + decorative marigold garlands
    const beam = new THREE.Mesh(this.wedBeamGeo, this.wedCrimsonMat);
    beam.position.set(0, 7.55, 0);
    const trimTop = new THREE.Mesh(this.wedTrimGeo, this.wedGoldMat);
    trimTop.position.set(0, 8.05, 0);
    const trimBot = new THREE.Mesh(this.wedTrimGeo, this.wedGoldMat);
    trimBot.position.set(0, 7.02, 0);
    g.add(beam, trimTop, trimBot);

    // Main overhead wedding banner ("শুভ বিবাহ · বরযাত্রী যাচ্ছে") centered over player's carriageway
    const banner = new THREE.Mesh(this.wedBannerGeo, this.weddingBannerMat);
    banner.position.set(-7.5, 6.25, 0.44);
    g.add(banner);

    // Matching festive crimson-gold valance over the opposite carriageway
    const rightDrape = new THREE.Mesh(this.wedSideDrapeGeo, this.wedCrimsonMat);
    rightDrape.position.set(7.5, 6.65, 0.2);
    g.add(rightDrape);

    // Marigold rosettes & warm yellow fairy-light bulbs across the full arch span
    for (let x = -12.6; x <= 12.6; x += 2.1) {
      const bulb = new THREE.Mesh(this.wedBulbGeo, this.wedFairyMat);
      bulb.position.set(x, 7.05, 0.48);
      g.add(bulb);

      const garland = new THREE.Mesh(this.wedGarlandGeo, this.wedMarigoldMat);
      garland.position.set(x, 7.98, 0.42);
      g.add(garland);
    }

    return g;
  }

  private buildChargeBay(): THREE.Group {
    const g = new THREE.Group();
    const pad = new THREE.Mesh(
      markShared(new THREE.PlaneGeometry(3.8, 8.2)),
      markShared(new THREE.MeshBasicMaterial({ color: 0xffcb1f, transparent: true, opacity: 0.45 }))
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.04;
    g.add(pad);

    if (this.quality.useBayShader) {
      const beam = new THREE.Mesh(
        markShared(new THREE.BoxGeometry(3.8, 4.4, 8.2)),
        this.chargeBeamShaderMat
      );
      beam.position.y = 2.2;
      g.add(beam);
    }

    const pts = [
      new THREE.Vector3(-3.0, 7.0, 0),
      new THREE.Vector3(-1.8, 4.2, 0),
      new THREE.Vector3(-1.2, 1.4, 0),
    ];
    const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), this.wireMat);
    g.add(wire);

    const spark = new THREE.Mesh(
      markShared(new THREE.OctahedronGeometry(0.32, 0)),
      markShared(new THREE.MeshBasicMaterial({ color: 0xffea00 }))
    );
    spark.position.set(-1.2, 1.5, 0);
    g.add(spark);
    g.userData.spark = spark;

    const sign = new THREE.Mesh(markShared(new THREE.PlaneGeometry(4.2, 1.4)), this.chargeSignMat);
    sign.position.set(-3.4, 3.3, 0);
    sign.rotation.y = Math.PI / 4;
    g.add(sign);
    return g;
  }

  private buildMamaBay(): { bayGroup: THREE.Group; mama: HumanRig } {
    const g = new THREE.Group();
    const pad = new THREE.Mesh(
      markShared(new THREE.PlaneGeometry(4.0, 8.4)),
      markShared(new THREE.MeshBasicMaterial({ color: 0xff2b93, transparent: true, opacity: 0.56 }))
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.04;
    g.add(pad);

    const beam = new THREE.Mesh(
      markShared(new THREE.BoxGeometry(4.0, 5.2, 8.4)),
      this.quality.useBayShader ? this.mamaBeamShaderMat : this.mamaBeamCheapMat
    );
    beam.position.y = 2.6;
    g.add(beam);

    const sign = new THREE.Mesh(markShared(new THREE.PlaneGeometry(5.2, 2.6)), this.mamaSignMat);
    sign.position.set(-3.8, 3.4, -1.5);
    sign.rotation.y = Math.PI * 0.18;
    g.add(sign);

    const tbl = new THREE.Mesh(
      markShared(new THREE.BoxGeometry(1.0, 0.75, 0.75)),
      markShared(new THREE.MeshLambertMaterial({ color: 0xf0ece4 }))
    );
    tbl.position.set(-3.4, 0.5, 0.8);
    g.add(tbl);
    const cup = new THREE.Mesh(
      markShared(new THREE.CylinderGeometry(0.08, 0.07, 0.18, 6)),
      markShared(new THREE.MeshBasicMaterial({ color: 0xe0242b }))
    );
    cup.position.set(-3.4, 0.96, 0.8);
    g.add(cup);

    const mama = buildHuman(0x9ef01a, 0xa38b61, true);
    mama.group.position.set(-3.2, 0.26, -0.3);
    mama.group.rotation.y = Math.PI / 2;
    g.add(mama.group);

    // Overhead Dhaka festival bunting diamonds strung across road above Mama bay!
    const buntingCols = [0xd11937, 0x168049, 0xffcb1f, 0xff3fa4];
    const flagGeo = markShared(new THREE.PlaneGeometry(0.62, 0.62));
    for (let i = 0; i < 9; i++) {
      const f = new THREE.Mesh(
        flagGeo,
        markShared(new THREE.MeshBasicMaterial({ color: buntingCols[i % buntingCols.length], side: THREE.DoubleSide }))
      );
      f.position.set(-2.5 + i * 1.45, 5.4 - Math.sin((i / 8) * Math.PI) * 0.65, -2.8);
      f.rotation.z = Math.PI / 4;
      g.add(f);
    }

    return { bayGroup: g, mama };
  }

  private buildFloodedPothole(): THREE.Group {
    const g = new THREE.Group();
    const water = new THREE.Mesh(
      this.waterGeo,
      this.quality.useWaterShader ? this.waterShaderMat : this.waterFallbackMat
    );
    water.rotation.x = -Math.PI / 2;
    water.scale.set(1.0, 1.35, 1);
    g.add(water);

    const rim = new THREE.Mesh(this.rimGeo, this.rimMat);
    rim.rotation.x = -Math.PI / 2;
    rim.scale.set(1.0, 1.35, 1);
    rim.position.y = 0.01;
    g.add(rim);

    const fisher = buildHuman(0xf7efe0, 0x165e39, false);
    fisher.group.scale.setScalar(0.92);
    fisher.group.position.set(-2.3, 0, 0);
    fisher.group.rotation.y = Math.PI / 2;
    g.add(fisher.group);

    const rod = new THREE.Mesh(
      markShared(new THREE.CylinderGeometry(0.025, 0.035, 2.8, 5)),
      markShared(new THREE.MeshLambertMaterial({ color: 0x9c7b38 }))
    );
    rod.position.set(-1.1, 1.45, 0);
    rod.rotation.z = -1.05;
    g.add(rod);
    return g;
  }

  private buildFootbridge(): THREE.Group {
    const g = new THREE.Group();
    const steel = markShared(new THREE.MeshLambertMaterial({ color: 0x2f5a78 }));
    const deckMat = markShared(new THREE.MeshLambertMaterial({ color: 0x626c75 }));

    // Main span across all lanes
    const deck = new THREE.Mesh(markShared(new THREE.BoxGeometry(30.5, 0.5, 2.8)), deckMat);
    deck.position.y = 5.65;
    deck.castShadow = true;
    g.add(deck);

    // Railings on front & back of bridge
    [-1.32, 1.32].forEach((rz) => {
      const rail = new THREE.Mesh(markShared(new THREE.BoxGeometry(30.5, 1.1, 0.14)), steel);
      rail.position.set(0, 6.45, rz);
      g.add(rail);
    });

    // Support columns & sloped side staircases on both footpaths
    [-15.0, 15.0].forEach((sx) => {
      const leg = new THREE.Mesh(markShared(new THREE.BoxGeometry(0.65, 5.7, 2.2)), steel);
      leg.position.set(sx, 2.85, 0);
      g.add(leg);
      const stair = new THREE.Mesh(markShared(new THREE.BoxGeometry(1.5, 0.35, 9.2)), deckMat);
      stair.position.set(sx + (sx < 0 ? -0.9 : 0.9), 2.9, 4.4);
      stair.rotation.x = 0.62;
      g.add(stair);
    });

    // Iconic Silent Zone Banner ("হর্ন বাজানো নিষেধ · নীরব এলাকা") facing oncoming player!
    const banner = new THREE.Mesh(markShared(new THREE.PlaneGeometry(7.2, 1.85)), this.silentBannerMat);
    banner.position.set(-7.5, 6.35, 1.48);
    g.add(banner);

    // 2 pedestrians crossing overhead on the footbridge
    const walker = buildHuman(0xe8961c, 0x1e293b, false, 'umbrella');
    walker.group.position.set(-4.5, 5.9, 0);
    walker.group.rotation.y = Math.PI / 2;
    g.add(walker.group);

    return g;
  }

  private buildRoadsideBillboard(variant: number): THREE.Group {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(
      markShared(new THREE.CylinderGeometry(0.18, 0.24, 9.6, 6)),
      this.poleMat
    );
    pole.position.y = 4.8;
    g.add(pole);

    const frame = new THREE.Mesh(
      markShared(new THREE.BoxGeometry(7.6, 3.9, 0.28)),
      this.poleMat
    );
    frame.position.y = 9.4;
    g.add(frame);

    const face = new THREE.Mesh(
      markShared(new THREE.PlaneGeometry(7.3, 3.65)),
      this.billboardMats[variant % this.billboardMats.length]
    );
    face.position.set(0, 9.4, 0.16);
    g.add(face);
    return g;
  }

  private buildGarbagePile(): { pileGroup: THREE.Group; ribbons: THREE.Mesh[] } {
    const g = new THREE.Group();
    const bagMat = markShared(new THREE.MeshLambertMaterial({ color: 0x2c332d }));
    const trashMat = markShared(new THREE.MeshLambertMaterial({ color: 0x6b5b42 }));
    const moundGeo = markShared(new THREE.DodecahedronGeometry(0.65, 0));

    [
      [0, 0.32, 0, 1.1],
      [-0.55, 0.24, 0.35, 0.78],
      [0.52, 0.28, -0.3, 0.85],
    ].forEach(([x, y, z, s], idx) => {
      const m = new THREE.Mesh(moundGeo, idx === 1 ? trashMat : bagMat);
      m.position.set(x, y, z);
      m.scale.set(s, s * 0.72, s);
      g.add(m);
    });

    // 3 wavy translucent green stink ribbons rising above the pile
    const ribbons: THREE.Mesh[] = [];
    const rGeo = markShared(new THREE.PlaneGeometry(0.18, 1.55));
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(rGeo, this.stinkMat);
      r.position.set(-0.4 + i * 0.4, 1.45 + i * 0.15, (i - 1) * 0.2);
      r.userData.baseY = r.position.y;
      r.userData.phase = i * 2.1;
      g.add(r);
      ribbons.push(r);
    }
    return { pileGroup: g, ribbons };
  }

  private buildManholeBananaTree(): THREE.Group {
    const g = new THREE.Group();
    // Dark open manhole pit + broken concrete ring
    const pit = new THREE.Mesh(
      markShared(new THREE.CircleGeometry(1.15, 14)),
      markShared(new THREE.MeshBasicMaterial({ color: 0x101114 }))
    );
    pit.rotation.x = -Math.PI / 2;
    g.add(pit);

    const rim = new THREE.Mesh(
      markShared(new THREE.RingGeometry(1.05, 1.42, 14)),
      this.rimMat
    );
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.015;
    g.add(rim);

    // Iconic Dhaka Banana Tree (কলাগাছ) planted straight out of the open manhole!
    const stemMat = markShared(new THREE.MeshLambertMaterial({ color: 0x4a8c32 }));
    const leafMat = markShared(new THREE.MeshLambertMaterial({ color: 0x2ea034, side: THREE.DoubleSide }));
    const stem = new THREE.Mesh(markShared(new THREE.CylinderGeometry(0.14, 0.2, 2.1, 6)), stemMat);
    stem.position.y = 1.0;
    stem.rotation.z = 0.08;
    g.add(stem);

    const leafGeo = markShared(new THREE.BoxGeometry(0.55, 0.06, 1.55));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(Math.sin(a) * 0.62, 1.92, Math.cos(a) * 0.62);
      leaf.rotation.y = a;
      leaf.rotation.x = 0.48;
      g.add(leaf);
    }

    // Wooden handwritten sign: "সাবধান! গর্তে কলাগাছ"
    const signPost = new THREE.Mesh(
      markShared(new THREE.CylinderGeometry(0.05, 0.05, 1.25, 5)),
      this.trunkMat
    );
    signPost.position.set(1.05, 0.62, 0.85);
    g.add(signPost);
    const board = new THREE.Mesh(markShared(new THREE.PlaneGeometry(1.55, 0.78)), this.bananaSignMat);
    board.position.set(1.05, 1.25, 0.9);
    g.add(board);

    return g;
  }

  private buildMosqueMinaret(): THREE.Group {
    const g = new THREE.Group();
    const white = markShared(new THREE.MeshLambertMaterial({ color: 0xe6e8e4 }));
    const green = markShared(new THREE.MeshLambertMaterial({ color: 0x168049 }));
    const shaft = new THREE.Mesh(markShared(new THREE.CylinderGeometry(1.05, 1.35, 22, 10)), white);
    shaft.position.y = 11;
    const balcony = new THREE.Mesh(markShared(new THREE.CylinderGeometry(1.7, 1.4, 0.9, 10)), white);
    balcony.position.y = 18.5;
    const dome = new THREE.Mesh(markShared(new THREE.SphereGeometry(1.15, 10, 8)), green);
    dome.position.y = 22.4;
    const spire = new THREE.Mesh(markShared(new THREE.ConeGeometry(0.18, 2.2, 6)), markShared(new THREE.MeshBasicMaterial({ color: 0xffcb1f })));
    spire.position.y = 24.4;
    g.add(shaft, balcony, dome, spire);
    return g;
  }

  private buildProtestBlockade(localZ: number, worldZ: number): BlockadeEvent {
    const g = new THREE.Group();
    g.position.set(0, 0, localZ);
    const barricades: THREE.Mesh[] = [];
    const protesters: HumanRig[] = [];

    // 4 authentic yellow tubular metal Dhaka Police road barricades spanning the left carriageway!
    const railTopGeo = markShared(new THREE.BoxGeometry(2.45, 0.12, 0.12));
    const postGeo = markShared(new THREE.BoxGeometry(0.09, 1.05, 0.1));
    [-11.6, -8.9, -6.1, -3.4].forEach((bx) => {
      const bar = new THREE.Mesh(railTopGeo, this.barricadeMat);
      bar.position.set(bx, 1.04, 0);
      const midRail = new THREE.Mesh(railTopGeo, this.barricadeStripeMat);
      midRail.position.set(0, -0.35, 0);
      const lowRail = new THREE.Mesh(railTopGeo, this.barricadeMat);
      lowRail.position.set(0, -0.78, 0);
      bar.add(midRail, lowRail);
      [-1.12, -0.4, 0.4, 1.12].forEach((ox) => {
        const vp = new THREE.Mesh(postGeo, this.barricadeMat);
        vp.position.set(ox, -0.5, 0);
        bar.add(vp);
      });
      bar.userData.origX = bx;
      g.add(bar);
      barricades.push(bar);
    });

    // 7 diverse Dhaka protesters waving satirical placards ("দফা এক, দাবি এক, চা দুই!", "হর্ন দিলে দাবি দ্বিগুণ", "ক্যামেরা এদিকে!")
    const shirtCols = [0xd8432b, 0x2665b8, 0xf2ebd9, 0x1c7a48, 0xd49b1a, 0x15110e, 0xe879a8];
    const styles: ('protester' | 'tupi' | 'burqa')[] = ['protester', 'tupi', 'protester', 'burqa', 'protester', 'protester', 'burqa'];
    [-12.0, -10.4, -8.8, -7.2, -5.6, -4.1, -2.7].forEach((px, idx) => {
      const p = buildHuman(shirtCols[idx % shirtCols.length], 0x1e293b, false, styles[idx % styles.length], idx);
      p.group.position.set(px, 0, -1.45 - (idx % 2) * 0.55);
      p.group.rotation.y = 0; // facing +Z toward approaching player!
      g.add(p.group);
      protesters.push(p);
    });

    return {
      z: worldZ,
      origLocalZ: localZ,
      group: g,
      barricades,
      protesters,
      smashed: false,
      jumped: false,
      hornTriggered: false,
    };
  }

  private buildHandcartRamp(): THREE.Group {
    const g = new THREE.Group();
    const plank = new THREE.Mesh(
      markShared(new THREE.BoxGeometry(2.6, 0.22, 4.2)),
      markShared(new THREE.MeshLambertMaterial({ color: 0xb87638 }))
    );
    plank.position.set(0, 0.58, 0);
    plank.rotation.x = 0.28;
    plank.castShadow = true;
    g.add(plank);
    const arrow = new THREE.Mesh(
      markShared(new THREE.PlaneGeometry(1.4, 2.8)),
      markShared(new THREE.MeshBasicMaterial({ color: 0xffcb1f }))
    );
    arrow.rotation.x = -Math.PI / 2 + 0.28;
    arrow.position.set(0, 0.72, 0);
    g.add(arrow);
    return g;
  }

  private buildShaplaMonument(): THREE.Group {
    const g = new THREE.Group();
    const white = markShared(new THREE.MeshLambertMaterial({ color: 0xf7f4eb }));
    const pool = new THREE.Mesh(
      markShared(new THREE.CylinderGeometry(2.6, 2.8, 0.5, 14)),
      markShared(new THREE.MeshLambertMaterial({ color: 0x2482b8 }))
    );
    pool.position.y = 0.25;
    g.add(pool);
    const petalGeo = markShared(new THREE.ConeGeometry(0.65, 2.4, 5));
    for (let i = 0; i < 8; i++) {
      const petal = new THREE.Mesh(petalGeo, white);
      const a = (i / 8) * Math.PI * 2;
      petal.position.set(Math.cos(a) * 1.1, 1.4, Math.sin(a) * 1.1);
      petal.rotation.z = -Math.cos(a) * 0.55;
      petal.rotation.x = Math.sin(a) * 0.55;
      g.add(petal);
    }
    const core = new THREE.Mesh(markShared(new THREE.ConeGeometry(0.75, 2.9, 8)), white);
    core.position.y = 1.9;
    g.add(core);
    return g;
  }

  private buildStadiumFloodlight(): THREE.Group {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(
      markShared(new THREE.CylinderGeometry(0.45, 0.85, 26, 7)),
      markShared(new THREE.MeshLambertMaterial({ color: 0x8b9099 }))
    );
    pole.position.y = 13;
    g.add(pole);
    const bank = new THREE.Mesh(
      markShared(new THREE.BoxGeometry(5.5, 3.2, 0.6)),
      markShared(new THREE.MeshBasicMaterial({ color: 0xfff8dc }))
    );
    bank.position.set(0, 26, 0);
    bank.rotation.y = -Math.PI / 4;
    g.add(bank);
    return g;
  }

  private buildMetroTrain(): THREE.Group {
    const g = new THREE.Group();
    const silver = markShared(new THREE.MeshStandardMaterial({ color: 0xdce2e8, metalness: 0.45, roughness: 0.35 }));
    const green = markShared(new THREE.MeshLambertMaterial({ color: 0x17874b }));
    const red = markShared(new THREE.MeshLambertMaterial({ color: 0xd81e2c }));
    const win = markShared(new THREE.MeshLambertMaterial({ color: 0x16222c }));
    const bodyGeo = markShared(new THREE.BoxGeometry(2.8, 2.8, 15.5));
    const gGeo = markShared(new THREE.BoxGeometry(2.86, 0.35, 15.5));
    const rGeo = markShared(new THREE.BoxGeometry(2.86, 0.22, 15.5));
    const wGeo = markShared(new THREE.BoxGeometry(2.88, 0.9, 13.5));

    for (let c = 0; c < 4; c++) {
      const car = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, silver);
      body.position.y = 1.4;
      const stripeG = new THREE.Mesh(gGeo, green);
      stripeG.position.y = 0.7;
      const stripeR = new THREE.Mesh(rGeo, red);
      stripeR.position.y = 1.02;
      const w = new THREE.Mesh(wGeo, win);
      w.position.y = 1.85;
      car.add(body, stripeG, stripeR, w);
      car.position.z = c * 16.4;
      g.add(car);
    }
    return g;
  }

  private buildMallArena(lengthMeters: number) {
    const group = new THREE.Group();
    const stalls: SmashableStall[] = [];
    const hazards: HazardObj[] = [];

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, lengthMeters + 120),
      new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.28, metalness: 0.12 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -lengthMeters / 2);
    floor.receiveShadow = true;
    group.add(floor);

    const carpet = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, lengthMeters + 80),
      new THREE.MeshLambertMaterial({ color: 0x9e1c2b })
    );
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.set(0, 0.02, -lengthMeters / 2);
    group.add(carpet);

    const wallMat = new THREE.MeshLambertMaterial({ color: 0xf4eee4 });
    const trimMat = new THREE.MeshLambertMaterial({ color: 0xffcb1f });
    [-12.5, 12.5].forEach((wx) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.2, 12, lengthMeters + 120), wallMat);
      wall.position.set(wx, 6, -lengthMeters / 2);
      group.add(wall);
    });

    const beamGeo = new THREE.BoxGeometry(25, 0.8, 1.2);
    for (let z = -30; z > -lengthMeters + 25; z -= 26) {
      const beam = new THREE.Mesh(beamGeo, trimMat);
      beam.position.set(0, 10.5, z);
      group.add(beam);

      const sx = ((Math.abs(z) / 26) % 3 - 1) * 5.2;
      const st = buildStall(Math.abs(z));
      st.position.set(sx, 0, z);
      group.add(st);
      stalls.push({ x: sx, z, origLocalZ: z, mesh: st, smashed: false, vx: 0, vy: 0, vz: 0, rotVel: 0 });
    }

    const shutter = new THREE.Mesh(
      new THREE.BoxGeometry(24, 9.5, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x7b838e, metalness: 0.5, roughness: 0.45 })
    );
    shutter.position.set(0, 9.5, -lengthMeters);
    group.add(shutter);
    this.raceShutter = shutter;

    this.addFinishGantry(-lengthMeters, 24);
    this.chunks.push({
      index: 0,
      zStart: 60,
      group,
      bays: [],
      hazards,
      stalls,
      blockades: [],
      wasaZones: [],
      checkpoints: [],
      weddingGates: [],
      trafficSignals: [],
      silentZoneZs: [],
      stinkMeshes: [],
      pillarWorldZs: [],
      streetLamps: [],
      lampBulbMat: null,
    });
    this.root.add(group);
  }

  private buildAirportArena(lengthMeters: number) {
    const group = new THREE.Group();
    const hazards: HazardObj[] = [];

    const runway = new THREE.Mesh(
      new THREE.PlaneGeometry(36, lengthMeters + 240),
      new THREE.MeshStandardMaterial({ color: 0x2d3036, roughness: 0.85 })
    );
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(0, 0, -lengthMeters / 2);
    runway.receiveShadow = true;
    group.add(runway);

    const grassMat = new THREE.MeshLambertMaterial({ color: 0x2d6b38 });
    [-38, 38].forEach((gx) => {
      const grass = new THREE.Mesh(new THREE.PlaneGeometry(40, lengthMeters + 240), grassMat);
      grass.rotation.x = -Math.PI / 2;
      grass.position.set(gx, -0.02, -lengthMeters / 2);
      group.add(grass);
    });

    const dashMat = new THREE.MeshBasicMaterial({ color: 0xf4f4f0 });
    const boostMat = new THREE.MeshBasicMaterial({ color: 0xffea00 });
    const dashGeo = new THREE.PlaneGeometry(0.9, 10);
    const edgeGeo = new THREE.SphereGeometry(0.35, 6, 5);
    const padGeo = new THREE.PlaneGeometry(3.4, 7.5);

    for (let z = 10; z > -lengthMeters - 40; z -= 22) {
      const d = new THREE.Mesh(dashGeo, dashMat);
      d.rotation.x = -Math.PI / 2;
      d.position.set(0, 0.02, z);
      group.add(d);

      [-16.5, 16.5].forEach((lx) => {
        const bulb = new THREE.Mesh(edgeGeo, boostMat);
        bulb.position.set(lx, 0.4, z);
        group.add(bulb);
      });

      if (z < -40 && z > -lengthMeters + 40 && Math.abs(z) % 88 < 22) {
        const bx = -4 - ((Math.abs(z) % 3) * 3.5);
        const pad = new THREE.Mesh(padGeo, boostMat);
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(bx, 0.04, z);
        group.add(pad);
        hazards.push({
          type: 'boostpad',
          x: bx,
          z,
          rx: 2.0,
          rz: 4.0,
          mesh: pad,
          triggeredAt: -10,
        });
      }
    }

    this.racePlane = buildPlane();
    this.racePlane.position.set(7.5, 0, -24);
    this.root.add(this.racePlane);

    this.addFinishGantry(-lengthMeters, 34);
    this.chunks.push({
      index: 0,
      zStart: 60,
      group,
      bays: [],
      hazards,
      stalls: [],
      blockades: [],
      wasaZones: [],
      checkpoints: [],
      weddingGates: [],
      trafficSignals: [],
      silentZoneZs: [],
      stinkMeshes: [],
      pillarWorldZs: [],
      streetLamps: [],
      lampBulbMat: null,
    });
    this.root.add(group);
  }

  private addFinishGantry(zPos: number, width: number) {
    const g = new THREE.Group();
    const poleMat = new THREE.MeshLambertMaterial({ color: 0xffcb1f });
    [-width / 2, width / 2].forEach((x) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 8, 8), poleMat);
      p.position.set(x, 4, 0);
      g.add(p);
    });
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(width + 1, 1.6, 0.5),
      new THREE.MeshBasicMaterial({ color: 0xe0242b })
    );
    banner.position.set(0, 7.4, 0);
    g.add(banner);
    const sqGeo = new THREE.PlaneGeometry(2, 2.5);
    const wMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const bMat = new THREE.MeshBasicMaterial({ color: 0x15110e });
    for (let x = -width / 2; x < width / 2; x += 2) {
      const sq = new THREE.Mesh(sqGeo, Math.floor(x / 2) % 2 === 0 ? wMat : bMat);
      sq.rotation.x = -Math.PI / 2;
      sq.position.set(x + 1, 0.05, 0);
      g.add(sq);
    }
    g.position.set(0, 0, zPos);
    this.root.add(g);
  }

  /** Recycles chunks seamlessly ahead of playerZ and updates shader uniforms */
  updateInfiniteScroll(playerZ: number, dt: number, time: number, blackedOut: boolean, isNight: boolean, isRain: boolean) {
    this.uTime.value = time;
    this.uRain.value = isRain ? 1.0 : 0.0;
    const targetWet = isRain ? 1.0 : isNight ? 0.25 : 0.05;
    this.uWetness.value += (targetWet - this.uWetness.value) * Math.min(1, dt * 3);

    if (this.mode === 'dhaka') {
      let minZStart = Infinity;
      for (const c of this.chunks) {
        if (c.zStart < minZStart) minZStart = c.zStart;
      }
      for (const c of this.chunks) {
        if (c.zStart - CHUNK_LEN > playerZ + CHUNK_LEN * 1.4) {
          const newZStart = minZStart - CHUNK_LEN;
          const deltaZ = newZStart - c.zStart;
          c.zStart = newZStart;
          c.group.position.z += deltaZ;
          for (const b of c.bays) b.z += deltaZ;
          for (const h of c.hazards) h.z += deltaZ;
          for (let i = 0; i < c.pillarWorldZs.length; i++) c.pillarWorldZs[i] += deltaZ;
          for (let i = 0; i < c.silentZoneZs.length; i++) c.silentZoneZs[i] += deltaZ;
          for (const blk of c.blockades) {
            blk.z += deltaZ;
            blk.smashed = false;
            blk.jumped = false;
            blk.hornTriggered = false;
            for (const bar of blk.barricades) {
              bar.position.set(bar.userData.origX as number, 1.04, 0);
              bar.rotation.set(0, 0, 0);
            }
          }
          for (const st of c.stalls) {
            st.z += deltaZ;
            st.smashed = false;
            st.mesh.position.set(st.x, 0, st.origLocalZ);
            st.mesh.rotation.set(0, 0, 0);
            st.vx = st.vy = st.vz = st.rotVel = 0;
          }
          for (const wz of c.wasaZones) {
            wz.z += deltaZ;
            wz.jumped = false;
            for (const cone of wz.cones) {
              cone.z += deltaZ;
              cone.x = cone.origLocalX;
              cone.smashed = false;
              cone.mesh.position.set(cone.origLocalX, 0, cone.origLocalZ);
              cone.mesh.rotation.set(0, 0, 0);
              cone.vx = cone.vy = cone.vz = cone.rotVel = 0;
            }
          }
          for (const cp of c.checkpoints) {
            cp.z += deltaZ;
            cp.triggered = false;
          }
          for (const wg of c.weddingGates) {
            wg.z += deltaZ;
            wg.triggered = false;
          }
          minZStart = newZStart;
        }
      }
    }

    // Shared streetlamp bulb, wedding fairy-lights & soft radial halo opacity update (works even on Potato!)
    this.lampBulbMat.color.setHex(blackedOut ? 0x262420 : isNight ? 0xffe49c : 0xd0cbb8);
    this.lampHaloMat.opacity = blackedOut ? 0 : isNight ? 0.85 : 0.28;
    const fairyPulse = Math.sin(time * 5.2) > 0;
    this.wedFairyMat.color.setHex(blackedOut ? 0x3a2e14 : fairyPulse ? 0xfff0a0 : 0xffbe3b);

    const damp = Math.exp(-3.2 * dt);
    for (const c of this.chunks) {
      for (const b of c.bays) {
        if (b.sparkMesh) {
          b.sparkMesh.rotation.y = time * 6;
          b.sparkMesh.scale.setScalar(0.8 + 0.35 * Math.sin(time * 18));
        }
      }
      for (const pl of c.streetLamps) {
        pl.intensity = this.quality.usePointLights && isNight && !blackedOut ? 14 : 0;
      }

      // Animate green wavy garbage stink ribbons & protesting placard crowd!
      for (const sm of c.stinkMeshes) {
        const ph = (sm.userData.phase as number) || 0;
        const baseY = (sm.userData.baseY as number) || 1.45;
        sm.position.y = baseY + Math.sin(time * 2.6 + ph) * 0.22;
        sm.rotation.z = Math.sin(time * 3.4 + ph) * 0.16;
      }
      for (const blk of c.blockades) {
        for (let pi = 0; pi < blk.protesters.length; pi++) {
          const pr = blk.protesters[pi];
          const waveSpeed = blk.hornTriggered ? 11 : 5.5;
          pr.rightArm.rotation.x = -2.9 + Math.sin(time * waveSpeed + pi * 1.4) * 0.25;
          pr.leftArm.rotation.x = -1.9 + Math.cos(time * waveSpeed + pi) * 0.3;
          pr.group.position.y = Math.abs(Math.sin(time * (blk.hornTriggered ? 7 : 3.2) + pi)) * 0.14;
        }
      }

      for (const st of c.stalls) {
        if (st.smashed && (Math.abs(st.vx) > 0.05 || Math.abs(st.vy) > 0.05 || st.mesh.position.y > 0.22)) {
          st.vy -= 22 * dt;
          st.mesh.position.x += st.vx * dt;
          st.mesh.position.y = Math.max(0.2, st.mesh.position.y + st.vy * dt);
          st.mesh.position.z += st.vz * dt;
          st.mesh.rotation.x += st.rotVel * dt;
          st.mesh.rotation.z += st.rotVel * 0.7 * dt;
          st.vx *= damp;
          st.vz *= damp;
          if (st.mesh.position.y <= 0.22) {
            st.vy = 0;
            st.rotVel *= damp;
          }
        }
      }

      // Cycle intersection traffic signals realistically (hilariously ignored by Dhaka traffic!)
      const sigPhase = (time + c.index * 3.7) % 12;
      const isRed = sigPhase < 5.5;
      const isYellow = sigPhase >= 5.5 && sigPhase < 7.0;
      const isGreen = sigPhase >= 7.0;
      for (const sig of c.trafficSignals) {
        (sig.redBulb.material as THREE.MeshBasicMaterial).color.setHex(
          blackedOut ? 0x260808 : isRed ? 0xff2424 : 0x3b0b0b
        );
        (sig.yellowBulb.material as THREE.MeshBasicMaterial).color.setHex(
          blackedOut ? 0x241c06 : isYellow ? 0xffcc1a : 0x3b2c08
        );
        (sig.greenBulb.material as THREE.MeshBasicMaterial).color.setHex(
          blackedOut ? 0x06200c : isGreen ? 0x22f060 : 0x0a3818
        );
      }

      // Animate WASA hazard beacon & smashed flying traffic cones
      for (const wz of c.wasaZones) {
        const blink = Math.sin(time * 9.0 + c.index * 1.7) > 0;
        (wz.beaconMesh.material as THREE.MeshBasicMaterial).color.setHex(
          blackedOut ? 0x3b2406 : blink ? 0xffb800 : 0x5c2400
        );
        wz.beaconMesh.scale.setScalar(blink && !blackedOut ? 1.18 : 0.88);

        for (const cone of wz.cones) {
          if (cone.smashed && (Math.abs(cone.vx) > 0.05 || Math.abs(cone.vy) > 0.05 || cone.mesh.position.y > 0.05)) {
            cone.vy -= 22 * dt;
            cone.mesh.position.x += cone.vx * dt;
            cone.mesh.position.y = Math.max(0.03, cone.mesh.position.y + cone.vy * dt);
            cone.mesh.position.z += cone.vz * dt;
            cone.mesh.rotation.x += cone.rotVel * dt;
            cone.mesh.rotation.z += cone.rotVel * 0.8 * dt;
            cone.vx *= damp;
            cone.vz *= damp;
            if (cone.mesh.position.y <= 0.05) {
              cone.vy = 0;
              cone.rotVel *= damp;
            }
          }
        }
      }

      // Animate BRTA Mobile Court officers waving stop-arms!
      for (const cp of c.checkpoints) {
        for (let oi = 0; oi < cp.officers.length; oi++) {
          const off = cp.officers[oi];
          const phase = time * 6.2 + oi * 1.9 + c.index;
          off.rightArm.rotation.x = -2.35 + Math.sin(phase) * 0.45;
          off.rightArm.rotation.z = -0.35 + Math.cos(phase * 0.7) * 0.18;
          off.leftArm.rotation.x = -0.45 + Math.sin(phase * 0.5) * 0.15;
        }
      }
    }

    if (this.metroTrain) {
      this.metroTrain.position.z += 28 * dt;
      if (this.metroTrain.position.z > playerZ + 180) {
        this.metroTrain.position.z = playerZ - 320;
      }
    }

    if (this.overheadPlane) {
      this.overheadPlane.position.z += 42 * dt;
      this.overheadPlane.position.y = 22 + Math.sin(time * 0.5) * 3;
      if (this.overheadPlane.position.z > playerZ + 180) {
        this.overheadPlane.position.z = playerZ - 340;
      }
    }
  }
}
