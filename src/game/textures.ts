import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function toTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function drawFlower(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, center = '#ff3fa4') {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.ellipse(r * 0.65, 0, r * 0.52, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCheckeredBorder(ctx: CanvasRenderingContext2D, w: number, h: number, size = 10) {
  const cols = ['#14372f', '#ffcb1f', '#ff3fa4', '#2ee6ff'];
  for (let x = 0; x < w; x += size) {
    ctx.fillStyle = cols[Math.floor(x / size) % cols.length];
    ctx.fillRect(x, 0, size, size);
    ctx.fillRect(x, h - size, size, size);
  }
  for (let y = size; y < h - size; y += size) {
    ctx.fillStyle = cols[Math.floor(y / size) % cols.length];
    ctx.fillRect(0, y, size, size);
    ctx.fillRect(w - size, y, size, size);
  }
}

export function drawBoardCanvas(boardId: string, customName = 'আপনার নাম'): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(512, 256);

  if (boardId === 'mayer_doa') {
    const g = ctx.createLinearGradient(0, 0, 512, 256);
    g.addColorStop(0, '#a6103d');
    g.addColorStop(0.5, '#d81b5b');
    g.addColorStop(1, '#8c0a31');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#ffcb1f';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 236);
    drawFlower(ctx, 56, 62, 26, '#ffcb1f', '#e0242b');
    drawFlower(ctx, 456, 62, 26, '#ffcb1f', '#e0242b');
    drawFlower(ctx, 56, 194, 22, '#ff85c0', '#ffcb1f');
    drawFlower(ctx, 456, 194, 22, '#ff85c0', '#ffcb1f');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3d0418';
    ctx.font = '800 72px "Baloo Da 2", "Hind Siliguri", sans-serif';
    ctx.fillText('মায়ের দোয়া', 260, 146);
    ctx.fillStyle = '#fff5cc';
    ctx.fillText('মায়ের দোয়া', 256, 142);
    ctx.fillStyle = '#ffcb1f';
    ctx.font = '700 24px "Anek Bangla", sans-serif';
    ctx.fillText('♥ ব্রেক নাই, দোয়া আছে ♥', 256, 204);
  } else if (boardId === 'no_licence') {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#0f3680');
    g.addColorStop(1, '#1c53b5');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#ffcb1f';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 236);
    // Crossed license card icon
    ctx.fillStyle = '#f7efe0';
    ctx.fillRect(28, 92, 74, 54);
    ctx.strokeStyle = '#e0242b';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(24, 88);
    ctx.lineTo(106, 150);
    ctx.moveTo(106, 88);
    ctx.lineTo(24, 150);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 48px "Baloo Da 2", sans-serif';
    ctx.fillText('লাইসেন্স নাই,', 292, 112);
    ctx.fillStyle = '#ffcb1f';
    ctx.font = '800 50px "Baloo Da 2", sans-serif';
    ctx.fillText('অভিজ্ঞতা আছে', 292, 178);
  } else if (boardId === 'look_burn') {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#1c1230');
    g.addColorStop(0.68, '#4a0d22');
    g.addColorStop(1, '#ff5b1f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    // Flames along bottom
    for (let x = 0; x < 512; x += 26) {
      ctx.fillStyle = x % 52 === 0 ? '#ffcb1f' : '#ff5b1f';
      ctx.beginPath();
      ctx.moveTo(x, 256);
      ctx.lineTo(x + 13, 186 + (x % 3) * 10);
      ctx.lineTo(x + 26, 256);
      ctx.fill();
    }
    ctx.strokeStyle = '#ffcb1f';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 240);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffcb1f';
    ctx.font = '800 56px "Baloo Da 2", sans-serif';
    ctx.fillText('দেখবি আর জ্বলবি', 256, 112);
    ctx.fillStyle = '#fff0d6';
    ctx.font = '700 32px "Anek Bangla", sans-serif';
    ctx.fillText('লুচির মতো ফুলবি', 256, 166);
  } else if (boardId === 'brake_fail') {
    ctx.fillStyle = '#145a3c';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#ffcb1f';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 236);
    // Warning triangles
    const drawWarn = (cx: number) => {
      ctx.fillStyle = '#ffcb1f';
      ctx.beginPath();
      ctx.moveTo(cx, 88);
      ctx.lineTo(cx - 32, 152);
      ctx.lineTo(cx + 32, 152);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#15110e';
      ctx.font = '800 38px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', cx, 144);
    };
    drawWarn(58);
    drawWarn(454);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 42px "Baloo Da 2", sans-serif';
    ctx.fillText('ব্রেক ফেল হইলে', 256, 112);
    ctx.fillStyle = '#ff5b3a';
    ctx.font = '800 52px "Baloo Da 2", sans-serif';
    ctx.fillText('আমি দায়ী না', 256, 174);
  } else if (boardId === '100_haat') {
    ctx.fillStyle = '#ffcb1f';
    ctx.fillRect(0, 0, 512, 256);
    // Caution stripes top & bottom
    for (let x = 0; x < 512; x += 24) {
      ctx.fillStyle = '#15110e';
      ctx.fillRect(x, 0, 12, 18);
      ctx.fillRect(x + 12, 238, 12, 18);
    }
    const drawStop = (cx: number) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, 128, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e0242b';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = '#e0242b';
      ctx.font = '700 32px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✋', cx, 140);
    };
    drawStop(58);
    drawStop(454);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b3121b';
    ctx.font = '800 68px "Baloo Da 2", sans-serif';
    ctx.fillText('১০০ হাত', 256, 122);
    ctx.fillStyle = '#15110e';
    ctx.font = '800 42px "Anek Bangla", sans-serif';
    ctx.fillText('দূরে থাকুন', 256, 186);
  } else if (boardId === 'tesla_goes') {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#2ea4ff');
    g.addColorStop(0.6, '#b7e6ff');
    g.addColorStop(0.61, '#3b3c42');
    g.addColorStop(1, '#222226');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    // Runway dashes
    ctx.fillStyle = '#ffffff';
    for (let x = 20; x < 490; x += 62) ctx.fillRect(x, 200, 34, 8);
    // Little plane silhouette
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(390, 152, 62, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0242b';
    ctx.fillRect(428, 126, 18, 26);
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#0f2b63';
    ctx.lineWidth = 7;
    ctx.font = '800 38px "Baloo Da 2", sans-serif';
    ctx.strokeText('রাস্তা আছে যেখানে,', 256, 62);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('রাস্তা আছে যেখানে,', 256, 62);
    ctx.strokeStyle = '#6e0713';
    ctx.strokeText('টেসলা চলবে সেখানে', 256, 114);
    ctx.fillStyle = '#ffcb1f';
    ctx.fillText('টেসলা চলবে সেখানে', 256, 114);
  } else if (boardId === 'custom_transport') {
    ctx.fillStyle = '#0f5c3a';
    ctx.fillRect(0, 0, 512, 186);
    ctx.fillStyle = '#c81c2b';
    ctx.fillRect(0, 186, 512, 70);
    ctx.fillStyle = '#ffcb1f';
    ctx.fillRect(0, 180, 512, 10);
    ctx.strokeStyle = '#ffcb1f';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 240);
    const label = (customName || 'আপনার নাম').slice(0, 16);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0a291a';
    ctx.font = '800 54px "Baloo Da 2", sans-serif';
    ctx.fillText(label, 260, 102);
    ctx.fillStyle = '#ffcb1f';
    ctx.fillText(label, 256, 98);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 38px "Anek Bangla", sans-serif';
    ctx.fillText('পরিবহন', 256, 156);
    ctx.font = '700 24px "Anek Bangla", sans-serif';
    ctx.fillText('রুট: চালকের মর্জি · ঢাকা মেট্রো', 256, 228);
  } else {
    // Default: SUPERHIT!
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#ffe142');
    g.addColorStop(1, '#f0b400');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    drawCheckeredBorder(ctx, 512, 256, 12);
    drawFlower(ctx, 52, 76, 22, '#e0242b', '#ffcb1f');
    drawFlower(ctx, 460, 76, 22, '#e0242b', '#ffcb1f');
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#ffffff';
    ctx.font = '800 76px "Baloo Da 2", "Hind Siliguri", sans-serif';
    ctx.strokeText('সুপারহিট!', 256, 128);
    ctx.fillStyle = '#c81c2b';
    ctx.fillText('সুপারহিট!', 256, 128);
    ctx.fillStyle = '#15110e';
    ctx.font = '800 26px "Anek Bangla", sans-serif';
    ctx.fillText('চলিতেছে! প্রযোজনা: জনগণের টাকা', 256, 198);
  }
  return c;
}

export function createBoardTexture(boardId: string, customName?: string): THREE.CanvasTexture {
  return toTexture(drawBoardCanvas(boardId, customName));
}

