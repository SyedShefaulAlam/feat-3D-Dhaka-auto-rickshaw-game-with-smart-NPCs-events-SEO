import * as THREE from 'three';
import {
  createBackPortraitTexture,
  createBoardTexture,
  createBusRearTexture,
  createBusSideTexture,
  createBusSignTexture,
  createCngRearTexture,
  createHeadlightConeTexture,
  createHoodTexture,
  createPoliceBoxTexture,
  createProtestPlacardTexture,
  createTongSignTexture,
  createTruckSideTexture,
} from './textures';
import { createContactShadow } from './shaders';

// Shared geometry & texture cache to avoid redundant GPU buffer allocations
function sharedGeo<T extends THREE.BufferGeometry>(g: T): T {
  g.userData.shared = true;
  return g;
}
function sharedMat<T extends THREE.Material>(m: T): T {
  m.userData.shared = true;
  return m;
}

const SHARED = {
  wheelCylBus: sharedGeo(new THREE.CylinderGeometry(0.55, 0.55, 0.34, 10)),
  wheelCylCar: sharedGeo(new THREE.CylinderGeometry(0.35, 0.35, 0.24, 10)),
  wheelCylCng: sharedGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 8)),
  wheelCylBike: sharedGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 8)),
  wheelCylRick: sharedGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.1, 8)),
  busHull: sharedGeo(new THREE.BoxGeometry(2.6, 2.7, 8.6)),
  busRoof: sharedGeo(new THREE.BoxGeometry(2.64, 0.25, 8.65)),
  busWin: sharedGeo(new THREE.BoxGeometry(2.66, 0.95, 7.6)),
  busSignPlane: sharedGeo(new THREE.PlaneGeometry(2.3, 0.55)),
  busRing: sharedGeo(new THREE.RingGeometry(2.4, 3.25, 24)),
  carBase: sharedGeo(new THREE.BoxGeometry(1.85, 0.72, 4.1)),
  carCabin: sharedGeo(new THREE.BoxGeometry(1.58, 0.64, 2.1)),
  carGlass: sharedGeo(new THREE.BoxGeometry(1.62, 0.48, 1.85)),
  carTail: sharedGeo(new THREE.BoxGeometry(0.36, 0.16, 0.06)),
  vipStrobe: sharedGeo(new THREE.BoxGeometry(0.38, 0.14, 0.18)),
  cngLower: sharedGeo(new THREE.BoxGeometry(1.36, 0.78, 2.55)),
  cngCanopy: sharedGeo(new THREE.BoxGeometry(1.32, 0.76, 1.95)),
  cngStripe: sharedGeo(new THREE.BoxGeometry(1.38, 0.14, 2.58)),
  bikeBody: sharedGeo(new THREE.BoxGeometry(0.36, 0.52, 1.5)),
  bikeTorso: sharedGeo(new THREE.BoxGeometry(0.38, 0.52, 0.26)),
  bikeHelmet: sharedGeo(new THREE.SphereGeometry(0.18, 8, 6)),
  npcRickBase: sharedGeo(new THREE.BoxGeometry(1.18, 0.42, 1.9)),
  npcRickHood: sharedGeo(new THREE.BoxGeometry(1.22, 0.86, 1.05)),
  humanTorso: sharedGeo(new THREE.BoxGeometry(0.42, 0.58, 0.24)),
  humanHead: sharedGeo(new THREE.SphereGeometry(0.17, 8, 6)),
  humanHair: sharedGeo(new THREE.SphereGeometry(0.178, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55)),
  humanCap: sharedGeo(new THREE.CylinderGeometry(0.19, 0.18, 0.1, 8)),
  humanArm: sharedGeo(new THREE.BoxGeometry(0.13, 0.48, 0.13)),
  humanLeg: sharedGeo(new THREE.BoxGeometry(0.16, 0.68, 0.16)),
  stallTable: sharedGeo(new THREE.BoxGeometry(1.7, 0.85, 1.15)),
  stallPole: sharedGeo(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 6)),
  stallUmb: sharedGeo(new THREE.ConeGeometry(1.28, 0.52, 8)),
  stallFruit: sharedGeo(new THREE.SphereGeometry(0.12, 6, 5)),

  // Shared common materials
  wheelDark: sharedMat(new THREE.MeshLambertMaterial({ color: 0x18181a })),
  hubcapSilver: sharedMat(new THREE.MeshLambertMaterial({ color: 0xcbd2da })),
  headlightWhite: sharedMat(new THREE.MeshBasicMaterial({ color: 0xfff8d6 })),
  bumperDark: sharedMat(new THREE.MeshLambertMaterial({ color: 0x26282e })),
  chromeMat: sharedMat(new THREE.MeshLambertMaterial({ color: 0xd9e0e8 })),
  glassDark: sharedMat(new THREE.MeshStandardMaterial({ color: 0x1b2b3b, roughness: 0.18, metalness: 0.55 })),
  tailRed: sharedMat(new THREE.MeshBasicMaterial({ color: 0xff2b2b })),
  vipRed: sharedMat(new THREE.MeshBasicMaterial({ color: 0xff1e27 })),
  vipBlue: sharedMat(new THREE.MeshBasicMaterial({ color: 0x2e7bff })),
  skin: sharedMat(new THREE.MeshLambertMaterial({ color: 0xc28154 })),
  hair: sharedMat(new THREE.MeshLambertMaterial({ color: 0x161210 })),
  gamchaRed: sharedMat(new THREE.MeshLambertMaterial({ color: 0xd9425c })),
  copCap: sharedMat(new THREE.MeshLambertMaterial({ color: 0x1a345c })),
  copShirt: sharedMat(new THREE.MeshLambertMaterial({ color: 0x9ef01a, emissive: 0x264204 })),
  copPants: sharedMat(new THREE.MeshLambertMaterial({ color: 0xa38b61 })),
  wood: sharedMat(new THREE.MeshLambertMaterial({ color: 0x734424 })),
  cngGreen: sharedMat(new THREE.MeshLambertMaterial({ color: 0x168049 })),
  cngRoof: sharedMat(new THREE.MeshLambertMaterial({ color: 0x12663a })),
  cngYellow: sharedMat(new THREE.MeshLambertMaterial({ color: 0xffcb1f })),
  rickBlue: sharedMat(new THREE.MeshLambertMaterial({ color: 0x1452c8 })),
  bikeRider: sharedMat(new THREE.MeshLambertMaterial({ color: 0x2d4a6e })),
  bikeHelm: sharedMat(new THREE.MeshLambertMaterial({ color: 0x23252a })),
  hubBus: sharedGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.36, 8)),
  hubCar: sharedGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 8)),
  headLampGeo: sharedGeo(new THREE.BoxGeometry(0.32, 0.18, 0.08)),
  eyeDot: sharedGeo(new THREE.BoxGeometry(0.05, 0.04, 0.04)),

  // Smart vehicle lights
  turnSignalGeo: sharedGeo(new THREE.BoxGeometry(0.18, 0.15, 0.08)),
  turnSignalSmallGeo: sharedGeo(new THREE.BoxGeometry(0.14, 0.12, 0.07)),
  cngBrakeGeo: sharedGeo(new THREE.BoxGeometry(0.2, 0.12, 0.06)),

  // Ambulance & Wedding Car
  ambulanceHull: sharedGeo(new THREE.BoxGeometry(1.98, 1.66, 4.65)),
  ambulanceWin: sharedGeo(new THREE.BoxGeometry(2.01, 0.58, 1.65)),
  ambulanceWindshield: sharedGeo(new THREE.BoxGeometry(1.78, 0.62, 0.08)),
  ambulanceStripe: sharedGeo(new THREE.BoxGeometry(2.02, 0.18, 4.68)),
  ambulanceLightBar: sharedGeo(new THREE.BoxGeometry(0.95, 0.08, 0.26)),
  crossVert: sharedGeo(new THREE.BoxGeometry(0.06, 0.56, 0.18)),
  crossHoriz: sharedGeo(new THREE.BoxGeometry(0.06, 0.18, 0.56)),
  crossFrontVert: sharedGeo(new THREE.BoxGeometry(0.16, 0.44, 0.06)),
  crossFrontHoriz: sharedGeo(new THREE.BoxGeometry(0.44, 0.16, 0.06)),
  marigoldGeo: sharedGeo(new THREE.OctahedronGeometry(0.095, 0)),
  ribbonGeo: sharedGeo(new THREE.BoxGeometry(0.05, 0.28, 0.04)),
  weddingGrille: sharedGeo(new THREE.BoxGeometry(1.1, 0.24, 0.08)),

  // Humans upgrades (phone, umbrella, baraat)
  phoneGeo: sharedGeo(new THREE.BoxGeometry(0.08, 0.15, 0.025)),
  phoneScreenMat: sharedMat(new THREE.MeshBasicMaterial({ color: 0x9cf0ff })),
  umbrellaPoleGeo: sharedGeo(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 5)),
  umbrellaTopGeo: sharedGeo(new THREE.ConeGeometry(0.68, 0.24, 8)),
  baraatPagriGeo: sharedGeo(new THREE.CylinderGeometry(0.21, 0.19, 0.16, 8)),
  baraatKalgiGeo: sharedGeo(new THREE.ConeGeometry(0.055, 0.16, 5)),
  baraatStoleGeo: sharedGeo(new THREE.BoxGeometry(0.12, 0.54, 0.27)),

  // Animals (Cow & Goat)
  cowBodyGeo: sharedGeo(new THREE.BoxGeometry(0.76, 0.7, 1.54)),
  cowHumpGeo: sharedGeo(new THREE.BoxGeometry(0.44, 0.24, 0.42)),
  cowPatchGeo: sharedGeo(new THREE.BoxGeometry(0.79, 0.36, 0.56)),
  cowHeadGeo: sharedGeo(new THREE.BoxGeometry(0.36, 0.34, 0.46)),
  cowSnoutGeo: sharedGeo(new THREE.BoxGeometry(0.28, 0.22, 0.22)),
  cowEarGeo: sharedGeo(new THREE.BoxGeometry(0.22, 0.08, 0.1)),
  cowHornGeo: sharedGeo(new THREE.ConeGeometry(0.045, 0.26, 5)),
  cowCollarGeo: sharedGeo(new THREE.BoxGeometry(0.4, 0.08, 0.08)),
  cowLegGeo: sharedGeo(new THREE.BoxGeometry(0.16, 0.72, 0.16).translate(0, -0.36, 0)),
  cowHoofGeo: sharedGeo(new THREE.BoxGeometry(0.17, 0.1, 0.18).translate(0, -0.68, 0)),
  cowTailGeo: sharedGeo(new THREE.CylinderGeometry(0.028, 0.022, 0.62, 5).translate(0, -0.31, 0)),
  cowTailTuftGeo: sharedGeo(new THREE.SphereGeometry(0.06, 5, 4).translate(0, -0.62, 0)),

  goatBodyGeo: sharedGeo(new THREE.BoxGeometry(0.42, 0.4, 0.86)),
  goatHeadGeo: sharedGeo(new THREE.BoxGeometry(0.22, 0.22, 0.32)),
  goatEarGeo: sharedGeo(new THREE.BoxGeometry(0.16, 0.06, 0.07)),
  goatHornGeo: sharedGeo(new THREE.ConeGeometry(0.026, 0.18, 5)),
  goatBeardGeo: sharedGeo(new THREE.ConeGeometry(0.045, 0.13, 4)),
  goatLegGeo: sharedGeo(new THREE.BoxGeometry(0.095, 0.46, 0.095).translate(0, -0.23, 0)),
  goatTailGeo: sharedGeo(new THREE.BoxGeometry(0.07, 0.07, 0.18).translate(0, 0.03, -0.09)),

  // Tong Tea Stall
  tongCounterGeo: sharedGeo(new THREE.BoxGeometry(2.35, 0.94, 1.2)),
  tongCounterTopGeo: sharedGeo(new THREE.BoxGeometry(2.44, 0.08, 1.32)),
  tongPostGeo: sharedGeo(new THREE.CylinderGeometry(0.045, 0.045, 2.35, 6)),
  tongRoofGeo: sharedGeo(new THREE.BoxGeometry(2.75, 0.08, 1.85)),
  tongRoofRibGeo: sharedGeo(new THREE.BoxGeometry(2.76, 0.04, 0.12)),
  tongSignGeo: sharedGeo(new THREE.PlaneGeometry(2.35, 0.56)),
  tongKettleGeo: sharedGeo(new THREE.CylinderGeometry(0.13, 0.16, 0.26, 8)),
  tongCupGeo: sharedGeo(new THREE.CylinderGeometry(0.045, 0.035, 0.08, 6)),
  tongBananaGeo: sharedGeo(new THREE.CylinderGeometry(0.028, 0.022, 0.18, 5)),
  tongBulbGeo: sharedGeo(new THREE.SphereGeometry(0.09, 6, 5)),
  tongBenchTopGeo: sharedGeo(new THREE.BoxGeometry(2.05, 0.09, 0.4)),
  tongBenchLegGeo: sharedGeo(new THREE.BoxGeometry(0.09, 0.42, 0.34)),
  tongBulbMat: sharedMat(new THREE.MeshBasicMaterial({ color: 0xffe484 })),

  // DMP Traffic Police Box
  policePlinthGeo: sharedGeo(new THREE.CylinderGeometry(1.56, 1.64, 0.28, 8)),
  policeBodyGeo: sharedGeo(new THREE.CylinderGeometry(1.38, 1.38, 2.25, 8)),
  policeWinBandGeo: sharedGeo(new THREE.CylinderGeometry(1.41, 1.41, 0.72, 8)),
  policeTrimRingGeo: sharedGeo(new THREE.CylinderGeometry(1.44, 1.44, 0.16, 8)),
  policeEavesGeo: sharedGeo(new THREE.CylinderGeometry(1.82, 1.88, 0.14, 8)),
  policeRoofGeo: sharedGeo(new THREE.ConeGeometry(1.9, 0.78, 8)),
  policeBeaconGeo: sharedGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 8)),
  policeMullionGeo: sharedGeo(new THREE.BoxGeometry(0.07, 0.74, 0.07)),

  // Traffic Signal Pole
  sigBaseGeo: sharedGeo(new THREE.BoxGeometry(0.68, 0.45, 0.68)),
  sigPoleGeo: sharedGeo(new THREE.CylinderGeometry(0.12, 0.16, 6.2, 8)),
  sigBandGeo: sharedGeo(new THREE.CylinderGeometry(0.155, 0.165, 0.32, 8)),
  sigArmGeo: sharedGeo(new THREE.CylinderGeometry(0.085, 0.11, 4.2, 8)),
  sigBraceGeo: sharedGeo(new THREE.BoxGeometry(1.25, 0.09, 0.09)),
  sigHousingGeo: sharedGeo(new THREE.BoxGeometry(0.56, 1.46, 0.38)),
  sigBorderGeo: sharedGeo(new THREE.BoxGeometry(0.62, 1.52, 0.32)),
  sigBulbGeo: sharedGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.44, 10)),
  sigVisorGeo: sharedGeo(new THREE.BoxGeometry(0.36, 0.05, 0.56)),

  // WASA Cone
  wasaConeGeo: sharedGeo(new THREE.ConeGeometry(0.25, 0.74, 8).translate(0, 0.37, 0)),
  wasaBaseGeo: sharedGeo(new THREE.BoxGeometry(0.54, 0.06, 0.54)),
  wasaStripeGeo: sharedGeo(new THREE.CylinderGeometry(0.125, 0.18, 0.17, 8)),
  wasaOrangeMat: sharedMat(new THREE.MeshLambertMaterial({ color: 0xff5a12 })),
  wasaReflectMat: sharedMat(new THREE.MeshBasicMaterial({ color: 0xf8fafc })),

  // Dhaka Balcony
  balcSlabUnitGeo: sharedGeo(new THREE.BoxGeometry(1, 0.16, 1.05)),
  balcRailBarUnitGeo: sharedGeo(new THREE.BoxGeometry(1, 0.05, 0.05)),
  balcSideRailGeo: sharedGeo(new THREE.BoxGeometry(0.05, 0.05, 1.02)),
  balcPostGeo: sharedGeo(new THREE.BoxGeometry(0.04, 0.94, 0.04)),
  balcClothGeo: sharedGeo(new THREE.PlaneGeometry(0.66, 0.92)),
  balcClothTopGeo: sharedGeo(new THREE.BoxGeometry(0.66, 0.07, 0.11)),

  // Utility Pole Cable Coil
  cableRingBigGeo: sharedGeo(new THREE.TorusGeometry(0.36, 0.048, 6, 12)),
  cableRingMidGeo: sharedGeo(new THREE.TorusGeometry(0.29, 0.038, 6, 10)),
  cableRingSmallGeo: sharedGeo(new THREE.TorusGeometry(0.22, 0.032, 5, 9)),
  cableBoxGeo: sharedGeo(new THREE.BoxGeometry(0.16, 0.24, 0.12)),

  // bKash / Flexiload Booth
  bkashTableGeo: sharedGeo(new THREE.BoxGeometry(1.05, 0.76, 0.72)),
  bkashTopGeo: sharedGeo(new THREE.BoxGeometry(1.12, 0.06, 0.78)),
  bkashUmbGeo: sharedGeo(new THREE.ConeGeometry(1.16, 0.44, 8)),
  bkashStandeeGeo: sharedGeo(new THREE.BoxGeometry(0.56, 1.32, 0.06)),
  bkashStandeeBandGeo: sharedGeo(new THREE.BoxGeometry(0.58, 0.28, 0.075)),
  bkashStandeeFootGeo: sharedGeo(new THREE.BoxGeometry(0.62, 0.06, 0.34)),
  bkashStoolGeo: sharedGeo(new THREE.CylinderGeometry(0.2, 0.22, 0.44, 6)),
  bkashMagentaMat: sharedMat(new THREE.MeshLambertMaterial({ color: 0xe2136e })),
  bkashWhiteMat: sharedMat(new THREE.MeshLambertMaterial({ color: 0xf8f4f6 })),
};

