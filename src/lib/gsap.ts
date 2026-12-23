/** GSAP comes in its own file, after the page is on screen.
 *  It is heavy, and nothing on the first view must wait for it.
 *  ScrollTrigger is not loaded any more: the one place that used it (the home
 *  "how it works" rail) now uses CSS sticky and a small scroll handler. */
type GsapLib = typeof import("gsap").default;

let pending: Promise<{ gsap: GsapLib }> | null = null;

export function loadGsap(): Promise<{ gsap: GsapLib }> {
  if (!pending) {
    pending = import("gsap")
      .then((g) => {
        const gsap = (g?.default ?? g?.gsap ?? g) as GsapLib;
        if (!gsap) throw new Error("gsap not found");
        return { gsap };
      })
      .catch((err) => {
        // Allow retry if loading failed (e.g. on Apple/Safari transient issues).
        pending = null;
        throw err;
      });
  }
  return pending;
}