import Phaser from 'phaser';

// Единый стиль интерфейса: мультяшный шрифт Lilita One (OFL, лежит в public/fonts) и деревянные панели
// Русские буквы браузер сам добирает из Nunito Cyr (у Lilita One нет кириллицы)
export const FONT = '"Lilita One", "Nunito Cyr", "Arial Black", sans-serif';

export const C = {
  wood: 0x7a4a24,
  woodHover: 0x96602f,
  woodDark: 0x4a2c14,
  woodDisabled: 0x5b4632,
  outline: 0x2b1608,
  cream: '#fff6dc',
  gold: '#ffd84a',
  red: '#ff6b5b',
  muted: '#c9b48f',
  leaf: '#b8f07a',
};

export function textStyle(size: number, color = C.cream, stroke = 5): Phaser.Types.GameObjects.Text.TextStyle {
  return { fontFamily: FONT, fontSize: `${size}px`, color, stroke: '#2b1608', strokeThickness: stroke };
}

// Скруглённая плашка «дерево»: обводка, тёмный низ для объёма, светлая полоска сверху
export function drawPanel(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, fill: number, r = 12) {
  g.clear();
  g.fillStyle(C.outline).fillRoundedRect(x - 3, y - 3, w + 6, h + 9, r + 3);
  g.fillStyle(C.woodDark).fillRoundedRect(x, y + 4, w, h, r);
  g.fillStyle(fill).fillRoundedRect(x, y, w, h, r);
  g.fillStyle(0xffffff, 0.13).fillRoundedRect(x + 6, y + 4, w - 12, Math.min(10, h / 3), Math.min(r, 5));
}

// Полоска здоровья/опыта со скруглением и обводкой
export function drawBar(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, frac: number, color: number) {
  const r = h / 2;
  g.fillStyle(C.outline).fillRoundedRect(x - 2, y - 2, w + 4, h + 4, r + 2);
  g.fillStyle(0x1a0f06).fillRoundedRect(x, y, w, h, r);
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw >= h) {
    g.fillStyle(color).fillRoundedRect(x, y, fw, h, r);
    g.fillStyle(0xffffff, 0.25).fillRoundedRect(x + 3, y + 2, Math.max(0, fw - 6), Math.max(2, h / 4), r / 2);
  } else if (fw > 0) {
    g.fillStyle(color).fillCircle(x + r, y + r, r * (fw / h));
  }
}

// Пятиконечная звезда: золотая, если получена, иначе тёмная
export function drawStar(g: Phaser.GameObjects.Graphics, cx: number, cy: number, r: number, filled: boolean) {
  const pts: Phaser.Math.Vector2[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push(new Phaser.Math.Vector2(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr));
  }
  g.fillStyle(C.outline).fillPoints(pts.map((p) => new Phaser.Math.Vector2(cx + (p.x - cx) * 1.18, cy + (p.y - cy) * 1.18 + 2)), true);
  g.fillStyle(filled ? 0xffd84a : 0x4a3a2a).fillPoints(pts, true);
  if (filled) g.fillStyle(0xffffff, 0.35).fillCircle(cx - r * 0.2, cy - r * 0.25, r * 0.18);
}

// Уменьшает текст, если он не влезает в ширину (русские строки длиннее английских)
export function fitWidth<T extends Phaser.GameObjects.Text>(t: T, maxW: number): T {
  if (t.width > maxW && maxW > 0) t.setScale(maxW / t.width);
  return t;
}

// Экран ниже minH (телефон боком, браузер съел часть высоты): уменьшаем камеру,
// чтобы весь экран меню влез целиком. Возвращает размеры, под которые верстать.
export function fitView(scene: Phaser.Scene, minH: number) {
  const { width, height } = scene.scale;
  const cam = scene.cameras.main;
  if (height >= minH) {
    cam.setOrigin(0.5).setZoom(1);
    return { width, height };
  }
  const z = height / minH;
  cam.setOrigin(0, 0).setZoom(z);
  return { width: width / z, height: minH };
}