const matCache = new Map<string, THREE.Material>();
function getCachedLambert(colorHex: number): THREE.MeshLambertMaterial {
  const k = `L:${colorHex}`;
  let m = matCache.get(k) as THREE.MeshLambertMaterial | undefined;
  if (!m) {
    m = sharedMat(new THREE.MeshLambertMaterial({ color: colorHex }));
    matCache.set(k, m);
  }
  return m;
}
function getCachedCarStd(colorHex: number, isVip: boolean): THREE.MeshStandardMaterial {
  const k = `C:${colorHex}:${isVip ? 1 : 0}`;
  let m = matCache.get(k) as THREE.MeshStandardMaterial | undefined;
  if (!m) {
    m = sharedMat(
      new THREE.MeshStandardMaterial({
        color: isVip ? 0x15171c : colorHex,
        roughness: isVip ? 0.25 : 0.42,
        metalness: 0.35,
      })
    );
    matCache.set(k, m);
  }
  return m;
}

const busSignMatCache = new Map<number, THREE.MeshBasicMaterial>();
const busSideMatCache = new Map<number, THREE.MeshLambertMaterial>();
const busRearMatCache = new Map<number, THREE.MeshBasicMaterial>();
let truckSideMatCache: THREE.MeshLambertMaterial | null = null;
let cngRearMatCache: THREE.MeshBasicMaterial | null = null;
const placardMatCache = new Map<number, THREE.MeshBasicMaterial>();
const tongSignMatCache = new Map<number, THREE.MeshBasicMaterial>();
let policeBoxMatCache: THREE.MeshLambertMaterial | null = null;
const doubleSideLambertCache = new Map<number, THREE.MeshLambertMaterial>();

function getCachedDoubleSideLambert(colorHex: number): THREE.MeshLambertMaterial {
  let m = doubleSideLambertCache.get(colorHex);
  if (!m) {
    m = sharedMat(new THREE.MeshLambertMaterial({ color: colorHex, side: THREE.DoubleSide }));
    doubleSideLambertCache.set(colorHex, m);
  }
  return m;
}

interface VehicleLightSpec {
  brakeX: number;
  brakeY: number;
  brakeZ: number;
  brakeGeo?: THREE.BufferGeometry;
  turnX: number;
  turnY: number;
  turnRearZ: number;
  turnFrontX?: number;
  turnFrontY?: number;
  turnFrontZ?: number;
  turnGeo?: THREE.BufferGeometry;
}

/**
 * Attaches independent per-vehicle amber turn-signals (`turnSignalL`, `turnSignalR`)
 * and dim/bright red brake lights (`brakeLights`) to `group.userData` while reusing
 * shared BufferGeometries across all vehicles.
 */
function attachSmartVehicleLights(group: THREE.Group, spec: VehicleLightSpec): void {
  const brakeGeo = spec.brakeGeo ?? SHARED.carTail;
  const brakeL = new THREE.Mesh(brakeGeo, new THREE.MeshBasicMaterial({ color: 0x991111 }));
  brakeL.position.set(-spec.brakeX, spec.brakeY, spec.brakeZ);
  const brakeR = new THREE.Mesh(brakeGeo, new THREE.MeshBasicMaterial({ color: 0x991111 }));
  brakeR.position.set(spec.brakeX, spec.brakeY, spec.brakeZ);
  group.add(brakeL, brakeR);

  const turnGeo = spec.turnGeo ?? SHARED.turnSignalGeo;
  const turnMatL = new THREE.MeshBasicMaterial({ color: 0xffa800 });
  const turnMatR = new THREE.MeshBasicMaterial({ color: 0xffa800 });

  const turnSignalL = new THREE.Mesh(turnGeo, turnMatL);
  turnSignalL.position.set(-spec.turnX, spec.turnY, spec.turnRearZ);
  turnSignalL.visible = false;

  const turnSignalR = new THREE.Mesh(turnGeo, turnMatR);
  turnSignalR.position.set(spec.turnX, spec.turnY, spec.turnRearZ);
  turnSignalR.visible = false;

  if (spec.turnFrontZ !== undefined) {
    const fx = spec.turnFrontX ?? spec.turnX;
    const fy = spec.turnFrontY ?? spec.turnY;
    const dz = spec.turnFrontZ - spec.turnRearZ;

    const frontL = new THREE.Mesh(turnGeo, turnMatL);
    frontL.position.set(-fx - -spec.turnX, fy - spec.turnY, dz);
    turnSignalL.add(frontL);

    const frontR = new THREE.Mesh(turnGeo, turnMatR);
    frontR.position.set(fx - spec.turnX, fy - spec.turnY, dz);
    turnSignalR.add(frontR);
  }

  group.add(turnSignalL, turnSignalR);

  group.userData.turnSignalL = turnSignalL;
  group.userData.turnSignalR = turnSignalR;
  group.userData.brakeLights = [brakeL, brakeR];
}

export interface AutoRig {
  root: THREE.Group;
  body: THREE.Group;
  hoodPivot: THREE.Group;
  frontFork: THREE.Group;
  wheels: THREE.Object3D[];
  ledBulbs: THREE.Mesh[];
  headlight: THREE.SpotLight;
  headlightBulb: THREE.Mesh;
  headlightCone: THREE.Mesh;
  boardMesh: THREE.Mesh;
  portraitMesh: THREE.Mesh;
  hoodMeshes: THREE.Mesh[];
  batteryGroup: THREE.Group;
  driverGroup: THREE.Group;
  passengerSeatAnchor: THREE.Object3D;
  contactShadow: THREE.Mesh;
  applyCustomization: (opts: {
    board: string;
    hood: string;
    lights: string;
    sticker: string;
    parts: string;
    customName?: string;
  }) => void;
  updateLights: (time: number, lightsTheme: string, isNight: boolean, useSpotLight: boolean) => void;
}

function makeSpokedWheel(radius = 0.45, width = 0.11): THREE.Group {
  const g = new THREE.Group();
  const tireMat = sharedMat(new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.85 }));
  const rimMat = sharedMat(new THREE.MeshStandardMaterial({ color: 0xd8dce0, metalness: 0.6, roughness: 0.32 }));

  const tire = new THREE.Mesh(sharedGeo(new THREE.TorusGeometry(radius - 0.05, 0.06, 8, 18)), tireMat);
  tire.rotation.y = Math.PI / 2;
  tire.castShadow = true;
  g.add(tire);

  const rim = new THREE.Mesh(sharedGeo(new THREE.TorusGeometry(radius - 0.1, 0.025, 6, 16)), rimMat);
  rim.rotation.y = Math.PI / 2;
  g.add(rim);

  const hub = new THREE.Mesh(sharedGeo(new THREE.CylinderGeometry(0.06, 0.06, width, 8)), rimMat);
  hub.rotation.z = Math.PI / 2;
  g.add(hub);

  const spokeGeo = sharedGeo(new THREE.CylinderGeometry(0.008, 0.008, (radius - 0.1) * 2, 4));
  for (let i = 0; i < 8; i++) {
    const spoke = new THREE.Mesh(spokeGeo, rimMat);
    spoke.rotation.x = (i * Math.PI) / 8;
    g.add(spoke);
  }
  return g;
}

