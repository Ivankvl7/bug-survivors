import { DEVICES, FAULTS, PARTS, TOOLS, UPGRADES, type Fault, type PartId, type ToolId } from './data';
import { getLang, t, tr } from './i18n';
import { platform } from './Platform';
import { sfx } from './sfx';

const app = document.getElementById('app')!;
const SAVE_KEY = 'repair-shop-save-v1';
const LAPTOP_UNLOCK = 4;

// ---------- сохранение ----------
type Save = { money: number; done: number; stars: number[]; upgrades: string[] };
const save: Save = { money: 40, done: 0, stars: [], upgrades: [] };
try {
  const raw = platform.getItem(SAVE_KEY);
  if (raw) Object.assign(save, JSON.parse(raw));
} catch { /* битое сохранение — начинаем заново */ }
const persist = () => platform.setItem(SAVE_KEY, JSON.stringify(save));
const has = (id: string) => save.upgrades.includes(id);

// ---------- заказ ----------
type Step = { label: string; tool?: ToolId; fix?: boolean; diag?: boolean };
type Job = {
  fault: Fault; steps: Step[]; at: number; mistakes: number; partsSpent: number;
  clue: string; log: string; logBad: boolean; hint: ToolId | PartId | null; failed: boolean; shake: boolean;
};
let job: Job | null = null;
let offer: Fault | null = null;
let result: { ok: boolean; stars: number; pay: number; tip: number; parts: number; doubled: boolean } | null = null;
let screen: 'menu' | 'order' | 'job' | 'result' | 'shop' = 'menu';

function pickFault(): Fault {
  const pool = FAULTS.filter((f) => f.device === 'phone' || save.done >= LAPTOP_UNLOCK);
  let f = pool[Math.floor(Math.random() * pool.length)];
  if (offer && pool.length > 1) while (f.id === offer.id) f = pool[Math.floor(Math.random() * pool.length)];
  return f;
}

function startJob(f: Fault) {
  const d = DEVICES[f.device];
  const steps: Step[] = [
    ...d.open.map((s) => ({ label: t(s.label), tool: s.tool })),
    { label: tr('Diagnosis'), tool: f.diagTool, diag: true },
    { label: t(f.fixLabel), fix: true },
    ...d.close.map((s) => ({ label: t(s.label), tool: s.tool })),
  ];
  job = { fault: f, steps, at: 0, mistakes: 0, partsSpent: 0, clue: '', log: '', logBad: false, hint: null, failed: false, shake: false };
  screen = 'job';
  platform.gameplayStart();
  render();
}

const mistakeCost = (j: Job) => Math.round(j.fault.pay * 0.12 * (has('mat') ? 0.5 : 1));

function mistake(j: Job, msg: string) {
  j.mistakes++;
  j.log = msg;
  j.logBad = true;
  j.shake = true;
  sfx.play('bad');
  if (j.mistakes >= 4) {
    j.failed = true;
    finish(false);
    return;
  }
  render();
}

function advance(j: Job) {
  sfx.play('ok');
  j.log = '✔';
  j.logBad = false;
  j.hint = null;
  const s = j.steps[j.at];
  if (s.diag) j.clue = t(j.fault.clue);
  j.at++;
  render();
}

function useTool(id: ToolId) {
  const j = job;
  if (!j || j.at >= j.steps.length) return;
  const s = j.steps[j.at];
  const f = j.fault.fix;
  if (s.fix ? f.kind === 'tool' && f.tool === id : s.tool === id) advance(j);
  else mistake(j, tr('Wrong tool!'));
}

function usePart(id: PartId) {
  const j = job;
  if (!j || j.at >= j.steps.length || !j.steps[j.at].fix) return;
  const f = j.fault.fix;
  if (f.kind === 'part' && f.part === id) {
    j.partsSpent += PARTS[id].cost;
    advance(j);
  } else {
    const cost = PARTS[id].cost;
    j.partsSpent += cost;
    mistake(j, tr('Wrong part! −${0}', cost));
  }
}