export function createBackPortraitTexture(stickerId: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 320);

  // Sunburst gradient
  ctx.fillStyle = '#ff9d76';
  ctx.fillRect(0, 0, 512, 320);
  ctx.save();
  ctx.translate(256, 190);
  for (let i = 0; i < 16; i++) {
    ctx.rotate((Math.PI * 2) / 16);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 220, 120, 0.55)' : 'rgba(255, 82, 130, 0.42)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(360, -28);
    ctx.lineTo(360, 28);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Top black title bar: বাপের রাস্তা
  ctx.fillStyle = '#14110f';
  ctx.fillRect(0, 0, 512, 84);
  ctx.textAlign = 'center';
  ctx.font = '800 50px "Baloo Da 2", sans-serif';
  ctx.fillStyle = '#c81c2b';
  ctx.fillText('বাপের রাস্তা', 260, 62);
  ctx.fillStyle = '#ffcb1f';
  ctx.fillText('বাপের রাস্তা', 256, 58);

  // Man portrait (left)
  ctx.fillStyle = '#b71c28';
  ctx.fillRect(108, 240, 84, 80); // shirt
  ctx.fillStyle = '#c9885b';
  ctx.beginPath();
  ctx.ellipse(150, 196, 38, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hair
  ctx.fillStyle = '#1a1412';
  ctx.beginPath();
  ctx.arc(150, 174, 38, Math.PI, Math.PI * 2);
  ctx.fill();
  // Eyes & mustache
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(136, 194, 8, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(164, 194, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1412';
  ctx.beginPath();
  ctx.arc(136, 194, 3.2, 0, Math.PI * 2);
  ctx.arc(164, 194, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(136, 214, 28, 5); // mustache

  // Center heart + রঙিন জুটি
  ctx.fillStyle = '#c81c2b';
  ctx.beginPath();
  ctx.moveTo(256, 212);
  ctx.bezierCurveTo(220, 180, 224, 144, 256, 166);
  ctx.bezierCurveTo(288, 144, 292, 180, 256, 212);
  ctx.fill();
  ctx.fillStyle = '#ffe588';
  ctx.font = '700 14px "Anek Bangla", sans-serif';
  ctx.fillText('রঙিন জুটি', 256, 232);

  // Woman portrait (right)
  ctx.fillStyle = '#e05b19';
  ctx.fillRect(320, 242, 84, 78); // saree
  ctx.fillStyle = '#181414';
  ctx.beginPath();
  ctx.ellipse(362, 198, 46, 56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d89b6e';
  ctx.beginPath();
  ctx.ellipse(362, 196, 33, 41, 0, 0, Math.PI * 2);
  ctx.fill();
  // Bindi & eyes & flower
  ctx.fillStyle = '#e0242b';
  ctx.beginPath();
  ctx.arc(362, 178, 4.5, 0, Math.PI * 2);
  ctx.fill();
  drawFlower(ctx, 392, 164, 12, '#ff3fa4', '#ffcb1f');
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(349, 195, 8, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(375, 195, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#181414';
  ctx.beginPath();
  ctx.arc(349, 195, 3, 0, Math.PI * 2);
  ctx.arc(375, 195, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c81c2b';
  ctx.beginPath();
  ctx.arc(362, 218, 6, 0, Math.PI);
  ctx.fill();

  // Decorative pink-dot border
  ctx.strokeStyle = '#ff3fa4';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 310);

  // Optional Sticker overlay in top-right
  if (stickerId !== 'none') {
    ctx.save();
    ctx.translate(424, 54);
    ctx.rotate(-0.08);
    if (stickerId === 'press') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-74, -30, 148, 60);
      ctx.strokeStyle = '#d31926';
      ctx.lineWidth = 6;
      ctx.strokeRect(-68, -24, 136, 48);
      ctx.fillStyle = '#d31926';
      ctx.textAlign = 'center';
      ctx.font = '800 30px "Baloo Da 2", sans-serif';
      ctx.fillText('প্রেস', 0, 6);
      ctx.font = '800 13px sans-serif';
      ctx.fillText('PRESS', 0, 22);
    } else if (stickerId === 'doctor') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-74, -30, 148, 60);
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 6;
      ctx.strokeRect(-68, -24, 136, 48);
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(-40, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-44, -11, 8, 22);
      ctx.fillRect(-51, -4, 22, 8);
      ctx.fillStyle = '#15803d';
      ctx.textAlign = 'center';
      ctx.font = '800 26px "Baloo Da 2", sans-serif';
      ctx.fillText('ডাক্তার', 20, 9);
    } else if (stickerId === 'applied') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-78, -32, 156, 64);
      ctx.strokeStyle = '#15110e';
      ctx.lineWidth = 5;
      ctx.strokeRect(-72, -26, 144, 52);
      ctx.fillStyle = '#15110e';
      ctx.textAlign = 'center';
      ctx.font = '800 18px "Anek Bangla", sans-serif';
      ctx.fillText('নম্বর প্লেট', 0, -4);
      ctx.font = '800 20px "Anek Bangla", sans-serif';
      ctx.fillText('আবেদনকৃত', 0, 20);
    }
    ctx.restore();
  }

  return toTexture(c);
}

