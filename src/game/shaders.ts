import * as THREE from 'three';

export interface SkyDomeHandle {
  mesh: THREE.Mesh;
  uniforms: {
    uTopColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uTime: { value: number };
    uNight: { value: number };
    uCloudCover: { value: number };
  };
}

/** Procedural Atmospheric Dhaka Sky Dome GLSL Shader (Rayleigh horizon, sun/moon halo, soft clouds, stars) */
export function createSkyDome(): SkyDomeHandle {
  const uniforms = {
    uTopColor: { value: new THREE.Color(0x6ea8d8) },
    uHorizonColor: { value: new THREE.Color(0xead9be) },
    uSunColor: { value: new THREE.Color(0xfff1c9) },
    uSunDir: { value: new THREE.Vector3(0.45, 0.42, -0.78).normalize() },
    uTime: { value: 0 },
    uNight: { value: 0 },
    uCloudCover: { value: 0.38 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      precision mediump float;
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform float uNight;
      uniform float uCloudCover;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        v += 0.55 * noise(p);
        v += 0.30 * noise(p * 2.13 + vec2(3.1, 1.7));
        v += 0.15 * noise(p * 4.27 + vec2(1.4, 5.2));
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);

        // Smooth sky gradient with warm urban Dhaka horizon haze
        float grad = pow(h, 0.52);
        vec3 col = mix(uHorizonColor, uTopColor, grad);

        // Sun / Moon disc + atmospheric Mie glow
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float sunGlow = pow(sunDot, 7.0) * 0.42 + pow(sunDot, 48.0) * 0.55;
        float sunDisc = smoothstep(0.9965, 0.999, sunDot);
        col += uSunColor * (sunGlow + sunDisc * 1.15);

        // Soft drifting Dhaka monsoon clouds overhead
        if (dir.y > 0.03) {
          vec2 uv = dir.xz / (dir.y + 0.18) * 1.35 + vec2(uTime * 0.015, uTime * 0.008);
          float c = fbm(uv);
          float cloudMask = smoothstep(1.0 - uCloudCover, 0.92, c) * smoothstep(0.03, 0.22, dir.y);
          vec3 cloudCol = mix(vec3(0.96, 0.94, 0.9), vec3(0.18, 0.24, 0.34), uNight);
          cloudCol = mix(cloudCol, uSunColor, pow(sunDot, 3.0) * 0.35);
          col = mix(col, cloudCol, cloudMask * 0.58);
        }

        // Twinkling stars at night
        if (uNight > 0.25 && dir.y > 0.12) {
          vec2 starCell = floor(dir.xz / (dir.y + 0.08) * 65.0);
          float s = hash(starCell);
          if (s > 0.992) {
            float twinkle = 0.55 + 0.45 * sin(uTime * 3.5 + s * 90.0);
            col += vec3(0.9, 0.95, 1.0) * twinkle * uNight * smoothstep(0.12, 0.45, dir.y);
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const geo = new THREE.SphereGeometry(260, 20, 14);
  geo.userData.shared = true;
  mat.userData.shared = true;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}

/** Animated GLSL Flooded Pothole Water Material with ripples & sky Fresnel shimmer */
export function createWaterShaderMaterial(timeUniform: { value: number }, rainUniform: { value: number }): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: timeUniform,
      uRain: rainUniform,
      uWaterDeep: { value: new THREE.Color(0x164c73) },
      uWaterSky: { value: new THREE.Color(0x88c8eb) },
    },
    transparent: true,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision mediump float;
      uniform float uTime;
      uniform float uRain;
      uniform vec3 uWaterDeep;
      uniform vec3 uWaterSky;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float wave = sin(r * 18.0 - uTime * 4.2) * 0.5 + 0.5;
        float wave2 = sin((p.x * 9.0 + p.y * 7.0) + uTime * 3.0) * 0.5 + 0.5;
        // Rain splash concentric rings when raining
        float drop1 = sin(length(p - vec2(0.32, -0.25)) * 28.0 - uTime * 9.0);
        float drop2 = sin(length(p - vec2(-0.35, 0.30)) * 26.0 - uTime * 8.0 + 2.0);
        float rainRipple = (smoothstep(0.75, 1.0, drop1) + smoothstep(0.75, 1.0, drop2)) * uRain * 0.32;

        float shimmer = mix(wave, wave2, 0.45) * 0.32 + rainRipple;
        vec3 col = mix(uWaterDeep, uWaterSky, clamp(0.28 + shimmer + (1.0 - r) * 0.18, 0.0, 1.0));
        float alpha = smoothstep(1.0, 0.82, r) * 0.92;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  mat.userData.shared = true;
  return mat;
}

/** Animated GLSL Hologram Energy Beam Material for Mama Pink Bay & Charge Bay */
export function createBayBeamMaterial(colorHex: number, timeUniform: { value: number }): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uTime: timeUniform,
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision mediump float;
      uniform vec3 uColor;
      uniform float uTime;
      varying vec2 vUv;

      void main() {
        float verticalFade = pow(1.0 - vUv.y, 1.65);
        float scan = 0.65 + 0.35 * sin(vUv.y * 26.0 - uTime * 5.2);
        float edgePulse = 0.78 + 0.22 * sin(uTime * 3.4);
        float alpha = verticalFade * scan * edgePulse * 0.32;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  mat.userData.shared = true;
  return mat;
}

export interface GpuRainHandle {
  points: THREE.Points;
  uniforms: {
    uTime: { value: number };
    uOrigin: { value: THREE.Vector3 };
    uColor: { value: THREE.Color };
    uSize: { value: number };
  };
  setActiveCount: (count: number) => void;
}

/** 100% GPU-Driven Rain Particle Shader — Zero CPU buffer iteration per frame! */
export function createGpuRainSystem(maxCount = 1200): GpuRainHandle {
  const seeds = new Float32Array(maxCount * 3);
  for (let i = 0; i < maxCount; i++) {
    seeds[i * 3] = (Math.random() - 0.5) * 48;
    seeds[i * 3 + 1] = Math.random() * 24;
    seeds[i * 3 + 2] = (Math.random() - 0.5) * 62;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  geo.userData.shared = true;

  const uniforms = {
    uTime: { value: 0 },
    uOrigin: { value: new THREE.Vector3() },
    uColor: { value: new THREE.Color(0xd2e9ff) },
    uSize: { value: 3.4 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uOrigin;
      uniform float uSize;
      varying float vAlpha;

      void main() {
        vec3 p = position;
        // Wrap rain height cleanly on GPU
        float h = mod(p.y - uTime * 29.0, 24.0);
        if (h < 0.0) h += 24.0;
        p.y = h;
        p.x += sin(uTime * 1.4 + p.z * 0.1) * 0.4;

        vec3 worldPos = p + vec3(uOrigin.x, 0.0, uOrigin.z);
        vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
        gl_Position = projectionMatrix * mvPos;
        gl_PointSize = clamp(uSize * (28.0 / max(2.0, -mvPos.z)), 1.5, 6.0);
        vAlpha = smoothstep(0.0, 2.5, h) * smoothstep(24.0, 19.0, h) * 0.62;
      }
    `,
    fragmentShader: /* glsl */ `
      precision mediump float;
      uniform vec3 uColor;
      varying float vAlpha;

      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        // Elongated raindrop streak shape
        float streak = smoothstep(0.24, 0.04, abs(c.x)) * smoothstep(0.5, 0.1, abs(c.y));
        if (streak < 0.05) discard;
        gl_FragColor = vec4(uColor, streak * vAlpha);
      }
    `,
  });
  mat.userData.shared = true;

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.visible = false;

  return {
    points,
    uniforms,
    setActiveCount(count: number) {
      geo.setDrawRange(0, Math.min(maxCount, Math.max(0, count)));
    },
  };
}

/** Creates an enhanced Road Material with procedural wet-asphalt rain sheen on Medium/High */
export function createEnhancedRoadMaterial(
  roadTex: THREE.Texture,
  wetnessUniform: { value: number },
  useShader: boolean
): THREE.Material {
  if (!useShader) {
    const cheap = new THREE.MeshLambertMaterial({ map: roadTex });
    cheap.userData.shared = true;
    return cheap;
  }

  const mat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.88,
    metalness: 0.06,
  });
  mat.userData.shared = true;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWetness = wetnessUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRoadWorldPos;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvRoadWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
      );

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uWetness;\nvarying vec3 vRoadWorldPos;')
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float puddleNoise = sin(vRoadWorldPos.x * 0.42 + cos(vRoadWorldPos.z * 0.17)) * 0.5 + 0.5;
        float wetPatch = smoothstep(0.32, 0.78, puddleNoise) * uWetness;
        roughnessFactor = mix(roughnessFactor, 0.14, wetPatch);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.72, wetPatch * 0.65);`
      );
  };
  return mat;
}

/** Soft radial ground contact shadow quad (makes vehicles look grounded even on Potato mode with shadows OFF!) */
let sharedShadowMat: THREE.MeshBasicMaterial | null = null;
let sharedShadowGeo: THREE.PlaneGeometry | null = null;

export function createContactShadow(width: number, length: number): THREE.Mesh {
  if (!sharedShadowMat) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 31);
    g.addColorStop(0, 'rgba(0,0,0,0.58)');
    g.addColorStop(0.65, 'rgba(0,0,0,0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    sharedShadowMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    });
    sharedShadowMat.userData.shared = true;
  }
  if (!sharedShadowGeo) {
    sharedShadowGeo = new THREE.PlaneGeometry(1, 1);
    sharedShadowGeo.userData.shared = true;
  }
  const m = new THREE.Mesh(sharedShadowGeo, sharedShadowMat);
  m.rotation.x = -Math.PI / 2;
  m.scale.set(width, length, 1);
  m.position.y = 0.03;
  return m;
}
