"use client";
import { useEffect, useState } from "react";

// Dream Boards: places and tours a visitor saves, kept on their own device.
export type SavedItem = { kind: "tour" | "place"; id: string };
const KEY = "kimo-saved";
const EVT = "kimo-saved-change";

function read(): SavedItem[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
function write(items: SavedItem[]) {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {}
  window.dispatchEvent(new Event(EVT));
}

export function useSaved() {
  const [items, setItems] = useState<SavedItem[]>([]);
  useEffect(() => {
    const sync = () => setItems(read());
    sync();
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVT, sync); window.removeEventListener("storage", sync); };
  }, []);
  const has = (i: SavedItem) => items.some((x) => x.kind === i.kind && x.id === i.id);
  // Reads the latest list each time, so an Undo a few seconds later still works.
  const toggle = (i: SavedItem) => { const cur = read(); const on = cur.some((x) => x.kind === i.kind && x.id === i.id); write(on ? cur.filter((x) => !(x.kind === i.kind && x.id === i.id)) : [...cur, i]); };
  return { items, has, toggle };
}