export function buildAutoRickshaw(): AutoRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Soft contact shadow directly under auto (grounded even on Potato mode!)
  const contactShadow = createContactShadow(2.1, 3.2);
  contactShadow.position.set(0, 0.035, 0.05);
  root.add(contactShadow);

  const blueMat = new THREE.MeshStandardMaterial({ color: 0x1149b8, roughness: 0.45, metalness: 0.25 });
  const redTrimMat = new THREE.MeshStandardMaterial({ color: 0xd11937, roughness: 0.5 });
  const yellowTrimMat = new THREE.MeshStandardMaterial({ color: 0xffcb1f, roughness: 0.45 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x222428, roughness: 0.6, metalness: 0.4 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x7c1c28, roughness: 0.8 });

  // Wheels: 2 rear (+Z), 1 front (-Z)
  const wheels: THREE.Object3D[] = [];
  const rearL = makeSpokedWheel(0.45, 0.12);
  rearL.position.set(-0.72, 0.45, 0.65);
  body.add(rearL);
  wheels.push(rearL);

  const rearR = makeSpokedWheel(0.45, 0.12);
  rearR.position.set(0.72, 0.45, 0.65);
  body.add(rearR);
  wheels.push(rearR);

  // Rear fenders
  const fenderGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.17, 12, 1, false, -0.3, Math.PI + 0.6);
  [-0.72, 0.72].forEach((x) => {
    const fender = new THREE.Mesh(fenderGeo, blueMat);
    fender.rotation.z = Math.PI / 2;
    fender.position.set(x, 0.47, 0.65);
    body.add(fender);
  });

  // Main rear passenger deck / box
  const chassisBase = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.26, 1.45), blueMat);
  chassisBase.position.set(0, 0.54, 0.5);
  chassisBase.castShadow = true;
  body.add(chassisBase);

  // Side art panels
  [-0.64, 0.64].forEach((x) => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.46, 0.92), redTrimMat);
    panel.position.set(x, 0.8, 0.66);
    body.add(panel);
    const border = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 1.38), yellowTrimMat);
    border.position.set(x, 0.46, 0.52);
    body.add(border);
  });

  // Seat & backrest
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.18, 0.58), seatMat);
  seat.position.set(0, 0.78, 0.78);
  body.add(seat);
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.68, 0.14), blueMat);
  backrest.position.set(0, 1.06, 1.15);
  backrest.castShadow = true;
  body.add(backrest);

  // Front frame
  const frontDeck = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 1.15), blueMat);
  frontDeck.position.set(0, 0.48, -0.68);
  frontDeck.castShadow = true;
  body.add(frontDeck);

  // Driver saddle
  const saddlePost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.55, 8), darkMetal);
  saddlePost.position.set(0, 0.76, -0.45);
  body.add(saddlePost);
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.36), darkMetal);
  saddle.position.set(0, 1.04, -0.45);
  body.add(saddle);

  // Front steerable fork + wheel + handlebar + headlight
  const frontFork = new THREE.Group();
  frontFork.position.set(0, 0.44, -1.16);
  body.add(frontFork);

  const frontWheel = makeSpokedWheel(0.42, 0.1);
  frontFork.add(frontWheel);
  wheels.push(frontWheel);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.96, 8), blueMat);
  stem.position.set(0, 0.48, 0.08);
  stem.rotation.x = 0.22;
  frontFork.add(stem);

  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.86, 8), darkMetal);
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, 0.92, 0.18);
  frontFork.add(handleBar);

  [-0.38, 0.38].forEach((gx) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.16, 8), yellowTrimMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, 0.92, 0.18);
    frontFork.add(grip);
  });

  const lampHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 8), darkMetal);
  lampHousing.rotation.x = Math.PI / 2;
  lampHousing.position.set(0, 0.74, -0.04);
  frontFork.add(lampHousing);

  const headlightBulb = new THREE.Mesh(
    new THREE.CircleGeometry(0.085, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff5c0 })
  );
  headlightBulb.position.set(0, 0.74, -0.125);
  headlightBulb.rotation.y = Math.PI;
  frontFork.add(headlightBulb);

  // Crisp ground headlight pool projected onto the asphalt (works smoothly even on Potato mode!)
  const headlightCone = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 11.2),
    new THREE.MeshBasicMaterial({
      map: createHeadlightConeTexture(),
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  headlightCone.rotation.x = -Math.PI / 2;
  headlightCone.position.set(0, -0.39, -5.8);
  headlightCone.visible = true;
  frontFork.add(headlightCone);

  const headlight = new THREE.SpotLight(0xfff1c4, 0, 28, Math.PI / 4.2, 0.45, 1.4);
  headlight.position.set(0, 0.82, -0.2);
  const hlTarget = new THREE.Object3D();
  hlTarget.position.set(0, 0.0, -14);
  frontFork.add(hlTarget);
  headlight.target = hlTarget;
  frontFork.add(headlight);

  // Rear lower board
  const boardMat = new THREE.MeshStandardMaterial({
    map: createBoardTexture('superhit'),
    roughness: 0.45,
  });
  const boardMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.56), boardMat);
  boardMesh.position.set(0, 0.76, 1.24);
  body.add(boardMesh);

  // Foldable Canopy Hood Pivot
  const hoodPivot = new THREE.Group();
  hoodPivot.position.set(0, 1.12, 1.14);
  body.add(hoodPivot);

  const hoodMat = new THREE.MeshStandardMaterial({
    map: createHoodTexture('red_flowers'),
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  const hoodMeshes: THREE.Mesh[] = [];

  const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.05, 1.18), hoodMat);
  hoodTop.position.set(0, 0.84, -0.52);
  hoodTop.castShadow = true;
  hoodPivot.add(hoodTop);
  hoodMeshes.push(hoodTop);

  [-0.65, 0.65].forEach((sx) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.84, 1.12), hoodMat);
    side.position.set(sx, 0.42, -0.52);
    side.castShadow = true;
    hoodPivot.add(side);
    hoodMeshes.push(side);
  });

  const hoodBack = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.82, 0.06), hoodMat);
  hoodBack.position.set(0, 0.42, 0.05);
  hoodPivot.add(hoodBack);
  hoodMeshes.push(hoodBack);

  const portraitMat = new THREE.MeshStandardMaterial({
    map: createBackPortraitTexture('none'),
    roughness: 0.42,
  });
  const portraitMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.74), portraitMat);
  portraitMesh.position.set(0, 0.43, 0.088);
  hoodPivot.add(portraitMesh);

  // Tassels
  const tasselGeo = new THREE.ConeGeometry(0.05, 0.13, 4);
  const tasselColors = [0xffcb1f, 0xff3fa4, 0x2ee6ff, 0x37c46a];
  for (let i = 0; i < 8; i++) {
    const t = new THREE.Mesh(tasselGeo, new THREE.MeshBasicMaterial({ color: tasselColors[i % tasselColors.length] }));
    t.position.set(-0.54 + i * 0.154, 0.0, 0.09);
    hoodPivot.add(t);
  }

  // Animated LED bulbs
  const ledBulbs: THREE.Mesh[] = [];
  const ledGeo = new THREE.OctahedronGeometry(0.046, 0);
  const bulbPositions: [number, number, number][] = [
    [-0.62, 0.52, 1.24],
    [-0.62, 0.72, 1.24],
    [-0.62, 0.92, 1.24],
    [0.62, 0.52, 1.24],
    [0.62, 0.72, 1.24],
    [0.62, 0.92, 1.24],
    [-0.4, 0.45, 1.24],
    [-0.14, 0.45, 1.24],
    [0.14, 0.45, 1.24],
    [0.4, 0.45, 1.24],
  ];
  bulbPositions.forEach(([x, y, z]) => {
    const m = new THREE.Mesh(ledGeo, new THREE.MeshBasicMaterial({ color: 0xff3fa4 }));
    m.position.set(x, y, z);
    body.add(m);
    ledBulbs.push(m);
  });
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(ledGeo, new THREE.MeshBasicMaterial({ color: 0x2ee6ff }));
    m.position.set(-0.55 + i * 0.22, 0.87, 0.07);
    hoodPivot.add(m);
    ledBulbs.push(m);
  }

  // Battery pack
  const batteryGroup = new THREE.Group();
  body.add(batteryGroup);

  // Driver (white genji, green lungi, red gamcha)
  const driverGroup = new THREE.Group();
  driverGroup.position.set(0, 1.06, -0.45);
  body.add(driverGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb9794c, roughness: 0.75 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.8 });
  const lungiMat = new THREE.MeshStandardMaterial({ color: 0x166e3d, roughness: 0.85 });
  const gamchaMat = new THREE.MeshStandardMaterial({ color: 0xd9383a, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x181310, roughness: 0.9 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.24), vestMat);
  torso.position.set(0, 0.26, -0.06);
  torso.rotation.x = -0.22;
  torso.castShadow = true;
  driverGroup.add(torso);

  const gamcha = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.5, 0.27), gamchaMat);
  gamcha.position.set(-0.15, 0.27, -0.05);
  gamcha.rotation.x = -0.22;
  driverGroup.add(gamcha);

  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.32), lungiMat);
  hips.position.set(0, 0.04, 0.0);
  driverGroup.add(hips);

  const legGeo = new THREE.CylinderGeometry(0.065, 0.055, 0.5, 7);
  [-0.14, 0.14].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, skinMat);
    leg.position.set(lx, -0.24, -0.14);
    leg.rotation.x = 0.45;
    driverGroup.add(leg);
  });

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), skinMat);
  head.position.set(0, 0.62, -0.14);
  head.castShadow = true;
  driverGroup.add(head);
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.168, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hair.position.set(0, 0.64, -0.13);
  driverGroup.add(hair);

  const armGeo = new THREE.CylinderGeometry(0.05, 0.045, 0.56, 7);
  [-0.22, 0.22].forEach((ax) => {
    const arm = new THREE.Mesh(armGeo, skinMat);
    arm.position.set(ax * 1.15, 0.34, -0.32);
    arm.rotation.x = 1.25;
    arm.rotation.z = ax > 0 ? 0.25 : -0.25;
    driverGroup.add(arm);
  });

  const passengerSeatAnchor = new THREE.Object3D();
  passengerSeatAnchor.position.set(0, 0.88, 0.72);
  body.add(passengerSeatAnchor);

  const battBoxGeo = sharedGeo(new THREE.BoxGeometry(0.22, 0.22, 0.24));
  const battCapGeo = sharedGeo(new THREE.BoxGeometry(0.22, 0.03, 0.24));
  const battDarkMat = sharedMat(new THREE.MeshStandardMaterial({ color: 0x1a1b1f, roughness: 0.6 }));
  const battLitMat = sharedMat(new THREE.MeshStandardMaterial({ color: 0x1e88e5, metalness: 0.4, roughness: 0.3, emissive: 0x0b3a66 }));

  const rebuildBatteries = (partsId: string) => {
    while (batteryGroup.children.length > 0) {
      batteryGroup.remove(batteryGroup.children[0]);
    }
    if (partsId === 'lithium') {
      const pack = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(0.75, 0.24, 0.38)), battLitMat);
      pack.position.set(0, 0.55, 0.02);
      batteryGroup.add(pack);
    } else {
      const count = partsId === 'batt_5' ? 5 : 4;
      for (let i = 0; i < Math.min(4, count); i++) {
        const b = new THREE.Mesh(battBoxGeo, battDarkMat);
        b.position.set(-0.36 + i * 0.24, 0.48, 0.04);
        batteryGroup.add(b);
        const cap = new THREE.Mesh(battCapGeo, yellowTrimMat);
        cap.position.set(-0.36 + i * 0.24, 0.6, 0.04);
        batteryGroup.add(cap);
      }
      if (count === 5) {
        const b5 = new THREE.Mesh(battBoxGeo, battDarkMat);
        b5.position.set(0.22, 0.56, -0.52);
        batteryGroup.add(b5);
        const rope = new THREE.Mesh(battCapGeo, yellowTrimMat);
        rope.position.set(0.22, 0.6, -0.52);
        batteryGroup.add(rope);
      }
    }
  };
  rebuildBatteries('batt_4');

  // Properly track & dispose previous customization textures to eliminate VRAM leaks!
  let currentBoardKey = 'superhit:';
  let currentStickerKey = 'none';
  let currentHoodKey = 'red_flowers';
  let currentPartsKey = 'batt_4';

  const applyCustomization: AutoRig['applyCustomization'] = (opts) => {
    const bKey = `${opts.board}:${opts.customName ?? ''}`;
    if (bKey !== currentBoardKey) {
      currentBoardKey = bKey;
      const bm = boardMesh.material as THREE.MeshStandardMaterial;
      bm.map?.dispose();
      bm.map = createBoardTexture(opts.board, opts.customName);
      bm.needsUpdate = true;
    }

    if (opts.sticker !== currentStickerKey) {
      currentStickerKey = opts.sticker;
      const pm = portraitMesh.material as THREE.MeshStandardMaterial;
      pm.map?.dispose();
      pm.map = createBackPortraitTexture(opts.sticker);
      pm.needsUpdate = true;
    }

    if (opts.hood !== currentHoodKey) {
      currentHoodKey = opts.hood;
      const oldHoodMap = hoodMat.map;
      hoodMat.map = createHoodTexture(opts.hood);
      hoodMat.needsUpdate = true;
      oldHoodMap?.dispose();
    }

    if (opts.parts !== currentPartsKey) {
      currentPartsKey = opts.parts;
      rebuildBatteries(opts.parts);
    }
  };

  const palettes: Record<string, number[]> = {
    four_colours: [0xff3fa4, 0x2ee6ff, 0xffcb1f, 0x37c46a],
    wedding: [0xfff5cc, 0xffd23f, 0xffffff, 0xffb347],
    red_green: [0xe0242b, 0x22c55e, 0xe0242b, 0x22c55e],
    rainbow: [0xff3b3b, 0xff9f1c, 0xffe600, 0x2ec4b6, 0x3a86ff, 0xc77dff],
  };

  const updateLights: AutoRig['updateLights'] = (time, lightsTheme, isNight, useSpotLight) => {
    const cols = palettes[lightsTheme] ?? palettes.four_colours;
    const shift = Math.floor(time * 5);
    for (let i = 0; i < ledBulbs.length; i++) {
      const mat = ledBulbs[i].material as THREE.MeshBasicMaterial;
      mat.color.setHex(cols[(i + shift) % cols.length]);
      const pulse = 0.86 + 0.28 * Math.sin(time * 8 + i * 0.9);
      ledBulbs[i].scale.setScalar(pulse);
    }
    headlight.intensity = isNight && useSpotLight ? 18 : 0;
    headlightCone.visible = true;
    (headlightCone.material as THREE.MeshBasicMaterial).opacity = isNight ? 0.78 : 0.34;
  };

  return {
    root,
    body,
    hoodPivot,
    frontFork,
    wheels,
    ledBulbs,
    headlight,
    headlightBulb,
    headlightCone,
    boardMesh,
    portraitMesh,
    hoodMeshes,
    batteryGroup,
    driverGroup,
    passengerSeatAnchor,
    contactShadow,
    applyCustomization,
    updateLights,
  };
}

