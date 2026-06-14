import { describe, it, expect, beforeEach } from 'vitest';
import AppState from '../../../src/state/AppState.js';

beforeEach(() => AppState._reset());

describe('AppState.get', () => {
  it('returns default state initially', () => {
    const state = AppState.get();
    expect(state.bleStatus).toBe('disconnected');
    expect(state.battery).toBeNull();
    expect(state.steps).toEqual([]);
  });

  it('returns a copy, not the internal reference', () => {
    const a = AppState.get();
    const b = AppState.get();
    expect(a).not.toBe(b);
  });
});

describe('AppState.set', () => {
  it('merges partial update without overwriting other keys', () => {
    AppState.set({ battery: 80 });
    const state = AppState.get();
    expect(state.battery).toBe(80);
    expect(state.bleStatus).toBe('disconnected'); // unchanged
  });

  it('can update bleStatus', () => {
    AppState.set({ bleStatus: 'connected' });
    expect(AppState.get().bleStatus).toBe('connected');
  });

  it('updates steps array', () => {
    const steps = [{ date: '2024-01-01', steps: 1000 }];
    AppState.set({ steps });
    expect(AppState.get().steps).toEqual(steps);
  });

  it('notifies subscribers on update', () => {
    const calls = [];
    AppState.subscribe(s => calls.push(s.battery));
    AppState.set({ battery: 50 });
    expect(calls).toEqual([50]);
  });

  it('notifies multiple subscribers', () => {
    const a = [], b = [];
    AppState.subscribe(s => a.push(s.bleStatus));
    AppState.subscribe(s => b.push(s.bleStatus));
    AppState.set({ bleStatus: 'connecting' });
    expect(a).toEqual(['connecting']);
    expect(b).toEqual(['connecting']);
  });

  it('delivers full state snapshot to subscriber', () => {
    let received;
    AppState.subscribe(s => { received = s; });
    AppState.set({ battery: 42 });
    expect(received.battery).toBe(42);
    expect(received.bleStatus).toBe('disconnected');
  });
});

describe('AppState.subscribe / unsubscribe', () => {
  it('unsubscribed callback is not called', () => {
    const calls = [];
    const unsub = AppState.subscribe(s => calls.push(s));
    unsub();
    AppState.set({ battery: 99 });
    expect(calls).toHaveLength(0);
  });

  it('other subscribers still notified after one unsubscribes', () => {
    const a = [], b = [];
    const unsub = AppState.subscribe(s => a.push(s));
    AppState.subscribe(s => b.push(s));
    unsub();
    AppState.set({ battery: 10 });
    expect(a).toHaveLength(0);
    expect(b).toHaveLength(1);
  });
});