export function drawHoodCanvas(hoodId: string): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(512, 256);

  if (hoodId === 'river_boat') {
    const sky = ctx.createLinearGradient(0, 0, 0, 160);
    sky.addColorStop(0, '#ff8e3c');
    sky.addColorStop(1, '#ffe48f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 160);
    // Sun
    ctx.fillStyle = '#ff4b2b';
    ctx.beginPath();
    ctx.arc(330, 58, 38, 0, Math.PI * 2);
    ctx.fill();
    // Green horizon
    ctx.fillStyle = '#1c8c4c';
    ctx.fillRect(0, 134, 512, 34);
    // Hut
    ctx.fillStyle = '#d9964a';
    ctx.fillRect(110, 108, 62, 36);
    ctx.fillStyle = '#8c4b18';
    ctx.beginPath();
    ctx.moveTo(100, 110);
    ctx.lineTo(141, 82);
    ctx.lineTo(182, 110);
    ctx.fill();
    // River
    ctx.fillStyle = '#1f7fd1';
    ctx.fillRect(0, 164, 512, 92);
    // Sailboat
    ctx.fillStyle = '#4a2614';
    ctx.beginPath();
    ctx.moveTo(220, 198);
    ctx.quadraticCurveTo(295, 224, 370, 196);
    ctx.lineTo(354, 184);
    ctx.lineTo(234, 184);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(260, 184);
    ctx.lineTo(260, 88);
    ctx.lineTo(338, 174);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e0242b';
    ctx.fillRect(272, 126, 26, 22);
    ctx.fillStyle = '#1f8a4c';
    ctx.fillRect(272, 152, 26, 18);
  } else if (hoodId === 'peacocks') {
    ctx.fillStyle = '#0e523a';
    ctx.fillRect(0, 0, 512, 256);
    // Fanning peacock feathers
    ctx.save();
    ctx.translate(256, 232);
    for (let i = -8; i <= 8; i++) {
      const a = (i / 9) * (Math.PI * 0.46);
      ctx.save();
      ctx.rotate(a);
      ctx.strokeStyle = '#37c46a';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -190);
      ctx.stroke();
      ctx.fillStyle = '#ffcb1f';
      ctx.beginPath();
      ctx.ellipse(0, -185, 16, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1754c9';
      ctx.beginPath();
      ctx.ellipse(0, -185, 9, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2ee6ff';
      ctx.beginPath();
      ctx.arc(0, -189, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    // Peacock body
    ctx.fillStyle = '#1b5de0';
    ctx.beginPath();
    ctx.ellipse(256, 188, 28, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(256, 118, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffcb1f';
    ctx.beginPath();
    ctx.moveTo(256, 118);
    ctx.lineTo(276, 124);
    ctx.lineTo(256, 130);
    ctx.fill();
  } else if (hoodId === 'aeroplane') {
    const sky = ctx.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, '#2a6fd6');
    sky.addColorStop(1, '#79b8ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 256);
    // Clouds
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    for (const [cx, cy] of [[80, 180], [420, 192], [110, 68], [410, 68]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.arc(cx + 28, cy + 8, 26, 0, Math.PI * 2);
      ctx.arc(cx - 28, cy + 8, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    // Plane top view
    ctx.save();
    ctx.translate(256, 136);
    ctx.rotate(-0.22);
    ctx.fillStyle = '#f8f9fb';
    // Wings
    ctx.beginPath();
    ctx.moveTo(-14, -18);
    ctx.lineTo(-145, 52);
    ctx.lineTo(-132, 74);
    ctx.lineTo(-12, 24);
    ctx.lineTo(12, 24);
    ctx.lineTo(132, 74);
    ctx.lineTo(145, 52);
    ctx.lineTo(14, -18);
    ctx.fill();
    // Fuselage
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 112, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tail stripe Bangladesh colors
    ctx.fillStyle = '#1f8a4c';
    ctx.fillRect(-16, 70, 32, 16);
    ctx.fillStyle = '#e0242b';
    ctx.fillRect(-14, 86, 28, 12);
    ctx.restore();
  } else if (hoodId === 'tiger') {
    ctx.fillStyle = '#124a25';
    ctx.fillRect(0, 0, 512, 256);
    // Tiger head
    ctx.fillStyle = '#f2871d';
    ctx.beginPath();
    ctx.ellipse(256, 134, 152, 118, 0, 0, Math.PI * 2);
    ctx.fill();
    // Stripes
    ctx.fillStyle = '#171310';
    for (let y = 44; y <= 140; y += 30) {
      ctx.fillRect(114, y, 54, 14);
      ctx.fillRect(344, y, 54, 14);
    }
    ctx.fillRect(236, 28, 40, 14);
    ctx.fillRect(246, 52, 20, 14);
    // White muzzle
    ctx.fillStyle = '#fff5e4';
    ctx.beginPath();
    ctx.ellipse(226, 194, 52, 40, 0, 0, Math.PI * 2);
    ctx.ellipse(286, 194, 52, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    // Fierce yellow eyes
    ctx.fillStyle = '#ffeb3b';
    ctx.beginPath();
    ctx.ellipse(196, 124, 28, 18, 0.15, 0, Math.PI * 2);
    ctx.ellipse(316, 124, 28, 18, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#15110e';
    ctx.beginPath();
    ctx.arc(198, 124, 9, 0, Math.PI * 2);
    ctx.arc(314, 124, 9, 0, Math.PI * 2);
    ctx.fill();
    // Pink nose
    ctx.fillStyle = '#ff85a2';
    ctx.beginPath();
    ctx.moveTo(234, 166);
    ctx.lineTo(278, 166);
    ctx.lineTo(256, 194);
    ctx.closePath();
    ctx.fill();
  } else {
    // Classic Red Flowers
    ctx.fillStyle = '#b4122b';
    ctx.fillRect(0, 0, 512, 256);
    // Cream center stripe
    ctx.fillStyle = '#f7efe0';
    ctx.fillRect(0, 114, 512, 24);
    for (let x = 44; x < 500; x += 96) {
      drawFlower(ctx, x, 46, 28, '#ffcb1f', '#e0242b');
      drawFlower(ctx, x + 44, 126, 28, '#ffcb1f', '#ff3fa4');
      drawFlower(ctx, x, 210, 28, '#ffcb1f', '#e0242b');
    }
  }
  return c;
}

export function createHoodTexture(hoodId: string): THREE.CanvasTexture {
  return toTexture(drawHoodCanvas(hoodId));
}

export function createRoadTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  // Authentic weathered bright-gray Dhaka asphalt (matches baperrasta.com daylight road)
  ctx.fillStyle = '#7e807b';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle tire wear tracks along 3 lanes
  ctx.fillStyle = 'rgba(72, 74, 70, 0.22)';
  [84, 254, 424].forEach((lx) => {
    ctx.fillRect(lx - 34, 0, 18, 512);
    ctx.fillRect(lx + 16, 0, 18, 512);
  });

  // Fine stone aggregate speckle
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 104 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${v},${v},${v - 3})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Realistic jagged Dhaka asphalt cracks & tar repairs
  ctx.strokeStyle = 'rgba(34, 32, 28, 0.62)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 14; i++) {
    let x = Math.random() * 460 + 26;
    let y = Math.random() * 460 + 26;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += (Math.random() - 0.5) * 32;
      y += (Math.random() - 0.5) * 36;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Yellow roadside edge lines
  ctx.fillStyle = '#e8c22e';
  ctx.fillRect(10, 0, 7, 512);
  ctx.fillRect(495, 0, 7, 512);

  // Crisp thin white dashed lane dividers
  ctx.fillStyle = 'rgba(246, 244, 236, 0.88)';
  for (let y = 24; y < 512; y += 128) {
    ctx.fillRect(169, y, 7, 58);
    ctx.fillRect(336, y, 7, 58);
  }
  return toTexture(c, 1, 24);
}

export function createFootpathTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  // Dark mortar base
  ctx.fillStyle = '#3b3330';
  ctx.fillRect(0, 0, 256, 256);
  const colors = ['#9e5140', '#8c4738', '#ad624c', '#7a6f6b', '#6d6664', '#945848'];
  const rows = 8;
  const cols = 4;
  const bw = 256 / cols;
  const bh = 256 / rows;
  for (let row = 0; row < rows; row++) {
    const off = (row % 2) * (bw / 2);
    for (let col = -1; col <= cols; col++) {
      const idx = Math.abs(row * 7 + col * 5 + (row % 3)) % colors.length;
      ctx.fillStyle = colors[idx];
      ctx.fillRect(col * bw + off + 2, row * bh + 2, bw - 4, bh - 4);
      // Subtle top highlight on each brick paver
      ctx.fillStyle = 'rgba(255, 240, 225, 0.08)';
      ctx.fillRect(col * bw + off + 2, row * bh + 2, bw - 4, 4);
    }
  }
  // Proper aspect ratio for 6m x 120m footpath (no horizontal stretching!)
  return toTexture(c, 3, 60);
}

export function createCurbTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 64);
  for (let x = 0; x < 256; x += 64) {
    ctx.fillStyle = (x / 64) % 2 === 0 ? '#f4c824' : '#1b1a18';
    ctx.fillRect(x, 0, 64, 64);
  }
  return toTexture(c, 32, 1);
}

export function createMamaSignTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#330824';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#ff3fa4';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 240);
  // Marquee bulbs
  for (let x = 22; x <= 490; x += 26) {
    ctx.fillStyle = '#ffcb1f';
    ctx.beginPath();
    ctx.arc(x, 22, 6, 0, Math.PI * 2);
    ctx.arc(x, 234, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcb1f';
  ctx.font = '800 54px "Baloo Da 2", sans-serif';
  ctx.fillText('সানডে মানডে ক্লোজ', 256, 108);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px "Anek Bangla", sans-serif';
  ctx.fillText('চা-পানি দিলেই মামলা ক্লোজ', 256, 162);
  ctx.fillStyle = '#ff9bd0';
  ctx.font = '700 20px "Anek Bangla", sans-serif';
  ctx.fillText('রেট: ক্ষতির ২০% • পরেরবার আরও ১০% • ভিআইপি ফ্রি', 256, 206);
  return toTexture(c);
}

export function createChargeSignTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = '#fff5d1';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#15110e';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 148);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#b3121b';
  ctx.font = '800 42px "Baloo Da 2", sans-serif';
  ctx.fillText('⚡ অবৈধ চার্জিং পয়েন্ট', 256, 72);
  ctx.fillStyle = '#15110e';
  ctx.font = '700 24px "Anek Bangla", sans-serif';
  ctx.fillText('লাইন সরাসরি মেইন থেকে • বিল হবে এলাকার', 256, 122);
  return toTexture(c);
}

export function createMetroPillarArtTexture(variant: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  if (variant % 2 === 0) {
    // পরিচ্ছন্ন শহর সবুজ শহর + পাত্রী চাই + টু-লেট
    ctx.fillStyle = '#d7e3d4';
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = '#1e7a44';
    ctx.fillRect(0, 0, 256, 14);
    ctx.fillStyle = '#124a25';
    ctx.textAlign = 'center';
    ctx.font = '800 32px "Anek Bangla", sans-serif';
    ctx.fillText('পরিচ্ছন্ন শহর', 128, 92);
    ctx.fillText('সবুজ শহর', 128, 136);
    // Trees
    for (let x = 44; x <= 212; x += 56) {
      ctx.fillStyle = '#258c4b';
      ctx.beginPath();
      ctx.arc(x, 224, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6e4728';
      ctx.fillRect(x - 4, 244, 8, 22);
    }
    // Pasted posters: পাত্রী চাই & টু-লেট
    ctx.fillStyle = '#f8f2e4';
    ctx.fillRect(28, 286, 200, 96);
    ctx.fillStyle = '#b3121b';
    ctx.font = '800 30px "Anek Bangla", sans-serif';
    ctx.fillText('পাত্রী চাই', 128, 326);
    ctx.fillStyle = '#222';
    ctx.font = '600 16px "Anek Bangla", sans-serif';
    ctx.fillText('সৎ, শিক্ষিত, সরকারি চাকরি', 128, 360);

    ctx.fillStyle = '#ffdf4d';
    ctx.fillRect(46, 404, 164, 78);
    ctx.fillStyle = '#b3121b';
    ctx.font = '800 30px "Anek Bangla", sans-serif';
    ctx.fillText('টু-লেট', 128, 444);
    ctx.fillStyle = '#15110e';
    ctx.font = '700 15px "Anek Bangla", sans-serif';
    ctx.fillText('ব্যাচেলর নট অ্যালাউড', 128, 468);
  } else {
    // নদীর দেশ (River sunset mural on Metro pillar)
    const g = ctx.createLinearGradient(0, 0, 0, 340);
    g.addColorStop(0, '#f3a829');
    g.addColorStop(1, '#ffe394');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = '#d92828';
    ctx.beginPath();
    ctx.arc(182, 134, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#114d7c';
    ctx.fillRect(0, 310, 256, 140);
    // Boat
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(110, 336);
    ctx.lineTo(132, 210);
    ctx.lineTo(174, 336);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d92828';
    ctx.fillRect(126, 250, 24, 34);
    ctx.fillStyle = '#141c24';
    ctx.fillRect(0, 448, 256, 64);
    ctx.fillStyle = '#ffcb1f';
    ctx.textAlign = 'center';
    ctx.font = '800 28px "Anek Bangla", sans-serif';
    ctx.fillText('নদীর দেশ', 128, 488);
  }
  return toTexture(c);
}

const SHOP_NAMES = [
  { name: 'নিউ মডেল টেইলার্স', bg: '#15110e', fg: '#ffcb1f', sub: 'এখানে সকল প্রকার পাঞ্জাবি সেলাই করা হয়' },
  { name: 'মবিলে ভাজা সিঙ্গারা', bg: '#141210', fg: '#ffcb1f', sub: 'এক কামড়ে ১০০ সিসি শক্তি · গ্যারান্টি নাই' },
  { name: 'আল মদিনা ফার্নিচার', bg: '#f8f2e6', fg: '#c81c2b', sub: 'স্থাপিত ১৯৮৮ ইং · খাট, আলমারি, সোফা' },
  { name: 'বিসমিল্লাহ হোটেল', bg: '#f5d061', fg: '#7a1218', sub: '২৪ ঘন্টা খোলা · ভাত, ভর্তা, গরুর কালা ভুনা' },
  { name: 'তাজ বিরিয়ানি হাউস', bg: '#d9541a', fg: '#ffffff', sub: 'কাচ্চি · তেহারি · মোরগ পোলাও' },
  { name: 'গ্রামীণ চা স্টল', bg: '#7d1785', fg: '#ffffff', sub: 'মালাই চা · বনরুটি · আড্ডা ফ্রি' },
  { name: 'আলিফ কোচিং সেন্টার', bg: '#146638', fg: '#ffffff', sub: 'এক সপ্তাহে জিপিএ-৫ গ্যারান্টি' },
  { name: 'বিসমিল্লাহ ব্যাটারি হাউস', bg: '#125c32', fg: '#fff3b0', sub: 'সকল প্রকার অটো ব্যাটারি ও চার্জার' },
  { name: 'জেনারেল স্টোর', bg: '#6e1175', fg: '#ffffff', sub: 'ফটোকপি • প্রিন্ট • লেমিনেটিং • বিকাশ' },
  { name: 'খালি জায়গা! বিজ্ঞাপন দিন', bg: '#f5ede0', fg: '#b3121b', sub: 'জ্যামে বসে সবাই দেখবে, না চাইলেও' },
];

export function createShopSignTexture(index: number): THREE.CanvasTexture {
  const s = SHOP_NAMES[index % SHOP_NAMES.length];
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = s.bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = s.fg;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.textAlign = 'center';
  ctx.fillStyle = s.fg;
  ctx.font = '800 40px "Baloo Da 2", "Anek Bangla", sans-serif';
  ctx.fillText(s.name, 256, 66);
  ctx.font = '600 20px "Anek Bangla", sans-serif';
  ctx.fillText(s.sub, 256, 104);
  return toTexture(c);
}

export function createBuildingFacadeTexture(seed: number): THREE.CanvasTexture {
  type FacadeStyle = 'brick' | 'plaster' | 'old_dhaka' | 'tiled_modern' | 'green_market';
  const palettes: Array<{
    wall: string;
    trim: string;
    win: string;
    lit: string;
    style: FacadeStyle;
  }> = [
    { wall: '#7c3226', trim: '#2b2523', win: '#1f2329', lit: '#fff1b8', style: 'brick' }, // iconic Dhaka red brick
    { wall: '#4e4866', trim: '#2d283d', win: '#1b1d26', lit: '#ffefc4', style: 'plaster' }, // dusk slate purple Dhaka flat
    { wall: '#c9b79c', trim: '#70604c', win: '#22262e', lit: '#fff2c2', style: 'plaster' }, // weathered cream plaster
    { wall: '#8f3b2b', trim: '#d9cfc0', win: '#1d2228', lit: '#ffe9a3', style: 'brick' }, // red brick + white concrete trim
    { wall: '#6b7e86', trim: '#38464d', win: '#182229', lit: '#ccf4ff', style: 'plaster' }, // commercial glass/concrete
    { wall: '#c98d3c', trim: '#7b391e', win: '#241b16', lit: '#ffe6a3', style: 'old_dhaka' }, // old-Dhaka arched ochre plaster
    { wall: '#e4ecf2', trim: '#1d5b96', win: '#142636', lit: '#d8f4ff', style: 'tiled_modern' }, // tiled blue-white modern apartment tower
    { wall: '#c3c8ba', trim: '#165a38', win: '#18241e', lit: '#fff0b2', style: 'green_market' }, // green-shutter commercial market with awnings
  ];
  const s = Math.abs(seed);
  const p = palettes[s % palettes.length];
  const [c, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = p.wall;
  ctx.fillRect(0, 0, 256, 512);

  // Wall surface texture per Dhaka architectural style
  if (p.style === 'brick') {
    ctx.fillStyle = 'rgba(32, 12, 8, 0.28)';
    for (let y = 0; y < 420; y += 10) {
      ctx.fillRect(0, y, 256, 1.5);
      const off = ((y / 10) % 2) * 14;
      for (let x = off; x < 256; x += 28) ctx.fillRect(x, y, 1.5, 10);
    }
  } else if (p.style === 'old_dhaka') {
    // Weathered lime-ochre plaster streaks & heritage mold patina
    ctx.fillStyle = 'rgba(92, 46, 16, 0.14)';
    for (let i = 0; i < 36; i++) {
      const px = (i * 53 + s * 17) % 244;
      const py = (i * 67 + s * 11) % 404;
      ctx.fillRect(px, py, 14 + (i % 16), 24 + (i % 20));
    }
    // Ornamental vertical pilaster ribs between bays
    ctx.fillStyle = 'rgba(255, 232, 185, 0.24)';
    for (const px of [4, 86, 166, 246]) {
      ctx.fillRect(px, 0, 6, 424);
    }
  } else if (p.style === 'tiled_modern') {
    // Crisp blue vertical ceramic accent bands & subtle square tile grid
    ctx.fillStyle = '#1d5b96';
    ctx.fillRect(0, 0, 12, 424);
    ctx.fillRect(244, 0, 12, 424);
    ctx.fillStyle = 'rgba(29, 91, 150, 0.24)';
    ctx.fillRect(84, 0, 8, 424);
    ctx.fillRect(164, 0, 8, 424);
    ctx.fillStyle = 'rgba(24, 62, 102, 0.12)';
    for (let y = 0; y < 424; y += 16) ctx.fillRect(0, y, 256, 1);
    for (let x = 0; x < 256; x += 16) ctx.fillRect(x, 0, 1, 424);
  } else if (p.style === 'green_market') {
    // Weathered market plaster + damp concrete seams
    ctx.fillStyle = 'rgba(22, 48, 34, 0.08)';
    for (let i = 0; i < 34; i++) {
      ctx.fillRect((i * 43 + s * 23) % 240, (i * 61) % 410, 22, 26);
    }
  } else {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
    for (let i = 0; i < 40; i++) {
      ctx.fillRect((i * 47 + s * 19) % 240, (i * 71) % 410, 18, 28);
    }
  }

  // Floor ledges / cornices / veranda shadows
  for (let y = 0; y < 424; y += 68) {
    ctx.fillStyle = p.trim;
    ctx.fillRect(0, y, 256, 9);
    if (p.style === 'old_dhaka') {
      // Terracotta dentil molding under ochre cornice
      ctx.fillStyle = '#f2d39c';
      ctx.fillRect(0, y + 9, 256, 3);
      ctx.fillStyle = 'rgba(72, 28, 12, 0.42)';
      for (let dx = 4; dx < 256; dx += 12) ctx.fillRect(dx, y + 12, 6, 4);
    } else if (p.style === 'green_market') {
      // Deep veranda overhang shadow band
      ctx.fillStyle = 'rgba(10, 24, 16, 0.36)';
      ctx.fillRect(0, y + 9, 256, 10);
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, y + 9, 256, 4);
    }
  }

  // Windows tailored per architectural style
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 3; col++) {
      const wx = 20 + col * 80;
      const wy = 18 + row * 68;
      const isLit = ((s * 3 + row * 5 + col * 7) % 5) < 3;

      if (p.style === 'old_dhaka') {
        // Arched Old-Dhaka heritage window with wooden side shutters
        const cx = wx + 27;
        const archTopY = wy + 14;
        ctx.fillStyle = isLit ? p.lit : p.win;
        ctx.beginPath();
        ctx.arc(cx, archTopY, 21, Math.PI, 0);
        ctx.lineTo(cx + 21, wy + 44);
        ctx.lineTo(cx - 21, wy + 44);
        ctx.closePath();
        ctx.fill();
        if (isLit) {
          ctx.fillStyle = 'rgba(255, 196, 102, 0.38)';
          ctx.fillRect(cx - 21, wy + 26, 42, 18);
        }
        // Decorative arch border & fanlight radial ribs
        ctx.strokeStyle = '#f5dfb2';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, archTopY, 21, Math.PI, 0);
        ctx.lineTo(cx + 21, wy + 44);
        ctx.lineTo(cx - 21, wy + 44);
        ctx.closePath();
        ctx.stroke();
        ctx.strokeStyle = '#4a2915';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - 21, archTopY);
        ctx.lineTo(cx + 21, archTopY);
        ctx.moveTo(cx, wy - 7);
        ctx.lineTo(cx, wy + 44);
        ctx.moveTo(cx, archTopY);
        ctx.lineTo(cx - 14, wy);
        ctx.moveTo(cx, archTopY);
        ctx.lineTo(cx + 14, wy);
        ctx.stroke();
        // Louvered dark-green heritage wooden shutters
        ctx.fillStyle = '#1f5a3c';
        ctx.fillRect(wx - 4, wy + 12, 9, 32);
        ctx.fillRect(wx + 49, wy + 12, 9, 32);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        for (let ly = wy + 15; ly < wy + 42; ly += 5) {
          ctx.fillRect(wx - 3, ly, 7, 1.5);
          ctx.fillRect(wx + 50, ly, 7, 1.5);
        }
      } else if (p.style === 'tiled_modern') {
        // Wide modern reflective glass window with aluminum mullions & glass balcony rail
        ctx.fillStyle = isLit ? p.lit : p.win;
        ctx.fillRect(wx - 2, wy + 2, 58, 40);
        if (!isLit) {
          // Blue sky glass reflection streak
          ctx.fillStyle = 'rgba(130, 200, 255, 0.22)';
          ctx.beginPath();
          ctx.moveTo(wx, wy + 42);
          ctx.lineTo(wx + 24, wy + 2);
          ctx.lineTo(wx + 38, wy + 2);
          ctx.lineTo(wx + 14, wy + 42);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(180, 232, 255, 0.35)';
          ctx.fillRect(wx - 2, wy + 24, 58, 18);
        }
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(wx - 2, wy + 2, 58, 40);
        ctx.strokeStyle = '#1d5b96';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wx + 17, wy + 2);
        ctx.lineTo(wx + 17, wy + 42);
        ctx.moveTo(wx + 37, wy + 2);
        ctx.lineTo(wx + 37, wy + 42);
        ctx.stroke();
        // Sleek stainless railing bar across lower window bay
        ctx.fillStyle = 'rgba(220, 235, 248, 0.72)';
        ctx.fillRect(wx - 4, wy + 31, 62, 2.5);
      } else if (p.style === 'green_market') {
        // Commercial market veranda window with green-and-white striped awning + iron grilles
        ctx.fillStyle = isLit ? p.lit : p.win;
        ctx.fillRect(wx, wy + 4, 54, 38);
        if (isLit) {
          ctx.fillStyle = 'rgba(255, 214, 120, 0.36)';
          ctx.fillRect(wx, wy + 24, 54, 18);
        }
        ctx.strokeStyle = '#165a38';
        ctx.lineWidth = 3;
        ctx.strokeRect(wx, wy + 4, 54, 38);
        // Vertical iron security bars
        ctx.strokeStyle = isLit ? '#26382e' : '#587064';
        ctx.lineWidth = 1.8;
        for (let gx = wx + 13; gx < wx + 50; gx += 13) {
          ctx.beginPath();
          ctx.moveTo(gx, wy + 4);
          ctx.lineTo(gx, wy + 42);
          ctx.stroke();
        }
        // Slanted green-and-white market awning over top of window
        for (let ax = 0; ax < 60; ax += 10) {
          ctx.fillStyle = (ax / 10) % 2 === 0 ? '#157544' : '#f2efe6';
          ctx.fillRect(wx - 3 + ax, wy - 2, 10, 11);
        }
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(wx - 3, wy + 9, 60, 4);
      } else {
        // Standard Dhaka iron-grille windows
        ctx.fillStyle = isLit ? p.lit : p.win;
        ctx.fillRect(wx, wy, 54, 42);
        // Warm interior window gradient
        if (isLit) {
          ctx.fillStyle = 'rgba(255, 200, 110, 0.35)';
          ctx.fillRect(wx, wy + 24, 54, 18);
        }
        ctx.strokeStyle = '#d8d0c4';
        ctx.lineWidth = 3;
        ctx.strokeRect(wx, wy, 54, 42);
        // Cross grille bars
        ctx.strokeStyle = isLit ? '#3a342e' : '#6c737c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wx + 27, wy);
        ctx.lineTo(wx + 27, wy + 42);
        ctx.moveTo(wx, wy + 21);
        ctx.lineTo(wx + 54, wy + 21);
        ctx.stroke();
      }

      // Occasional outdoor AC compressor unit mounted beside window!
      if ((s + row + col) % 7 === 0) {
        ctx.fillStyle = '#e5e2dc';
        ctx.fillRect(wx + 56, wy + 20, 16, 14);
        ctx.fillStyle = '#2d3238';
        ctx.beginPath();
        ctx.arc(wx + 62, wy + 27, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Ground-floor corrugated shutter OR green market shutters OR colorful open Dhaka shop shelves!
  if (p.style === 'green_market') {
    // Twin green corrugated Dhaka market shutters with awning overhang
    ctx.fillStyle = '#156b40';
    ctx.fillRect(8, 424, 114, 88);
    ctx.fillRect(134, 424, 114, 88);
    ctx.fillStyle = '#0c4528';
    for (let y = 430; y < 512; y += 6) {
      ctx.fillRect(8, y, 114, 2);
      ctx.fillRect(134, y, 114, 2);
    }
    // Overhead green-white striped market shop canopy
    for (let ax = 4; ax < 252; ax += 16) {
      ctx.fillStyle = ((ax - 4) / 16) % 2 === 0 ? '#115e37' : '#f4f0e4';
      ctx.fillRect(ax, 416, 16, 14);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(4, 430, 248, 5);
    // Pasted shop notice
    ctx.fillStyle = '#ffdf4d';
    ctx.fillRect(30, 454, 70, 30);
    ctx.fillStyle = '#b3121b';
    ctx.font = '800 13px "Anek Bangla", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('দোকান ভাড়া', 65, 474);
  } else if (s % 2 === 0) {
    ctx.fillStyle = '#d4d0c7';
    ctx.fillRect(8, 424, 240, 88);
    ctx.fillStyle = '#a09b91';
    for (let y = 430; y < 512; y += 6) ctx.fillRect(8, y, 240, 2);
    ctx.fillStyle = '#f8f2e4';
    ctx.fillRect(28, 450, 62, 32);
    ctx.fillRect(154, 442, 68, 30);
    ctx.fillStyle = '#b3121b';
    ctx.font = '800 14px "Anek Bangla", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('টু-লেট', 59, 471);
    ctx.fillText('টিউশনি', 188, 462);
  } else {
    // Open Dhaka stationery / tea / general store with bright stacked shelf items!
    ctx.fillStyle = '#fff6e8';
    ctx.fillRect(8, 424, 240, 88);
    const shelfCols = ['#e0242b', '#22a854', '#2e7bff', '#ffcb1f', '#ff3fa4', '#ff7b24'];
    for (let row = 0; row < 3; row++) {
      const sy = 432 + row * 26;
      ctx.fillStyle = '#7a4d22';
      ctx.fillRect(12, sy + 18, 232, 4);
      for (let col = 0; col < 15; col++) {
        ctx.fillStyle = shelfCols[(s + row * 5 + col * 3) % shelfCols.length];
        const h = 11 + ((col + row) % 3) * 3;
        ctx.fillRect(16 + col * 15, sy + 18 - h, 10, h);
      }
    }
  }

  return toTexture(c);
}

export function createBusSignTexture(name: string, bodyColor: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = bodyColor;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#ffcb1f';
  ctx.fillRect(0, 88, 512, 16);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '800 50px "Baloo Da 2", sans-serif';
  ctx.fillText(name, 256, 68);
  return toTexture(c);
}

/** Authentic Dhaka Bus Side Livery Texture (windows with passenger silhouettes + Bengali route text!) */
export function createBusSideTexture(variant: number): THREE.CanvasTexture {
  const styles = [
    { body: '#c41878', stripe: '#f7efe0', title: 'গোলাপী এখন বাসে · মিরপুর ১০ - মতিঝিল', dbl: true },
    { body: '#c81c2b', stripe: '#ffcb1f', title: 'বিআরটিসি · শিক্ষার্থী পরিবহন · ভর্তি-পাস ৬ বছরে', dbl: true },
    { body: '#19458a', stripe: '#d4e6ff', title: 'গণপরিবহন · বন-জগন্নাথ, মতিঝিল', dbl: false },
    { body: '#187542', stripe: '#ffcb1f', title: 'তুরাগ এক্সপ্রেস · সিটিং সার্ভিস (দাঁড়িয়ে যান)', dbl: false },
  ];
  const st = styles[variant % styles.length];
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = st.body;
  ctx.fillRect(0, 0, 512, 256);

  // Side accent stripe
  ctx.fillStyle = st.stripe;
  ctx.fillRect(0, 148, 512, 18);

  // Windows (single or double decker) + dark passenger head silhouettes inside!
  const drawWindowRow = (wy: number, wh: number) => {
    for (let x = 22; x < 476; x += 64) {
      ctx.fillStyle = '#141e29';
      ctx.fillRect(x, wy, 52, wh);
      ctx.strokeStyle = '#d8d4cc';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, wy, 52, wh);
      // Seated passenger silhouette in every other window
      if ((x + wy) % 3 !== 0) {
        ctx.fillStyle = '#2e3b4a';
        ctx.beginPath();
        ctx.arc(x + 26, wy + wh * 0.48, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(x + 14, wy + wh * 0.68, 24, wh * 0.32);
      }
    }
  };
  if (st.dbl) {
    drawWindowRow(20, 48);
    drawWindowRow(86, 52);
  } else {
    drawWindowRow(34, 88);
  }

  // Bengali route lettering along lower flank
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '800 26px "Baloo Da 2", "Anek Bangla", sans-serif';
  ctx.fillText(st.title, 256, 206);

  return toTexture(c);
}

/** Bus Rear Panel Texture (মায়ের দোয়া · আল্লাহ ভরসা + red taillights) */
export function createBusRearTexture(bodyColor: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = bodyColor;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#141e29';
  ctx.fillRect(22, 22, 212, 74);
  // Decorative framed rear slogan
  ctx.fillStyle = '#5c0c18';
  ctx.fillRect(22, 118, 212, 86);
  ctx.strokeStyle = '#ffcb1f';
  ctx.lineWidth = 5;
  ctx.strokeRect(24, 120, 208, 82);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcb1f';
  ctx.font = '800 32px "Baloo Da 2", sans-serif';
  ctx.fillText('মায়ের দোয়া', 128, 160);
  ctx.fillStyle = '#fff0c8';
  ctx.font = '700 18px "Anek Bangla", sans-serif';
  ctx.fillText('আল্লাহ ভরসা', 128, 190);
  // Bright red taillights
  ctx.fillStyle = '#ff242b';
  ctx.fillRect(18, 214, 44, 24);
  ctx.fillRect(194, 214, 44, 24);
  return toTexture(c);
}

/** Iconic Bangladeshi Painted Cargo Truck Side Art Texture! */
export function createTruckSideTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 192);
  // Bright yellow base with red/blue/green folk horizontal stripes
  ctx.fillStyle = '#f5b81d';
  ctx.fillRect(0, 0, 512, 192);
  ctx.fillStyle = '#148549';
  ctx.fillRect(0, 28, 512, 24);
  ctx.fillStyle = '#d11937';
  ctx.fillRect(0, 52, 512, 68);
  ctx.fillStyle = '#1a65c8';
  ctx.fillRect(0, 120, 512, 34);

  // Geometric folk triangle borders along top and bottom
  for (let x = 0; x < 512; x += 24) {
    ctx.fillStyle = (x / 24) % 2 === 0 ? '#15110e' : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 24, 0);
    ctx.lineTo(x + 12, 24);
    ctx.fill();

    ctx.fillStyle = (x / 24) % 2 === 0 ? '#ffcb1f' : '#d11937';
    ctx.beginPath();
    ctx.moveTo(x, 192);
    ctx.lineTo(x + 24, 192);
    ctx.lineTo(x + 12, 162);
    ctx.fill();
  }

  // Painted floral medallions & calligraphy: মায়ের দোয়া · আল্লাহ ভরসা
  drawFlower(ctx, 48, 86, 22, '#ffcb1f', '#148549');
  drawFlower(ctx, 464, 86, 22, '#ffcb1f', '#148549');
  ctx.textAlign = 'center';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#15110e';
  ctx.font = '800 44px "Baloo Da 2", sans-serif';
  ctx.strokeText('মায়ের দোয়া · আল্লাহ ভরসা', 256, 102);
  ctx.fillStyle = '#fff5cc';
  ctx.fillText('মায়ের দোয়া · আল্লাহ ভরসা', 256, 102);
  return toTexture(c);
}

/** Iconic CNG Satirical Rear Sticker Texture ("মালিক না, ড্রাইভার · গালি মালিকরে দেন") */
export function createCngRearTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#147a44';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#ffcb1f';
  ctx.fillRect(10, 12, 236, 104);
  ctx.strokeStyle = '#15110e';
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 14, 232, 100);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#b3121b';
  ctx.font = '800 28px "Baloo Da 2", sans-serif';
  ctx.fillText('মালিক না, ড্রাইভার', 128, 56);
  ctx.fillStyle = '#15110e';
  ctx.font = '800 22px "Anek Bangla", sans-serif';
  ctx.fillText('গালি মালিকরে দেন', 128, 96);
  return toTexture(c);
}

/** Overhead Footbridge Silent-Zone Banner ("হর্ন বাজানো নিষেধ · নীরব এলাকা") */
export function createSilentZoneBannerTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#f5f0e6';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#1d1814';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 120);
  // Red crossed-horn symbol on left
  ctx.strokeStyle = '#d81e2c';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(82, 64, 42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1d1814';
  ctx.beginPath();
  ctx.moveTo(56, 56);
  ctx.lineTo(74, 56);
  ctx.lineTo(100, 40);
  ctx.lineTo(100, 88);
  ctx.lineTo(74, 72);
  ctx.lineTo(56, 72);
  ctx.fill();
  ctx.strokeStyle = '#d81e2c';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(52, 34);
  ctx.lineTo(112, 94);
  ctx.stroke();
  // Text
  ctx.textAlign = 'center';
  ctx.fillStyle = '#b3121b';
  ctx.font = '800 42px "Baloo Da 2", sans-serif';
  ctx.fillText('হর্ন বাজানো নিষেধ', 316, 62);
  ctx.fillStyle = '#1d1814';
  ctx.font = '800 28px "Anek Bangla", sans-serif';
  ctx.fillText('নীরব এলাকা', 316, 102);
  return toTexture(c);
}

/** Satirical Dhaka Roadside Billboards (ধোলাই পাউডার, ঋণসহজ ব্যাংক, দুঃস্বপ্ন নিবাস) */
export function createBillboardTexture(variant: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  const boards = [
    { bg: '#11a8b8', fg: '#ffffff', acc: '#ffcb1f', title: 'ধোলাই পাউডার', sub: 'ঢাকার ধুলা এক ধোয়ায় সাফ!', note: '*পাবলিকের ধোলাই এর আওতায় না' },
    { bg: '#0f3d7a', fg: '#ffcb1f', acc: '#ffffff', title: 'ঋণসহজ ব্যাংক', sub: 'মাত্র ১ মিনিটে লোন (শর্ত প্রযোজ্য)', note: 'বিদেশে চলে গেলে বিশেষ ছাড়' },
    { bg: '#7a1228', fg: '#fff2cc', acc: '#ffcb1f', title: 'দুঃস্বপ্ন নিবাস', sub: 'ফ্ল্যাট বুকিং চলছে · রাস্তার পাশে', note: 'জানালার সামনেই মেট্রো রেল!' },
    { bg: '#b3121b', fg: '#ffcb1f', acc: '#ffffff', title: 'শুভ বিবাহ', sub: 'কমিউনিটি সেন্টার সামনে বামে', note: 'গাড়ি পার্কিং: রাস্তার মাঝখানে' },
  ];
  const b = boards[variant % boards.length];
  ctx.fillStyle = b.bg;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = b.acc;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 240);
  ctx.textAlign = 'center';
  ctx.fillStyle = b.fg;
  ctx.font = '800 62px "Baloo Da 2", sans-serif';
  ctx.fillText(b.title, 256, 104);
  ctx.fillStyle = b.acc;
  ctx.font = '800 28px "Anek Bangla", sans-serif';
  ctx.fillText(b.sub, 256, 162);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '600 20px "Anek Bangla", sans-serif';
  ctx.fillText(b.note, 256, 212);
  return toTexture(c);
}

/** Protest Placard Sign Texture (দফা এক দাবি এক চা দুই, হর্ন দিলে দাবি দ্বিগুণ, ক্যামেরা এদিকে!) */
export function createProtestPlacardTexture(variant: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  const signs = [
    { bg: '#c81c2b', fg: '#ffffff', line1: 'দফা এক, দাবি এক', line2: 'চা দুই!' },
    { bg: '#fff3a8', fg: '#15110e', line1: 'হর্ন দিলে', line2: 'দাবি দ্বিগুণ' },
    { bg: '#f8f4ec', fg: '#c81c2b', line1: 'ক্যামেরা', line2: 'এদিকে!' },
    { bg: '#ffcb1f', fg: '#15110e', line1: 'জ্যাম কমাও', line2: 'না মানলে অবরোধ!' },
  ];
  const s = signs[variant % signs.length];
  ctx.fillStyle = s.bg;
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#15110e';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 120);
  ctx.textAlign = 'center';
  ctx.fillStyle = s.fg;
  ctx.font = '800 32px "Baloo Da 2", sans-serif';
  ctx.fillText(s.line1, 128, 56);
  ctx.font = '800 30px "Baloo Da 2", sans-serif';
  ctx.fillText(s.line2, 128, 100);
  return toTexture(c);
}

/** Metro Station Overhead Signboard (মিরপুর ১০, উত্তরা সেন্টার, শাহবাগ) */
export function createStationSignTexture(label: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 72);
  ctx.fillStyle = '#0e4a2c';
  ctx.fillRect(0, 0, 256, 72);
  ctx.strokeStyle = '#f4f0e4';
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, 246, 62);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px "Baloo Da 2", sans-serif';
  ctx.fillText(label, 128, 48);
  return toTexture(c);
}