export function buildBus(variant = 0): { group: THREE.Group; dangerRing: THREE.Mesh } {
  const group = new THREE.Group();
  const styles = [
    { name: 'গোলাপী এখন বাসে', body: 0xc41878, bodyStr: '#c41878', roof: 0xf7efe0, doubleDecker: true },
    { name: 'বিআরটিসি ডাবল ডেকার', body: 0xc81c2b, bodyStr: '#c81c2b', roof: 0xffcb1f, doubleDecker: true },
    { name: 'গণপরিবহন · মতিঝিল', body: 0x19458a, bodyStr: '#19458a', roof: 0xe6ecf5, doubleDecker: false },
    { name: 'তুরাগ এক্সপ্রেস', body: 0x187542, bodyStr: '#187542', roof: 0xffcb1f, doubleDecker: false },
  ];
  const idx = variant % styles.length;
  const st = styles[idx];
  const busH = st.doubleDecker ? 3.55 : 2.75;

  let sideMat = busSideMatCache.get(idx);
  if (!sideMat) {
    sideMat = sharedMat(new THREE.MeshLambertMaterial({ map: createBusSideTexture(idx) }));
    busSideMatCache.set(idx, sideMat);
  }
  let rearMat = busRearMatCache.get(idx);
  if (!rearMat) {
    rearMat = sharedMat(new THREE.MeshBasicMaterial({ map: createBusRearTexture(st.bodyStr) }));
    busRearMatCache.set(idx, rearMat);
  }

  const bodyMat = getCachedLambert(st.body);
  const roofMat = getCachedLambert(st.roof);
  const hullGeo = st.doubleDecker
    ? sharedGeo(new THREE.BoxGeometry(2.6, 3.55, 8.8))
    : SHARED.busHull;
  // Multi-material box: +X/-X painted side windows+livery, +Z painted rear, -Z front, +Y roof
  const hull = new THREE.Mesh(hullGeo, [sideMat, sideMat, roofMat, bodyMat, rearMat, bodyMat]);
  hull.position.y = busH / 2 + 0.5;
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  let signMat = busSignMatCache.get(idx);
  if (!signMat) {
    signMat = sharedMat(new THREE.MeshBasicMaterial({ map: createBusSignTexture(st.name, st.bodyStr) }));
    busSignMatCache.set(idx, signMat);
  }
  const frontSign = new THREE.Mesh(SHARED.busSignPlane, signMat);
  frontSign.position.set(0, busH + 0.15, -4.42);
  frontSign.rotation.y = Math.PI;
  group.add(frontSign);

  // Front windshield glass, bumper, headlights & side mirrors
  const frontWind = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(2.36, 0.92, 0.08)), SHARED.glassDark);
  frontWind.position.set(0, 2.05, -4.41);
  const bumperF = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(2.7, 0.32, 0.24)), SHARED.bumperDark);
  bumperF.position.set(0, 0.62, -4.46);
  const bumperR = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(2.7, 0.32, 0.24)), SHARED.bumperDark);
  bumperR.position.set(0, 0.62, 4.46);
  group.add(frontWind, bumperF, bumperR);
  [-0.92, 0.92].forEach((hx) => {
    const hl = new THREE.Mesh(SHARED.headLampGeo, SHARED.headlightWhite);
    hl.position.set(hx, 1.02, -4.42);
    group.add(hl);
  });
  attachSmartVehicleLights(group, {
    brakeX: 0.92,
    brakeY: 1.02,
    brakeZ: 4.42,
    brakeGeo: SHARED.headLampGeo,
    turnX: 1.18,
    turnY: 1.02,
    turnRearZ: 4.42,
    turnFrontZ: -4.42,
  });

  [
    [-1.26, 0.55, -2.8],
    [1.26, 0.55, -2.8],
    [-1.26, 0.55, 2.6],
    [1.26, 0.55, 2.6],
  ].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(SHARED.wheelCylBus, SHARED.wheelDark);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, y, z);
    const hub = new THREE.Mesh(SHARED.hubBus, SHARED.hubcapSilver);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(x, y, z);
    group.add(w, hub);
  });

  group.add(createContactShadow(3.3, 9.2));

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xff1e27,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });
  const dangerRing = new THREE.Mesh(SHARED.busRing, ringMat);
  dangerRing.rotation.x = -Math.PI / 2;
  dangerRing.scale.set(0.75, 1.72, 1);
  dangerRing.position.y = 0.06;
  group.add(dangerRing);

  return { group, dangerRing };
}

/** Iconic Bangladeshi Ornate Painted Cargo Truck (lethal like bus, with green tarpaulin & folk livery!) */
export function buildPaintedTruck(): { group: THREE.Group; dangerRing: THREE.Mesh } {
  const group = new THREE.Group();
  if (!truckSideMatCache) {
    truckSideMatCache = sharedMat(new THREE.MeshLambertMaterial({ map: createTruckSideTexture() }));
  }
  const cabMat = getCachedLambert(0xf5c024);
  const tarpMat = getCachedLambert(0x168049);

  // Yellow cab up front (-Z)
  const cab = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(2.45, 2.3, 2.4)), cabMat);
  cab.position.set(0, 1.72, -3.1);
  cab.castShadow = true;
  group.add(cab);
  const wind = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(2.2, 0.85, 0.1)), SHARED.glassDark);
  wind.position.set(0, 2.15, -4.32);
  const grille = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(1.5, 0.58, 0.1)), SHARED.chromeMat);
  grille.position.set(0, 1.25, -4.32);
  const cabCrest = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(2.48, 0.24, 0.45)), getCachedLambert(0xd11937));
  cabCrest.position.set(0, 2.98, -4.05);
  const bumper = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(2.6, 0.28, 0.24)), SHARED.bumperDark);
  bumper.position.set(0, 0.65, -4.38);
  group.add(wind, grille, cabCrest, bumper);
  [-0.96, 0.96].forEach((hx) => {
    const hl = new THREE.Mesh(SHARED.headLampGeo, SHARED.headlightWhite);
    hl.position.set(hx, 1.18, -4.33);
    group.add(hl);
  });
  attachSmartVehicleLights(group, {
    brakeX: 0.96,
    brakeY: 0.95,
    brakeZ: 4.38,
    brakeGeo: SHARED.headLampGeo,
    turnX: 1.18,
    turnY: 0.95,
    turnRearZ: 4.38,
    turnFrontX: 1.14,
    turnFrontY: 1.18,
    turnFrontZ: -4.33,
  });

  // Ornate painted cargo bed (+Z)
  const bed = new THREE.Mesh(
    sharedGeo(new THREE.BoxGeometry(2.55, 1.55, 6.2)),
    [truckSideMatCache, truckSideMatCache, tarpMat, SHARED.wheelDark, truckSideMatCache, cabMat]
  );
  bed.position.set(0, 1.48, 1.25);
  bed.castShadow = true;
  group.add(bed);

  // Green tarpaulin top cover
  const tarp = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(2.6, 0.95, 6.24)), tarpMat);
  tarp.position.set(0, 2.72, 1.25);
  group.add(tarp);

  // Twin rear axles + front wheels with silver hubcaps
  [
    [-1.24, 0.55, -3.1],
    [1.24, 0.55, -3.1],
    [-1.24, 0.55, 1.2],
    [1.24, 0.55, 1.2],
    [-1.24, 0.55, 2.7],
    [1.24, 0.55, 2.7],
  ].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(SHARED.wheelCylBus, SHARED.wheelDark);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, y, z);
    const hub = new THREE.Mesh(SHARED.hubBus, SHARED.hubcapSilver);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(x, y, z);
    group.add(w, hub);
  });

  group.add(createContactShadow(3.3, 9.2));

  const dangerRing = new THREE.Mesh(
    SHARED.busRing,
    new THREE.MeshBasicMaterial({ color: 0xff1e27, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
  );
  dangerRing.rotation.x = -Math.PI / 2;
  dangerRing.scale.set(0.75, 1.72, 1);
  dangerRing.position.y = 0.06;
  group.add(dangerRing);
  return { group, dangerRing };
}

/** Iconic Dhaka Green Leguna (Human Hauler) with seated passengers facing each other & back helper! */
export function buildLeguna(): THREE.Group {
  const group = new THREE.Group();
  const green = SHARED.cngGreen;
  const yellow = SHARED.cngYellow;

  // Front cab
  const cab = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(1.75, 1.55, 1.5)), green);
  cab.position.set(0, 1.2, -1.65);
  cab.castShadow = true;
  group.add(cab);
  const win = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(1.55, 0.65, 0.08)), SHARED.glassDark);
  win.position.set(0, 1.5, -2.41);
  group.add(win);

  // Open passenger bed + roof + yellow stripe + corner posts
  const floor = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(1.8, 0.68, 3.2)), green);
  floor.position.set(0, 0.78, 0.7);
  floor.castShadow = true;
  group.add(floor);
  const stripe = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(1.84, 0.14, 4.7)), yellow);
  stripe.position.set(0, 0.85, -0.05);
  group.add(stripe);
  const roof = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(1.85, 0.16, 3.3)), SHARED.cngRoof);
  roof.position.set(0, 2.25, 0.7);
  group.add(roof);

  const postGeo = sharedGeo(new THREE.CylinderGeometry(0.04, 0.04, 1.25, 5));
  [
    [-0.84, 1.65, -0.75],
    [0.84, 1.65, -0.75],
    [-0.84, 1.65, 2.2],
    [0.84, 1.65, 2.2],
  ].forEach(([x, y, z]) => {
    const p = new THREE.Mesh(postGeo, green);
    p.position.set(x, y, z);
    group.add(p);
  });

  // 4 seated passengers facing each other inside the open Leguna!
  const pCols = [0xd8432b, 0x2665b8, 0xf2ebd9, 0xe8961c];
  [
    [-0.52, 0.0],
    [-0.52, 1.1],
    [0.52, 0.2],
    [0.52, 1.3],
  ].forEach(([px, pz], i) => {
    const t = new THREE.Mesh(SHARED.humanTorso, getCachedLambert(pCols[i]));
    t.scale.setScalar(0.82);
    t.position.set(px, 1.35, pz);
    const h = new THREE.Mesh(SHARED.humanHead, SHARED.skin);
    h.position.set(px, 1.78, pz);
    group.add(t, h);
  });

  // Iconic standing Dhaka Leguna helper clinging onto the rear pole hailing passengers!
  const helperTorso = new THREE.Mesh(SHARED.humanTorso, getCachedLambert(0xd8432b));
  helperTorso.scale.setScalar(0.84);
  helperTorso.position.set(0.68, 1.38, 2.38);
  const helperHead = new THREE.Mesh(SHARED.humanHead, SHARED.skin);
  helperHead.position.set(0.68, 1.82, 2.38);
  const helperArm = new THREE.Mesh(SHARED.humanArm, SHARED.skin);
  helperArm.position.set(0.95, 1.62, 2.38);
  helperArm.rotation.z = -2.3;
  group.add(helperTorso, helperHead, helperArm);

  // Headlights, smart brake lights & turn signals
  [-0.64, 0.64].forEach((hx) => {
    const hl = new THREE.Mesh(SHARED.headLampGeo, SHARED.headlightWhite);
    hl.position.set(hx, 0.85, -2.42);
    group.add(hl);
  });
  attachSmartVehicleLights(group, {
    brakeX: 0.64,
    brakeY: 0.8,
    brakeZ: 2.31,
    brakeGeo: SHARED.carTail,
    turnX: 0.85,
    turnY: 0.8,
    turnRearZ: 2.31,
    turnFrontX: 0.82,
    turnFrontY: 0.85,
    turnFrontZ: -2.42,
    turnGeo: SHARED.turnSignalSmallGeo,
  });

  // Wheels with silver hubcaps
  [
    [-0.88, 0.38, -1.55],
    [0.88, 0.38, -1.55],
    [-0.88, 0.38, 1.45],
    [0.88, 0.38, 1.45],
  ].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(SHARED.wheelCylCar, SHARED.wheelDark);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, y, z);
    const hub = new THREE.Mesh(SHARED.hubCar, SHARED.hubcapSilver);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(x, y, z);
    group.add(w, hub);
  });

  group.add(createContactShadow(2.4, 5.2));
  return group;
}

/** White HiAce Microbus with roof rack luggage & spare tire, OR Dhaka Police Van! */
export function buildMicrobus(isPolice = false): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = getCachedCarStd(isPolice ? 0x162f5c : 0xedeae2, false);
  const hull = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(1.92, 1.55, 4.5)), bodyMat);
  hull.position.y = 1.15;
  hull.castShadow = true;
  group.add(hull);

  const win = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(1.96, 0.62, 3.85)), SHARED.glassDark);
  win.position.set(0, 1.42, -0.05);
  group.add(win);

  if (isPolice) {
    // Red & Blue roof lightbar + white side stripe
    const stripe = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(1.98, 0.16, 4.52)), getCachedLambert(0xffffff));
    stripe.position.y = 0.88;
    const rL = new THREE.Mesh(SHARED.vipStrobe, SHARED.vipRed);
    rL.position.set(-0.28, 2.02, -0.8);
    const bL = new THREE.Mesh(SHARED.vipStrobe, SHARED.vipBlue);
    bL.position.set(0.28, 2.02, -0.8);
    group.add(stripe, rL, bL);
  } else {
    // Roof luggage suitcase + spare tire strapped on top!
    const bag = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(1.1, 0.44, 0.85)), getCachedLambert(0xc8242b));
    bag.position.set(0, 2.15, -0.25);
    const tire = new THREE.Mesh(sharedGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 10)), SHARED.wheelDark);
    tire.position.set(0, 2.04, 1.0);
    group.add(bag, tire);
  }

  [-0.68, 0.68].forEach((hx) => {
    const hl = new THREE.Mesh(SHARED.headLampGeo, SHARED.headlightWhite);
    hl.position.set(hx, 0.82, -2.26);
    group.add(hl);
  });
  attachSmartVehicleLights(group, {
    brakeX: 0.68,
    brakeY: 0.82,
    brakeZ: 2.26,
    brakeGeo: SHARED.carTail,
    turnX: 0.88,
    turnY: 0.82,
    turnRearZ: 2.26,
    turnFrontZ: -2.26,
    turnGeo: SHARED.turnSignalSmallGeo,
  });

  [
    [-0.95, 0.38, -1.4],
    [0.95, 0.38, -1.4],
    [-0.95, 0.38, 1.4],
    [0.95, 0.38, 1.4],
  ].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(SHARED.wheelCylCar, SHARED.wheelDark);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, y, z);
    const hub = new THREE.Mesh(SHARED.hubCar, SHARED.hubcapSilver);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(x, y, z);
    group.add(w, hub);
  });

  group.add(createContactShadow(2.5, 5.1));
  return group;
}

