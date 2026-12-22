import * as THREE from 'three';

export type QualityTier = 'auto' | 'potato' | 'low' | 'medium' | 'high';
export type ResolvedQuality = 'potato' | 'low' | 'medium' | 'high';

export interface QualityConfig {
  tier: ResolvedQuality;
  maxDpr: number;
  shadows: boolean;
  shadowMapSize: number;
  shadowType: THREE.ShadowMapType;
  farPlane: number;
  trafficCount: number;
  rainCount: number;
  maxParticles: number;
  usePointLights: boolean;
  useSpotLight: boolean;
  useSkyShader: boolean;
  useWaterShader: boolean;
  useBayShader: boolean;
  useWetRoadShader: boolean;
  minimapEveryNFrames: number;
  anisotropy: number;
}

export const QUALITY_PRESETS: Record<ResolvedQuality, QualityConfig> = {
  potato: {
    tier: 'potato',
    maxDpr: 0.72,
    shadows: false,
    shadowMapSize: 256,
    shadowType: THREE.BasicShadowMap,
    farPlane: 175,
    trafficCount: 12,
    rainCount: 220,
    maxParticles: 36,
    usePointLights: false,
    useSpotLight: false,
    useSkyShader: false,
    useWaterShader: false,
    useBayShader: false,
    useWetRoadShader: false,
    minimapEveryNFrames: 4,
    anisotropy: 1,
  },
  low: {
    tier: 'low',
    maxDpr: 0.95,
    shadows: false,
    shadowMapSize: 512,
    shadowType: THREE.BasicShadowMap,
    farPlane: 230,
    trafficCount: 15,
    rainCount: 450,
    maxParticles: 64,
    usePointLights: false,
    useSpotLight: true,
    useSkyShader: true,
    useWaterShader: false,
    useBayShader: true,
    useWetRoadShader: false,
    minimapEveryNFrames: 3,
    anisotropy: 2,
  },
  medium: {
    tier: 'medium',
    maxDpr: 1.35,
    shadows: true,
    shadowMapSize: 1024,
    shadowType: THREE.PCFShadowMap,
    farPlane: 310,
    trafficCount: 18,
    rainCount: 750,
    maxParticles: 96,
    usePointLights: true,
    useSpotLight: true,
    useSkyShader: true,
    useWaterShader: true,
    useBayShader: true,
    useWetRoadShader: true,
    minimapEveryNFrames: 2,
    anisotropy: 4,
  },
  high: {
    tier: 'high',
    maxDpr: 2.0,
    shadows: true,
    shadowMapSize: 2048,
    shadowType: THREE.PCFSoftShadowMap,
    farPlane: 400,
    trafficCount: 22,
    rainCount: 1200,
    maxParticles: 140,
    usePointLights: true,
    useSpotLight: true,
    useSkyShader: true,
    useWaterShader: true,
    useBayShader: true,
    useWetRoadShader: true,
    minimapEveryNFrames: 1,
    anisotropy: 8,
  },
};

/** Inspects WebGL renderer string, CPU cores, and device memory to pick the ideal starting tier. */
export function detectBestQuality(gl: WebGLRenderingContext | WebGL2RenderingContext): ResolvedQuality {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '').toLowerCase() : '';
    const cores = navigator.hardwareConcurrency || 4;
    const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory || 4;
    const isMobile = /android|iphone|ipad|mobile/i.test(navigator.userAgent);

    // Software rasterizers or ancient integrated GPUs -> Potato
    if (/swiftshader|llvmpipe|software|mesa|microsoft basic|intel.*hd.*(2000|3000|4000|4400)|mali-400|adreno 3/.test(gpu)) {
      return 'potato';
    }
    if (mem <= 2 || cores <= 2) return 'potato';
    if (isMobile || /intel.*uhd|intel.*hd|vega 3|mali-g5|adreno 5/.test(gpu)) return 'low';
    if (/rtx|radeon rx|gtx 16|gtx 20|gtx 30|gtx 40|apple m[1-4]|arc a/.test(gpu) && cores >= 6) {
      return 'high';
    }
    return 'medium';
  } catch {
    return 'medium';
  }
}

export function stepDownTier(tier: ResolvedQuality): ResolvedQuality {
  if (tier === 'high') return 'medium';
  if (tier === 'medium') return 'low';
  return 'potato';
}

export function stepUpTier(tier: ResolvedQuality): ResolvedQuality {
  if (tier === 'potato') return 'low';
  if (tier === 'low') return 'medium';
  return 'high';
}

/** Recursively disposes GPU geometries and non-shared materials when tearing down temporary objects */
export function disposeHierarchy(obj: THREE.Object3D, skipShared = true) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry && !(skipShared && mesh.geometry.userData?.shared)) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => {
        if (m && !(skipShared && m.userData?.shared)) m.dispose();
      });
    } else if (mat && !(skipShared && mat.userData?.shared)) {
      mat.dispose();
    }
  });
}