/** Open Manhole Banana-Tree Warning Sign ("সাবধান! গর্তে কলাগাছ") */
export function createBananaSignTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#b57b42';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#4a2c12';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 120);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8f1018';
  ctx.font = '800 36px "Baloo Da 2", sans-serif';
  ctx.fillText('সাবধান!', 128, 52);
  ctx.fillStyle = '#15110e';
  ctx.font = '800 32px "Anek Bangla", sans-serif';
  ctx.fillText('গর্তে কলাগাছ', 128, 98);
  return toTexture(c);
}

/** Soft billowing black diesel smoke puff sprite for Dhaka Buses & Trucks */
export function createSmokePuffTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, 'rgba(18, 18, 20, 0.92)');
  g.addColorStop(0.45, 'rgba(28, 28, 32, 0.62)');
  g.addColorStop(0.8, 'rgba(42, 42, 46, 0.2)');
  g.addColorStop(1, 'rgba(42, 42, 46, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return toTexture(c);
}

/** Soft warm golden radial halo for Dhaka streetlamps (zero PointLight cost!) */
export function createLampHaloTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(255, 248, 210, 0.95)');
  g.addColorStop(0.28, 'rgba(255, 218, 130, 0.45)');
  g.addColorStop(0.68, 'rgba(255, 190, 90, 0.12)');
  g.addColorStop(1, 'rgba(255, 180, 70, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return toTexture(c);
}