export function buildCar(colorHex: number, isVip = false): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = getCachedCarStd(colorHex, isVip);

  const base = new THREE.Mesh(SHARED.carBase, bodyMat);
  base.position.y = 0.68;
  base.castShadow = true;
  group.add(base);

  const cabin = new THREE.Mesh(SHARED.carCabin, bodyMat);
  cabin.position.set(0, 1.32, 0.1);
  cabin.castShadow = true;
  group.add(cabin);

  const glass = new THREE.Mesh(SHARED.carGlass, SHARED.glassDark);
  glass.position.set(0, 1.32, 0.1);
  group.add(glass);

  [-0.65, 0.65].forEach((x) => {
    const hl = new THREE.Mesh(SHARED.headLampGeo, SHARED.headlightWhite);
    hl.position.set(x, 0.74, -2.06);
    group.add(hl);
  });
  attachSmartVehicleLights(group, {
    brakeX: 0.65,
    brakeY: 0.76,
    brakeZ: 2.06,
    brakeGeo: SHARED.carTail,
    turnX: 0.84,
    turnY: 0.76,
    turnRearZ: 2.06,
    turnFrontY: 0.74,
    turnFrontZ: -2.06,
    turnGeo: SHARED.turnSignalSmallGeo,
  });

  if (isVip) {
    const redL = new THREE.Mesh(SHARED.vipStrobe, SHARED.vipRed);
    redL.position.set(-0.22, 1.72, 0.05);
    const blueL = new THREE.Mesh(SHARED.vipStrobe, SHARED.vipBlue);
    blueL.position.set(0.22, 1.72, 0.05);
    group.add(redL, blueL);
  }

  [
    [-0.92, 0.35, -1.25],
    [0.92, 0.35, -1.25],
    [-0.92, 0.35, 1.25],
    [0.92, 0.35, 1.25],
  ].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(SHARED.wheelCylCar, SHARED.wheelDark);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, y, z);
    const hub = new THREE.Mesh(SHARED.hubCar, SHARED.hubcapSilver);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(x, y, z);
    group.add(w, hub);
  });

  group.add(createContactShadow(2.4, 4.7));
  return group;
}

/** White Dhaka Ambulance Van with crimson stripe, red cross emblems & independent roof strobes! */
export function buildAmbulance(): THREE.Group {
  const group = new THREE.Group();
  const whiteMat = getCachedCarStd(0xf6f8fa, false);
  const crimsonMat = getCachedLambert(0xd91c2b);

  const hull = new THREE.Mesh(SHARED.ambulanceHull, whiteMat);
  hull.position.y = 1.2;
  hull.castShadow = true;
  group.add(hull);

  // Front windshield & cabin side windows
  const windshield = new THREE.Mesh(SHARED.ambulanceWindshield, SHARED.glassDark);
  windshield.position.set(0, 1.52, -2.33);
  const sideWin = new THREE.Mesh(SHARED.ambulanceWin, SHARED.glassDark);
  sideWin.position.set(0, 1.52, -1.35);
  group.add(windshield, sideWin);

  // Signature Dhaka ambulance crimson wrap-around stripe
  const stripe = new THREE.Mesh(SHARED.ambulanceStripe, crimsonMat);
  stripe.position.y = 0.88;
  group.add(stripe);

  // Red cross medical emblems on both sides (+X/-X) and front/rear
  [-1.0, 1.0].forEach((sx) => {
    const cv = new THREE.Mesh(SHARED.crossVert, crimsonMat);
    cv.position.set(sx, 1.48, 0.65);
    const ch = new THREE.Mesh(SHARED.crossHoriz, crimsonMat);
    ch.position.set(sx, 1.48, 0.65);
    group.add(cv, ch);
  });
  [-2.34, 2.34].forEach((sz) => {
    const fv = new THREE.Mesh(SHARED.crossFrontVert, crimsonMat);
    fv.position.set(0, 1.44, sz);
    const fh = new THREE.Mesh(SHARED.crossFrontHoriz, crimsonMat);
    fh.position.set(0, 1.44, sz);
    group.add(fv, fh);
  });

  // Roof lightbar base + independent per-vehicle red/blue strobe meshes
  const lightBar = new THREE.Mesh(SHARED.ambulanceLightBar, SHARED.chromeMat);
  lightBar.position.set(0, 2.07, -1.05);
  const strobeL = new THREE.Mesh(SHARED.vipStrobe, new THREE.MeshBasicMaterial({ color: 0xff1e27 }));
  strobeL.position.set(-0.3, 2.14, -1.05);
  const strobeR = new THREE.Mesh(SHARED.vipStrobe, new THREE.MeshBasicMaterial({ color: 0x2e7bff }));
  strobeR.position.set(0.3, 2.14, -1.05);
  group.add(lightBar, strobeL, strobeR);
  group.userData.strobeL = strobeL;
  group.userData.strobeR = strobeR;

  // Front headlights + smart brake & turn signal lights
  [-0.7, 0.7].forEach((hx) => {
    const hl = new THREE.Mesh(SHARED.headLampGeo, SHARED.headlightWhite);
    hl.position.set(hx, 0.82, -2.34);
    group.add(hl);
  });
  attachSmartVehicleLights(group, {
    brakeX: 0.7,
    brakeY: 0.84,
    brakeZ: 2.34,
    brakeGeo: SHARED.carTail,
    turnX: 0.9,
    turnY: 0.84,
    turnRearZ: 2.34,
    turnFrontY: 0.82,
    turnFrontZ: -2.34,
    turnGeo: SHARED.turnSignalSmallGeo,
  });

  // Wheels with silver hubcaps
  [
    [-0.96, 0.38, -1.45],
    [0.96, 0.38, -1.45],
    [-0.96, 0.38, 1.45],
    [0.96, 0.38, 1.45],
  ].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(SHARED.wheelCylCar, SHARED.wheelDark);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, y, z);
    const hub = new THREE.Mesh(SHARED.hubCar, SHARED.hubcapSilver);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(x, y, z);
    group.add(w, hub);
  });

  group.add(createContactShadow(2.55, 5.2));
  return group;
}

/** Classic Dhaka Decorated Bridal Sedan draped in marigold garlands (গাঁদা ফুলের মালা)! */
export function buildWeddingCar(): THREE.Group {
  const group = new THREE.Group();
  const pearlMat = getCachedCarStd(0xf9f6ef, false);
  const marigoldOrange = getCachedLambert(0xff7b00);
  const marigoldYellow = getCachedLambert(0xffd000);
  const roseRed = getCachedLambert(0xe01b42);
  const leafGreen = getCachedLambert(0x1f8a42);
  const ribbonPink = getCachedLambert(0xff3fa4);

  const base = new THREE.Mesh(SHARED.carBase, pearlMat);
  base.position.y = 0.68;
  base.castShadow = true;
  group.add(base);

  const cabin = new THREE.Mesh(SHARED.carCabin, pearlMat);
  cabin.position.set(0, 1.32, 0.1);
  cabin.castShadow = true;
  group.add(cabin);

  const glass = new THREE.Mesh(SHARED.carGlass, SHARED.glassDark);
  glass.position.set(0, 1.32, 0.1);
  group.add(glass);

  const grille = new THREE.Mesh(SHARED.weddingGrille, SHARED.chromeMat);
  grille.position.set(0, 0.72, -2.06);
  group.add(grille);

  // V-shaped marigold garland draping across front hood + center bouquet
  const flowerMats = [marigoldOrange, marigoldYellow, marigoldOrange, roseRed];
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const z = -1.0 - t * 0.96;
    const xOff = (1 - t) * 0.72;
    const mat = flowerMats[i % flowerMats.length];
    const fL = new THREE.Mesh(SHARED.marigoldGeo, mat);
    fL.position.set(-xOff, 1.07, z);
    const fR = new THREE.Mesh(SHARED.marigoldGeo, mat);
    fR.position.set(xOff, 1.07, z);
    group.add(fL, fR);
  }
  // Center hood bouquet accent
  const centerRose = new THREE.Mesh(SHARED.marigoldGeo, roseRed);
  centerRose.scale.setScalar(1.45);
  centerRose.position.set(0, 1.1, -1.52);
  const leafL = new THREE.Mesh(SHARED.marigoldGeo, leafGreen);
  leafL.position.set(-0.14, 1.08, -1.46);
  const leafR = new THREE.Mesh(SHARED.marigoldGeo, leafGreen);
  leafR.position.set(0.14, 1.08, -1.46);
  group.add(centerRose, leafL, leafR);

  // Rooftop marigold garlands (front & rear crown arches)
  for (let i = 0; i < 5; i++) {
    const x = -0.64 + i * 0.32;
    const archY = 1.67 + (1 - Math.abs(i - 2) * 0.35) * 0.06;
    const rF = new THREE.Mesh(SHARED.marigoldGeo, i % 2 === 0 ? marigoldOrange : marigoldYellow);
    rF.position.set(x, archY, -0.78);
    const rB = new THREE.Mesh(SHARED.marigoldGeo, i % 2 === 0 ? marigoldYellow : marigoldOrange);
    rB.position.set(x, archY, 0.98);
    group.add(rF, rB);
  }

  // Rear trunk marigold festoon
  for (let i = 0; i < 5; i++) {
    const x = -0.68 + i * 0.34;
    const dip = Math.cos(((i - 2) / 2) * 1.1) * 0.08;
    const fT = new THREE.Mesh(SHARED.marigoldGeo, flowerMats[(i + 1) % flowerMats.length]);
    fT.position.set(x, 1.07, 1.88 - dip);
    group.add(fT);
  }

  // Pink bridal ribbons fluttering at side mirrors
  [-0.95, 0.95].forEach((rx) => {
    const rib = new THREE.Mesh(SHARED.ribbonGeo, ribbonPink);
    rib.position.set(rx, 1.06, -0.78);
    rib.rotation.z = rx > 0 ? -0.3 : 0.3;
    group.add(rib);
  });

  [-0.65, 0.65].forEach((x) => {
    const hl = new THREE.Mesh(SHARED.headLampGeo, SHARED.headlightWhite);
    hl.position.set(x, 0.74, -2.06);
    group.add(hl);
  });
  attachSmartVehicleLights(group, {
    brakeX: 0.65,
    brakeY: 0.76,
    brakeZ: 2.06,
    brakeGeo: SHARED.carTail,
    turnX: 0.84,
    turnY: 0.76,
    turnRearZ: 2.06,
    turnFrontY: 0.74,
    turnFrontZ: -2.06,
    turnGeo: SHARED.turnSignalSmallGeo,
  });

  [
    [-0.92, 0.35, -1.25],
    [0.92, 0.35, -1.25],
    [-0.92, 0.35, 1.25],
    [0.92, 0.35, 1.25],
  ].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(SHARED.wheelCylCar, SHARED.wheelDark);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, y, z);
    const hub = new THREE.Mesh(SHARED.hubCar, SHARED.hubcapSilver);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(x, y, z);
    group.add(w, hub);
  });

  group.add(createContactShadow(2.4, 4.7));
  return group;
}

export function buildCNG(): THREE.Group {
  const group = new THREE.Group();
  const lower = new THREE.Mesh(SHARED.cngLower, SHARED.cngGreen);
  lower.position.y = 0.68;
  lower.castShadow = true;
  group.add(lower);

  const canopy = new THREE.Mesh(SHARED.cngCanopy, SHARED.cngRoof);
  canopy.position.set(0, 1.42, 0.18);
  group.add(canopy);

  const stripe = new THREE.Mesh(SHARED.cngStripe, SHARED.cngYellow);
  stripe.position.y = 0.72;
  group.add(stripe);

  // Iconic satirical CNG rear sticker ("মালিক না, ড্রাইভার · গালি মালিকরে দেন")!
  if (!cngRearMatCache) {
    cngRearMatCache = sharedMat(new THREE.MeshBasicMaterial({ map: createCngRearTexture() }));
  }
  const rearSticker = new THREE.Mesh(sharedGeo(new THREE.PlaneGeometry(1.18, 0.55)), cngRearMatCache);
  rearSticker.position.set(0, 0.72, 1.29);
  group.add(rearSticker);

  attachSmartVehicleLights(group, {
    brakeX: 0.44,
    brakeY: 0.38,
    brakeZ: 1.29,
    brakeGeo: SHARED.cngBrakeGeo,
    turnX: 0.62,
    turnY: 0.38,
    turnRearZ: 1.29,
    turnFrontX: 0.58,
    turnFrontY: 0.64,
    turnFrontZ: -1.28,
    turnGeo: SHARED.turnSignalSmallGeo,
  });

  [
    [0, 0.28, -1.0],
    [-0.68, 0.28, 0.85],
    [0.68, 0.28, 0.85],
  ].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(SHARED.wheelCylCng, SHARED.wheelDark);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, y, z);
    group.add(w);
  });
  group.add(createContactShadow(1.9, 3.1));
  return group;
}

export function buildBike(colorHex = 0xc81c2b): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(SHARED.bikeBody, getCachedLambert(colorHex));
  body.position.y = 0.62;
  body.castShadow = true;
  group.add(body);

  [-0.65, 0.65].forEach((z) => {
    const w = new THREE.Mesh(SHARED.wheelCylBike, SHARED.wheelDark);
    w.rotation.z = Math.PI / 2;
    w.position.set(0, 0.32, z);
    group.add(w);
  });

  const torso = new THREE.Mesh(SHARED.bikeTorso, SHARED.bikeRider);
  torso.position.set(0, 1.12, 0.1);
  torso.rotation.x = -0.25;
  group.add(torso);
  const helmet = new THREE.Mesh(SHARED.bikeHelmet, SHARED.bikeHelm);
  helmet.position.set(0, 1.52, 0.02);
  group.add(helmet);
  group.add(createContactShadow(1.0, 2.0));
  return group;
}

