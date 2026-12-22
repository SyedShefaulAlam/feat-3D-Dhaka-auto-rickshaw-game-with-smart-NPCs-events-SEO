import * as THREE from 'three';
import { HumanRig, HumanStyle } from './models';

export type TrafficKind =
  | 'bus'
  | 'truck'
  | 'leguna'
  | 'microbus'
  | 'police'
  | 'ambulance'
  | 'wedding'
  | 'car'
  | 'vip'
  | 'cng'
  | 'bike'
  | 'rickshaw';

export interface TrafficAiState {
  targetLaneX: number;
  laneChangeTimer: number;
  blinkerDir: -1 | 0 | 1;
  braking: boolean;
  curbStopTimer: number;
  racingBoost: number;
  nearMissed: boolean;
}

export interface SmartTrafficEntity extends TrafficAiState {
  kind: TrafficKind;
  mesh: THREE.Group;
  dangerRing?: THREE.Mesh;
  x: number;
  z: number;
  speed: number;
  halfW: number;
  halfL: number;
  hitCount: number;
  hitCooldown: number;
  vx: number;
  vz: number;
  rotVel: number;
  baseValue: number;
}

export interface SmartPedEntity {
  rig: HumanRig;
  style: HumanStyle;
  x: number;
  z: number;
  vx: number;
  vz: number;
  jaywalker: boolean;
  knockedDown: boolean;
  knockTimer: number;
  starsGroup: THREE.Group;
  phase: number;
  filmingTimer: number;
  filmTargetX: number;
  filmTargetZ: number;
  scatterTimer: number;
  baraatDance?: boolean;
  cheered?: boolean;
}

const LEFT_LANES = [-10.8, -7.4, -3.6];
const RIGHT_LANES = [3.6, 7.4, 10.8];
const LANE_WEAVE_KINDS = new Set<TrafficKind>(['cng', 'bike', 'car', 'microbus']);

export function createDefaultTrafficAiState(laneX: number, kind: TrafficKind): TrafficAiState {
  return {
    targetLaneX: laneX,
    laneChangeTimer: 0,
    blinkerDir: 0,
    braking: false,
    curbStopTimer: kind === 'leguna' ? -(4 + Math.random() * 7) : 0,
    racingBoost: 0,
    nearMissed: false,
  };
}

