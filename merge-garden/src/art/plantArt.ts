import Phaser from 'phaser';
import { PLANTS } from '../data/plants.ts';

// Все растения и значки рисуются кодом в текстуры при запуске: прототип без внешней графики.
// Текстура 128x128, земля внизу на y≈112. Позже можно положить PNG с теми же ключами, и они заменят рисунки.
export const PLANT_TEX = 128;
const OUT = 0x2b1608;
const S = PLANT_TEX;

type G = Phaser.GameObjects.Graphics;
type P = Phaser.Math.Vector2;
const V = (x: number, y: number) => new Phaser.Math.Vector2(x, y);

function style(g: G, fill: number, line = 4) {
  g.fillStyle(fill).lineStyle(line, OUT);
}
function circle(g: G, x: number, y: number, r: number, fill: number) {
  style(g, fill);
  g.fillCircle(x, y, r).strokeCircle(x, y, r);
}
function ellipse(g: G, x: number, y: number, w: number, h: number, fill: number) {
  style(g, fill);
  g.fillEllipse(x, y, w, h).strokeEllipse(x, y, w, h);
}
function poly(g: G, pts: P[], fill: number) {
  style(g, fill);
  g.fillPoints(pts, true).strokePoints(pts, true);
}
function shine(g: G, x: number, y: number, r: number) {
  g.fillStyle(0xffffff, 0.45).fillCircle(x, y, r);
}
function stem(g: G, x1: number, y1: number, x2: number, y2: number, w = 7, color = 0x558b2f) {
  g.lineStyle(w + 4, OUT).lineBetween(x1, y1, x2, y2);
  g.lineStyle(w, color).lineBetween(x1, y1, x2, y2);
}
// Листок-капля от точки (x,y) под углом a
function leaf(g: G, x: number, y: number, a: number, len: number, wid: number, fill = 0x7cb342) {
  const pts: P[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const side = Math.sin(t * Math.PI) * wid;
    pts.push(V(t * len, -side));
  }
  for (let i = 11; i > 0; i--) {
    const t = i / 12;
    pts.push(V(t * len, Math.sin(t * Math.PI) * wid));
  }
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  poly(g, pts.map((p) => V(x + p.x * ca - p.y * sa, y + p.x * sa + p.y * ca)), fill);
}
function ring(cx: number, cy: number, n: number, r1: number, r2: number, rot = 0): P[] {
  const pts: P[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const r = i % 2 === 0 ? r1 : r2;
    pts.push(V(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
  }
  return pts;
}
// Милое личико: делает растения живыми, а слияние приятнее
function face(g: G, x: number, y: number, k = 1) {
  g.fillStyle(OUT).fillCircle(x - 7 * k, y, 3 * k).fillCircle(x + 7 * k, y, 3 * k);
  g.fillStyle(0xffffff).fillCircle(x - 6 * k, y - 1 * k, 1.1 * k).fillCircle(x + 8 * k, y - 1 * k, 1.1 * k);
  g.lineStyle(2.5 * k, OUT).beginPath().arc(x, y + 3 * k, 4 * k, 0.2, Math.PI - 0.2).strokePath();
  g.fillStyle(0xff8a80, 0.6).fillCircle(x - 12 * k, y + 5 * k, 3 * k).fillCircle(x + 12 * k, y + 5 * k, 3 * k);
}
function soilMound(g: G) {
  g.fillStyle(0x000000, 0.18).fillEllipse(64, 114, 70, 14);
}

const DRAW: ((g: G) => void)[] = [
  // 0 Росток
  (g) => {
    soilMound(g);
    stem(g, 64, 112, 64, 74);
    leaf(g, 64, 78, -2.6, 30, 11, 0x9ccc65);
    leaf(g, 64, 74, -0.5, 30, 11, 0x8bc34a);
    face(g, 64, 98, 0.7);
  },
  // 1 Клевер
  (g) => {
    soilMound(g);
    stem(g, 64, 112, 64, 66);
    for (const [dx, dy] of [[-16, -6], [16, -6], [0, -22]]) {
      circle(g, 64 + dx - 7, 60 + dy, 12, 0x43a047);
      circle(g, 64 + dx + 7, 60 + dy, 12, 0x4caf50);
    }
    circle(g, 64, 58, 6, 0x66bb6a);
    face(g, 64, 64, 0.7);
  },
  // 2 Морковка
  (g) => {
    soilMound(g);
    leaf(g, 64, 50, -1.9, 34, 8, 0x7cb342);
    leaf(g, 64, 50, -1.2, 34, 8, 0x8bc34a);
    leaf(g, 64, 50, -1.55, 40, 8, 0x689f38);
    poly(g, [V(42, 50), V(86, 50), V(66, 116), V(62, 116)], 0xff8f00);
    g.lineStyle(3, 0xbf5f00).lineBetween(50, 66, 60, 66).lineBetween(70, 80, 78, 80).lineBetween(54, 92, 62, 92);
    shine(g, 52, 56, 4);
    face(g, 64, 62, 0.8);
  },
  // 3 Редиска
  (g) => {
    soilMound(g);
    leaf(g, 62, 50, -2.1, 34, 11, 0x7cb342);
    leaf(g, 66, 50, -1.0, 34, 11, 0x8bc34a);
    stem(g, 64, 96, 64, 116, 3, 0xf8bbd0);
    circle(g, 64, 76, 28, 0xe91e63);
    g.fillStyle(0xffffff, 0.9).fillEllipse(64, 98, 22, 8);
    shine(g, 52, 64, 6);
    face(g, 64, 76, 0.9);
  },
  // 4 Помидор
  (g) => {
    soilMound(g);
    ellipse(g, 64, 78, 72, 62, 0xe53935);
    g.fillStyle(0xb71c1c, 0.5).fillEllipse(64, 92, 56, 22);
    poly(g, ring(64, 50, 5, 18, 6, -Math.PI / 2), 0x43a047);
    stem(g, 64, 50, 66, 38, 5, 0x558b2f);
    shine(g, 46, 64, 7);
    face(g, 64, 80, 1);
  },
  // 5 Капуста
  (g) => {
    soilMound(g);
    for (const [x, y, r, c] of [[38, 90, 20, 0x7cb342], [90, 90, 20, 0x7cb342], [64, 96, 22, 0x689f38], [48, 72, 22, 0x9ccc65], [80, 72, 22, 0x9ccc65]] as const) circle(g, x, y, r, c);
    circle(g, 64, 76, 26, 0xc5e1a5);
    g.lineStyle(3, 0x8bc34a).beginPath().arc(64, 80, 16, 3.6, 5.8).strokePath();
    shine(g, 54, 64, 5);
    face(g, 64, 78, 0.9);
  },
  // 6 Тыква
  (g) => {
    soilMound(g);
    stem(g, 64, 50, 70, 30, 8, 0x6d4c41);
    leaf(g, 70, 40, -0.3, 28, 10, 0x7cb342);
    ellipse(g, 40, 82, 42, 60, 0xf57c00);
    ellipse(g, 88, 82, 42, 60, 0xf57c00);
    ellipse(g, 64, 82, 46, 64, 0xfb8c00);
    shine(g, 52, 64, 6);
    face(g, 64, 84, 1);
  },
  // 7 Подсолнух
  (g) => {
    soilMound(g);
    stem(g, 64, 112, 64, 60, 8);
    leaf(g, 64, 96, -2.7, 30, 10);
    leaf(g, 64, 90, -0.4, 30, 10);
    poly(g, ring(64, 46, 14, 40, 22, 0.1), 0xfbc02d);
    poly(g, ring(64, 46, 14, 34, 20, 0.33), 0xfdd835);
    circle(g, 64, 46, 20, 0x795548);
    g.fillStyle(0x5d4037);
    for (let i = 0; i < 8; i++) g.fillCircle(64 + Math.cos(i) * 11, 46 + Math.sin(i * 1.7) * 11, 2);
    face(g, 64, 46, 0.9);
  },
  // 8 Роза
  (g) => {
    soilMound(g);
    stem(g, 64, 112, 64, 64, 6);
    style(g, 0x33691e, 2);
    g.fillTriangle(60, 92, 52, 88, 60, 86).fillTriangle(68, 80, 76, 76, 68, 74);
    leaf(g, 64, 100, -2.6, 26, 9);
    leaf(g, 64, 86, -0.4, 26, 9);
    circle(g, 46, 54, 18, 0xc2185b);
    circle(g, 82, 54, 18, 0xc2185b);
    circle(g, 64, 66, 20, 0xd81b60);
    circle(g, 64, 46, 22, 0xe91e63);
    g.lineStyle(3, 0x880e4f).beginPath().arc(64, 46, 12, 0, 4.8).strokePath();
    g.lineStyle(3, 0x880e4f).beginPath().arc(66, 46, 5, 3, 7.5).strokePath();
    shine(g, 54, 38, 5);
  },
  // 9 Лотос
  (g) => {
    ellipse(g, 64, 104, 112, 26, 0x4fc3f7);
    ellipse(g, 64, 98, 88, 22, 0x43a047);
    for (const a of [-2.6, -2.1, -1.0, -0.5]) leaf(g, 64, 92, a, 40, 13, 0xf48fb1);
    leaf(g, 64, 92, -1.57, 50, 15, 0xf8bbd0);
    leaf(g, 64, 92, -1.9, 44, 13, 0xf06292);
    leaf(g, 64, 92, -1.24, 44, 13, 0xf06292);
    circle(g, 64, 72, 8, 0xffee58);
    face(g, 64, 60, 0.7);
  },
  // 10 Кактус в цвету
  (g) => {
    poly(g, [V(36, 96), V(92, 96), V(86, 120), V(42, 120)], 0xd84315);
    g.fillStyle(0xbf360c).fillRect(36, 96, 56, 6);
    style(g, 0x43a047);
    g.fillRoundedRect(50, 34, 28, 64, 14).strokeRoundedRect(50, 34, 28, 64, 14);
    g.fillRoundedRect(28, 56, 18, 30, 9).strokeRoundedRect(28, 56, 18, 30, 9);
    g.fillRoundedRect(82, 48, 18, 30, 9).strokeRoundedRect(82, 48, 18, 30, 9);
    g.fillStyle(0x43a047).fillRect(42, 72, 12, 10).fillRect(74, 64, 12, 10);
    g.fillStyle(0xfff9c4);
    for (const [x, y] of [[56, 50], [72, 58], [58, 80], [34, 66], [92, 58], [70, 88]]) g.fillCircle(x, y, 2);
    poly(g, ring(64, 32, 6, 16, 7, 0.2), 0xff4081);
    circle(g, 64, 32, 5, 0xffeb3b);
    face(g, 64, 66, 0.8);
  },
  // 11 Яблоня
  (g) => {
    soilMound(g);
    style(g, 0x795548);
    g.fillRect(56, 72, 16, 42).strokeRect(56, 72, 16, 42);
    circle(g, 40, 56, 26, 0x388e3c);
    circle(g, 88, 56, 26, 0x388e3c);
    circle(g, 64, 40, 32, 0x43a047);
    circle(g, 64, 66, 24, 0x388e3c);
    for (const [x, y] of [[44, 50], [82, 44], [62, 30], [86, 66], [48, 72]]) {
      circle(g, x, y, 7, 0xe53935);
      shine(g, x - 2, y - 2, 2);
    }
    face(g, 64, 56, 0.8);
  },
  // 12 Хрустальный цветок
  (g) => {
    soilMound(g);
    stem(g, 64, 112, 64, 70, 6, 0x26a69a);
    leaf(g, 64, 96, -2.6, 26, 9, 0x4db6ac);
    leaf(g, 64, 90, -0.5, 26, 9, 0x4db6ac);
    for (const [a, c] of [[-2.4, 0x80deea], [-0.75, 0x80deea], [-1.95, 0x4dd0e1], [-1.2, 0x4dd0e1], [-1.57, 0xb2ebf2]] as const) {
      const x = 64 + Math.cos(a) * 30;
      const y = 60 + Math.sin(a) * 30;
      poly(g, [V(64, 62), V(x + Math.cos(a + 1.6) * 9, y + Math.sin(a + 1.6) * 9), V(64 + Math.cos(a) * 44, 60 + Math.sin(a) * 44), V(x + Math.cos(a - 1.6) * 9, y + Math.sin(a - 1.6) * 9)], c);
    }
    circle(g, 64, 62, 10, 0xe0f7fa);
    g.fillStyle(0xffffff).fillPoints(ring(30, 40, 4, 6, 2), true).fillPoints(ring(100, 50, 4, 5, 2), true);
  },
  // 13 Волшебный дуб
  (g) => {
    soilMound(g);
    style(g, 0x6d4c41);
    g.fillPoints([V(52, 116), V(76, 116), V(72, 70), V(56, 70)], true).strokePoints([V(52, 116), V(76, 116), V(72, 70), V(56, 70)], true);
    stem(g, 60, 112, 40, 120, 5, 0x6d4c41);
    stem(g, 68, 112, 90, 120, 5, 0x6d4c41);
    g.fillStyle(0xb388ff, 0.35).fillCircle(64, 50, 58);
    circle(g, 32, 58, 24, 0x2e7d32);
    circle(g, 96, 58, 24, 0x2e7d32);
    circle(g, 46, 34, 26, 0x388e3c);
    circle(g, 82, 34, 26, 0x388e3c);
    circle(g, 64, 54, 28, 0x43a047);
    g.fillStyle(0xe1bee7);
    for (const [x, y] of [[30, 30], [100, 28], [64, 14], [20, 70], [110, 74]]) g.fillPoints(ring(x, y, 4, 7, 2), true);
    g.fillStyle(0x3e2723).fillEllipse(64, 94, 10, 14);
    face(g, 64, 54, 0.9);
  },
  // 14 Звёздный цветок
  (g) => {
    soilMound(g);
    g.fillStyle(0xfff59d, 0.4).fillCircle(64, 52, 60);
    g.fillStyle(0xfff59d, 0.4).fillCircle(64, 52, 46);
    stem(g, 64, 112, 64, 76, 6, 0x7cb342);
    leaf(g, 64, 100, -2.6, 26, 9);
    leaf(g, 64, 94, -0.5, 26, 9);
    poly(g, ring(64, 50, 5, 44, 18, -Math.PI / 2), 0xffb300);
    poly(g, ring(64, 50, 5, 32, 14, -Math.PI / 2), 0xffd54f);
    circle(g, 64, 52, 13, 0xfff8e1);
    g.fillStyle(0xffffff);
    for (const [x, y] of [[18, 22], [110, 30], [104, 96], [22, 92]]) g.fillPoints(ring(x, y, 4, 7, 2), true);
    face(g, 64, 52, 0.8);
  },
];

export function makeTextures(scene: Phaser.Scene) {
  if (DRAW.length !== PLANTS.length) throw new Error('каждому растению нужен рисунок');
  const g = scene.add.graphics();
  DRAW.forEach((draw, i) => {
    if (!scene.textures.exists(`plant-${i}`)) {
      draw(g);
      g.generateTexture(`plant-${i}`, S, S);
    }
    g.clear();
  });

  // Монета
  circle(g, 24, 24, 19, 0xffc107);
  g.lineStyle(3, 0xff8f00).strokeCircle(24, 24, 12);
  shine(g, 17, 16, 4);
  g.generateTexture('coin', 48, 48).clear();

  // Золотое семечко
  style(g, 0xffd54f);
  g.fillEllipse(24, 26, 26, 36).strokeEllipse(24, 26, 26, 36);
  g.lineStyle(3, 0xff8f00).lineBetween(24, 12, 24, 40);
  shine(g, 18, 18, 4);
  g.generateTexture('golden', 48, 48).clear();

  // Мешок с семенами
  poly(g, [V(30, 26), V(66, 26), V(80, 62), V(72, 86), V(24, 86), V(16, 62)], 0xc8a165);
  g.fillStyle(0xa17c45).fillEllipse(48, 80, 48, 10);
  style(g, 0x8d6e63);
  g.fillRect(28, 20, 40, 10).strokeRect(28, 20, 40, 10);
  leaf(g, 48, 22, -2.2, 18, 7, 0x8bc34a);
  leaf(g, 48, 22, -0.9, 18, 7, 0x7cb342);
  circle(g, 48, 58, 12, 0x8bc34a);
  g.fillStyle(OUT).fillCircle(44, 56, 2).fillCircle(52, 56, 2);
  g.generateTexture('bag', 96, 96).clear();

  // Компост
  poly(g, [V(14, 30), V(82, 30), V(74, 88), V(22, 88)], 0x6d4c41);
  g.lineStyle(3, 0x4e342e).lineBetween(30, 38, 34, 80).lineBetween(48, 38, 48, 80).lineBetween(66, 38, 62, 80);
  style(g, 0x8d6e63);
  g.fillRoundedRect(8, 20, 80, 14, 6).strokeRoundedRect(8, 20, 80, 14, 6);
  leaf(g, 40, 22, -2.0, 18, 6, 0x9e9d24);
  leaf(g, 56, 22, -1.0, 18, 6, 0x827717);
  g.generateTexture('compost', 96, 96).clear();

  // Замок для закрытых грядок
  g.lineStyle(6, OUT).beginPath().arc(24, 22, 9, Math.PI, 0).strokePath();
  g.lineStyle(3, 0x9e9e9e).beginPath().arc(24, 22, 9, Math.PI, 0).strokePath();
  style(g, 0xbdbdbd, 3);
  g.fillRoundedRect(12, 22, 24, 20, 4).strokeRoundedRect(12, 22, 24, 20, 4);
  g.fillStyle(OUT).fillCircle(24, 31, 3);
  g.generateTexture('lock', 48, 48).clear();

  // Блёстка для эффектов
  g.fillStyle(0xffffff).fillPoints(ring(12, 12, 4, 11, 3), true);
  g.generateTexture('spark', 24, 24).clear();
  g.destroy();
}