export function buildNpcRickshaw(seed = 0): THREE.Group {
  const group = new THREE.Group();
  const hoodColors = [0xd11937, 0x1d7a46, 0x2255b8, 0xc96a16, 0x8b239c];

  const base = new THREE.Mesh(SHARED.npcRickBase, SHARED.rickBlue);
  base.position.y = 0.55;
  base.castShadow = true;
  group.add(base);

  const hood = new THREE.Mesh(SHARED.npcRickHood, getCachedLambert(hoodColors[seed % hoodColors.length]));
  hood.position.set(0, 1.38, 0.35);
  hood.castShadow = true;
  group.add(hood);

  // Rickshaw-puller seated in front + rear decorative board!
  const pullerTorso = new THREE.Mesh(SHARED.humanTorso, getCachedLambert(0xf2ebd9));
  pullerTorso.scale.setScalar(0.8);
  pullerTorso.position.set(0, 1.15, -0.45);
  const pullerHead = new THREE.Mesh(SHARED.humanHead, SHARED.skin);
  pullerHead.position.set(0, 1.56, -0.48);
  const rearArt = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(1.06, 0.44, 0.06)), SHARED.cngYellow);
  rearArt.position.set(0, 0.72, 0.96);
  group.add(pullerTorso, pullerHead, rearArt);

  [
    [-0.66, 0.4, 0.48],
    [0.66, 0.4, 0.48],
    [0, 0.38, -0.95],
  ].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(SHARED.wheelCylRick, SHARED.wheelDark);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, y, z);
    group.add(w);
  });
  group.add(createContactShadow(1.75, 2.5));
  return group;
}

export interface HumanRig {
  group: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  phoneMesh?: THREE.Mesh;
  umbrellaGroup?: THREE.Group;
}

export type HumanStyle =
  | 'normal'
  | 'cop'
  | 'burqa'
  | 'umbrella'
  | 'hawker'
  | 'tupi'
  | 'protester'
  | 'filmer'
  | 'baraat';

export function buildHuman(
  shirtColor: number,
  pantsColor: number,
  isCop = false,
  style: HumanStyle = isCop ? 'cop' : 'normal',
  placardIdx = 0
): HumanRig {
  const group = new THREE.Group();
  const isBurqa = style === 'burqa';
  const isBaraat = style === 'baraat';
  const baraatPalette = [0xc8146b, 0xd4222e, 0xe89b12];
  const baraatShirtHex = baraatPalette[Math.abs(shirtColor + placardIdx) % baraatPalette.length];

  const shirtMat = isCop
    ? SHARED.copShirt
    : isBurqa
      ? SHARED.hair
      : isBaraat
        ? getCachedLambert(baraatShirtHex)
        : getCachedLambert(shirtColor);
  const pantsMat = isCop
    ? SHARED.copPants
    : isBurqa
      ? SHARED.hair
      : isBaraat
        ? getCachedLambert(0xf5e8c8)
        : getCachedLambert(pantsColor);

  const torso = new THREE.Mesh(SHARED.humanTorso, shirtMat);
  torso.position.y = 1.08;
  torso.castShadow = true;
  group.add(torso);

  const head = new THREE.Mesh(SHARED.humanHead, SHARED.skin);
  head.position.y = 1.54;
  group.add(head);

  // Subtle expressive eyes facing +Z
  if (!isBurqa) {
    [-0.055, 0.055].forEach((ex) => {
      const eye = new THREE.Mesh(SHARED.eyeDot, SHARED.hair);
      eye.position.set(ex, 1.56, 0.16);
      group.add(eye);
    });
  }

  // Bengali checkered gamcha draped over shoulder for hawkers & some locals
  if (style === 'hawker' || (style === 'normal' && (shirtColor + pantsColor) % 3 === 0)) {
    const gamcha = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(0.11, 0.56, 0.27)), SHARED.gamchaRed);
    gamcha.position.set(-0.15, 1.12, 0);
    group.add(gamcha);
  }

  // Festive wedding baraat gold embroidered stole + marigold garland
  if (isBaraat) {
    const goldMat = getCachedLambert(0xffc41f);
    const stole = new THREE.Mesh(SHARED.baraatStoleGeo, goldMat);
    stole.position.set(0.14, 1.1, 0);
    group.add(stole);

    const garlandColors = [0xff7b00, 0xffd000, 0xff7b00];
    [-0.1, 0, 0.1].forEach((gx, idx) => {
      const bead = new THREE.Mesh(SHARED.marigoldGeo, getCachedLambert(garlandColors[idx]));
      bead.scale.setScalar(0.55);
      bead.position.set(gx, idx === 1 ? 1.24 : 1.3, 0.14);
      group.add(bead);
    });
  }

  if (isCop) {
    const cap = new THREE.Mesh(SHARED.humanCap, SHARED.copCap);
    cap.position.y = 1.68;
    group.add(cap);
  } else if (style === 'tupi') {
    const tupi = new THREE.Mesh(SHARED.humanCap, getCachedLambert(0xf5f2eb));
    tupi.position.y = 1.68;
    group.add(tupi);
  } else if (isBaraat) {
    // Festive golden pagri (turban) with crimson/gold kalgi plume
    const pagriColor = baraatShirtHex === 0xe89b12 ? 0xc8146b : 0xffc41f;
    const pagri = new THREE.Mesh(SHARED.baraatPagriGeo, getCachedLambert(pagriColor));
    pagri.position.y = 1.68;
    const kalgi = new THREE.Mesh(SHARED.baraatKalgiGeo, getCachedLambert(0xe01b42));
    kalgi.position.set(0, 1.81, 0.14);
    kalgi.rotation.x = 0.25;
    group.add(pagri, kalgi);
  } else if (isBurqa) {
    const scarf = new THREE.Mesh(sharedGeo(new THREE.SphereGeometry(0.19, 8, 6)), SHARED.hair);
    scarf.position.set(0, 1.55, -0.02);
    group.add(scarf);
  } else {
    const hair = new THREE.Mesh(SHARED.humanHair, SHARED.hair);
    hair.position.y = 1.56;
    group.add(hair);
  }

  // Toggleable rain umbrella group (initially visible only for 'umbrella' style)
  const umbrellaGroup = new THREE.Group();
  const rainUmbCols = [0x161210, 0x1e4ea8, 0xb81d4e, 0x1a7a48];
  const umbMat =
    style === 'umbrella'
      ? SHARED.hair
      : getCachedLambert(rainUmbCols[Math.abs(shirtColor + pantsColor) % rainUmbCols.length]);
  const uPole = new THREE.Mesh(SHARED.umbrellaPoleGeo, SHARED.wheelDark);
  uPole.position.set(0.24, 1.68, 0.12);
  const uTop = new THREE.Mesh(SHARED.umbrellaTopGeo, umbMat);
  uTop.position.set(0.24, 2.22, 0.12);
  umbrellaGroup.add(uPole, uTop);
  umbrellaGroup.visible = style === 'umbrella';
  group.add(umbrellaGroup);

  // Fruit-basket head-carrying Dhaka hawker!
  if (style === 'hawker') {
    const basket = new THREE.Mesh(sharedGeo(new THREE.CylinderGeometry(0.46, 0.34, 0.16, 10)), getCachedLambert(0xa36e38));
    basket.position.y = 1.82;
    group.add(basket);
    [[-0.16, 0xffa500], [0.16, 0x37c46a], [0, 0xe0242b]].forEach(([fx, col]) => {
      const f = new THREE.Mesh(SHARED.stallFruit, getCachedLambert(col));
      f.position.set(fx, 1.94, 0);
      group.add(f);
    });
  }

  // Protester waving satirical Bengali placard!
  if (style === 'protester') {
    const stick = new THREE.Mesh(sharedGeo(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 5)), SHARED.wood);
    stick.position.set(0.32, 1.85, 0.1);
    let pMat = placardMatCache.get(placardIdx % 4);
    if (!pMat) {
      pMat = sharedMat(new THREE.MeshBasicMaterial({ map: createProtestPlacardTexture(placardIdx), side: THREE.DoubleSide }));
      placardMatCache.set(placardIdx % 4, pMat);
    }
    const board = new THREE.Mesh(sharedGeo(new THREE.PlaneGeometry(1.15, 0.58)), pMat);
    board.position.set(0.32, 2.58, 0.1);
    group.add(stick, board);
  }

  const leftArm = new THREE.Mesh(SHARED.humanArm, shirtMat);
  leftArm.position.set(-0.28, 1.08, 0);
  const rightArm = new THREE.Mesh(SHARED.humanArm, shirtMat);
  rightArm.position.set(0.28, 1.08, 0);
  if (style === 'protester') rightArm.rotation.x = -2.4;
  if (style === 'filmer') rightArm.rotation.x = -1.45;
  group.add(leftArm, rightArm);

  // Glowing smartphone attached to rightArm so any pedestrian can raise & film 4K Reels on crashes!
  const phoneMesh = new THREE.Mesh(SHARED.phoneGeo, SHARED.phoneScreenMat);
  phoneMesh.position.set(0, -0.24, 0.08);
  phoneMesh.rotation.x = 0.25;
  phoneMesh.visible = style === 'filmer';
  rightArm.add(phoneMesh);

  const leftLeg = new THREE.Mesh(SHARED.humanLeg, pantsMat);
  leftLeg.position.set(-0.11, 0.42, 0);
  const rightLeg = new THREE.Mesh(SHARED.humanLeg, pantsMat);
  rightLeg.position.set(0.11, 0.42, 0);
  group.add(leftLeg, rightLeg);

  return { group, leftArm, rightArm, leftLeg, rightLeg, phoneMesh, umbrellaGroup };
}

export function buildStall(variant = 0): THREE.Group {
  const group = new THREE.Group();
  const table = new THREE.Mesh(SHARED.stallTable, SHARED.wood);
  table.position.y = 0.56;
  table.castShadow = true;
  group.add(table);

  // Wooden cart frame & 2 small pushcart wheels!
  [-0.78, 0.78].forEach((wx) => {
    const w = new THREE.Mesh(SHARED.wheelCylCng, SHARED.wheelDark);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.28, 0);
    group.add(w);
  });

  const umbColors = [0xffcb1f, 0x1f8a4c, 0x2473d1, 0xe0242b];
  const pole = new THREE.Mesh(SHARED.stallPole, SHARED.wood);
  pole.position.y = 1.35;
  group.add(pole);

  const umb = new THREE.Mesh(SHARED.stallUmb, getCachedLambert(umbColors[variant % umbColors.length]));
  umb.position.y = 2.48;
  umb.castShadow = true;
  group.add(umb);

  // Stacked fruit pyramids (mangoes, bananas, green coconuts, red apples)!
  const fruitColors = [0xffa500, 0x3eb848, 0xe0242b, 0xffe135];
  for (let i = 0; i < 9; i++) {
    const f = new THREE.Mesh(SHARED.stallFruit, getCachedLambert(fruitColors[(variant + i) % fruitColors.length]));
    const row = Math.floor(i / 3);
    const col = i % 3;
    f.position.set(-0.5 + col * 0.5, 1.04 + (row === 1 ? 0.14 : 0), -0.3 + row * 0.3);
    group.add(f);
  }
  return group;
}

export function buildCharukolaSculptures(): THREE.Group {
  const group = new THREE.Group();
  const owlBody = new THREE.Mesh(sharedGeo(new THREE.CylinderGeometry(1.1, 1.25, 2.7, 10)), getCachedLambert(0xf7f1e3));
  owlBody.position.set(0, 1.5, 0);
  const owlWingGeo = sharedGeo(new THREE.BoxGeometry(0.45, 1.4, 1.0));
  const owlWingL = new THREE.Mesh(owlWingGeo, getCachedLambert(0xd11937));
  owlWingL.position.set(-1.18, 1.4, 0);
  const owlWingR = owlWingL.clone();
  owlWingR.position.x = 1.18;
  const eyeGeo = sharedGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 10));
  const pupilGeo = sharedGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 8));
  const eyeMat = sharedMat(new THREE.MeshBasicMaterial({ color: 0xffcb1f }));
  const pupilMat = sharedMat(new THREE.MeshBasicMaterial({ color: 0x15110e }));
  [-0.45, 0.45].forEach((ex) => {
    const e = new THREE.Mesh(eyeGeo, eyeMat);
    e.rotation.x = Math.PI / 2;
    e.position.set(ex, 2.15, 1.08);
    const p = new THREE.Mesh(pupilGeo, pupilMat);
    p.rotation.x = Math.PI / 2;
    p.position.set(ex, 2.15, 1.1);
    group.add(e, p);
  });
  group.add(owlBody, owlWingL, owlWingR);

  const tigerHead = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(2.1, 1.9, 1.9)), getCachedLambert(0xf2871d));
  tigerHead.position.set(0, 1.2, -3.4);
  group.add(tigerHead);
  return group;
}

export function buildPlane(): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = getCachedCarStd(0xf6f8fa, false);
  const redMat = getCachedLambert(0xd81e2c);
  const greenMat = getCachedLambert(0x137a45);

  const fuselage = new THREE.Mesh(sharedGeo(new THREE.CylinderGeometry(1.5, 1.5, 22, 12)), whiteMat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.y = 2.6;
  fuselage.castShadow = true;
  g.add(fuselage);

  const nose = new THREE.Mesh(sharedGeo(new THREE.ConeGeometry(1.5, 4.5, 12)), whiteMat);
  nose.rotation.x = -Math.PI / 2;
  nose.position.set(0, 2.6, -13.2);
  g.add(nose);

  const wing = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(24, 0.4, 4.5)), whiteMat);
  wing.position.set(0, 2.2, -1);
  g.add(wing);

  const tail = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(0.35, 5.2, 4.2)), greenMat);
  tail.position.set(0, 5.2, 8.8);
  g.add(tail);

  const tailStripe = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(0.42, 1.6, 4.25)), redMat);
  tailStripe.position.set(0, 5.2, 8.8);
  g.add(tailStripe);

  return g;
}