/** Ground headlight beam cone projected ahead of the auto-rickshaw */
export function createHeadlightConeTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 240, 12, 128, 130, 185);
  g.addColorStop(0, 'rgba(255, 252, 232, 0.72)');
  g.addColorStop(0.45, 'rgba(255, 245, 205, 0.28)');
  g.addColorStop(1, 'rgba(255, 240, 180, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(106, 252);
  ctx.lineTo(18, 12);
  ctx.lineTo(238, 12);
  ctx.lineTo(150, 252);
  ctx.closePath();
  ctx.fill();
  return toTexture(c);
}

/** Floating 3D Torn Taka Banknote Pickup Badge above waiting roadside passengers! */
export function createPassengerBadgeTexture(fare: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 160);
  // Green rounded glowing pill card
  ctx.fillStyle = 'rgba(20, 152, 82, 0.92)';
  ctx.beginPath();
  ctx.roundRect(10, 10, 236, 128, 24);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.stroke();

  // White inner area
  ctx.fillStyle = '#f8fbf9';
  ctx.beginPath();
  ctx.roundRect(22, 22, 212, 104, 16);
  ctx.fill();

  // Green wave hand badge top-left
  ctx.fillStyle = '#188f4c';
  ctx.beginPath();
  ctx.arc(46, 46, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✋', 46, 54);

  // Torn Pink Bangladeshi Taka Note (৳)
  ctx.fillStyle = '#f4b5c8';
  ctx.strokeStyle = '#a8224e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(36, 74);
  ctx.lineTo(126, 74);
  ctx.lineTo(118, 92);
  ctx.lineTo(128, 108);
  ctx.lineTo(120, 118);
  ctx.lineTo(36, 118);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(138, 74);
  ctx.lineTo(220, 74);
  ctx.lineTo(220, 118);
  ctx.lineTo(136, 118);
  ctx.lineTo(144, 102);
  ctx.lineTo(134, 88);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const bnDigits = String(fare).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
  ctx.fillStyle = '#9e133e';
  ctx.font = '800 32px "Baloo Da 2", sans-serif';
  ctx.fillText('৳', 80, 108);
  ctx.fillText(bnDigits, 180, 108);

  // Bottom pointer triangle
  ctx.fillStyle = '#149852';
  ctx.beginPath();
  ctx.moveTo(114, 138);
  ctx.lineTo(142, 138);
  ctx.lineTo(128, 156);
  ctx.closePath();
  ctx.fill();

  return toTexture(c);
}

