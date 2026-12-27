"use client";
import { useSyncExternalStore } from "react";

/* What a visitor scanned at a stall. Kept only in their own browser; no sign-in is needed. */
export type StallFood = { id: number; at: number; liked: boolean };
export type StallShelf = { name: string; path: string; at: number };
export type StallList = { foods: StallFood[]; shelves: StallShelf[] };
const key = "df_stall_list", limit = 40;
const empty: StallList = { foods: [], shelves: [] };
let current: StallList | null = null;
const listeners = new Set<() => void>();

const validId = (id: unknown): id is number => Number.isInteger(id) && Number(id) > 0 && Number(id) < 1e9;
function load(): StallList {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    if (!value) return empty;
    return {
      foods: (Array.isArray(value.foods) ? value.foods : []).filter((f: StallFood) => validId(f?.id)).slice(0, limit).map((f: StallFood) => ({ id: f.id, at: Number(f.at) || 0, liked: f.liked === true })),
      shelves: (Array.isArray(value.shelves) ? value.shelves : []).filter((s: StallShelf) => typeof s?.name === "string" && /^\/(?!\/)/.test(s?.path)).slice(0, limit).map((s: StallShelf) => ({ name: s.name, path: s.path, at: Number(s.at) || 0 })),
    };
  } catch { return empty; }
}
const read = () => current ??= load();
function write(next: StallList) {
  current = { foods: next.foods.slice(0, limit), shelves: next.shelves.slice(0, limit) };
  try { localStorage.setItem(key, JSON.stringify(current)); } catch { /* private mode: keep it for this visit */ }
  listeners.forEach(listener => listener());
}
function subscribe(listener: () => void) {
  const changed = (event: StorageEvent) => { if (event.key === key || event.key === null) { current = null; listener(); } };
  listeners.add(listener); window.addEventListener("storage", changed);
  return () => { listeners.delete(listener); window.removeEventListener("storage", changed); };
}
export const useStallList = () => useSyncExternalStore(subscribe, read, () => empty);

/** Newest scan first. Scanning a food again moves it up and keeps the like. */
export function scannedFood(id: number) {
  const list = read(), known = list.foods.find(food => food.id === id);
  write({ ...list, foods: [{ id, at: Date.now(), liked: known?.liked ?? false }, ...list.foods.filter(food => food.id !== id)] });
}
export function scannedShelf(name: string, path: string) {
  const list = read();
  write({ ...list, shelves: [{ name, path, at: Date.now() }, ...list.shelves.filter(shelf => shelf.path !== path)] });
}
export function setLiked(id: number, liked: boolean) {
  const list = read();
  write({ ...list, foods: list.foods.some(food => food.id === id) ? list.foods.map(food => food.id === id ? { ...food, liked } : food) : [{ id, at: Date.now(), liked }, ...list.foods] });
}
/** Adds the foods from a list someone sent themselves, marked as liked. */
export function restoreFoods(ids: number[]) {
  const list = read(), wanted = [...new Set(ids)].filter(validId).slice(0, limit);
  write({ ...list, foods: [...wanted.map(id => ({ id, at: list.foods.find(food => food.id === id)?.at ?? Date.now(), liked: true })), ...list.foods.filter(food => !wanted.includes(food.id))] });
}
export function clearStallList() { write(empty); }
