/** GSAP comes in its own file, after the page is on screen.
 *  It is heavy, and nothing on the first view must wait for it. */
type GsapLib = typeof import("gsap").default;
type ScrollTriggerLib = typeof import("gsap/ScrollTrigger").ScrollTrigger;

let pending: Promise<{ gsap: GsapLib; ScrollTrigger: ScrollTriggerLib }> | null = null;

export function loadGsap(): Promise<{ gsap: GsapLib; ScrollTrigger: ScrollTriggerLib }> {
  if (!pending) {
    pending = Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([g, s]) => {
      g.default.registerPlugin(s.ScrollTrigger);
      return { gsap: g.default, ScrollTrigger: s.ScrollTrigger };
    });
  }
  return pending;
}