/** Iconic Dhaka WASA Excavator + Watching Crowd Set-Piece! */
export function buildDiggerSetPiece(): THREE.Group {
  const g = new THREE.Group();
  const yellow = getCachedLambert(0xe8a814);
  const dark = SHARED.wheelDark;
  const dirt = getCachedLambert(0x5c422a);

  // Treads + cab + boom arm
  const treads = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(2.1, 0.65, 3.2)), dark);
  treads.position.y = 0.35;
  const cab = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(1.75, 1.45, 2.2)), yellow);
  cab.position.set(0, 1.4, 0.2);
  cab.castShadow = true;
  const arm1 = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(0.32, 0.32, 3.0)), yellow);
  arm1.position.set(0, 2.35, -1.5);
  arm1.rotation.x = 0.45;
  const arm2 = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(0.28, 2.1, 0.28)), yellow);
  arm2.position.set(0, 1.75, -2.9);
  arm2.rotation.x = -0.25;
  const bucket = new THREE.Mesh(sharedGeo(new THREE.BoxGeometry(0.9, 0.7, 0.85)), dark);
  bucket.position.set(0, 0.65, -3.1);
  const mound = new THREE.Mesh(sharedGeo(new THREE.ConeGeometry(1.7, 1.0, 7)), dirt);
  mound.position.set(0, 0.5, -3.5);
  g.add(treads, cab, arm1, arm2, bucket, mound);

  // 3 fascinated Dhaka spectators standing around watching the excavator dig!
  const specs: [number, number, number][] = [
    [-2.0, -2.5, 0x2665b8],
    [-2.1, -4.1, 0xf2ebd9],
    [1.9, -3.2, 0x1c7a48],
  ];
  for (const [sx, sz, col] of specs) {
    const h = buildHuman(col, 0x252a34);
    h.group.position.set(sx, 0, sz);
    h.group.rotation.y = Math.atan2(-sx, -3.2 - sz);
    g.add(h.group);
  }
  return g;
}

// ---------------------------------------------------------------------------
// DHAKA ANIMALS (Cow & Goat) — face +Z matching HumanRig orientation
// ---------------------------------------------------------------------------

export interface AnimalRig {
  group: THREE.Group;
  legs: THREE.Mesh[];
  tail: THREE.Mesh;
  head: THREE.Group;
  kind: 'cow' | 'goat';
}

/** Stylized Dhaka Zebu Cow (white, brown-patched, or black-white) with animated legs, head & tail! */
export function buildCow(variant = 0): AnimalRig {
  const group = new THREE.Group();
  const palettes = [
    { body: 0xf2ede4, patch: 0xc9a882, hasPatch: false }, // Deshi creamy white
    { body: 0x8f4e27, patch: 0xf2ede4, hasPatch: true },  // Brown-patched
    { body: 0xf4f4f2, patch: 0x1c1c20, hasPatch: true },  // Black-and-white
  ];
  const pal = palettes[Math.abs(variant) % palettes.length];
  const bodyMat = getCachedLambert(pal.body);
  const patchMat = getCachedLambert(pal.patch);
  const hornMat = getCachedLambert(0xe6dcc8);
  const snoutMat = getCachedLambert(0xd4a49a);

  const body = new THREE.Mesh(SHARED.cowBodyGeo, bodyMat);
  body.position.set(0, 1.02, 0);
  body.castShadow = true;
  group.add(body);

  // Characteristic Deshi zebu shoulder hump
  const hump = new THREE.Mesh(SHARED.cowHumpGeo, bodyMat);
  hump.position.set(0, 1.42, 0.34);
  group.add(hump);

  if (pal.hasPatch) {
    const patch1 = new THREE.Mesh(SHARED.cowPatchGeo, patchMat);
    patch1.position.set(0, 1.08, -0.18);
    group.add(patch1);
  }

  // Red festive neck rope
  const collar = new THREE.Mesh(SHARED.cowCollarGeo, getCachedLambert(0xd11937));
  collar.position.set(0, 1.2, 0.72);
  group.add(collar);

  // Articulated head group (facing +Z)
  const head = new THREE.Group();
  head.position.set(0, 1.24, 0.8);
  const cranium = new THREE.Mesh(SHARED.cowHeadGeo, bodyMat);
  cranium.position.set(0, 0, 0.18);
  cranium.castShadow = true;
  const snout = new THREE.Mesh(SHARED.cowSnoutGeo, snoutMat);
  snout.position.set(0, -0.07, 0.44);
  head.add(cranium, snout);

  [-0.14, 0.14].forEach((ex) => {
    const eye = new THREE.Mesh(SHARED.eyeDot, SHARED.hair);
    eye.position.set(ex, 0.06, 0.38);
    const ear = new THREE.Mesh(SHARED.cowEarGeo, bodyMat);
    ear.position.set(ex * 1.9, 0.06, 0.08);
    ear.rotation.z = ex > 0 ? -0.35 : 0.35;
    const horn = new THREE.Mesh(SHARED.cowHornGeo, hornMat);
    horn.position.set(ex * 1.15, 0.24, 0.1);
    horn.rotation.z = ex > 0 ? -0.45 : 0.45;
    horn.rotation.x = 0.2;
    head.add(eye, ear, horn);
  });
  group.add(head);

  // 4 hip-pivoted animated legs [FL, FR, BL, BR]
  const legs: THREE.Mesh[] = [];
  const legCoords: [number, number][] = [
    [-0.25, 0.52],
    [0.25, 0.52],
    [-0.25, -0.52],
    [0.25, -0.52],
  ];
  for (const [lx, lz] of legCoords) {
    const leg = new THREE.Mesh(SHARED.cowLegGeo, bodyMat);
    leg.position.set(lx, 0.72, lz);
    leg.castShadow = true;
    const hoof = new THREE.Mesh(SHARED.cowHoofGeo, SHARED.wheelDark);
    leg.add(hoof);
    group.add(leg);
    legs.push(leg);
  }

  // Swaying tail with dark tuft
  const tail = new THREE.Mesh(SHARED.cowTailGeo, bodyMat);
  tail.position.set(0, 1.22, -0.78);
  tail.rotation.x = 0.2;
  const tuft = new THREE.Mesh(SHARED.cowTailTuftGeo, SHARED.hair);
  tail.add(tuft);
  group.add(tail);

  group.add(createContactShadow(1.3, 2.1));
  return { group, legs, tail, head, kind: 'cow' };
}

/** Smaller stylized Dhaka street goat (Black Bengal, brown, or spotted) with beard, horns & wagging tail! */
export function buildGoat(variant = 0): AnimalRig {
  const group = new THREE.Group();
  const palettes = [
    { body: 0x1e1e22, accent: 0x2f2f35 }, // Iconic Black Bengal goat
    { body: 0x8c5530, accent: 0xe8dcc8 }, // Brown & cream
    { body: 0xf0ece3, accent: 0x4a3b32 }, // White & dark accents
  ];
  const pal = palettes[Math.abs(variant) % palettes.length];
  const bodyMat = getCachedLambert(pal.body);
  const accentMat = getCachedLambert(pal.accent);
  const hornMat = getCachedLambert(0xd8cdb8);

  const body = new THREE.Mesh(SHARED.goatBodyGeo, bodyMat);
  body.position.set(0, 0.64, 0);
  body.castShadow = true;
  group.add(body);

  // Articulated head group (facing +Z)
  const head = new THREE.Group();
  head.position.set(0, 0.86, 0.44);
  const cranium = new THREE.Mesh(SHARED.goatHeadGeo, bodyMat);
  cranium.position.set(0, 0, 0.12);
  cranium.castShadow = true;
  const beard = new THREE.Mesh(SHARED.goatBeardGeo, accentMat);
  beard.position.set(0, -0.14, 0.22);
  beard.rotation.x = Math.PI;
  head.add(cranium, beard);

  [-0.085, 0.085].forEach((ex) => {
    const eye = new THREE.Mesh(SHARED.eyeDot, SHARED.hair);
    eye.position.set(ex, 0.03, 0.26);
    const ear = new THREE.Mesh(SHARED.goatEarGeo, bodyMat);
    ear.position.set(ex * 1.9, 0.05, 0.04);
    ear.rotation.z = ex > 0 ? -0.4 : 0.4;
    const horn = new THREE.Mesh(SHARED.goatHornGeo, hornMat);
    horn.position.set(ex * 0.9, 0.16, 0.05);
    horn.rotation.x = -0.35;
    horn.rotation.z = ex > 0 ? -0.2 : 0.2;
    head.add(eye, ear, horn);
  });
  group.add(head);

  // 4 hip-pivoted animated legs [FL, FR, BL, BR]
  const legs: THREE.Mesh[] = [];
  const legCoords: [number, number][] = [
    [-0.14, 0.3],
    [0.14, 0.3],
    [-0.14, -0.3],
    [0.14, -0.3],
  ];
  for (const [lx, lz] of legCoords) {
    const leg = new THREE.Mesh(SHARED.goatLegGeo, bodyMat);
    leg.position.set(lx, 0.46, lz);
    leg.castShadow = true;
    group.add(leg);
    legs.push(leg);
  }

  // Perky wagging tail
  const tail = new THREE.Mesh(SHARED.goatTailGeo, accentMat);
  tail.position.set(0, 0.8, -0.43);
  tail.rotation.x = -0.45;
  group.add(tail);

  group.add(createContactShadow(0.8, 1.25));
  return { group, legs, tail, head, kind: 'goat' };
}

// ---------------------------------------------------------------------------
// DHAKA ARCHITECTURAL & STREET PROPS
// ---------------------------------------------------------------------------

/** Iconic Dhaka corrugated tin-roof Tong tea stall with kettle, bananas, tungsten bulb, bench & 2 chatting uncles! */
export function buildTongTeaStall(variant = 0): THREE.Group {
  const group = new THREE.Group();
  const idx = Math.abs(variant) % 3;
  const wallColors = [0x3d6e66, 0x6b4528, 0x2d5478];
  const wallMat = getCachedLambert(wallColors[idx]);
  const tinMat = getCachedLambert(0x76828d);
  const tinRibMat = getCachedLambert(0x5b6670);
  const kettleRed = getCachedLambert(0xd41c2c);
  const bananaYellow = getCachedLambert(0xffd21f);
  const cupWhite = getCachedLambert(0xf5f2eb);

  // Wooden counter base & tabletop
  const counter = new THREE.Mesh(SHARED.tongCounterGeo, wallMat);
  counter.position.set(0, 0.47, 0);
  counter.castShadow = true;
  const counterTop = new THREE.Mesh(SHARED.tongCounterTopGeo, SHARED.wood);
  counterTop.position.set(0, 0.96, 0);
  group.add(counter, counterTop);

  // 4 wooden corner posts
  [
    [-1.12, 1.18, -0.56],
    [1.12, 1.18, -0.56],
    [-1.12, 1.18, 0.56],
    [1.12, 1.18, 0.56],
  ].forEach(([px, py, pz]) => {
    const post = new THREE.Mesh(SHARED.tongPostGeo, SHARED.wood);
    post.position.set(px, py, pz);
    group.add(post);
  });

  // Sloped corrugated tin roof with ribs
  const roofGroup = new THREE.Group();
  roofGroup.position.set(0, 2.38, 0.08);
  roofGroup.rotation.x = 0.14;
  const roofSheet = new THREE.Mesh(SHARED.tongRoofGeo, tinMat);
  roofSheet.castShadow = true;
  roofGroup.add(roofSheet);
  for (let r = -2; r <= 2; r++) {
    const rib = new THREE.Mesh(SHARED.tongRoofRibGeo, tinRibMat);
    rib.position.set(0, 0.045, r * 0.34);
    roofGroup.add(rib);
  }
  group.add(roofGroup);

  // Painted Tong signboard across front eaves
  let signMat = tongSignMatCache.get(idx);
  if (!signMat) {
    signMat = sharedMat(new THREE.MeshBasicMaterial({ map: createTongSignTexture(idx) }));
    tongSignMatCache.set(idx, signMat);
  }
  const sign = new THREE.Mesh(SHARED.tongSignGeo, signMat);
  sign.position.set(0, 2.15, 0.62);
  group.add(sign);

  // Red aluminum tea kettle + tea cups on the counter
  const kettle = new THREE.Mesh(SHARED.tongKettleGeo, kettleRed);
  kettle.position.set(-0.58, 1.13, 0.18);
  group.add(kettle);
  [-0.1, 0.18, 0.44].forEach((cx) => {
    const cup = new THREE.Mesh(SHARED.tongCupGeo, cupWhite);
    cup.position.set(cx, 1.04, 0.34);
    group.add(cup);
  });

  // Hanging yellow banana bunch (কলার ছড়ি) from front-right eave
  for (let b = 0; b < 5; b++) {
    const angle = (b - 2) * 0.28;
    const banana = new THREE.Mesh(SHARED.tongBananaGeo, bananaYellow);
    banana.position.set(0.82 + Math.sin(angle) * 0.12, 1.72 - Math.abs(b - 2) * 0.03, 0.56);
    banana.rotation.z = angle;
    group.add(banana);
  }

  // Glowing warm tungsten bulb under roof overhang
  const bulb = new THREE.Mesh(SHARED.tongBulbGeo, SHARED.tongBulbMat);
  bulb.position.set(0, 1.88, 0.52);
  group.add(bulb);

  // Wooden roadside bench + 2 seated Dhaka uncles chatting!
  const benchTop = new THREE.Mesh(SHARED.tongBenchTopGeo, SHARED.wood);
  benchTop.position.set(0, 0.44, 1.18);
  benchTop.castShadow = true;
  group.add(benchTop);
  [-0.85, 0.85].forEach((bx) => {
    const leg = new THREE.Mesh(SHARED.tongBenchLegGeo, SHARED.wood);
    leg.position.set(bx, 0.21, 1.18);
    group.add(leg);
  });

  const uncleSpecs: [number, number, number, boolean][] = [
    [-0.5, 0xede6d8, 0.32, true],  // White panjabi + tupi uncle
    [0.52, 0x3b6ea5, -0.35, false], // Blue shirt uncle
  ];
  for (const [ux, shirtHex, yaw, hasTupi] of uncleSpecs) {
    const uncle = new THREE.Group();
    uncle.position.set(ux, 0.48, 1.16);
    uncle.rotation.y = yaw;
    const uTorso = new THREE.Mesh(SHARED.humanTorso, getCachedLambert(shirtHex));
    uTorso.scale.setScalar(0.86);
    uTorso.position.y = 0.28;
    const uHead = new THREE.Mesh(SHARED.humanHead, SHARED.skin);
    uHead.position.y = 0.68;
    const uHeadwear = hasTupi
      ? new THREE.Mesh(SHARED.humanCap, cupWhite)
      : new THREE.Mesh(SHARED.humanHair, SHARED.hair);
    uHeadwear.position.y = hasTupi ? 0.8 : 0.7;
    const uCup = new THREE.Mesh(SHARED.tongCupGeo, cupWhite);
    uCup.position.set(0.18, 0.32, 0.2);
    uncle.add(uTorso, uHead, uHeadwear, uCup);
    group.add(uncle);
  }

  group.add(createContactShadow(3.1, 2.7));
  return group;
}

