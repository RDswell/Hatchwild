// Every sound is made here from tones and noise, so there are no audio files to load.
export class Sound {
  constructor(ctx) {
    this.ctx = ctx; this.last = {}; this.on = true; this.master = ctx.createGain(); this.master.gain.value = .8;
    const c = ctx.createDynamicsCompressor(); this.master.connect(c); c.connect(ctx.destination);
    const n = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.buf = n;
  }
  mute(m) { this.on = !m; this.master.gain.setTargetAtTime(m ? 0 : .8, this.ctx.currentTime, .03); }
  env(v, at, d, attack = .005) { const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + attack); g.gain.exponentialRampToValueAtTime(Math.max(.0001, v * .02), at + d); g.connect(this.master); return g; }
  tone(f, d, v, { type = 'sine', to = f, at = 0, attack, wob = 0 } = {}) {
    const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d);
    if (wob) { const l = this.ctx.createOscillator(), g = this.ctx.createGain(); l.frequency.value = 17; g.gain.value = wob; l.connect(g); g.connect(o.frequency); l.start(t); l.stop(t + d); }
    o.connect(this.env(v, t, d, attack)); o.start(t); o.stop(t + d + .02);
  }
  noise(d, freq, v, { q = 1, at = 0, type = 'bandpass', attack, to } = {}) {
    const t = this.ctx.currentTime + at, s = this.ctx.createBufferSource(); s.buffer = this.buf; const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + d); f.Q.value = q;
    s.connect(f); f.connect(this.env(v, t, d, attack)); s.start(t, Math.random() * .4); s.stop(t + d + .02);
  }
  play(name, arg, gap = .05) { const now = this.ctx.currentTime; if (!this.on || now - (this.last[name] ?? -9) < gap) return; this.last[name] = now; SOUNDS[name]?.(this, .95 + Math.random() * .1, arg); }
}
const run = (s, notes, step, d, v, type = 'triangle') => notes.forEach((f, i) => s.tone(f, d, v, { type, at: i * step }));
const VOICE = { fire: [330, 520], frost: [740, 990], water: [440, 300], forest: [250, 390], phoenix: [880, 1320], griffin: [620, 340], thunderbird: [500, 760], caladrius: [1050, 1400], unicorn: [560, 700], kelpie: [380, 230], pegasus: [600, 820], qilin: [470, 630], kitsune: [820, 1080], fenrir: [210, 330], jackalope: [980, 1240], baku: [260, 200] };
const LIKE = { phoenix: 'fire', griffin: 'forest', caladrius: 'frost', unicorn: 'frost', kelpie: 'water', pegasus: 'forest', qilin: 'forest', kitsune: 'fire', fenrir: 'frost', jackalope: 'forest', baku: 'water' };
const SOUNDS = {
  tap: (s, r) => s.tone(520 * r, .06, .12, { type: 'triangle' }),
  no: s => { s.tone(200, .12, .16, { type: 'triangle', to: 150 }); },
  raise: (s, r) => { s.tone(110 * r, .2, .4, { to: 190 }); s.noise(.18, 420, .35); },
  lower: (s, r) => { s.tone(190 * r, .2, .4, { to: 90 }); s.noise(.2, 300, .35); },
  wet: (s, r) => { s.tone(420 * r, .11, .22, { to: 900 }); s.tone(640 * r, .09, .14, { to: 1200, at: .07 }); },
  dry: (s, r) => s.noise(.22, 2600 * r, .16, { to: 900 }),
  warm: (s, r) => { s.noise(.3, 500 * r, .3, { to: 1500, attack: .06 }); s.tone(220 * r, .25, .12, { to: 330 }); },
  cool: (s, r) => { s.tone(1900 * r, .3, .08, { to: 2500 }); s.tone(2500 * r, .35, .05, { at: .05 }); s.noise(.15, 5200, .07); },
  undo: s => run(s, [520, 400], .06, .1, .14),
  buy: s => run(s, [660, 880, 1100], .06, .18, .13),
  nest: (s, r) => { s.noise(.1, 1500 * r, .3); s.noise(.1, 1100, .25, { at: .09 }); s.tone(180, .15, .25, { at: .1, to: 120 }); },
  voice: (s, r, k) => { const [a, b] = VOICE[k] || VOICE.fire; s.tone(a * r, .16, .2, { type: 'triangle', to: b * r, wob: 18 }); s.tone(b * r, .22, .17, { type: 'triangle', to: a * 1.1, at: .15, wob: 22 }); },
  hatch: s => { for (let i = 0; i < 4; i++) s.noise(.05, 2400 + i * 300, .4, { at: i * .09, q: 3 }); run(s, [523, 659, 784, 1047], .1, .5, .15); },
  grow: s => { s.tone(150, .7, .25, { to: 330, attack: .2 }); run(s, [392, 523, 659], .12, .5, .13); },
  sulk: s => { s.tone(330, .3, .14, { type: 'triangle', to: 240 }); s.tone(260, .4, .12, { type: 'triangle', to: 180, at: .22 }); },
  content: s => run(s, [523, 659], .08, .22, .12),
  purr: s => { for (let i = 0; i < 9; i++) s.tone(74 + (i % 2) * 8, .06, .3, { type: 'triangle', at: i * .055, to: 62 }); },
  chomp: (s, r) => { for (let i = 0; i < 4; i++) { s.noise(.07, 1300 * r, .4, { at: i * .4, q: 1.4 }); s.tone(210, .05, .18, { at: i * .4, to: 130 }); } },
  snore: s => { s.noise(.7, 210, .16, { attack: .3, to: 320 }); s.noise(.8, 420, .06, { at: .95, attack: .2, to: 240 }); },
  flap: s => { for (let i = 0; i < 3; i++) s.noise(.16, 420, .22, { at: i * .22, attack: .05, to: 180 }); },
  splash: (s, r) => s.noise(.16, 1500 * r, .07, { attack: .03, to: 600 }),
  snack: s => run(s, [880, 1175], .08, .16, .1, 'sine'),
  love: s => run(s, [587, 740, 880, 1175], .09, .4, .13),
  breath: (s, r, k) => { k = LIKE[k] || k; if (k === 'thunderbird') { s.noise(.12, 3000, .4, { at: .25 }); s.noise(1.1, 130, .7, { at: .3, to: 60, q: .5 }); } if (k === 'fire') s.noise(1, 500, .34, { attack: .25, to: 1100, q: .6 }); if (k === 'frost') { s.noise(1, 3800, .12, { attack: .25, to: 6000 }); run(s, [1760, 2093, 2637], .13, .4, .04, 'sine'); } if (k === 'water') for (let i = 0; i < 7; i++) s.tone((420 + i * 60) * r, .09, .11, { at: .2 + i * .1, to: 1000 + i * 60 }); if (k === 'forest') { s.noise(.9, 1900, .12, { attack: .3, to: 900 }); run(s, [784, 988], .2, .4, .06, 'sine'); } },
  whistle: s => { s.tone(1200, .18, .1, { to: 1700, wob: 60 }); s.tone(1700, .3, .1, { at: .2, to: 1300, wob: 60 }); },
  hit: (s, r, how) => { s.tone(150 * r, .16, .5, { to: 60 }); s.noise(.12, how === 'wins' ? 1700 : 900, .45); if (how === 'wins') run(s, [784, 1047], .07, .16, .1); },
  block: s => { s.tone(880, .3, .16, { type: 'triangle', to: 820 }); s.tone(1320, .35, .1, { at: .02 }); s.noise(.06, 3000, .25); },
  flag: (s, r, mine) => run(s, mine ? [523, 784] : [440, 330], .1, .2, .13),
  lose: s => run(s, [523, 494, 440, 392], .16, .4, .12),
  ancient: s => { s.tone(49, 5, .34, { attack: 1.2, to: 65 }); s.tone(98, 4.6, .2, { attack: 1, type: 'triangle', to: 131, wob: 3 }); s.noise(3.4, 180, .16, { attack: 1.4, to: 900 }); run(s, [196, 262, 330, 392, 523, 659], .34, 2.4, .13); },
  won: s => { run(s, [392, 523, 659, 784, 1047, 1319], .13, .9, .16); s.tone(196, 1.6, .2, { attack: .1 }); },
};
