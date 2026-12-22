# Contributing to বাপের রাস্তা (Baper Rasta)

Thank you for helping make **বাপের রাস্তা (Baper Rasta)** even funnier, smoother, and more authentically Dhaka!

## Local Development

```bash
npm install
npm run dev
```

Before opening a pull request, always run both typecheck and production build:

```bash
npm run typecheck
npm run build
```

## Project Architecture

```text
baper-rasta/
├── .github/workflows/deploy.yml   # Automated GitHub Pages deployment
├── docs/screenshots/              # Verified gameplay screenshots for documentation
├── public/                        # Static SEO, icons & PWA files (copied to dist/)
│   ├── favicon.svg
│   ├── og-card.png
│   ├── robots.txt
│   ├── site.webmanifest
│   └── sitemap.xml
├── src/
│   ├── audio/sound.ts             # Web Audio procedural SFX & multi-station synth radio
│   ├── data/
│   │   ├── catalog.ts             # Stands, races, garage items, passengers, tasks, radio
│   │   └── i18n.ts                # Bengali (bn) & English (en) strings, quotes, ticker
│   ├── game/
│   │   ├── engine.ts              # Core simulation, physics, collisions, camera & cutscenes
│   │   ├── models.ts              # Low-poly 3D vehicles, rigs, animals & Dhaka props
│   │   ├── npcAi.ts               # Lane-weaving blinkers, bus racing, crowd filming & chasing
│   │   ├── quality.ts             # Auto-detect & Potato-to-High GPU scaling presets
│   │   ├── shaders.ts             # GLSL sky dome, water ripples, neon beams, rain & wet asphalt
│   │   ├── textures.ts            # Procedural HTML5 Canvas textures & Bengali signage
│   │   └── world.ts               # Infinite Dhaka chunk streamer & cultural event set-pieces
│   ├── state/store.ts             # Persistent localStorage progression & daily resets
│   ├── styles/main.css            # Responsive arcade UI, HUD chips, newspaper & modal styles
│   ├── ui/
│   │   ├── controller.ts          # HUD, Garage, Stand Map, Wanted list & input bindings
│   │   └── dagiPoster.ts          # Hulia mugshot canvas, race posters & Doinik Janjot PNG
│   └── main.ts                    # Application entrypoint
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Performance & Three.js Guidelines

- **Potato-to-High Compatibility:** Mark reused Three.js geometries and materials with `userData.shared = true` (`markShared` / `sharedGeo` / `sharedMat`) so chunk recycling and `disposeHierarchy(..., true)` never leak or dispose shared GPU buffers.
- **Zero-GC Loops:** Prefer object pooling (`particlePool`, `exhaustPool`) over runtime `new THREE.Mesh(...)` allocations during gameplay.
- **Scale by Quality Tier:** Gate expensive props, shadows, shaders, and entity counts through `QualityConfig` in `src/game/quality.ts`.
