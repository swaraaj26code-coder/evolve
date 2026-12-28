"use client";

import { useSyncExternalStore } from "react";
import type { EvolveState } from "@/models/log";
import {
  INITIAL_STATE,
  onExternalChange,
  readState,
  writeState,
  type StorageHealth,
} from "./storage";

interface Snapshot {
  state: EvolveState;
  health: StorageHealth;
  /** False on the server and during hydration, so pages can show a loading state. */
  ready: boolean;
}

const SERVER_SNAPSHOT: Snapshot = { state: INITIAL_STATE, health: "ok", ready: false };

let snapshot: Snapshot | null = null;
const listeners = new Set<() => void>();

function current(): Snapshot {
  snapshot ??= { ...readState(), ready: true };
  return snapshot;
}

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const stop = onExternalChange(() => {
    snapshot = { ...readState(), ready: true };
    emit();
  });
  return () => {
    listeners.delete(listener);
    stop();
  };
}

/** Apply a change and save it in this browser. */
export function updateState(change: (state: EvolveState) => EvolveState) {
  const before = current();
  const state = change(before.state);
  if (state === before.state) return;
  const saved = writeState(state);
  snapshot = { state, ready: true, health: saved ? "ok" : "unavailable" };
  emit();
  changed?.();
}

/** The account copy listens here. At most one listener. */
let changed: (() => void) | undefined;
export function onChange(listener: (() => void) | undefined) {
  changed = listener;
}

export const readCurrent = (): EvolveState => current().state;

export function useEvolve(): Snapshot {
  return useSyncExternalStore(subscribe, current, () => SERVER_SNAPSHOT);
}