function finish(ok: boolean) {
  const j = job!;
  platform.gameplayStop();
  const stars = ok ? [5, 4, 3, 2][j.mistakes] : 1;
  let pay = 0, tip = 0;
  if (ok) {
    pay = Math.round(j.fault.pay * (1 - (mistakeCost(j) / j.fault.pay) * j.mistakes) * (has('lamp') ? 1.15 : 1));
    tip = stars === 5 ? Math.round(j.fault.pay * 0.25) : stars === 4 ? Math.round(j.fault.pay * 0.1) : 0;
    if (has('sign')) tip = Math.round(tip * 1.5);
    sfx.play('win');
    platform.happytime();
  }
  result = { ok, stars, pay, tip, parts: j.partsSpent, doubled: false };
  save.money = Math.max(0, save.money + pay + tip - j.partsSpent);
  save.stars = [...save.stars, stars].slice(-10);
  if (ok) save.done++;
  persist();
  screen = 'result';
  render();
}

// ---------- отрисовка ----------
const rep = () => (save.stars.length ? (save.stars.reduce((a, b) => a + b, 0) / save.stars.length).toFixed(1) : '–');
const top = () => `<div class="top"><span class="chip">${tr('Day {0}', save.done + 1)}</span><span class="chip">⭐ ${rep()}</span><span class="chip">💰 $${save.money}</span><button class="btn" data-a="mute" style="padding:6px 10px">${sfx.muted ? '🔇' : '🔊'}</button></div>`;

function render() {
  if (screen === 'menu') {
    app.innerHTML = `<div class="spacer"></div><div class="device">🛠️</div><h1>${tr('REPAIR SHOP')}</h1>
      <p class="mut" style="font-size:17px">${tr('Fix phones and laptops. Pick the right tool, return it working!')}</p>
      <button class="btn big" data-a="play">${tr('▶ PLAY')}</button><div class="spacer"></div>`;
  } else if (screen === 'order') {
    const f = offer!;
    const locked = save.done < LAPTOP_UNLOCK;
    app.innerHTML = `${top()}<h2>${tr('New order')}</h2><div class="card"><div class="device">${DEVICES[f.device].icon}</div>
      <p class="mut">${t(DEVICES[f.device].name)}</p><p class="mut">${tr('Customer says:')}</p><p class="say">“${t(f.symptom)}”</p>
      <p class="mut">~$${f.pay}</p></div>
      <button class="btn big ok" data-a="take">${tr('Take the job')}</button>
      <button class="btn big ghost" data-a="skip">${tr('Skip')}</button>
      <button class="btn big ghost" data-a="shop">🛒 ${tr('Upgrades')}</button>
      ${locked ? `<p class="mut">${tr('Laptops unlock after 4 jobs')} (${tr('Jobs done: {0}', save.done)})</p>` : ''}`;
  } else if (screen === 'job' && job) {
    const j = job, s = j.steps[j.at], d = DEVICES[j.fault.device];
    const done = j.at >= j.steps.length;
    const atFix = !done && s.fix;
    const tools = (Object.keys(TOOLS) as ToolId[]).map((id) => `<button class="btn${j.hint === id ? ' gold' : ''}" data-tool="${id}"><span class="ic">${TOOLS[id].icon}</span>${t(TOOLS[id].name)}</button>`).join('');
    const parts = (Object.keys(PARTS) as PartId[]).map((id) => `<button class="btn${j.hint === id ? ' gold' : ''}" data-part="${id}"><span class="ic">${PARTS[id].icon}</span>${t(PARTS[id].name)} $${PARTS[id].cost}</button>`).join('');
    app.innerHTML = `${top()}<div class="card"><div class="device${j.at > 0 ? ' open' : ''}${j.shake ? ' shake' : ''}">${d.icon}</div>
      <p class="say">“${t(j.fault.symptom)}”</p>
      ${j.clue ? `<p class="step" style="color:var(--acc)">🔎 ${j.clue}</p>` : ''}
      <p class="step">${done ? '' : `${tr('Step {0}/{1}', j.at + 1, j.steps.length)}: ${s.label}`}</p>
      <div class="log ${j.logBad ? 'neg' : 'pos'}">${j.log}${j.mistakes ? ` &nbsp;<span class="mut">${tr('Mistakes: {0}', j.mistakes)}</span>` : ''}</div></div>
      ${done ? `<button class="btn big ok" data-a="power">⏻ ${tr('Power on')}</button>` : `<h2>${tr('Toolbox')}</h2><div class="grid">${tools}</div>
        ${atFix ? `<h2 style="margin-top:12px">${tr('Parts bin (costs money)')}</h2><div class="grid parts">${parts}</div>` : ''}
        <button class="btn big ghost" data-a="hint">💡 ${tr('Hint (ad)')}</button>`}`;
    j.shake = false;
  } else if (screen === 'result' && result) {
    const r = result;
    const total = r.pay + r.tip - r.parts;
    app.innerHTML = `${top()}<div class="card"><h2 style="text-align:center">${r.ok ? '✅ ' + tr('Job done') : '❌ ' + tr('Job failed')}</h2>
      <div class="stars">${'⭐'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}</div>
      ${r.ok ? '' : `<p class="mut">${tr('Customer left unhappy. Device was damaged.')}</p>`}
      <div class="row"><span>${tr('Payout')}</span><span>$${r.pay}</span></div>
      <div class="row"><span>${tr('Tip')}</span><span>$${r.tip}</span></div>
      <div class="row"><span>${tr('Parts')}</span><span class="neg">−$${r.parts}</span></div>
      <div class="row total"><span>${tr('Total')}</span><span class="${total >= 0 ? 'pos' : 'neg'}">${total >= 0 ? '+' : '−'}$${Math.abs(total)}</span></div></div>
      ${r.ok && !r.doubled && total > 0 ? `<button class="btn big gold" data-a="double">🎬 ${tr('x2 payout (ad)')}</button>` : ''}
      <button class="btn big" data-a="next">${tr('Next order')}</button>`;
  } else if (screen === 'shop') {
    app.innerHTML = `${top()}<h2>🛒 ${tr('Upgrades')}</h2>` + UPGRADES.map((u) => `<div class="card up"><span style="font-size:36px">${u.icon}</span>
      <div style="flex:1"><b>${t(u.name)}</b><br><span class="mut" style="text-align:left">${t(u.desc)}</span></div>
      ${has(u.id) ? `<span class="chip">${tr('Bought')}</span>` : `<button class="btn gold" data-buy="${u.id}" ${save.money < u.cost ? 'disabled' : ''}>$${u.cost}</button>`}</div>`).join('') +
      `<button class="btn big ghost" data-a="back">${tr('Back')}</button>`;
  }
}

