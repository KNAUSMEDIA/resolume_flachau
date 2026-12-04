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
    this.browsing = false;
    this.stepping = null;
    this.expectedIds = null;
    this.timer = null;
    this.previousVolume = null;
    this.volumeId = null;
    this.nativeAutopilot = null;
  }
  async init() {
    this.plans = (JSON.parse(await fs.readFile(configUrl))).plans;
    this.ownedIds = new Set(this.plans.flatMap(p => p.entries.flatMap(e => e.variants.flatMap(v => [v.centerId, v.sideId]))).filter(Boolean));
    this.pairs = new Map();
    this.centerPairs = new Map();
    this.sidePairs = new Map();
    for (const plan of this.plans) for (const [entryIndex, entry] of plan.entries.entries()) for (const [variantIndex, variant] of entry.variants.entries()) {
      const key = `${variant.centerId ?? 0}:${variant.sideId ?? 0}`;
      if (this.pairs.has(key)) throw new Error(`Werbepaar mehrfach belegt: ${key}`);
      const location = {plan, entryIndex, variantIndex};
      this.pairs.set(key, location);
      if (variant.centerId) {
        if (this.centerPairs.has(variant.centerId)) throw new Error(`Content-Clip mehrfach belegt: ${variant.centerId}`);
        this.centerPairs.set(variant.centerId, location);
      }
      if (variant.sideId) {
        if (this.sidePairs.has(variant.sideId)) throw new Error(`IMAG-Clip mehrfach belegt: ${variant.sideId}`);
        this.sidePairs.set(variant.sideId, location);
      }
    }
    this.monitor = setInterval(() => this.check().catch(e => this.log({prepostError: e.message})), 1000);
    await this.check();
  }
  async selected() {
    const results = await Promise.all(this.plans.map(p => api('GET', `/composition/decks/by-id/${p.deckId}`).then(d => d.selected.value ? p : null)));
    return results.find(Boolean) || null;
  }
  async check() {
    if (this.checking || this.commanding || this.browsing || this.stepping) return;
    this.checking = true;
    try {
      const state = await this.arena.state();
      const ids = {
        center: state.layers.find(layer => layer.id === this.arena.manifest.layers.main)?.active_clip?.id ?? null,
        side: state.layers.find(layer => layer.id === this.arena.manifest.layers.imag)?.active_clip?.id ?? null,
      };
      const exact = this.pairs.get(`${ids.center ?? 0}:${ids.side ?? 0}`);
      const centerChanged = ids.center !== this.lastObservedIds?.center;
      const sideChanged = ids.side !== this.lastObservedIds?.side;
      const match = exact ?? (centerChanged ? this.centerPairs.get(ids.center) : null) ?? (sideChanged ? this.sidePairs.get(ids.side) : null) ?? null;
      this.lastObservedIds = ids;
      if (this.active) {
        const contentGroup = state.layergroups.find(group => group.id === this.arena.manifest.groups.main);
        const otherContent = contentGroup?.layers.some(entry => entry.id !== this.arena.manifest.layers.main && state.layers.find(layer => layer.id === entry.id)?.active_clip);
        const changed = ids.center !== this.expectedIds?.center || ids.side !== this.expectedIds?.side;
        if (otherContent) {
          if (match && changed) {
            await this.stop({clear: false});
            await this.adoptEntry(match, ids);
          } else await this.stop();
        } else if (changed) {
          await this.stop({clear: !match});
          if (match) await this.adoptEntry(match, ids);
        }
      } else if (match) await this.adoptEntry(match, ids);
    } finally { this.checking = false; }
  }
  async activeIds() {
    const active = async id => {
      try { return (await api('GET', `/composition/layers/by-id/${id}/clips/active`))?.id ?? null; }
      catch (e) { if (String(e.message).includes('404')) return null; throw e; }
    };
    const [center, side] = await Promise.all([this.arena.manifest.layers.main, this.arena.manifest.layers.imag].map(active));
    return {center, side};
  }
  async suspendNativeAutopilot(state) {
    if (this.nativeAutopilot) return;
    const snapshot = [this.arena.manifest.layers.main, this.arena.manifest.layers.imag].map(id => {
      const target = state.layers.find(layer => layer.id === id)?.autopilot?.target;
      if (!target?.id) throw new Error(`Autopilot-Parameter für Layer ${id} fehlt`);
      return {id: target.id, value: target.value};
    });
    this.nativeAutopilot = snapshot;
    try {
      for (const target of snapshot) if (target.value !== 'Off') await api('PUT', `/parameter/by-id/${target.id}`, {value: 'Off'});
    } catch (error) {
      await this.restoreNativeAutopilot();
      throw error;
    }
  }
  async restoreNativeAutopilot() {
    if (!this.nativeAutopilot) return;
    for (const target of this.nativeAutopilot) await api('PUT', `/parameter/by-id/${target.id}`, {value: target.value});
    this.nativeAutopilot = null;
  }
  async browse(task) {
    while (this.checking) await pause(25);
    if (this.stepping) await this.stepping;
    this.browsing = true;
    try { return await task(); }
    finally { this.browsing = false; }
  }
  async select(name) {
    if (this.commanding) throw new Error('Vor-/Nachprogramm wird bereits umgeschaltet');
    this.commanding = true;
    try {
      while (this.checking) await pause(25);
      if (this.stepping) await this.stepping;
      this.browsing = true;
      const plan = name ? this.plans.find(item => item.name === name) : null;
      if (name && !plan) throw new Error(`Unbekanntes Vor-/Nachprogramm: ${name}`);
      if (!plan) await this.stop();
      const utilityId = 1796053320264;
      const deckId = plan?.deckId ?? utilityId;
      let ready = false;
      for (let attempt = 0; attempt < 3 && !ready; attempt++) {
        await api('POST', `/composition/decks/by-id/${utilityId}/select`);
        let utilityReady = false;
        for (let i = 0; i < 100; i++) {
          if ((await api('GET', `/composition/decks/by-id/${utilityId}`)).selected.value) { utilityReady = true; break; }
          await pause(100);
        }
        if (!utilityReady) {
          if (attempt === 2) throw new Error('Utility-Reiter nicht ausgewählt');
          continue;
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
      if (!plan) {
        const state = await this.arena.state();
        await Promise.all(state.layers.filter(layer => layer.active_clip).map(layer => api('POST', `/composition/layers/by-id/${layer.id}/clear`)));
      }
      return {deckId, name: plan?.name ?? null};
    } finally { this.browsing = false; this.commanding = false; }
  }
  async startSelected() {
    if (this.commanding) throw new Error('Vor-/Nachprogramm wird bereits umgeschaltet');
    this.commanding = true;
    try {
      while (this.checking) await pause(25);
      const plan = await this.selected();
      if (!plan) throw new Error('Zuerst Vor- oder Nachprogramm-Reiter auswählen');
      this.onStart();
      await this.stop();
      await this.start(plan);
      return this.status();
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
    this.lastPosition = 0;
    this.lastCycle = 0;
    this.expectedIds = null;
    const state = await this.arena.state();
    this.previousVolume = state.audio.volume.value;
    this.volumeId = state.audio.volume.id;
    await this.suspendNativeAutopilot(state);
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
  async adoptEntry({plan, entryIndex, variantIndex}, observedIds = null) {
    this.onStart();
    const generation = ++this.generation;
    const entry = plan.entries[entryIndex];
    const variant = entry.variants[variantIndex];
    const state = await this.arena.state();
    this.active = plan;
    this.cycle = variantIndex + (entryIndex === plan.entries.length - 1 ? 1 : 0);
    this.index = (entryIndex + 1) % plan.entries.length;
    this.lastPosition = entry.position;
    this.lastCycle = variantIndex + 1;
    this.expectedIds = observedIds ?? {center: variant.centerId, side: variant.sideId};
    this.previousVolume = state.audio.volume.value;
    this.volumeId = state.audio.volume.id;
    await this.suspendNativeAutopilot(state);
    Promise.resolve(this.onState(plan.name)).catch(e => this.log({prepostStateError: e.message}));
    await Promise.all([
      this.arena.visible(state, this.arena.manifest.layers.main, this.arena.manifest.groups.main),
      this.arena.visible(state, this.arena.manifest.layers.imag, this.arena.manifest.groups.imag),
    ]);
    await this.arena.clearContentStack(state, this.arena.manifest.layers.main);
    await api('PUT', `/parameter/by-id/${this.volumeId}`, {value: plan.name.includes('Vorprogramm') && entry.position === 1 ? 0 : -192});
    this.nextAt = performance.now() + variant.seconds * 1000;
    this.timer = setTimeout(() => this.step(generation).catch(async e => { this.log({prepostError: e.message}); await this.stop(); }), variant.seconds * 1000);
    this.log({prepostStart: plan.name, deckId: plan.deckId, trigger: `Spalte ${variant.column}`});
    this.log({prepost: plan.name, position: entry.position, cycle: this.lastCycle, variant: variantIndex + 1, seconds: variant.seconds});
  }
  async step(generation) {
    const pending = this.runStep(generation);
    this.stepping = pending;
    try { return await pending; }
    finally { if (this.stepping === pending) this.stepping = null; }
  }
  async runStep(generation) {
    while (this.browsing && generation === this.generation) await pause(25);
    if (generation !== this.generation || !this.active) return;
    const plan = this.active;
    const entry = plan.entries[this.index];
    const variant = entry.variants[this.cycle % entry.variants.length];
    const state = await this.arena.state();
    const viewed = state.decks.find(deck => deck.selected.value)?.id;
    const restore = viewed && viewed !== plan.deckId ? viewed : null;
    try {
      for (let attempt = 0; attempt < 120; attempt++) {
        if (generation !== this.generation || this.active !== plan) return;
        const deck = await api('GET', `/composition/decks/by-id/${plan.deckId}`);
        if (!deck.selected.value && attempt % 10 === 0) await api('POST', `/composition/decks/by-id/${plan.deckId}/select`);
        const ids = deck.selected.value ? await Promise.all([3, 9].map((layer, i) => variant[i ? 'sideId' : 'centerId'] ? api('GET', `/composition/layers/${layer}/clips/${variant.column}`).then(c => c?.id).catch(e => {
          // A deck may report selected before Resolume has loaded its clip grid.
          if (/:\s*404\b/.test(e.message)) return null;
          throw e;
        }) : null)) : [];
        if (ids[0] === variant.centerId && ids[1] === variant.sideId) break;
        // Resolume can keep the previously viewed deck's clip grid while a clip
        // from the advertisement deck is still playing. Release that pair only
        // after the normal deck switch has had time to complete.
        if (attempt === 20) {
          const current = await this.activeIds();
          for (const [layerId,clipId] of [[this.arena.manifest.layers.main,current.center],[this.arena.manifest.layers.imag,current.side]]) {
            if (clipId && this.ownedIds.has(clipId)) await api('POST', `/composition/layers/by-id/${layerId}/clear`);
          }
          await api('POST', `/composition/decks/by-id/${plan.deckId}/select`);
          this.log({prepostDeckReload:plan.name,position:entry.position});
        }
        if (attempt === 119) throw new Error(`${plan.name}: Clips an Position ${entry.position} nicht geladen`);
        await pause(100);
      }
      if (generation !== this.generation || this.active !== plan) return;
      await api('PUT', `/parameter/by-id/${this.volumeId}`, {value: plan.name.includes('Vorprogramm') && entry.position === 1 ? 0 : -192});
      if (!variant.centerId) await api('POST', `/composition/layers/by-id/${this.arena.manifest.layers.main}/clear`);
      await Promise.all([variant.centerId, variant.sideId].filter(Boolean).map(id => api('POST', `/composition/clips/by-id/${id}/connect`)));
      for (let i = 0; i < 80; i++) {
        if (generation !== this.generation || this.active !== plan) return;
        const ids = await this.activeIds();
        if (ids.center === variant.centerId && ids.side === variant.sideId) break;
        if (i === 79) throw new Error(`${plan.name}: Position ${entry.position} nicht aktiviert`);
        await pause(50);
      }
      this.expectedIds = {center: variant.centerId, side: variant.sideId};
      this.lastPosition = entry.position;
      this.lastCycle = this.cycle + 1;
      this.log({prepost: plan.name, position: entry.position, cycle: this.cycle + 1, variant: this.cycle % entry.variants.length + 1, seconds: variant.seconds});
      this.index++;
      if (this.index === plan.entries.length) { this.index = 0; this.cycle++; }
      this.nextAt = performance.now() + variant.seconds * 1000;
      this.timer = setTimeout(() => this.step(generation).catch(async e => { this.log({prepostError: e.message}); await this.stop(); }), Math.max(0, this.nextAt - performance.now()));
    } finally {
      if (restore && generation === this.generation && this.active === plan) {
        const current = (await this.arena.state()).decks.find(deck => deck.selected.value)?.id;
        if (current === plan.deckId) {
          for (let attempt = 0; attempt < 60; attempt++) {
            if ((await api('GET', `/composition/decks/by-id/${restore}`)).selected.value) break;
            if (attempt % 10 === 0) await api('POST', `/composition/decks/by-id/${restore}/select`);
            if (attempt === 59) throw new Error('Zuvor geöffneter Reiter nicht wiederhergestellt');
            await pause(100);
          }
        }
      }
    }
  }
  async stop({clear = true} = {}) {
    if (!this.active) { await this.restoreNativeAutopilot(); return; }
    const name = this.active.name;
    ++this.generation;
    clearTimeout(this.timer);
    this.timer = null;
    this.active = null;
    this.expectedIds = null;
    Promise.resolve(this.onState('')).catch(e => this.log({prepostStateError: e.message}));
    this.nextAt = 0;
    if (clear) for (const id of [this.arena.manifest.layers.main, this.arena.manifest.layers.imag]) {
      try {
        const clip = await api('GET', `/composition/layers/by-id/${id}/clips/active`);
        if (this.ownedIds.has(clip?.id)) await api('POST', `/composition/layers/by-id/${id}/clear`);
      } catch (e) { if (!String(e.message).includes('404')) this.log({prepostCleanupError: e.message}); }
    }
    if (this.volumeId && this.previousVolume !== null) await api('PUT', `/parameter/by-id/${this.volumeId}`, {value: this.previousVolume});
    this.previousVolume = null;
    await this.restoreNativeAutopilot();
    this.log({prepostStop: name});
  }
  status() { return this.active ? {name: this.active.name, position: this.lastPosition, cycle: this.lastCycle} : null; }
}
