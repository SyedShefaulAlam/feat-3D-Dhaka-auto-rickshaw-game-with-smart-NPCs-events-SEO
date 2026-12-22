import { Lang, MostWantedEntry } from '../data/catalog';
import { formatNumber, formatTaka } from '../data/i18n';

/** Renders an illustrated Dhaka Cinema Poster for each of the 3 Races ("আজকের শো") */
export function createRacePosterDataUrl(raceId: string): string {
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 360;
  const ctx = c.getContext('2d')!;

  if (raceId === 'don_vs_mama') {
    // Sunset New Market backdrop with Bengali shop signs + Wheelie Auto + Chasing Mama!
    const bg = ctx.createLinearGradient(0, 0, 0, 360);
    bg.addColorStop(0, '#c27a48');
    bg.addColorStop(0.55, '#8f5534');
    bg.addColorStop(0.7, '#342c28');
    bg.addColorStop(1, '#1d1816');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 480, 360);

    // Corrugated shop shutters
    ctx.fillStyle = '#dcd4c4';
    ctx.fillRect(0, 145, 480, 118);
    ctx.fillStyle = '#b5ad9e';
    for (let y = 152; y < 260; y += 9) ctx.fillRect(0, y, 480, 2);

    // Shop signboards: অবৈধ চার্জিং, রয়েল ইলেকট্রনিক্স, নিউ মডেল টেইলার্স
    ctx.fillStyle = '#fff5d1';
    ctx.fillRect(36, 48, 224, 34);
    ctx.strokeStyle = '#15110e';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 48, 224, 34);
    ctx.fillStyle = '#b3121b';
    ctx.font = '800 17px "Anek Bangla", sans-serif';
    ctx.fillText('⚡ অবৈধ চার্জিং পয়েন্ট', 48, 70);

    ctx.fillStyle = '#133a7c';
    ctx.fillRect(10, 100, 200, 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px "Baloo Da 2", sans-serif';
    ctx.fillText('রয়েল ইলেকট্রনিক্স', 20, 128);

    ctx.fillStyle = '#14110f';
    ctx.fillRect(224, 100, 246, 42);
    ctx.strokeStyle = '#ffcb1f';
    ctx.strokeRect(224, 100, 246, 42);
    ctx.fillStyle = '#ffcb1f';
    ctx.fillText('নিউ মডেল টেইলার্স', 238, 128);

    // Yellow-black curb
    for (let x = 0; x < 480; x += 28) {
      ctx.fillStyle = (x / 28) % 2 === 0 ? '#ffcb1f' : '#15110e';
      ctx.fillRect(x, 260, 28, 12);
    }

    // Chasing Traffic Mama sprinting from the left!
    ctx.fillStyle = '#a38b61';
    ctx.fillRect(72, 230, 14, 48);
    ctx.fillRect(92, 224, 14, 48);
    ctx.fillStyle = '#b7d83c';
    ctx.fillRect(68, 174, 40, 56);
    ctx.fillStyle = '#c28154';
    ctx.beginPath();
    ctx.arc(90, 158, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a345c';
    ctx.fillRect(74, 140, 32, 10);

    // Auto-Rickshaw popping an EPIC WHEELIE!
    ctx.save();
    ctx.translate(220, 286);
    ctx.rotate(-0.46);
    // Rear wheel
    ctx.strokeStyle = '#15110e';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 32, Math.sin(a) * 32);
      ctx.stroke();
    }
    // Front wheel raised high in air!
    ctx.strokeStyle = '#15110e';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(146, -18, 30, 0, Math.PI * 2);
    ctx.stroke();
    // Blue/Red chassis
    ctx.fillStyle = '#1452c8';
    ctx.fillRect(-44, -46, 86, 40);
    ctx.fillStyle = '#d11937';
    ctx.fillRect(42, -32, 92, 16);
    // Floral Red Hood
    ctx.fillStyle = '#b4122b';
    ctx.beginPath();
    ctx.moveTo(-54, -46);
    ctx.lineTo(-40, -124);
    ctx.lineTo(38, -112);
    ctx.lineTo(28, -46);
    ctx.closePath();
    ctx.fill();
    // Yellow flowers on hood
    ctx.fillStyle = '#ffcb1f';
    [[-16, -92], [12, -84], [-10, -64]].forEach(([fx, fy]) => {
      ctx.beginPath();
      ctx.arc(fx, fy, 10, 0, Math.PI * 2);
      ctx.fill();
    });
    // Driver leaning forward gripping handlebars!
    ctx.fillStyle = '#1a1a1d';
    ctx.fillRect(58, -96, 26, 48);
    ctx.fillStyle = '#c28154';
    ctx.beginPath();
    ctx.arc(82, -110, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (raceId === 'future_park') {
    // Bright indoor Shopping Mall corridor with red carpet + mob chasing!
    ctx.fillStyle = '#efe9df';
    ctx.fillRect(0, 0, 480, 360);
    // Perspective mall ceiling & side glass shops
    ctx.fillStyle = '#d4c9b8';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(135, 115);
    ctx.lineTo(135, 250);
    ctx.lineTo(0, 360);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(480, 0);
    ctx.lineTo(345, 115);
    ctx.lineTo(345, 250);
    ctx.lineTo(480, 360);
    ctx.fill();
    // Red carpet runner
    ctx.fillStyle = '#9e1c2b';
    ctx.beginPath();
    ctx.moveTo(180, 150);
    ctx.lineTo(300, 150);
    ctx.lineTo(420, 360);
    ctx.lineTo(60, 360);
    ctx.fill();
    // Festive overhead pennants
    const pCols = ['#ff3fa4', '#ffcb1f', '#2ee6ff', '#37c46a'];
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = pCols[i % 4];
      ctx.beginPath();
      ctx.moveTo(i * 30, 0);
      ctx.lineTo(i * 30 + 30, 0);
      ctx.lineTo(i * 30 + 15, 28);
      ctx.fill();
    }
    // Angry colorful mob raising fists behind!
    const mobCols = ['#e0242b', '#2266c8', '#8c24a8', '#1e8a4c', '#e68a19'];
    [130, 185, 240, 295, 348].forEach((mx, i) => {
      ctx.fillStyle = mobCols[i];
      ctx.fillRect(mx - 14, 110 + (i % 2) * 14, 28, 46);
      ctx.fillRect(mx - 22, 86 + (i % 2) * 14, 9, 34); // raised arm!
      ctx.fillRect(mx + 13, 86 + (i % 2) * 14, 9, 34);
      ctx.fillStyle = '#c28154';
      ctx.beginPath();
      ctx.arc(mx, 96 + (i % 2) * 14, 11, 0, Math.PI * 2);
      ctx.fill();
    });
    // Auto speeding toward camera in foreground!
    ctx.fillStyle = '#1452c8';
    ctx.fillRect(172, 232, 136, 74);
    ctx.fillStyle = '#b4122b';
    ctx.fillRect(176, 174, 128, 62);
    ctx.fillStyle = '#ffcb1f';
    for (let x = 192; x <= 288; x += 32) {
      ctx.beginPath();
      ctx.arc(x, 198, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f7efe0';
    ctx.fillRect(220, 212, 40, 44);
  } else {
    // Airport Runway: Banglar Tesla vs Giant Bangladesh Jetliner!
    const sky = ctx.createLinearGradient(0, 0, 0, 220);
    sky.addColorStop(0, '#0f2c63');
    sky.addColorStop(1, '#3b8ad9');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 480, 220);
    // Runway tarmac
    ctx.fillStyle = '#262930';
    ctx.fillRect(0, 210, 480, 150);
    // Speed perspective runway lines
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(232 - i * 4, 218 + i * 28, 12 + i * 8, 14);
    }
    // Glowing yellow runway boost light strips
    ctx.fillStyle = '#ffea00';
    ctx.fillRect(72, 260, 74, 12);
    ctx.fillRect(46, 304, 92, 16);
    // Giant Jetliner banking right!
    ctx.save();
    ctx.translate(310, 150);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(0, 0, 132, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wings
    ctx.fillStyle = '#dbe4ee';
    ctx.beginPath();
    ctx.moveTo(-36, 10);
    ctx.lineTo(-140, 46);
    ctx.lineTo(14, 24);
    ctx.fill();
    // Tail Bangladesh green + red sun
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(86, -12);
    ctx.lineTo(132, -74);
    ctx.lineTo(142, -10);
    ctx.fill();
    ctx.fillStyle = '#e0242b';
    ctx.beginPath();
    ctx.arc(116, -34, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Auto with neon cyan turbo boost flames!
    ctx.fillStyle = 'rgba(46, 230, 255, 0.5)';
    ctx.beginPath();
    ctx.moveTo(126, 280);
    ctx.lineTo(16, 315);
    ctx.lineTo(126, 318);
    ctx.fill();
    ctx.fillStyle = '#1452c8';
    ctx.fillRect(114, 264, 96, 46);
    ctx.fillStyle = '#b4122b';
    ctx.fillRect(118, 224, 62, 42);
    ctx.fillStyle = '#ffcb1f';
    ctx.beginPath();
    ctx.arc(148, 244, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bottom cinema poster dark vignette for legible title below
  const vig = ctx.createLinearGradient(0, 260, 0, 360);
  vig.addColorStop(0, 'rgba(20,16,15,0)');
  vig.addColorStop(1, 'rgba(20,16,15,0.88)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 260, 480, 100);

  return c.toDataURL('image/jpeg', 0.88);
}

/** Renders the authentic 4:5 Dhaka Police Mugshot / হুলিয়া Wanted Poster onto a Canvas! */
export function renderDagiPoster(
  canvas: HTMLCanvasElement,
  entry: MostWantedEntry,
  lang: Lang
) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  // Vintage newsprint poster paper
  ctx.fillStyle = '#f3ebd8';
  ctx.fillRect(0, 0, w, h);

  // Outer gold & dark double frame
  ctx.strokeStyle = '#c89e2e';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = '#1d1814';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  // Corner masking tape strips (authentic pinned poster detail!)
  ctx.fillStyle = 'rgba(245, 238, 218, 0.88)';
  ctx.save();
  ctx.translate(22, 22);
  ctx.rotate(-0.75);
  ctx.fillRect(-38, -10, 76, 20);
  ctx.restore();
  ctx.save();
  ctx.translate(w - 22, 22);
  ctx.rotate(0.75);
  ctx.fillRect(-38, -10, 76, 20);
  ctx.restore();

  // Top pennant triangles
  const pCols = ['#ff3fa4', '#ffcb1f', '#2ee6ff', '#37c46a'];
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = pCols[i % pCols.length];
    const x = 22 + i * ((w - 44) / 18);
    const step = (w - 44) / 18;
    ctx.beginPath();
    ctx.moveTo(x, 22);
    ctx.lineTo(x + step, 22);
    ctx.lineTo(x + step / 2, 42);
    ctx.closePath();
    ctx.fill();
  }

  // Case header & Urgent stamp
  ctx.fillStyle = '#1d1814';
  ctx.font = '700 15px "Anek Bangla", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    lang === 'bn' ? `হুলিয়া নং ২০২৬/১২/০০${formatNumber(entry.rank, 'bn')}` : `WARRANT #2026/12/00${entry.rank}`,
    34,
    66
  );

  ctx.strokeStyle = '#c81c2b';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(w - 156, 48, 122, 26);
  ctx.fillStyle = '#c81c2b';
  ctx.textAlign = 'center';
  ctx.font = '800 14px "Anek Bangla", sans-serif';
  ctx.fillText(lang === 'bn' ? 'জরুরি বিজ্ঞপ্তি' : 'URGENT NOTICE', w - 95, 66);

  // Giant MOST WANTED header
  ctx.font = '800 62px "Baloo Da 2", sans-serif';
  ctx.fillStyle = '#1d1814';
  ctx.fillText(lang === 'bn' ? 'মোস্ট ওয়ান্টেড' : 'MOST WANTED', w / 2 + 4, 134);
  ctx.fillStyle = '#c81c2b';
  ctx.fillText(lang === 'bn' ? 'মোস্ট ওয়ান্টেড' : 'MOST WANTED', w / 2, 130);

  // Black ribbon banner
  ctx.fillStyle = '#191410';
  ctx.fillRect(34, 150, w - 68, 36);
  ctx.fillStyle = '#ffcb1f';
  ctx.font = '800 20px "Anek Bangla", sans-serif';
  ctx.fillText(
    lang === 'bn' ? 'ডিসেম্বর ২০২৬ · লাখো চালকের সেরা ৫০' : 'DECEMBER 2026 · TOP 50 RECKLESS DRIVERS',
    w / 2,
    175
  );

  // Police height lineup mugshot box
  const bx = 86;
  const by = 204;
  const bw = w - 172;
  const bh = 248;
  ctx.fillStyle = '#cad2d9';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(bx, by, bw, bh);
  ctx.strokeStyle = '#1d1814';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(bx - 3, by - 3, bw + 6, bh + 6);

  // Height ruler lines with 4' and 5' markers
  ctx.strokeStyle = 'rgba(29,24,20,0.24)';
  ctx.lineWidth = 1.5;
  for (let i = 1; i <= 8; i++) {
    const y = by + i * 28;
    ctx.beginPath();
    ctx.moveTo(bx, y);
    ctx.lineTo(bx + bw, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(29,24,20,0.55)';
  ctx.font = '700 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText("5'", bx + 10, by + 82);
  ctx.fillText("4'", bx + 10, by + 166);
  ctx.textAlign = 'right';
  ctx.fillText("5'", bx + bw - 10, by + 82);
  ctx.fillText("4'", bx + bw - 10, by + 166);

  // Detailed Side-Profile Rickshaw in Police Lineup!
  const cx = w / 2;
  const cy = by + 178;
  // Spoked wheels
  const drawLineupWheel = (wx: number, wy: number, r: number) => {
    ctx.strokeStyle = '#181a1c';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(wx, wy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#d4dae0';
    ctx.lineWidth = 1.6;
    for (let s = 0; s < 10; s++) {
      const a = (s * Math.PI) / 5;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.cos(a) * (r - 4), wy + Math.sin(a) * (r - 4));
      ctx.stroke();
    }
  };
  drawLineupWheel(cx - 46, cy, 34);
  drawLineupWheel(cx + 84, cy + 4, 28);

  // Chassis & electric battery bolt box
  ctx.fillStyle = '#c81c2b';
  ctx.fillRect(cx - 88, cy - 42, 92, 36);
  ctx.fillStyle = '#ffcb1f';
  for (let d = 0; d < 5; d++) {
    ctx.beginPath();
    ctx.arc(cx - 76 + d * 18, cy - 24, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#1f8a4c';
  ctx.fillRect(cx + 4, cy - 28, 76, 14);
  ctx.fillStyle = '#181a1c';
  ctx.fillRect(cx + 2, cy - 16, 26, 22);
  ctx.fillStyle = '#ffcb1f';
  ctx.font = '800 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚡', cx + 15, cy);

  // Painted floral pink canopy hood
  ctx.fillStyle = '#ff3fa4';
  ctx.beginPath();
  ctx.arc(cx - 46, cy - 44, 58, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffcb1f';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#ffcb1f';
  ctx.beginPath();
  ctx.arc(cx - 46, cy - 70, 14, 0, Math.PI * 2);
  ctx.fill();

  // Driver on seat
  ctx.fillStyle = '#f7efe0';
  ctx.fillRect(cx + 24, cy - 82, 22, 46);
  ctx.fillStyle = '#c28154';
  ctx.beginPath();
  ctx.arc(cx + 35, cy - 96, 13, 0, Math.PI * 2);
  ctx.fill();

  // Police Camera Timestamp in bottom-right corner
  const now = new Date();
  const stamp = `'${String(now.getFullYear()).slice(-2)} ${String(now.getMonth() + 1).padStart(2, '0')} ${String(now.getDate()).padStart(2, '0')}  ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  ctx.fillStyle = '#ff6b2b';
  ctx.font = '700 13px "Share Tech Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(stamp, bx + bw - 12, by + bh - 12);

  // Slate mugshot board in bottom-left
  ctx.save();
  ctx.translate(bx + 16, by + bh - 58);
  ctx.rotate(-0.07);
  ctx.fillStyle = '#1b1d20';
  ctx.fillRect(0, 0, 144, 48);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 136, 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 13px "Anek Bangla", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(lang === 'bn' ? 'বাপের রাস্তা থানা' : 'BAPER RASTA PS', 72, 21);
  ctx.fillText(`NO 00${entry.rank} · 12/26`, 72, 38);
  ctx.restore();

  // Gold rank medal badge on left
  ctx.fillStyle = '#e0242b';
  ctx.fillRect(bx - 22, by + 44, 16, 36);
  ctx.fillStyle = '#1d5cd6';
  ctx.fillRect(bx - 4, by + 44, 16, 36);
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(bx - 5, by + 32, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b87d00';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#1d1814';
  ctx.font = '800 26px "Baloo Da 2", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(formatNumber(entry.rank, lang), bx - 5, by + 41);

  // Red Stamp: "প্রমাণিত: রাস্তা আসলেই তার বাপের"
  ctx.save();
  ctx.translate(bx + bw - 82, by + 34);
  ctx.rotate(0.11);
  ctx.strokeStyle = '#c81c2b';
  ctx.lineWidth = 3;
  ctx.strokeRect(-92, -26, 184, 52);
  ctx.fillStyle = '#c81c2b';
  ctx.font = '800 22px "Baloo Da 2", sans-serif';
  ctx.fillText(lang === 'bn' ? 'প্রমাণিত' : 'PROVEN', 0, -2);
  ctx.font = '700 13px "Anek Bangla", sans-serif';
  ctx.fillText(lang === 'bn' ? 'রাস্তা আসলেই তার বাপের' : 'ACTUALLY OWNS THE ROAD', 0, 18);
  ctx.restore();

  // Rank Headline + Driver Name + Alias
  ctx.fillStyle = '#1d1814';
  ctx.font = '700 14px "Anek Bangla", sans-serif';
  ctx.fillText(lang === 'bn' ? 'সর্বশেষ দেখা গেছে: বাপের রাস্তায়' : 'Last seen: On Baper Rasta', w / 2, 474);

  ctx.font = '800 44px "Baloo Da 2", sans-serif';
  ctx.strokeStyle = '#1d1814';
  ctx.lineWidth = 7;
  const rankHeadline =
    lang === 'bn' ? `${formatNumber(entry.rank, 'bn')} নম্বর দাগী আসামি` : `#${entry.rank} NOTORIOUS DRIVER`;
  ctx.strokeText(rankHeadline, w / 2, 526);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(rankHeadline, w / 2, 526);

  ctx.fillStyle = '#1d1814';
  ctx.font = '800 32px "Anek Bangla", sans-serif';
  ctx.fillText(entry.name, w / 2, 568);

  ctx.fillStyle = '#b3121b';
  ctx.font = '700 24px "Galada", "Anek Bangla", serif';
  ctx.fillText(lang === 'bn' ? entry.aliasBn : entry.aliasEn, w / 2, 602);

  // 3-box stats grid
  const boxY = 620;
  const boxH = 74;
  const cols = [
    { label: lang === 'bn' ? 'জাতীয় ক্ষতি' : 'NATIONAL LOSS', val: formatTaka(entry.loss, lang), red: true },
    { label: lang === 'bn' ? 'মামলা' : 'CASES', val: lang === 'bn' ? `${formatNumber(entry.cases, 'bn')}টি` : `${entry.cases}`, red: false },
    { label: lang === 'bn' ? 'পলাতক' : 'ON THE RUN', val: lang === 'bn' ? entry.escapeBn : entry.escapeEn, red: false },
  ];
  const cellW = (w - 84) / 3;
  cols.forEach((col, i) => {
    const x = 42 + i * cellW;
    ctx.strokeStyle = '#1d1814';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, boxY, cellW - 8, boxH);
    ctx.fillStyle = '#4a4037';
    ctx.font = '700 13px "Anek Bangla", sans-serif';
    ctx.fillText(col.label, x + (cellW - 8) / 2, boxY + 24);
    ctx.fillStyle = col.red ? '#b3121b' : '#1d1814';
    ctx.font = '800 20px "Baloo Da 2", sans-serif';
    ctx.fillText(col.val, x + (cellW - 8) / 2, boxY + 56);
  });

  // Reward footer strip
  ctx.fillStyle = '#1d1814';
  ctx.font = '700 16px "Anek Bangla", sans-serif';
  ctx.fillText(
    lang === 'bn'
      ? '☕ ধরিয়ে দিতে পারলে নগদ পুরস্কার: দুই কাপ চা আর একটা বনরুটি'
      : '☕ Cash Reward for Capture: Two Cups of Tea & One Bun',
    w / 2,
    732
  );

  // Bottom bar
  ctx.fillStyle = '#15110e';
  ctx.fillRect(20, h - 46, w - 40, 26);
  ctx.fillStyle = '#ffcb1f';
  ctx.font = '700 12px "Anek Bangla", sans-serif';
  ctx.fillText('যাচাই: baperrasta.com · বাপের রাস্তা · Dhaka Edition', w / 2, h - 29);
}

/** Generates a full composite "দৈনিক যানজট" Newspaper Front-Page PNG for sharing! */
export function exportNewspaperPng(opts: {
  paperName: string;
  dateStr: string;
  headline: string;
  snapshotDataUrl: string;
  stampLabel: string;
  stampValue: string;
  satireTitle: string;
  satireSub: string;
  quoteText: string;
  quoteAuthor: string;
  onReady: (pngDataUrl: string) => void;
}) {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = 960;
    c.height = 680;
    const ctx = c.getContext('2d')!;

    // Newsprint sheet
    ctx.fillStyle = '#f1e9d6';
    ctx.fillRect(0, 0, 960, 680);
    ctx.strokeStyle = '#1d1814';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 940, 660);

    // Masthead
    ctx.fillStyle = '#1d1814';
    ctx.textAlign = 'center';
    ctx.font = '800 54px "Tiro Bangla", serif';
    ctx.fillText(opts.paperName, 480, 72);

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, 90);
    ctx.lineTo(928, 90);
    ctx.moveTo(32, 118);
    ctx.lineTo(928, 118);
    ctx.stroke();

    ctx.font = '700 14px "Anek Bangla", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(opts.dateStr, 36, 110);
    ctx.textAlign = 'right';
    ctx.fillText('BaperRasta.com', 924, 110);

    // Headline
    ctx.textAlign = 'left';
    ctx.fillStyle = '#b3121b';
    ctx.font = '800 15px "Anek Bangla", sans-serif';
    ctx.fillText('■ শীর্ষ সংবাদ', 36, 144);
    ctx.fillStyle = '#1d1814';
    ctx.font = '800 32px "Baloo Da 2", sans-serif';
    ctx.fillText(opts.headline.slice(0, 56), 36, 182);

    // Crash photo on left
    ctx.drawImage(img, 36, 202, 500, 320);
    ctx.strokeStyle = '#1d1814';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 202, 500, 320);

    // Red Loss stamp over photo bottom-right
    ctx.save();
    ctx.translate(454, 482);
    ctx.rotate(-0.07);
    ctx.fillStyle = 'rgba(247, 239, 224, 0.95)';
    ctx.fillRect(-72, -32, 144, 64);
    ctx.strokeStyle = '#c81c2b';
    ctx.lineWidth = 4;
    ctx.strokeRect(-72, -32, 144, 64);
    ctx.fillStyle = '#c81c2b';
    ctx.textAlign = 'center';
    ctx.font = '800 13px "Anek Bangla", sans-serif';
    ctx.fillText(opts.stampLabel, 0, -10);
    ctx.font = '800 26px "Baloo Da 2", sans-serif';
    ctx.fillText(opts.stampValue, 0, 22);
    ctx.restore();

    // Right column budget comparison box
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = '#4a4037';
    ctx.lineWidth = 2;
    ctx.strokeRect(560, 212, 364, 134);
    ctx.setLineDash([]);
    ctx.fillStyle = '#c81c2b';
    ctx.fillRect(574, 198, 120, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 14px "Anek Bangla", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('এই টাকায় হতো', 634, 216);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1d1814';
    ctx.font = '800 22px "Baloo Da 2", sans-serif';
    ctx.fillText(opts.satireTitle.slice(0, 32), 576, 264);
    ctx.fillStyle = '#4d433b';
    ctx.font = '600 15px "Anek Bangla", sans-serif';
    ctx.fillText(opts.satireSub.slice(0, 48), 576, 300);

    // Witness quote
    ctx.fillStyle = '#c81c2b';
    ctx.fillRect(560, 370, 5, 86);
    ctx.fillStyle = '#1d1814';
    ctx.font = '700 19px "Tiro Bangla", serif';
    ctx.fillText(opts.quoteText.slice(0, 42), 578, 404);
    ctx.fillStyle = '#54493f';
    ctx.font = '600 15px "Anek Bangla", sans-serif';
    ctx.fillText(opts.quoteAuthor, 578, 438);

    // Footer strip
    ctx.fillStyle = '#1d1814';
    ctx.fillRect(36, 560, 888, 2);
    ctx.fillStyle = '#4a4037';
    ctx.font = 'italic 15px "Tiro Bangla", serif';
    ctx.fillText('ক্ষতিগ্রস্তদের জন্য বিশেষ বরাদ্দ ঘোষণা করা হয়েছে। বরাদ্দের বড় অংশ খরচ হবে ঘোষণার অনুষ্ঠানে।', 36, 594);
    ctx.fillStyle = '#b3121b';
    ctx.font = '800 18px "Baloo Da 2", sans-serif';
    ctx.fillText('বাপের রাস্তা · BaperRasta.com', 36, 636);

    opts.onReady(c.toDataURL('image/png'));
  };
  img.src = opts.snapshotDataUrl;
}