function toOrder() {
  offer = pickFault();
  screen = 'order';
  render();
}

async function afterResult() {
  await platform.midgame();
  toOrder();
}

app.addEventListener('click', async (e) => {
  const el = (e.target as HTMLElement).closest('[data-a],[data-tool],[data-part],[data-buy]') as HTMLElement | null;
  if (!el) return;
  const { a, tool, part, buy } = el.dataset;
  if (a !== 'mute') sfx.play('click');
  if (tool) return useTool(tool as ToolId);
  if (part) return usePart(part as PartId);
  if (buy) {
    const u = UPGRADES.find((x) => x.id === buy)!;
    if (save.money >= u.cost && !has(u.id)) { save.money -= u.cost; save.upgrades.push(u.id); persist(); sfx.play('coin'); }
    return render();
  }
  switch (a) {
    case 'mute': sfx.toggleMute(); return render();
    case 'play': return toOrder();
    case 'take': return startJob(offer!);
    case 'skip': return toOrder();
    case 'shop': screen = 'shop'; return render();
    case 'back': return toOrder();
    case 'power': return finish(true);
    case 'next': return void afterResult();
    case 'hint': {
      if (!job || job.at >= job.steps.length || !(await platform.rewarded())) return;
      const s = job.steps[job.at], f = job.fault.fix;
      job.hint = s.fix ? (f.kind === 'part' ? f.part : f.tool) : s.tool!;
      return render();
    }
    case 'double': {
      if (!result || result.doubled || !(await platform.rewarded())) return;
      result.doubled = true;
      save.money += Math.max(0, result.pay + result.tip - result.parts);
      persist(); sfx.play('coin');
      return render();
    }
  }
});

// ---------- старт ----------
render();
void platform.init().then(() => {
  platform.loadingStop();
  document.title = tr('REPAIR SHOP');
  render();
});
void getLang;
