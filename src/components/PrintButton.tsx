"use client";
import { T } from "@/i18n/client";
import { Icon } from "./Icon";

/** Print the page, or save it as a PDF to share with family. */
export function PrintButton({ label = "Print or save as PDF" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="btn btn-ghost h-10 min-h-0 w-full px-4 text-sm print:hidden">
      <Icon name="doc" size={16} /> <T>{label}</T>
    </button>
  );
}
