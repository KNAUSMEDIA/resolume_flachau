import fs from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {api,pause} from './arena_control.mjs';

const configUrl = new URL('./PREPOST_PLAN.json', import.meta.url);
export class PrePostScheduler {
  constructor(arena, log, onStart = () => {}, onState = () => {}) {
    this.arena = arena;
    this.log = log;
    this.onStart = onStart;
    this.onState = onState;
    this.plans = [];
    this.active = null;
    this.generation = 0;
    this.checking = false;
    this.commanding = false;
    this.stepping = null;
    this.timer = null;
    this.previousVolume = null;
    this.volumeId = null;
  }
  async init() {
    this.plans = (JSON.parse(await fs.readFile(configUrl))).plans;
    this.ownedIds = new Set(this.plans.flatMap(p => p.entries.flatMap(e => e.variants.flatMap(v => [v.centerId, v.sideId]))).filter(Boolean));
    this.monitor = setInterval(() => this.check().catch(e => this.log({prepostError: e.message})), 1000);
    await this.check();
  }
  async selected() {
    const results = await Promise.all(this.plans.map(p => api('GET', `/composition/decks/by-id/${p.deckId}`).then(d => d.selected.value ? p : null)));
    return results.find(Boolean) || null;
  }
  async check() {
    if (this.checking || this.commanding) return;
    this.checking = true;
    try {
      const next = await this.selected();
      if (next?.deckId === this.active?.deckId) return;
      await this.stop();
      if (next) try { await this.start(next); } catch (e) { await this.stop(); throw e; }
    } finally { this.checking = false; }
  }
  async select(name) {
    if (this.commanding) throw new Error('Vor-/Nachprogramm wird bereits umgeschaltet');
    this.commanding = true;
    try {
      while (this.checking) await pause(25);
      const plan = name ? this.plans.find(item => item.name === name) : null;
      if (name && !plan) throw new Error(`Unbekanntes Vor-/Nachprogramm: ${name}`);
      await this.stop();
      const utilityId = 1796053320264;
      const deckId = plan?.deckId ?? utilityId;
      let ready = false;
      for (let attempt = 0; attempt < (plan ? 3 : 1) && !ready; attempt++) {
        await api('POST', `/composition/decks/by-id/${utilityId}/select`);
        for (let i = 0; i < 100; i++) {
          if ((await api('GET', `/composition/decks/by-id/${utilityId}`)).selected.value) break;
          if (i === 99) throw new Error('Utility-Reiter nicht ausgewählt');
          await pause(100);
        }
        if (!plan) { ready = true; break; }
        await pause(700);
        await api('POST', `/composition/decks/by-id/${deckId}/select`);
        const first = plan.entries[0].variants[0];
        for (let i = 0; i < 100; i++) {
          const [deck, center, side] = await Promise.all([
            api('GET', `/composition/decks/by-id/${deckId}`),
            first.centerId ? api('GET', `/composition/layers/3/clips/${first.column}`) : null,
            first.sideId ? api('GET', `/composition/layers/9/clips/${first.column}`) : null,
          ]);
          if (deck.selected.value && center?.id === (first.centerId ?? undefined) && side?.id === (first.sideId ?? undefined)) { ready = true; break; }
          if (i > 0 && i % 20 === 0 && !deck.selected.value) await api('POST', `/composition/decks/by-id/${deckId}/select`);
          await pause(100);
        }
      }
      if (!ready) throw new Error(`${plan.name}: Reiter-Clips nicht geladen`);
      if (plan) await this.start(plan);
      else {
        const state = await this.arena.state();
        await Promise.all(state.layers.filter(layer => layer.active_clip).map(layer => api('POST', `/composition/layers/by-id/${layer.id}/clear`)));
      }
      return {deckId, name: plan?.name ?? null};
    } catch (e) {
      await this.stop();
      throw e;
    } finally { this.commanding = false; }
  }
  async next() {
    if (this.commanding) throw new Error('Vor-/Nachprogramm wird bereits umgeschaltet');
    this.commanding = true;
    try {
      while (this.checking) await pause(25);
      const plan = this.active;
      if (!plan) throw new Error('Kein Vor-/Nachprogramm aktiv');
      clearTimeout(this.timer);
      this.timer = null;
      if (this.stepping) await this.stepping;
      if (this.active !== plan) throw new Error('Vor-/Nachprogramm wurde beendet');
      clearTimeout(this.timer);
      this.timer = null;
      this.nextAt = 0;
      await this.step(this.generation);
      return this.status();
    } finally { this.commanding = false; }
  }
  async start(plan) {
    if (!this.commanding) this.onStart();
    const generation = ++this.generation;
    this.active = plan;
    Promise.resolve(this.onState(plan.name)).catch(e => this.log({prepostStateError: e.message}));
    this.cycle = 0;
    this.index = 0;
    const state = await this.arena.state();
    this.previousVolume = state.audio.volume.value;
    this.volumeId = state.audio.volume.id;
    for (const layer of state.layers) {
      if (!this.active || generation !== this.generation) return;
      if (layer.active_clip) await api('POST', `/composition/layers/by-id/${layer.id}/clear`);
    }
    await Promise.all([
      this.arena.visible(state, this.arena.manifest.layers.main, this.arena.manifest.groups.main),
      this.arena.visible(state, this.arena.manifest.layers.imag, this.arena.manifest.groups.imag),
    ]);
    this.log({prepostStart: plan.name, deckId: plan.deckId});
    await this.step(generation);
  }
  async step(generation) {
    const pending = this.runStep(generation);
    this.stepping = pending;
    try { return await pending; }
    finally { if (this.stepping === pending) this.stepping = null; }
  }
  async runStep(generation) {
    if (generation !== this.generation || !this.active) return;
    const deck = await api('GET', `/composition/decks/by-id/${this.active.deckId}`);
    if (!deck.selected.value) { await this.stop(); return; }
    const entry = this.active.entries[this.index];
    const variant = entry.variants[this.cycle % entry.variants.length];
    for (let attempt = 0; attempt < 120; attempt++) {
      if (generation !== this.generation) return;
      const ids = await Promise.all([3, 9].map((layer, i) => variant[i ? 'sideId' : 'centerId'] ? api('GET', `/composition/layers/${layer}/clips/${variant.column}`).then(c => c?.id) : null));
      if (ids[0] === variant.centerId && ids[1] === variant.sideId) break;
      if (attempt === 119) throw new Error(`${this.active.name}: Clips an Position ${entry.position} nicht geladen`);
      await pause(500);
    }
    await api('PUT', `/parameter/by-id/${this.volumeId}`, {value: this.active.name.includes('Vorprogramm') && entry.position === 1 ? 0 : -192});
    if (!variant.centerId) await api('POST', `/composition/layers/by-id/${this.arena.manifest.layers.main}/clear`);
    const at = performance.now();
    await Promise.all([variant.centerId, variant.sideId].filter(Boolean).map(id => api('POST', `/composition/clips/by-id/${id}/connect`)));
    if (generation !== this.generation || !this.active) return;
    this.lastPosition = entry.position;
    this.lastCycle = this.cycle + 1;
    this.log({prepost: this.active.name, position: entry.position, cycle: this.cycle + 1, variant: this.cycle % entry.variants.length + 1, seconds: variant.seconds});
    const previous = this.active;
    this.index++;
    if (this.index === previous.entries.length) { this.index = 0; this.cycle++; }
    this.nextAt = (this.nextAt && this.nextAt > at - 1000 ? this.nextAt : at) + variant.seconds * 1000;
    this.timer = setTimeout(() => this.step(generation).catch(async e => { this.log({prepostError: e.message}); await this.stop(); }), Math.max(0, this.nextAt - performance.now()));
  }
  async stop() {
    if (!this.active) return;
    const name = this.active.name;
    ++this.generation;
    clearTimeout(this.timer);
    this.timer = null;
    this.active = null;
    Promise.resolve(this.onState('')).catch(e => this.log({prepostStateError: e.message}));
    this.nextAt = 0;
    for (const id of [this.arena.manifest.layers.main, this.arena.manifest.layers.imag]) {
      try {
        const clip = await api('GET', `/composition/layers/by-id/${id}/clips/active`);
        if (this.ownedIds.has(clip?.id)) await api('POST', `/composition/layers/by-id/${id}/clear`);
      } catch (e) { if (!String(e.message).includes('404')) this.log({prepostCleanupError: e.message}); }
    }
    if (this.volumeId && this.previousVolume !== null) await api('PUT', `/parameter/by-id/${this.volumeId}`, {value: this.previousVolume});
    this.previousVolume = null;
    this.log({prepostStop: name});
  }
  status() { return this.active ? {name: this.active.name, position: this.lastPosition, cycle: this.lastCycle} : null; }
}