function findNearestLaneIndex(lanes: number[], x: number): number {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < lanes.length; i++) {
    const d = Math.abs(lanes[i] - x);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function isLaneClear(
  traffic: SmartTrafficEntity[],
  selfIndex: number,
  candX: number,
  z: number,
  clearHalfZ = 16
): boolean {
  for (let k = 0; k < traffic.length; k++) {
    if (k === selfIndex) continue;
    const o = traffic[k];
    if (Math.abs(o.x - candX) < 2.0 && Math.abs(o.z - z) < clearHalfZ) {
      return false;
    }
  }
  return true;
}

function computeLocalBlinkerDir(dxWorld: number, movingNegZ: boolean): -1 | 0 | 1 {
  if (Math.abs(dxWorld) < 0.15) return 0;
  // Local -X is left when facing -Z (rot.y = 0); when facing +Z (rot.y = PI), local -X is world +X.
  const worldRightIsLocalRight = movingNegZ;
  if (dxWorld > 0) return worldRightIsLocalRight ? 1 : -1;
  return worldRightIsLocalRight ? -1 : 1;
}

/**
 * Steps Dhaka smart traffic AI:
 * - Dynamic lane changes with 0.6s amber blinkers & subtle yaw weave
 * - Dhaka bus racing (+25% side-by-side bus boost)
 * - Leguna periodic curb stops with double hazard blinkers
 * - Ambulance traffic-parting & red/blue roof strobes (ambulance + police)
 * - Dynamic bright/dim brake lights
 */
export function stepSmartTraffic(
  traffic: SmartTrafficEntity[],
  dt: number,
  elapsed: number
): void {
  const vxDamp = Math.exp(-2.8 * dt);
  const vzDamp = Math.exp(-2.2 * dt);
  const rotDamp = Math.exp(-3.4 * dt);
  const blinkOn = Math.floor(elapsed * 6.5) % 2 === 0;
  const strobeFlip = Math.floor(elapsed * 9.5) % 2 === 0;

  // 1. Detect side-by-side Dhaka Bus Racing ("বাসের পাল্লাপাল্লি")
  for (let i = 0; i < traffic.length; i++) {
    const a = traffic[i];
    if (a.kind !== 'bus') {
      if (a.racingBoost > 0) a.racingBoost = Math.max(0, a.racingBoost - dt * 0.4);
      continue;
    }
    let racing = false;
    for (let j = 0; j < traffic.length; j++) {
      if (i === j) continue;
      const b = traffic[j];
      if (b.kind !== 'bus') continue;
      if (Math.sign(a.speed) !== Math.sign(b.speed)) continue;
      const dx = Math.abs(a.x - b.x);
      const dz = Math.abs(a.z - b.z);
      if (dz < 28 && dx > 2.2 && dx < 5.6) {
        racing = true;
        break;
      }
    }
    const targetBoost = racing ? 0.25 : 0;
    a.racingBoost += (targetBoost - a.racingBoost) * Math.min(1, dt * 4.5);
  }

  // 2. Ambulance siren parts nearby NPC traffic ahead in the same lane
  for (let i = 0; i < traffic.length; i++) {
    const amb = traffic[i];
    if (amb.kind !== 'ambulance') continue;
    const ambNegZ = amb.speed < 0;
    const lanes = amb.x < 0 ? LEFT_LANES : RIGHT_LANES;
    for (let j = 0; j < traffic.length; j++) {
      if (i === j) continue;
      const other = traffic[j];
      if (other.kind === 'ambulance' || other.kind === 'wedding') continue;
      if (Math.sign(other.speed) !== Math.sign(amb.speed)) continue;
      if (Math.sign(other.x) !== Math.sign(amb.x)) continue;
      const aheadGap = ambNegZ ? amb.z - other.z : other.z - amb.z;
      if (aheadGap > 2 && aheadGap < 34 && Math.abs(other.x - amb.x) < 2.2) {
        if (other.laneChangeTimer <= 0 && Math.abs(other.targetLaneX - other.x) < 0.4) {
          const curIdx = findNearestLaneIndex(lanes, other.x);
          const candidates = [curIdx - 1, curIdx + 1].filter((idx) => idx >= 0 && idx < lanes.length);
          for (const ci of candidates) {
            if (isLaneClear(traffic, j, lanes[ci], other.z, 12)) {
              other.targetLaneX = lanes[ci];
              other.laneChangeTimer = 0.25;
              other.blinkerDir = computeLocalBlinkerDir(lanes[ci] - other.x, other.speed < 0);
              break;
            }
          }
        }
      }
    }
  }

  // 3. Per-vehicle AI, following distance, lane weave, leguna curb stops, and lights
  for (let i = 0; i < traffic.length; i++) {
    const t = traffic[i];
    if (t.hitCooldown > 0) t.hitCooldown = Math.max(0, t.hitCooldown - dt);

    const movingNegZ = t.speed < 0;
    const isWrongWayBike = t.kind === 'bike' && ((t.x < 0 && t.speed > 0) || (t.x > 0 && t.speed < 0));
    const lanes = t.x < 0 ? LEFT_LANES : RIGHT_LANES;
    const cruiseSpeed = t.speed * (1 + t.racingBoost);

    let moveSpeed = cruiseSpeed;
    let blockedAhead = false;
    t.braking = false;

    // Check lead vehicle in same lane
    for (let j = 0; j < traffic.length; j++) {
      if (i === j) continue;
      const other = traffic[j];
      if (Math.abs(other.x - t.x) < 1.85 && Math.sign(other.speed) === Math.sign(t.speed)) {
        const gap = movingNegZ ? t.z - other.z : other.z - t.z;
        const safeGap = t.halfL + other.halfL + 4.5;
        if (gap > 0 && gap < 18 && Math.abs(other.speed) < Math.abs(cruiseSpeed) - 0.6) {
          blockedAhead = true;
        }
        if (gap > 0 && gap < safeGap) {
          const otherSpeed = other.speed * (1 + other.racingBoost);
          const clamped = movingNegZ ? Math.max(moveSpeed, otherSpeed) : Math.min(moveSpeed, otherSpeed);
          if (Math.abs(clamped) < Math.abs(moveSpeed) - 0.4) {
            t.braking = true;
          }
          moveSpeed = clamped;
        }
      }
    }

    // Leguna periodic curb stops on left carriageway (pull to x = -11.4, pause 2.2s with hazards)
    let hazardsOn = false;
    if (t.kind === 'leguna' && movingNegZ && t.x < 0 && t.hitCooldown <= 0) {
      if (t.curbStopTimer < 0) {
        t.curbStopTimer += dt;
        if (t.curbStopTimer >= 0) {
          t.curbStopTimer = 2.2;
          t.targetLaneX = -11.4;
          t.laneChangeTimer = 0.45;
          t.blinkerDir = -1;
        }
      } else if (t.curbStopTimer > 0) {
        hazardsOn = true;
        t.targetLaneX = -11.4;
        if (Math.abs(t.x - -11.4) < 0.65) {
          t.curbStopTimer -= dt;
          moveSpeed *= 0.12;
          t.braking = true;
        } else {
          moveSpeed *= 0.55;
          t.braking = true;
        }
        if (t.curbStopTimer <= 0) {
          t.curbStopTimer = -(9 + Math.random() * 8);
          t.targetLaneX = isLaneClear(traffic, i, -7.4, t.z, 14) ? -7.4 : -10.8;
          t.laneChangeTimer = 0.5;
          t.blinkerDir = 1;
          hazardsOn = false;
        }
      }
    }

    // Dynamic lane change initiation for CNGs, bikes, cars, and microbuses
    if (
      !hazardsOn &&
      !isWrongWayBike &&
      t.hitCooldown <= 0 &&
      LANE_WEAVE_KINDS.has(t.kind) &&
      blockedAhead &&
      t.laneChangeTimer <= 0 &&
      Math.abs(t.targetLaneX - t.x) < 0.35
    ) {
      const curIdx = findNearestLaneIndex(lanes, t.x);
      const candIndices =
        curIdx === 1
          ? Math.random() < 0.5
            ? [0, 2]
            : [2, 0]
          : curIdx === 0
            ? [1]
            : [1];
      for (const ci of candIndices) {
        const candX = lanes[ci];
        if (isLaneClear(traffic, i, candX, t.z, 16)) {
          t.targetLaneX = candX;
          t.laneChangeTimer = 0.6;
          t.blinkerDir = computeLocalBlinkerDir(candX - t.x, movingNegZ);
          break;
        }
      }
    }

    // Execute lane-change blinker delay & smooth lateral weave
    let weaveYawOffset = 0;
    if (t.laneChangeTimer > 0) {
      t.laneChangeTimer = Math.max(0, t.laneChangeTimer - dt);
    } else if (Math.abs(t.targetLaneX - t.x) > 0.08 && t.hitCooldown <= 0) {
      const dx = t.targetLaneX - t.x;
      const latSpeed = t.kind === 'bike' || t.kind === 'cng' ? 4.4 : 3.2;
      const step = Math.sign(dx) * Math.min(Math.abs(dx), latSpeed * dt);
      t.x += step;
      // Subtle steering yaw angle during weave
      const dirSign = movingNegZ ? -1 : 1;
      weaveYawOffset = Math.max(-0.18, Math.min(0.18, dx * 0.095)) * dirSign;
      if (!hazardsOn) {
        t.blinkerDir = computeLocalBlinkerDir(dx, movingNegZ);
      }
    } else if (!hazardsOn && Math.abs(t.targetLaneX - t.x) <= 0.08) {
      t.blinkerDir = 0;
    }

    // Apply physics movement & damping
    t.z += (moveSpeed + t.vz) * dt;
    t.x += t.vx * dt;
    t.vx *= vxDamp;
    t.vz *= vzDamp;
    t.rotVel *= rotDamp;
    t.mesh.position.set(t.x, 0, t.z);

    if (Math.abs(t.rotVel) > 0.15 || t.hitCooldown > 0) {
      t.mesh.rotation.y += t.rotVel * dt;
    } else {
      const baseYaw = movingNegZ ? 0 : Math.PI;
      const targetYaw = baseYaw + weaveYawOffset;
      t.mesh.rotation.y += (targetYaw - t.mesh.rotation.y) * Math.min(1, dt * 8);
    }

    // Update vehicle brake lights (0xff2222 when braking vs 0x771111 dim)
    const brakeLights = t.mesh.userData.brakeLights as THREE.Mesh[] | undefined;
    if (brakeLights) {
      const brakeHex = t.braking ? 0xff2222 : 0x771111;
      for (let b = 0; b < brakeLights.length; b++) {
        (brakeLights[b].material as THREE.MeshBasicMaterial).color.setHex(brakeHex);
      }
    }

    // Update turn signals / Leguna hazard lights
    const turnL = t.mesh.userData.turnSignalL as THREE.Mesh | undefined;
    const turnR = t.mesh.userData.turnSignalR as THREE.Mesh | undefined;
    if (turnL && turnR) {
      if (hazardsOn) {
        turnL.visible = blinkOn;
        turnR.visible = blinkOn;
      } else {
        turnL.visible = t.blinkerDir === -1 && blinkOn;
        turnR.visible = t.blinkerDir === 1 && blinkOn;
      }
    }

    // Alternate emergency roof strobes on Ambulance & Police vehicles
    if (t.kind === 'ambulance' || t.kind === 'police') {
      const strobeL = t.mesh.userData.strobeL as THREE.Mesh | undefined;
      const strobeR = t.mesh.userData.strobeR as THREE.Mesh | undefined;
      if (strobeL && strobeR) {
        (strobeL.material as THREE.MeshBasicMaterial).color.setHex(strobeFlip ? 0xff1e27 : 0x3b070a);
        (strobeR.material as THREE.MeshBasicMaterial).color.setHex(strobeFlip ? 0x0a1c42 : 0x2e7bff);
      }
    }
  }
}

/**
 * Triggers nearby footpath pedestrians within `radius` (default 22m) of a crash
 * to stop walking, face the crash, raise their smartphone, and film 4K Reels!
 */
export function triggerCrashFilming(
  peds: SmartPedEntity[],
  crashX: number,
  crashZ: number,
  radius = 22
): number {
  let count = 0;
  for (let i = 0; i < peds.length; i++) {
    const ped = peds[i];
    if (ped.knockedDown || ped.jaywalker || ped.baraatDance) continue;
    if (ped.style === 'protester' || ped.style === 'hawker') continue;
    const dist = Math.hypot(ped.x - crashX, ped.z - crashZ);
    if (dist <= radius) {
      ped.filmingTimer = 4.5;
      ped.filmTargetX = crashX;
      ped.filmTargetZ = crashZ;
      ped.scatterTimer = 0;
      count++;
    }
  }
  return count;
}

/**
 * Scatters nearby ambient pedestrians away from a Sound Bomb (`B`) blast!
 */
export function triggerSoundBombScatter(
  peds: SmartPedEntity[],
  originX: number,
  originZ: number,
  radius = 24
): number {
  let scattered = 0;
  for (let i = 0; i < peds.length; i++) {
    const ped = peds[i];
    if (ped.knockedDown) continue;
    const dx = ped.x - originX;
    const dz = ped.z - originZ;
    const dist = Math.hypot(dx, dz);
    if (dist <= radius) {
      ped.filmingTimer = 0;
      ped.scatterTimer = 1.35;
      const awayX = dx >= 0 ? 1 : -1;
      const awayZ = dz >= 0 ? 1 : -1;
      ped.vx = awayX * (ped.jaywalker ? 6.5 : 3.2);
      ped.vz = ped.jaywalker ? awayZ * 1.4 : awayZ * 4.5;
      ped.rig.leftArm.rotation.x = -2.6;
      ped.rig.rightArm.rotation.x = -2.6;
      if (ped.rig.phoneMesh) ped.rig.phoneMesh.visible = false;
      scattered++;
    }
  }
  return scattered;
}

/**
 * Steps a smart Dhaka pedestrian:
 * - Automatic umbrella visibility in `'rain'` weather (non-protester / non-hawker / non-baraat)
 * - 4K crash-filming Reels behavior (face crash, raise rightArm + glowing phoneMesh)
 * - Sound Bomb jump/scatter panic
 * - Festive Wedding Baraat dancing
 * - Regular jaywalker / footpath locomotion
 */
export function stepSmartPedestrian(
  ped: SmartPedEntity,
  dt: number,
  elapsed: number,
  weather: 'sunny' | 'fog' | 'rain'
): void {
  // Umbrella auto-toggle during rain for regular/tupi/burqa/filmer/umbrella pedestrians
  if (ped.rig.umbrellaGroup) {
    const eligibleForUmbrella =
      ped.style !== 'protester' && ped.style !== 'hawker' && ped.style !== 'baraat';
    ped.rig.umbrellaGroup.visible =
      !ped.knockedDown && eligibleForUmbrella && (weather === 'rain' || ped.style === 'umbrella');
  }

  if (ped.knockedDown) {
    ped.knockTimer += dt;
    ped.rig.group.rotation.x = -Math.PI / 2;
    ped.rig.group.position.set(ped.x, 0.22, ped.z);
    ped.starsGroup.visible = true;
    ped.starsGroup.position.set(ped.x, 0.85, ped.z - 0.55);
    ped.starsGroup.rotation.y = elapsed * 5.2;
    if (ped.rig.phoneMesh) ped.rig.phoneMesh.visible = false;
    return;
  }

  ped.starsGroup.visible = false;

  // Sound Bomb jump & scatter reaction
  if (ped.scatterTimer > 0) {
    ped.scatterTimer = Math.max(0, ped.scatterTimer - dt);
    const hop = Math.sin((ped.scatterTimer / 1.35) * Math.PI) * 0.65;
    ped.x += ped.vx * dt;
    ped.z += ped.vz * dt;
    if (!ped.jaywalker && !ped.baraatDance) {
      // Keep footpath pedestrians bounded near the footpath
      const side = ped.x >= 0 ? 1 : -1;
      ped.x = side * Math.max(13.6, Math.min(16.6, Math.abs(ped.x)));
    } else {
      ped.x = Math.max(-13.8, Math.min(13.8, ped.x));
    }
    const baseY = ped.jaywalker || ped.baraatDance ? 0.02 : 0.26;
    ped.rig.group.position.set(ped.x, baseY + hop, ped.z);
    ped.rig.group.rotation.y = Math.atan2(ped.vx, ped.vz);
    const panic = Math.sin(elapsed * 20 + ped.phase) * 0.8;
    ped.rig.leftLeg.rotation.x = panic;
    ped.rig.rightLeg.rotation.x = -panic;
    ped.rig.leftArm.rotation.x = -2.5 + panic * 0.25;
    ped.rig.rightArm.rotation.x = -2.5 - panic * 0.25;
    if (ped.rig.phoneMesh) ped.rig.phoneMesh.visible = false;
    // Restore normal walk speed once scatter completes
    if (ped.scatterTimer <= 0 && !ped.baraatDance) {
      if (ped.jaywalker) {
        ped.vx = ped.x >= 0 ? -1.9 : 1.9;
        ped.vz = 0;
      } else {
        ped.vx = 0;
        ped.vz = ped.vz >= 0 ? 1.8 : -1.8;
      }
    }
    return;
  }

  // Festive Wedding Baraat procession dancers!
  if (ped.baraatDance) {
    ped.z += ped.vz * dt;
    const bounce = Math.abs(Math.sin(elapsed * 8.5 + ped.phase)) * 0.26;
    const sway = Math.sin(elapsed * 4.2 + ped.phase) * 0.35;
    ped.rig.group.position.set(ped.x + sway * 0.35, 0.03 + bounce, ped.z);
    ped.rig.group.rotation.y = Math.PI + sway * 0.6;
    const armDance = Math.sin(elapsed * 11 + ped.phase) * 0.45;
    ped.rig.leftArm.rotation.x = -2.35 + armDance;
    ped.rig.rightArm.rotation.x = -2.35 - armDance;
    ped.rig.leftLeg.rotation.x = Math.sin(elapsed * 8.5 + ped.phase) * 0.55;
    ped.rig.rightLeg.rotation.x = -Math.sin(elapsed * 8.5 + ped.phase) * 0.55;
    if (ped.rig.phoneMesh) ped.rig.phoneMesh.visible = false;
    return;
  }

  // Crash-filming 4K Reels bystander mode!
  if (ped.filmingTimer > 0) {
    ped.filmingTimer = Math.max(0, ped.filmingTimer - dt);
    ped.rig.group.position.set(ped.x, ped.jaywalker ? 0.02 : 0.26, ped.z);
    ped.rig.group.rotation.y = Math.atan2(ped.filmTargetX - ped.x, ped.filmTargetZ - ped.z);
    ped.rig.leftLeg.rotation.x = 0;
    ped.rig.rightLeg.rotation.x = 0;
    ped.rig.leftArm.rotation.x = 0;
    ped.rig.rightArm.rotation.x = -1.55 + Math.sin(elapsed * 3.8 + ped.phase) * 0.06;
    if (ped.rig.phoneMesh) ped.rig.phoneMesh.visible = true;
    return;
  }

  // Normal footpath or jaywalker locomotion
  if (ped.rig.phoneMesh) {
    ped.rig.phoneMesh.visible = ped.style === 'filmer';
  }

  if (ped.jaywalker) {
    ped.x += ped.vx * dt;
    if (ped.x > 13.4) ped.vx = -Math.abs(ped.vx);
    if (ped.x < -13.4) ped.vx = Math.abs(ped.vx);
    const targetMag = 1.9;
    const curMag = Math.abs(ped.vx);
    if (curMag > targetMag) ped.vx = Math.sign(ped.vx) * Math.max(targetMag, curMag - 6 * dt);
    ped.rig.group.rotation.y = ped.vx >= 0 ? Math.PI / 2 : -Math.PI / 2;
    ped.rig.group.position.set(ped.x, 0.02, ped.z);
  } else {
    ped.z += ped.vz * dt;
    ped.rig.group.rotation.y = ped.vz >= 0 ? 0 : Math.PI;
    ped.rig.group.position.set(ped.x, 0.26, ped.z);
  }

  const stride = Math.sin(elapsed * 7 + ped.phase) * 0.55;
  ped.rig.leftLeg.rotation.x = stride;
  ped.rig.rightLeg.rotation.x = -stride;
  ped.rig.leftArm.rotation.x = -stride * 0.5;
  if (ped.style === 'filmer') {
    ped.rig.rightArm.rotation.x = -1.45;
  } else if (ped.style !== 'protester') {
    ped.rig.rightArm.rotation.x = stride * 0.5;
  }
}

/**
 * Flanking Mob AI chase target:
 * - Even-indexed chasers chase `(px, pz)` directly.
 * - Odd-indexed flankers aim ahead of the player's forward vector `(px + fwdX * 3.5, pz + fwdZ * 3.5)`
 *   until within 3.8m, then converge directly to grab the auto!
 */
export function computeMobChaseTarget(
  mobIndex: number,
  px: number,
  pz: number,
  fwdX: number,
  fwdZ: number,
  mobX?: number,
  mobZ?: number
): { x: number; z: number } {
  if (mobIndex % 2 === 0) {
    return { x: px, z: pz };
  }
  if (mobX !== undefined && mobZ !== undefined && Math.hypot(px - mobX, pz - mobZ) < 3.8) {
    return { x: px, z: pz };
  }
  return {
    x: Math.max(-14.5, Math.min(14.5, px + fwdX * 3.5)),
    z: pz + fwdZ * 3.5,
  };
}