/** Iconic blue-and-white octagonal DMP Traffic Police Box with overhanging pitched roof! */
export function buildTrafficPoliceBox(): THREE.Group {
  const group = new THREE.Group();
  const dmpBlue = getCachedLambert(0x164ea8);
  const whiteMat = getCachedLambert(0xf4f7fb);
  const concreteMat = getCachedLambert(0x8c9298);

  if (!policeBoxMatCache) {
    policeBoxMatCache = sharedMat(new THREE.MeshLambertMaterial({ map: createPoliceBoxTexture() }));
  }

  const plinth = new THREE.Mesh(SHARED.policePlinthGeo, concreteMat);
  plinth.position.y = 0.14;
  group.add(plinth);

  const body = new THREE.Mesh(SHARED.policeBodyGeo, policeBoxMatCache);
  body.position.y = 1.4;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Crisp DMP blue trim bands & tinted 360-degree observation window band
  const lowerTrim = new THREE.Mesh(SHARED.policeTrimRingGeo, dmpBlue);
  lowerTrim.position.y = 0.36;
  const winBand = new THREE.Mesh(SHARED.policeWinBandGeo, SHARED.glassDark);
  winBand.position.y = 1.72;
  const upperTrim = new THREE.Mesh(SHARED.policeTrimRingGeo, dmpBlue);
  upperTrim.position.y = 2.46;
  group.add(lowerTrim, winBand, upperTrim);

  // White corner window mullions around the 8 faces
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const mullion = new THREE.Mesh(SHARED.policeMullionGeo, whiteMat);
    mullion.position.set(Math.cos(a) * 1.41, 1.72, Math.sin(a) * 1.41);
    mullion.rotation.y = -a;
    group.add(mullion);
  }

  // Overhanging white fascia eaves + blue octagonal pitched roof + blue beacon apex
  const eaves = new THREE.Mesh(SHARED.policeEavesGeo, whiteMat);
  eaves.position.y = 2.6;
  const roof = new THREE.Mesh(SHARED.policeRoofGeo, dmpBlue);
  roof.position.y = 3.04;
  roof.castShadow = true;
  const beacon = new THREE.Mesh(SHARED.policeBeaconGeo, SHARED.vipBlue);
  beacon.position.y = 3.48;
  group.add(eaves, roof, beacon);

  group.add(createContactShadow(3.6, 3.6));
  return group;
}

export interface TrafficSignalRig {
  group: THREE.Group;
  redBulb: THREE.Mesh;
  yellowBulb: THREE.Mesh;
  greenBulb: THREE.Mesh;
}

/** Overhead cantilevered Dhaka street traffic signal pole with independently controllable RGB lamp meshes! */
export function buildTrafficSignalPole(): TrafficSignalRig {
  const group = new THREE.Group();
  const poleMat = getCachedLambert(0x363b42);
  const concreteMat = getCachedLambert(0x8c9298);
  const whiteMat = getCachedLambert(0xf0f2f5);
  const housingMat = getCachedLambert(0x1b1d22);
  const borderYellow = getCachedLambert(0xffcb1f);

  const base = new THREE.Mesh(SHARED.sigBaseGeo, concreteMat);
  base.position.y = 0.225;
  group.add(base);

  const pole = new THREE.Mesh(SHARED.sigPoleGeo, poleMat);
  pole.position.y = 3.2;
  pole.castShadow = true;
  group.add(pole);

  // High-visibility Dhaka black-and-white lower pole bands
  [1.0, 1.75].forEach((by) => {
    const band = new THREE.Mesh(SHARED.sigBandGeo, whiteMat);
    band.position.y = by;
    group.add(band);
  });

  // Cantilevered horizontal overhead arm extending toward +X
  const arm = new THREE.Mesh(SHARED.sigArmGeo, poleMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(2.05, 6.08, 0);
  const brace = new THREE.Mesh(SHARED.sigBraceGeo, poleMat);
  brace.position.set(0.58, 5.62, 0);
  brace.rotation.z = Math.PI / 4;
  group.add(arm, brace);

  // Signal head housing + Dhaka yellow visibility border
  const headX = 3.25;
  const headY = 5.42;
  const border = new THREE.Mesh(SHARED.sigBorderGeo, borderYellow);
  border.position.set(headX, headY, 0);
  const housing = new THREE.Mesh(SHARED.sigHousingGeo, housingMat);
  housing.position.set(headX, headY, 0);
  housing.castShadow = true;
  group.add(border, housing);

  // Per-pole non-shared MeshBasicMaterial bulbs protruding subtly on both +Z & -Z faces
  const redBulb = new THREE.Mesh(SHARED.sigBulbGeo, new THREE.MeshBasicMaterial({ color: 0xff2222 }));
  redBulb.rotation.x = Math.PI / 2;
  redBulb.position.set(headX, headY + 0.44, 0);

  const yellowBulb = new THREE.Mesh(SHARED.sigBulbGeo, new THREE.MeshBasicMaterial({ color: 0x443508 }));
  yellowBulb.rotation.x = Math.PI / 2;
  yellowBulb.position.set(headX, headY, 0);

  const greenBulb = new THREE.Mesh(SHARED.sigBulbGeo, new THREE.MeshBasicMaterial({ color: 0x0a3d18 }));
  greenBulb.rotation.x = Math.PI / 2;
  greenBulb.position.set(headX, headY - 0.44, 0);

  group.add(redBulb, yellowBulb, greenBulb);

  // Sun visors above each bulb
  [headY + 0.6, headY + 0.16, headY - 0.28].forEach((vy) => {
    const visor = new THREE.Mesh(SHARED.sigVisorGeo, housingMat);
    visor.position.set(headX, vy, 0);
    group.add(visor);
  });

  return { group, redBulb, yellowBulb, greenBulb };
}

/** Iconic bright orange WASA traffic cone with reflective white collar (100% shared GPU resources). */
export function buildWasaCone(): THREE.Mesh {
  const cone = new THREE.Mesh(SHARED.wasaConeGeo, SHARED.wasaOrangeMat);
  cone.castShadow = true;

  const base = new THREE.Mesh(SHARED.wasaBaseGeo, SHARED.wheelDark);
  base.position.y = 0.03;
  cone.add(base);

  const stripe = new THREE.Mesh(SHARED.wasaStripeGeo, SHARED.wasaReflectMat);
  stripe.position.y = 0.42;
  cone.add(stripe);

  return cone;
}

/** Protruding Dhaka concrete apartment balcony with iron railings and optional hanging sari/lungi laundry! */
export function buildDhakaBalcony(width = 3.2, hasLaundry = true): THREE.Group {
  const group = new THREE.Group();
  const concreteMat = getCachedLambert(0xc6bfb4);
  const ironMat = SHARED.bumperDark;

  const slab = new THREE.Mesh(SHARED.balcSlabUnitGeo, concreteMat);
  slab.scale.x = width;
  slab.position.set(0, 0, 0.52);
  group.add(slab);

  // Front top & mid horizontal iron rails
  const topRail = new THREE.Mesh(SHARED.balcRailBarUnitGeo, ironMat);
  topRail.scale.x = width;
  topRail.position.set(0, 0.96, 1.0);
  const midRail = new THREE.Mesh(SHARED.balcRailBarUnitGeo, ironMat);
  midRail.scale.x = width;
  midRail.position.set(0, 0.52, 1.0);
  group.add(topRail, midRail);

  // Side return rails
  [-width / 2, width / 2].forEach((sx) => {
    const sideTop = new THREE.Mesh(SHARED.balcSideRailGeo, ironMat);
    sideTop.position.set(sx, 0.96, 0.5);
    const sideMid = new THREE.Mesh(SHARED.balcSideRailGeo, ironMat);
    sideMid.position.set(sx, 0.52, 0.5);
    group.add(sideTop, sideMid);
  });

  // Vertical iron balusters along front edge
  const postCount = Math.max(3, Math.round(width / 0.65) + 1);
  for (let i = 0; i < postCount; i++) {
    const px = -width / 2 + (i / (postCount - 1)) * width;
    const post = new THREE.Mesh(SHARED.balcPostGeo, ironMat);
    post.position.set(px, 0.5, 1.0);
    group.add(post);
  }

  // Optional colorful hanging Dhaka laundry (শাড়ি / লুঙ্গি) draped over the front rail!
  if (hasLaundry) {
    const clothPalette = [0xd92654, 0xf5b818, 0x169e9e, 0xc4208a, 0x1e8f4e];
    const seed = Math.abs(Math.round(width * 13));
    const count = width >= 2.6 ? 2 : 1;
    for (let c = 0; c < count; c++) {
      const col = clothPalette[(seed + c * 2) % clothPalette.length];
      const clothMat = getCachedDoubleSideLambert(col);
      const cx = count === 2 ? (c === 0 ? -width * 0.24 : width * 0.22) : 0;

      const fold = new THREE.Mesh(SHARED.balcClothTopGeo, clothMat);
      fold.position.set(cx, 0.98, 1.0);
      const sheet = new THREE.Mesh(SHARED.balcClothGeo, clothMat);
      sheet.position.set(cx, 0.52, 1.045);
      sheet.scale.y = c === 0 ? 1.0 : 0.78;
      group.add(fold, sheet);
    }
  }

  return group;
}

/** Iconic Dhaka tangled black ISP / utility cable coil bundle mounted on poles! */
export function buildCableCoil(): THREE.Group {
  const group = new THREE.Group();
  const wireMat = SHARED.wheelDark;
  const wireAltMat = SHARED.hair;
  const boxMat = getCachedLambert(0x5d646b);

  const ring1 = new THREE.Mesh(SHARED.cableRingBigGeo, wireMat);
  ring1.rotation.set(0.25, 0.3, 0.15);

  const ring2 = new THREE.Mesh(SHARED.cableRingBigGeo, wireAltMat);
  ring2.position.set(0.06, -0.05, 0.04);
  ring2.rotation.set(-0.35, 0.85, 0.4);

  const ring3 = new THREE.Mesh(SHARED.cableRingMidGeo, wireMat);
  ring3.position.set(-0.08, 0.06, -0.05);
  ring3.rotation.set(0.6, -0.45, 0.2);

  const ring4 = new THREE.Mesh(SHARED.cableRingSmallGeo, wireAltMat);
  ring4.position.set(0.04, 0.1, 0.08);
  ring4.rotation.set(0.95, 0.2, -0.5);

  const junctionBox = new THREE.Mesh(SHARED.cableBoxGeo, boxMat);
  junctionBox.position.set(0, -0.08, 0.16);

  group.add(ring1, ring2, ring3, ring4, junctionBox);
  return group;
}

/** Compact roadside pink-magenta bKash / Flexiload umbrella booth with standee! */
export function buildBkashBooth(): THREE.Group {
  const group = new THREE.Group();

  // Compact magenta-draped table + white tabletop
  const table = new THREE.Mesh(SHARED.bkashTableGeo, SHARED.bkashMagentaMat);
  table.position.set(0, 0.38, 0);
  table.castShadow = true;
  const top = new THREE.Mesh(SHARED.bkashTopGeo, SHARED.bkashWhiteMat);
  top.position.set(0, 0.78, 0);
  group.add(table, top);

  // Central umbrella pole + bright magenta bKash umbrella canopy
  const pole = new THREE.Mesh(SHARED.stallPole, SHARED.chromeMat);
  pole.position.set(0, 1.32, 0);
  const umbrella = new THREE.Mesh(SHARED.bkashUmbGeo, SHARED.bkashMagentaMat);
  umbrella.position.set(0, 2.42, 0);
  umbrella.castShadow = true;
  group.add(pole, umbrella);

  // Roadside flexiload / bKash vertical standee next to table
  const standee = new THREE.Mesh(SHARED.bkashStandeeGeo, SHARED.bkashMagentaMat);
  standee.position.set(0.92, 0.69, 0.18);
  standee.castShadow = true;
  const standeeBand = new THREE.Mesh(SHARED.bkashStandeeBandGeo, SHARED.bkashWhiteMat);
  standeeBand.position.set(0.92, 1.05, 0.18);
  const standeeFoot = new THREE.Mesh(SHARED.bkashStandeeFootGeo, SHARED.bumperDark);
  standeeFoot.position.set(0.92, 0.03, 0.18);
  group.add(standee, standeeBand, standeeFoot);

  // Small red plastic stool behind table
  const stool = new THREE.Mesh(SHARED.bkashStoolGeo, getCachedLambert(0xd91c2b));
  stool.position.set(0, 0.22, -0.68);
  group.add(stool);

  group.add(createContactShadow(2.2, 1.8));
  return group;
}
