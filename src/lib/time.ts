/** Minutes east of UTC for a time zone at a given instant. */
export function tzOffset(tz: string, at = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUTC = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return Math.round((asUTC - Math.floor(at.getTime() / 60000) * 60000) / 60000);
}

export function clock(tz: string, at = new Date()) {
  return new Intl.DateTimeFormat("en-GB", /* 24 h everywhere */ { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(at);
}

/** "2 h behind Kigali", "same time as Kigali", "5 h 30 ahead…" */
export function vsKigali(tz: string, at = new Date(), t: (s: string, v?: Record<string, string | number>) => string = (s, v) => s.replace("{h}", String(v?.h ?? ""))) {
  const d = tzOffset(tz, at) - tzOffset("Africa/Kigali", at);
  if (d === 0) return t("Same time as Kigali");
  const h = Math.floor(Math.abs(d) / 60), m = Math.abs(d) % 60;
  const span = `${h} h${m ? ` ${m}` : ""}`;
  return t(d > 0 ? "{h} ahead of Kigali" : "{h} behind Kigali", { h: span });
}
