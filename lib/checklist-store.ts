"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "study-site:checklists:v1";

type CheckedMap = Record<string, boolean>;

const listeners = new Set<() => void>();
let cache: CheckedMap | null = null;
const SERVER_SNAPSHOT: CheckedMap = {};

function isBrowser() {
  return typeof window !== "undefined";
}

function read(): CheckedMap {
  if (!isBrowser()) return SERVER_SNAPSHOT;
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    cache = raw ? JSON.parse(raw) : {};
  } catch {
    cache = {};
  }
  return cache!;
}

function write(next: CheckedMap) {
  cache = next;
  if (isBrowser()) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
  listeners.forEach((l) => l());
}

function key(checklistId: string, index: number) {
  return `${checklistId}:${index}`;
}

export function toggleChecklistItem(checklistId: string, index: number) {
  const current = read();
  const k = key(checklistId, index);
  write({ ...current, [k]: !current[k] });
}

export function isChecklistItemChecked(state: CheckedMap, checklistId: string, index: number) {
  return Boolean(state[key(checklistId, index)]);
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export function useChecklistState(): CheckedMap {
  return useSyncExternalStore(subscribe, read, () => SERVER_SNAPSHOT);
}