/** Generate 2D data URLs for Garage thumbnails so UI cards match the 3D auto 1:1 */
export function createGarageThumbnail(category: string, id: string, customName?: string): string {
  if (category === 'board') {
    return drawBoardCanvas(id, customName).toDataURL('image/png');
  }
  if (category === 'hood') {
    return drawHoodCanvas(id).toDataURL('image/png');
  }
  const [c, ctx] = makeCanvas(280, 140);
  if (category === 'lights') {
    ctx.fillStyle = '#182430';
    ctx.fillRect(0, 0, 280, 140);
    const palettes: Record<string, string[]> = {
      four_colours: ['#ff3fa4', '#2ee6ff', '#ffcb1f', '#37c46a'],
      wedding: ['#fff7d6', '#ffd23f', '#ffffff', '#ffb84d'],
      red_green: ['#e0242b', '#22c55e', '#e0242b', '#22c55e'],
      rainbow: ['#ff3b3b', '#ff9f1c', '#ffe600', '#2ec4b6', '#3a86ff', '#b5179e'],
    };
    const cols = palettes[id] ?? palettes.four_colours;
    // Draw arch of LED bulbs
    const pts: [number, number][] = [];
    for (let i = 0; i < 6; i++) pts.push([64, 124 - i * 19]);
    for (let i = 0; i < 10; i++) pts.push([74 + i * 15, 76]);
    for (let i = 0; i < 6; i++) pts.push([216, 124 - i * 19]);
    pts.forEach(([x, y], idx) => {
      const col = cols[idx % cols.length];
      ctx.shadowBlur = 12;
      ctx.shadowColor = col;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.shadowBlur = 0;
  } else if (category === 'sticker') {
    ctx.fillStyle = '#14372f';
    ctx.fillRect(0, 0, 280, 140);
    ctx.fillStyle = '#ff3fa4';
    ctx.fillRect(246, 0, 14, 140);
    if (id !== 'none') {
      ctx.save();
      ctx.translate(132, 70);
      ctx.rotate(-0.05);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-86, -38, 172, 76);
      if (id === 'press') {
        ctx.strokeStyle = '#d31926';
        ctx.lineWidth = 6;
        ctx.strokeRect(-78, -30, 156, 60);
        ctx.fillStyle = '#d31926';
        ctx.textAlign = 'center';
        ctx.font = '800 34px "Baloo Da 2", sans-serif';
        ctx.fillText('প্রেস', 0, 6);
        ctx.font = '800 14px sans-serif';
        ctx.fillText('PRESS', 0, 25);
      } else if (id === 'doctor') {
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 6;
        ctx.strokeRect(-78, -30, 156, 60);
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(-44, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-48, -12, 8, 24);
        ctx.fillRect(-56, -4, 24, 8);
        ctx.fillStyle = '#15803d';
        ctx.textAlign = 'center';
        ctx.font = '800 28px "Baloo Da 2", sans-serif';
        ctx.fillText('ডাক্তার', 24, 10);
      } else {
        ctx.strokeStyle = '#15110e';
        ctx.lineWidth = 5;
        ctx.strokeRect(-78, -30, 156, 60);
        ctx.fillStyle = '#15110e';
        ctx.textAlign = 'center';
        ctx.font = '800 20px "Anek Bangla", sans-serif';
        ctx.fillText('নম্বর প্লেট', 0, -4);
        ctx.font = '800 23px "Anek Bangla", sans-serif';
        ctx.fillText('আবেদনকৃত', 0, 22);
      }
      ctx.restore();
    }
  } else if (category === 'parts') {
    ctx.fillStyle = '#102d26';
    ctx.fillRect(0, 0, 280, 140);
    if (id === 'lithium') {
      const g = ctx.createLinearGradient(56, 36, 224, 110);
      g.addColorStop(0, '#1e66c8');
      g.addColorStop(1, '#26b0e8');
      ctx.fillStyle = g;
      ctx.fillRect(56, 40, 168, 70);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(56, 30, 168, 12);
      ctx.fillStyle = '#ff3b3b';
      ctx.fillRect(72, 22, 16, 10);
      ctx.fillStyle = '#15110e';
      ctx.fillRect(192, 22, 16, 10);
      ctx.fillStyle = '#37c46a';
      for (let i = 0; i < 5; i++) ctx.fillRect(154 + i * 11, 56, 8, 18);
      ctx.fillStyle = '#ffcb1f';
      ctx.font = '800 28px sans-serif';
      ctx.fillText('⚡', 72, 86);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 18px monospace';
      ctx.fillText('LiFePO4', 112, 96);
    } else {
      const count = id === 'batt_5' ? 5 : 4;
      const startX = count === 5 ? 18 : 34;
      for (let i = 0; i < count; i++) {
        const bx = startX + i * 50;
        const by = i === 4 ? 54 : 42;
        ctx.fillStyle = '#1c1d1f';
        ctx.fillRect(bx, by, 44, 62);
        ctx.fillStyle = '#ffcb1f';
        ctx.fillRect(bx, by + 12, 44, 6);
        ctx.fillStyle = '#e0242b';
        ctx.fillRect(bx + 6, by - 6, 8, 6);
        ctx.fillStyle = '#9ca3af';
        ctx.fillRect(bx + 30, by - 6, 8, 6);
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('12V', bx + 22, by + 44);
      }
    }
  }
  return c.toDataURL('image/png');
}

/** Tall Vertical Dhaka Neon / Painted Blade Shop Signs (128x512) */
export function createVerticalBladeSignTexture(variant: number): THREE.CanvasTexture {
  const signs = [
    {
      bgTop: '#0b5e34',
      bgBot: '#073b20',
      border: '#4dff9a',
      fg: '#ffffff',
      accent: '#ffcb1f',
      badge: 'cross' as const,
      lines: ['ফার্মেসি', '২৪', 'ঘন্টা'],
      foot: 'ওষুধ ও সেবা',
    },
    {
      bgTop: '#0d346b',
      bgBot: '#081e40',
      border: '#3ee8ff',
      fg: '#ffffff',
      accent: '#ffcb1f',
      badge: 'pulse' as const,
      lines: ['ডায়াগনস্টিক', 'সেন্টার'],
      foot: 'ডিজিটাল টেস্ট',
    },
    {
      bgTop: '#d41468',
      bgBot: '#940a47',
      border: '#ffdf6b',
      fg: '#ffffff',
      accent: '#fff2b3',
      badge: 'taka' as const,
      lines: ['বিকাশ', 'এজেন্ট'],
      foot: 'ক্যাশ ইন · আউট',
    },
    {
      bgTop: '#a6121f',
      bgBot: '#610811',
      border: '#ffcb1f',
      fg: '#fff6d6',
      accent: '#ffcb1f',
      badge: 'steam' as const,
      lines: ['হোটেল', 'ও', 'রেস্তোরাঁ'],
      foot: 'কাচ্চি · ভাত',
    },
    {
      bgTop: '#162873',
      bgBot: '#0c1647',
      border: '#ffcb1f',
      fg: '#ffcb1f',
      accent: '#ffffff',
      badge: 'star' as const,
      lines: ['আলিফ', 'কোচিং'],
      foot: 'জিপিএ-৫ ব্যাচ',
    },
  ];
  const s = signs[Math.abs(variant) % signs.length];
  const [c, ctx] = makeCanvas(128, 512);

  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, s.bgTop);
  g.addColorStop(1, s.bgBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 512);

  // Outer neon-painted glowing frame
  ctx.strokeStyle = s.border;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 116, 500);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 100, 484);

  // Top emblem medallion
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.arc(64, 62, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = s.border;
  ctx.lineWidth = 3;
  ctx.stroke();

  if (s.badge === 'cross') {
    ctx.fillStyle = '#e0242b';
    ctx.fillRect(56, 42, 16, 40);
    ctx.fillRect(44, 54, 40, 16);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(56, 42, 16, 40);
  } else if (s.badge === 'pulse') {
    ctx.strokeStyle = '#3ee8ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(38, 62);
    ctx.lineTo(50, 62);
    ctx.lineTo(57, 44);
    ctx.lineTo(66, 78);
    ctx.lineTo(74, 54);
    ctx.lineTo(80, 62);
    ctx.lineTo(90, 62);
    ctx.stroke();
  } else if (s.badge === 'taka') {
    ctx.fillStyle = '#ffdf6b';
    ctx.textAlign = 'center';
    ctx.font = '800 38px "Baloo Da 2", sans-serif';
    ctx.fillText('৳', 64, 75);
  } else if (s.badge === 'steam') {
    ctx.fillStyle = '#ffcb1f';
    ctx.beginPath();
    ctx.arc(64, 70, 18, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#fff6d6';
    ctx.lineWidth = 3;
    for (const sx of [54, 64, 74]) {
      ctx.beginPath();
      ctx.moveTo(sx, 62);
      ctx.quadraticCurveTo(sx - 4, 53, sx + 2, 44);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#ffcb1f';
    ctx.textAlign = 'center';
    ctx.font = '800 36px sans-serif';
    ctx.fillText('★', 64, 75);
  }

  // Stacked vertical Bangla shop sign lines
  ctx.textAlign = 'center';
  const count = s.lines.length;
  const startY = count === 2 ? 210 : 178;
  const stepY = count === 2 ? 96 : 78;
  s.lines.forEach((line, idx) => {
    const y = startY + idx * stepY;
    const fontSize = line.length > 8 ? 24 : line.length > 5 ? 30 : 38;
    ctx.font = `800 ${fontSize}px "Baloo Da 2", "Anek Bangla", sans-serif`;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillText(line, 66, y + 3, 98);
    ctx.fillStyle = idx === 1 ? s.accent : s.fg;
    ctx.fillText(line, 64, y, 98);
  });

  // Decorative neon divider bar
  ctx.fillStyle = s.border;
  ctx.fillRect(24, 412, 80, 4);

  // Bottom tag strip
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(16, 430, 96, 54);
  ctx.fillStyle = s.accent;
  ctx.font = '700 17px "Anek Bangla", sans-serif';
  ctx.fillText(s.foot, 64, 463, 90);

  return toTexture(c);
}

/** Roadside Dhaka Tong Tea Stall Signboards (512x128) */
export function createTongSignTexture(variant: number): THREE.CanvasTexture {
  const boards = [
    {
      bg: '#6e141a',
      border: '#ffcb1f',
      fg: '#ffcb1f',
      subFg: '#fff2d6',
      title: 'মামার স্পেশাল মালাই চা',
      sub: 'ঘন দুধ · আদা-লেবু · বনরুটি ও বিস্কুট',
      accent: '#d94d1a',
    },
    {
      bg: '#104f3d',
      border: '#ffdf5e',
      fg: '#ffffff',
      subFg: '#ffdf5e',
      title: 'টং ঘর · আড্ডা ফ্রি',
      sub: 'দেশের রাজনীতি · ক্রিকেট বিশ্লেষণ এখানেই',
      accent: '#1c7c5c',
    },
    {
      bg: '#145c2c',
      border: '#ffcb1f',
      fg: '#ffcb1f',
      subFg: '#ffffff',
      title: 'বিসমিল্লাহ পান-সুপারি ও চা',
      sub: 'মিষ্টি পান · র-চা · দুধ চা · ফ্লেক্সিলোড',
      accent: '#c81c2b',
    },
  ];
  const b = boards[Math.abs(variant) % boards.length];
  const [c, ctx] = makeCanvas(512, 128);

  ctx.fillStyle = b.bg;
  ctx.fillRect(0, 0, 512, 128);

  // Subtle hand-painted tin stripe at bottom
  ctx.fillStyle = b.accent;
  ctx.fillRect(0, 86, 512, 42);

  // Double hand-painted border + corner rivets
  ctx.strokeStyle = b.border;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 118);
  ctx.fillStyle = '#d8d2c4';
  for (const [rx, ry] of [[16, 16], [496, 16], [16, 112], [496, 112]]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Steaming glass teacup icon on left
  ctx.fillStyle = '#fff5d9';
  ctx.fillRect(26, 46, 30, 34);
  ctx.fillStyle = '#a85a22';
  ctx.fillRect(29, 52, 24, 24);
  ctx.strokeStyle = '#fff5d9';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(56, 62, 8, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  for (const sx of [34, 41, 48]) {
    ctx.beginPath();
    ctx.moveTo(sx, 42);
    ctx.quadraticCurveTo(sx - 3, 33, sx + 2, 26);
    ctx.stroke();
  }

  // Title & subtitle
  ctx.textAlign = 'center';
  ctx.font = '800 38px "Baloo Da 2", "Anek Bangla", sans-serif';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillText(b.title, 280, 62, 410);
  ctx.fillStyle = b.fg;
  ctx.fillText(b.title, 278, 59, 410);

  ctx.fillStyle = b.subFg;
  ctx.font = '700 20px "Anek Bangla", sans-serif';
  ctx.fillText(b.sub, 272, 112, 430);

  return toTexture(c);
}

/** Yellow-Black Dhaka WASA Road-Cutting Hazard Sign (512x256) */
export function createWasaSignTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);

  // Bright hazard yellow base
  ctx.fillStyle = '#ffcb1f';
  ctx.fillRect(0, 0, 512, 256);

  // Diagonal black-and-yellow hazard chevron stripes top & bottom
  ctx.save();
  ctx.fillStyle = '#15110e';
  for (let x = -32; x < 544; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 18, 0);
    ctx.lineTo(x + 4, 26);
    ctx.lineTo(x - 14, 26);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x, 230);
    ctx.lineTo(x + 18, 230);
    ctx.lineTo(x + 4, 256);
    ctx.lineTo(x - 14, 256);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Heavy inner black frame
  ctx.strokeStyle = '#15110e';
  ctx.lineWidth = 7;
  ctx.strokeRect(8, 28, 496, 200);

  // Warning triangle icon on left
  ctx.fillStyle = '#c81c2b';
  ctx.beginPath();
  ctx.moveTo(64, 54);
  ctx.lineTo(28, 122);
  ctx.lineTo(100, 122);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#15110e';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#ffcb1f';
  ctx.textAlign = 'center';
  ctx.font = '800 40px sans-serif';
  ctx.fillText('!', 64, 114);

  // Main headline
  ctx.fillStyle = '#b3121b';
  ctx.font = '800 36px "Baloo Da 2", "Anek Bangla", sans-serif';
  ctx.fillText('সাবধান!', 296, 82);
  ctx.fillStyle = '#15110e';
  ctx.font = '800 36px "Baloo Da 2", "Anek Bangla", sans-serif';
  ctx.fillText('ওয়াসার কাজ চলিতেছে', 296, 130, 380);

  // Dark satirical timeline strip
  ctx.fillStyle = '#15110e';
  ctx.fillRect(24, 154, 464, 58);
  ctx.fillStyle = '#ffcb1f';
  ctx.font = '800 28px "Anek Bangla", "Baloo Da 2", sans-serif';
  ctx.fillText('শুরু: ২০১৮ · শেষ: আল্লাহ জানে', 256, 193, 444);

  // Subtle roadside dust & mud splatters near bottom corners
  ctx.fillStyle = 'rgba(72, 48, 22, 0.25)';
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.arc(20 + (i * 29) % 472, 212 + (i * 11) % 36, 3 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }

  return toTexture(c);
}

