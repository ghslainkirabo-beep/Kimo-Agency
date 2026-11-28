"use client";
import { island } from "./Island";
import { haptic } from "@/lib/haptics";
import { useState } from "react";
import { useSaved, type SavedItem } from "@/lib/saved";

/** Heart that saves to Dream Boards: pops and gives a little tap on phones. */
export function SaveButton({ item, label, className = "" }: { item: SavedItem; label: string; className?: string }) {
  const { has, toggle } = useSaved();
  const on = has(item);
  const [burst, setBurst] = useState(0);
  return (
    <button type="button" aria-pressed={on} aria-label={on ? `Remove ${label} from saved` : `Save ${label}`}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(item); if (!on) setBurst((b) => b + 1); haptic(on ? "tick" : "success"); island(on ? "Removed from your Dream Board" : "Saved to your Dream Board", on ? "info" : "ok", on ? () => toggle(item) : undefined); }}
      className={`glass grid size-10 place-items-center rounded-full transition active:scale-90 ${className}`}>
      <svg key={burst} width="20" height="20" viewBox="0 0 24 24" aria-hidden
        style={burst ? { animation: "pop .45s cubic-bezier(.3,1.8,.5,1) both" } : undefined}>
        <path d="M12 20s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7.5 3c0 5.4-7.5 10-7.5 10z"
          fill={on ? "var(--gold)" : "none"} stroke={on ? "var(--gold)" : "currentColor"} strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
