<div align="center">

<img src="./public/favicon.svg" alt="Baper Rasta Logo" width="84" height="84" />

# বাপের রাস্তা — Baper Rasta 🛺⚡

**রাস্তা কি আপনার বাপের? • "Give your kid a Tesla: no licence, no brakes."**

A satirical **3D Dhaka auto-rickshaw ("Banglar Tesla") arcade driving web game** built with **TypeScript, Three.js, Vite, Custom GLSL Shaders**, and procedural **Web Audio**.

[![Play Live on Vercel](https://img.shields.io/badge/Play%20Live-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://baper-rasta-xi.vercel.app/)
[![GitHub Repo](https://img.shields.io/badge/GitHub-Source%20Code-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/SyedShefaulAlam/feat-3D-Dhaka-auto-rickshaw-game-with-smart-NPCs-events-SEO)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-0.170-000000?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-ffcb1f?style=for-the-badge)](./LICENSE)

### 🎮 **[▶ Play Live Now on Vercel: baper-rasta-xi.vercel.app](https://baper-rasta-xi.vercel.app/)**

<br />

![Baper Rasta Dhaka 3D Gameplay](docs/screenshots/wedding_gate_tong.png)

</div>

---

## ✨ Features & Dhaka Immersion

### 🏙️ Authentic Dhaka World & Architecture
- **7 Iconic Dhaka Stands:** Driver's Whim (`চালকের মর্জি`), **Uttara** (descending aircraft), **Mirpur 10** (Metro Rail & stadium floodlights), **Mohammadpur**, **Shahbagh** (Charukola sculptures), **Gulistan** (Shapla Chattar & dense hawkers), and **Jatrabari** (mud & flooded potholes with GLSL water ripples).
- **8 Procedural Building Facades & Micro-Detailing:** Red brick flats, terraced commercial markets, old-Dhaka arched ochre plaster, protruding 3D balconies with hanging laundry, AC units, rooftop water tanks & satellite dishes, vertical neon blade signs (`ফার্মেসি`, `বিকাশ`, `ডায়াগনস্টিক`), overhanging colored awnings, **Tong Tea Stalls** with sitting uncles, **DMP Traffic Police Boxes**, cycling traffic lights ignored by everyone, tangled overhead cable coils, festoon posters, and **MRT-6 Metro viaduct pillars** plastered with `টু-লেট` & `পাত্রী চাই`.

### 🧠 Smart NPC Traffic & Expressive Crowd AI (`src/game/npcAi.ts`)
- **Dynamic Lane Weaving & Turn Signals:** CNGs, bikes, cars, and microbuses check slow lanes ahead, blink amber turn signals (`turnSignalL`/`turnSignalR`), smoothly change lanes, and illuminate reactive brake lights.
- **Dhaka Bus Racing (`বাসের পাল্লাপাল্লি`):** Adjacent buses (`গোলাপী এখন বাসে`, `বিআরটিসি ডাবল ডেকার`, `তুরাগ এক্সপ্রেস`, `গণপরিবহন`) race side-by-side.
- **Leguna Curb Stops & Ambulances:** Open green Legunas with 4 seated passengers + waving rear helper pull to the curb with hazard blinkers; flashing Ambulances part nearby NPC traffic.
- **4K Reels Crash-Filming Crowd & Rain Umbrellas:** Footpath pedestrians (including `tupi`, `burqa`, fruit-basket `hawker`, and `umbrella` styles) pop open umbrellas in rain, flinch on horn (`H`), scatter from Sound Bombs (`B`), turn toward crashes to film with glowing phones, and get knocked down with orbiting 3D yellow stars.

### 🎉 Dynamic Dhaka Street Events
- **WASA Road-Digging Chicanes (`শুরু: ২০১৮ · শেষ: আল্লাহ জানে`):** Dodge or smash through flying orange cones (`+৳200` combos) and vault the dirt trench (`+৳2,000`).
- **BRTA Mobile Court Checkpoints:** Equip the **`প্রেস` (Press)** or **`ডাক্তার` (Doctor)** sticker in the Garage to receive a **VIP Salute Pass (`+৳1,500`)** — or run the block and outrun police chasers.
- **Wedding Baraat & Gate (`শুভ বিবাহ`):** Honk to salute the marigold-garlanded bridal car (`+৳500`) or crash through for confetti & angry baraat chasers.
- **Protest Blockades (`অবরোধ`):** Fly over yellow barricades using handcart ramps (`+৳4,000`) or smash placard-waving demonstrators (`দফা এক, দাবি এক, চা দুই!`, `হর্ন দিলে দাবি দ্বিগুণ`).
- **Stray Dhaka Cows & Goats:** Slow-crossing cattle impervious to horns (`মোওও!`) with high-speed near-miss rewards (`+৳1,000`).
- **Sudden Load-Shedding Blackout:** Periodic 9-second city blackouts trigger **`⚡ লোডশেডিং ×২`** risk multiplier while your headlights and fairy LEDs light up the dark asphalt.
- **Near-Miss KERS & Airtime Stunts:** Close passes at speed grant **`⚡ ঘেঁষে গেল! +৳500`**, refresh combos, and recharge **`+4%` battery**.

### 🛠️ 3D Garage, Races, Daily Tasks & Satirical Newspaper
- **3 Arcade Races:** `ডন বনাম মামা` (New Market → Science Lab), `জ্যামে না, ফিউচারে পার্ক` (Mall shutter escape), and `টেসলা বনাম প্লেন` (Runway sprint).
- **Interactive 3D Garage:** Customize 8 back boards (including your own custom `<Your Name> পরিবহন`), 5 rickshaw-art hoods (River Boat, Peacocks, Tiger, Aeroplane, Red Flowers), 4 LED light modes, 4 stickers, and 3 battery upgrades (`চার ব্যাটারি`, `পাঁচ নম্বর ব্যাটারি`, `লিথিয়াম`).
- **দৈনিক যানজট Newspaper & হুলিয়া Poster:** Every crash triggers a 1.25s cutscene (`কি একটা অবস্থা!` or comic beatdown bursts `ধপাস! / ঠাস! / ঢিসুম!`) and prints a downloadable **দৈনিক যানজট** front-page PNG + **হুলিয়া** mugshot poster.
- **Potato-to-High Scaling (`src/game/quality.ts`):** Automatic hardware tier detection (`auto`, `potato`, `low`, `medium`, `high`) with dynamic FPS step-down, GPU rain shader, wet-asphalt reflection shader, and custom GLSL sky dome.

---

## 📸 Epic Screenshots Showcase

| Night & Rain GLSL Shaders + Wet Neon Glow | 3D Rickshaw-Art Garage (Sundarbans Tiger) | Cinema Races ("আজকের শো") |
| :---: | :---: | :---: |
| ![Night & Rain Neon Dhaka](docs/screenshots/night_rain_neon.png) | ![3D Rickshaw Art Garage](docs/screenshots/garage_showroom.png) | ![Cinema Race Posters](docs/screenshots/races_cinema.png) |
| *GLSL wet asphalt reflections, neon Mama bay & puddle ripples* | *Orbitable 3D showroom with Tiger hood & cassette radio* | *Hand-painted Dhaka cinema posters for all 3 arcade races* |

| Baraat Bridal Car & Ornate Cargo Truck | Near-Miss KERS & BRTA Checkpoint | WASA Road-Digging Zone (Since 2018) |
| :---: | :---: | :---: |
| ![Wedding Car & Truck](docs/screenshots/wedding_car_truck.png) | ![Near-Miss & Checkpoint](docs/screenshots/nearmiss_checkpoint.png) | ![WASA Digging Zone](docs/screenshots/wasa_digging_zone.png) |
| *Marigold-garlanded wedding sedan, painted truck & neon blades* | *Close-weave KERS recharge (`+৳500` + `+4%` battery)* | *Yellow-black WASA barrier, trench, & flying orange cones* |

| Tesla vs Plane (Airport Runway Race) | দৈনিক যানজট Front-Page Newspaper | Dhaka Tong Tea Stall, Gate & Blockade |
| :---: | :---: | :---: |
| ![Tesla vs Plane Race](docs/screenshots/tesla_vs_plane.png) | ![Doinik Janjot Newspaper](docs/screenshots/newspaper_frontpage.png) | ![Dhaka Tong Stall & Gate](docs/screenshots/wedding_gate_tong.png) |
| *Hazrat Shahjalal Airport runway sprint vs jetliner* | *Live crash photo, comic beatdown bursts & National Loss stamp* | *Tea stall uncles, Police Box, cycling signals & stray cow* |

---

## 🎮 Controls

| Input | Action |
| :--- | :--- |
| `W` / `↑` | Accelerate (`চালান`) |
| `S` / `↓` | Brake / Reverse (`ব্রেক`) |
| `A` / `D` or `←` / `→` | Steer (`বামে` / `ডানে`) |
| `Space` / `Shift` | Electric Boost (`টান দেন` — wheelie + faster drain) |
| `H` | Horn (`হর্ন` — part traffic, scare jaywalkers, trigger blockade/cow reactions) |
| `B` | Sound Bomb (`শব্দবোমা` — 9s cooldown, shakes off clinging mobsters) |
| `C` | Cycle Camera (`মাঝে` / `দূরে` / `চালকের চোখে FPV`) |
| `V` | Rear-view mirror (`পেছনে দেখুন`) |
| `M` | Toggle Sound |
| `P` / `Esc` | Tea Break Pause (`চা-বিরতি`) |
| Mouse Drag | Orbit camera around auto (Gameplay & Garage) |
| Touch & Gamepad | Built-in responsive on-screen pedals & Web Gamepad API support |

> **Tip:** Many laptop keyboards cannot register `↑ + ← + Space` simultaneously—use **Right Shift** instead of `Space`, or release `↑` while holding boost.

---

## 🚀 Quick Start

```bash
# 1. Clone this repository
git clone https://github.com/SyedShefaulAlam/feat-3D-Dhaka-auto-rickshaw-game-with-smart-NPCs-events-SEO.git
cd feat-3D-Dhaka-auto-rickshaw-game-with-smart-NPCs-events-SEO

# 2. Install dependencies
npm install

# 3. Start local dev server (http://localhost:5173/)
npm run dev

# 4. Typecheck & build production bundle into dist/
npm run typecheck
npm run build

# 5. Preview production build locally
npm run preview
```

---

## 🌐 Live Deployment & SEO

- **Live Hosted Game (Vercel):** [https://baper-rasta-xi.vercel.app/](https://baper-rasta-xi.vercel.app/)
- **Source Repository (GitHub):** [SyedShefaulAlam/feat-3D-Dhaka-auto-rickshaw-game-with-smart-NPCs-events-SEO](https://github.com/SyedShefaulAlam/feat-3D-Dhaka-auto-rickshaw-game-with-smart-NPCs-events-SEO)
- **SEO Ready:** Complete bilingual `<title>` & `<meta description>`, canonical & `hreflang` (`bn`, `en`, `x-default`), Open Graph (`og:*`), Twitter Cards, `VideoGame` JSON-LD structured data pointing to `https://baper-rasta-xi.vercel.app/`, plus [public/robots.txt](./public/robots.txt), [public/sitemap.xml](./public/sitemap.xml), [public/site.webmanifest](./public/site.webmanifest), SVG favicon, and social preview card ([public/og-card.png](./public/og-card.png)).
- **Vercel / GitHub Pages:** Connected directly to Vercel (`Build Command: npm run build`, `Output Directory: dist`), plus automated GitHub Pages workflow in [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml).

---

## ⚖️ Disclaimer & License

This project is an interactive comedy/satire web game inspired by Dhaka's urban transport culture, rickshaw art, and everyday street humor. All names, dialogues, and newspaper articles are purely fictional satire.

Licensed under the [MIT License](./LICENSE).