/** Blue-White BRTA / DMP Mobile Court Checkpoint Sign (512x256) */
export function createCheckpointSignTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);

  ctx.fillStyle = '#f4f8fc';
  ctx.fillRect(0, 0, 512, 256);

  // Official DMP / BRTA top blue header & bottom bar
  ctx.fillStyle = '#0d3b7d';
  ctx.fillRect(0, 0, 512, 66);
  ctx.fillStyle = '#d31926';
  ctx.fillRect(0, 66, 512, 7);
  ctx.fillStyle = '#0d3b7d';
  ctx.fillRect(0, 210, 512, 46);

  // Outer blue border
  ctx.strokeStyle = '#0d3b7d';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 248);

  // Official crest badge on top-left
  ctx.fillStyle = '#ffcb1f';
  ctx.beginPath();
  ctx.arc(46, 34, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0d3b7d';
  ctx.beginPath();
  ctx.arc(46, 34, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffcb1f';
  ctx.textAlign = 'center';
  ctx.font = '800 18px sans-serif';
  ctx.fillText('★', 46, 40);

  // Header strip text
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 28px "Baloo Da 2", "Anek Bangla", sans-serif';
  ctx.fillText('বিআরটিএ · ডিএমপি ট্রাফিক', 276, 44);

  // Main checkpoint text
  ctx.fillStyle = '#0d3b7d';
  ctx.font = '800 36px "Baloo Da 2", "Anek Bangla", sans-serif';
  ctx.fillText('মোবাইল কোর্ট · কাগজপত্র চেকিং', 256, 130, 468);

  // Instruction subline
  ctx.fillStyle = '#c81c2b';
  ctx.font = '800 30px "Anek Bangla", "Baloo Da 2", sans-serif';
  ctx.fillText('হেলমেট ও লাইসেন্স দেখান', 256, 184, 460);

  // Bottom bar
  ctx.fillStyle = '#ffcb1f';
  ctx.font = '700 20px "Anek Bangla", sans-serif';
  ctx.fillText('থামুন · গতি কমান · আইন মানুন', 256, 240);

  return toTexture(c);
}

/** Ornate Crimson-and-Gold Dhaka Wedding Baraat Banner (512x160) */
export function createWeddingBannerTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);

  const g = ctx.createLinearGradient(0, 0, 512, 160);
  g.addColorStop(0, '#7c0a1e');
  g.addColorStop(0.5, '#b81430');
  g.addColorStop(1, '#7c0a1e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 160);

  // Ornate double gold frame
  ctx.strokeStyle = '#ffcb1f';
  ctx.lineWidth = 7;
  ctx.strokeRect(6, 6, 500, 148);
  ctx.strokeStyle = '#ffe994';
  ctx.lineWidth = 2;
  ctx.strokeRect(15, 15, 482, 130);

  // Festive marigold garland motifs (গাঁদা ফুল) along top & corners
  for (let x = 44; x <= 468; x += 53) {
    // Green mango-leaf accent behind marigold
    ctx.fillStyle = '#1b8a44';
    ctx.beginPath();
    ctx.ellipse(x - 10, 26, 9, 4, -0.4, 0, Math.PI * 2);
    ctx.ellipse(x + 10, 26, 9, 4, 0.4, 0, Math.PI * 2);
    ctx.fill();
    drawFlower(ctx, x, 24, 13, x % 2 === 0 ? '#ff8c1a' : '#ffcb1f', '#d43a0f');
  }
  // Larger marigold rosettes at lower corners
  drawFlower(ctx, 44, 124, 18, '#ff8c1a', '#ffcb1f');
  drawFlower(ctx, 468, 124, 18, '#ff8c1a', '#ffcb1f');
  drawFlower(ctx, 74, 134, 12, '#ffcb1f', '#e0242b');
  drawFlower(ctx, 438, 134, 12, '#ffcb1f', '#e0242b');

  // Main ornate calligraphy
  ctx.textAlign = 'center';
  ctx.font = '800 42px "Baloo Da 2", "Anek Bangla", sans-serif';
  ctx.fillStyle = '#3b030c';
  ctx.fillText('শুভ বিবাহ · বরযাত্রী যাচ্ছে', 258, 92, 430);
  ctx.fillStyle = '#ffdf6b';
  ctx.fillText('শুভ বিবাহ · বরযাত্রী যাচ্ছে', 256, 89, 430);

  // Festive subline
  ctx.fillStyle = '#fff3d6';
  ctx.font = '700 20px "Anek Bangla", sans-serif';
  ctx.fillText('♥ পথ ছাড়ুন · ব্যান্ডপার্টি ও কাচ্চি আসছে ♥', 256, 132, 340);

  return toTexture(c);
}

