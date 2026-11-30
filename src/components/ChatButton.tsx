"use client";
import { Link, T, useT } from "@/i18n/client";
import { company } from "@/content/site";
import { Icon } from "./Icon";

/** Floating "talk to us" — WhatsApp when the number is set, else the plan form. */
export function ChatButton() {
  const tx = useT();
  const href = company.whatsapp
    ? `https://wa.me/${company.whatsapp}?text=${encodeURIComponent("Hello KIMO Travel Agency, I would like help with my journey.")}`
    : "/plan";
  return (
    <Link href={href} aria-label={tx("Talk to an advisor")}
      className="glass spec fixed bottom-6 right-6 z-40 hidden h-14 lg:flex items-center gap-2 rounded-full pl-4 pr-5 text-[15px] font-semibold transition hover:-translate-y-0.5 active:scale-95 md:bottom-6 md:right-6"
      style={{ animation: "pop .6s .8s cubic-bezier(.3,1.5,.5,1) both" }}>
      <span className="grid size-8 place-items-center rounded-full bg-teal text-white"><Icon name="chat" size={17} /></span> <T>{"Talk to us"}</T> </Link>
  );
}