/** Colorful Dhaka Hanging Street Festoon Posters (256x192) */
export function createFestoonPosterTexture(variant: number): THREE.CanvasTexture {
  const posters = [
    {
      bgTop: '#0d6e3a',
      bgBot: '#084222',
      accent: '#ffcb1f',
      ribbon: '#c81c2b',
      fg: '#ffffff',
      line1: 'ভাইয়ের পক্ষ থেকে',
      line2: 'শুভেচ্ছা',
      sub: 'সকল এলাকাবাসীকে জানাই',
      hasPortrait: true,
    },
    {
      bgTop: '#ffdf4d',
      bgBot: '#f0b400',
      accent: '#b3121b',
      ribbon: '#15110e',
      fg: '#b3121b',
      line1: 'ভর্তি চলছে!',
      line2: 'জিপিএ-৫ গ্যারান্টি',
      sub: 'নতুন ব্যাচে সীমিত আসন',
      hasPortrait: false,
    },
    {
      bgTop: '#14429c',
      bgBot: '#0b255c',
      accent: '#ff8a1f',
      ribbon: '#ffcb1f',
      fg: '#ffffff',
      line1: 'বিশেষ কোচিং',
      line2: 'অফার',
      sub: '৫০% ছাড়ে স্পেশাল ব্যাচ',
      hasPortrait: false,
    },
    {
      bgTop: '#8c1464',
      bgBot: '#52083a',
      accent: '#ffcb1f',
      ribbon: '#188f4c',
      fg: '#fff6d6',
      line1: 'এলাকাবাসীর পক্ষ',
      line2: 'থেকে অভিনন্দন',
      sub: 'আমাদের গর্ব · প্রাণঢালা শুভেচ্ছা',
      hasPortrait: true,
    },
  ];
  const p = posters[Math.abs(variant) % posters.length];
  const [c, ctx] = makeCanvas(256, 192);

  const g = ctx.createLinearGradient(0, 0, 0, 192);
  g.addColorStop(0, p.bgTop);
  g.addColorStop(1, p.bgBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 192);

  // Decorative border + top hanging eyelets
  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 246, 182);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(24, 16, 4, 0, Math.PI * 2);
  ctx.arc(232, 16, 4, 0, Math.PI * 2);
  ctx.fill();

  // Top decorative ribbon strip
  ctx.fillStyle = p.ribbon;
  ctx.fillRect(10, 138, 236, 42);

  if (p.hasPortrait) {
    // Classic Dhaka festoon smiling portrait medallion on left
    ctx.fillStyle = '#fff5d9';
    ctx.beginPath();
    ctx.arc(46, 76, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Stylized silhouette head & shoulders
    ctx.fillStyle = '#2b211c';
    ctx.beginPath();
    ctx.arc(46, 68, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(46, 98, 18, Math.PI, 0);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = p.fg;
    ctx.font = '800 22px "Baloo Da 2", "Anek Bangla", sans-serif';
    ctx.fillText(p.line1, 158, 66, 158);
    ctx.fillStyle = p.accent;
    ctx.font = '800 28px "Baloo Da 2", "Anek Bangla", sans-serif';
    ctx.fillText(p.line2, 158, 106, 158);
  } else {
    drawFlower(ctx, 28, 38, 11, p.accent, '#ffffff');
    drawFlower(ctx, 228, 38, 11, p.accent, '#ffffff');
    ctx.textAlign = 'center';
    ctx.fillStyle = p.fg;
    ctx.font = '800 32px "Baloo Da 2", "Anek Bangla", sans-serif';
    ctx.fillText(p.line1, 128, 68, 226);
    ctx.fillStyle = p.accent;
    ctx.font = '800 28px "Baloo Da 2", "Anek Bangla", sans-serif';
    ctx.fillText(p.line2, 128, 112, 226);
  }

  // Bottom ribbon tagline
  ctx.textAlign = 'center';
  ctx.fillStyle = p.ribbon === '#ffcb1f' ? '#15110e' : '#ffffff';
  ctx.font = '700 17px "Anek Bangla", sans-serif';
  ctx.fillText(p.sub, 128, 165, 224);

  return toTexture(c);
}

/** Blue-White Dhaka Metropolitan Police Traffic Box Wall Texture (512x256) */
export function createPoliceBoxTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);

  // Crisp off-white traffic box walls
  ctx.fillStyle = '#eef3f8';
  ctx.fillRect(0, 0, 512, 256);

  // Top DMP Blue Fascia Band
  ctx.fillStyle = '#0d479c';
  ctx.fillRect(0, 0, 512, 62);
  ctx.fillStyle = '#d31926';
  ctx.fillRect(0, 62, 512, 6);

  // Mid DMP blue horizontal waist stripe
  ctx.fillStyle = '#0d479c';
  ctx.fillRect(0, 174, 512, 28);
  ctx.fillStyle = '#ffcb1f';
  ctx.fillRect(0, 174, 512, 4);
  ctx.fillRect(0, 198, 512, 4);

  // Concrete kickplate along bottom
  ctx.fillStyle = '#9aa8b8';
  ctx.fillRect(0, 236, 512, 20);

  // Small DMP shield emblem on fascia left & right
  const drawShield = (cx: number) => {
    ctx.fillStyle = '#ffcb1f';
    ctx.beginPath();
    ctx.moveTo(cx, 12);
    ctx.lineTo(cx + 16, 18);
    ctx.lineTo(cx + 13, 40);
    ctx.lineTo(cx, 50);
    ctx.lineTo(cx - 13, 40);
    ctx.lineTo(cx - 16, 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0d479c';
    ctx.beginPath();
    ctx.arc(cx, 31, 7, 0, Math.PI * 2);
    ctx.fill();
  };
  drawShield(40);
  drawShield(472);

  // Header text: ডিএমপি · ট্রাফিক পুলিশ বক্স
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 32px "Baloo Da 2", "Anek Bangla", sans-serif';
  ctx.fillText('ডিএমপি · ট্রাফিক পুলিশ বক্স', 256, 44, 380);

  // Observation windows band (3 recessed tinted traffic-box windows)
  const winXs = [26, 184, 342];
  for (const wx of winXs) {
    // Window frame shadow
    ctx.fillStyle = '#c5d2e0';
    ctx.fillRect(wx - 4, 82, 148, 80);
    // Dark tinted glass
    ctx.fillStyle = '#182b40';
    ctx.fillRect(wx, 86, 140, 72);
    // Diagonal sky reflection highlight
    ctx.fillStyle = 'rgba(130, 200, 255, 0.22)';
    ctx.beginPath();
    ctx.moveTo(wx + 12, 158);
    ctx.lineTo(wx + 48, 86);
    ctx.lineTo(wx + 72, 86);
    ctx.lineTo(wx + 36, 158);
    ctx.closePath();
    ctx.fill();
    // Crisp white aluminum window mullions
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(wx, 86, 140, 72);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx + 70, 86);
    ctx.lineTo(wx + 70, 158);
    ctx.stroke();
  }

  // Lower wall panel joints & DMP Traffic subtitle on blue waist band
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 16px "Anek Bangla", sans-serif';
  ctx.fillText('DHAKA METROPOLITAN POLICE · TRAFFIC DIVISION', 256, 193, 460);

  ctx.strokeStyle = 'rgba(13, 71, 156, 0.25)';
  ctx.lineWidth = 2;
  for (const px of [128, 256, 384]) {
    ctx.beginPath();
    ctx.moveTo(px, 202);
    ctx.lineTo(px, 236);
    ctx.stroke();
  }

  return toTexture(c);
}
