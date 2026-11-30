// Clay 3D scenes, drawn live with three.js. Every object is built here from simple rounded shapes
// (no downloaded models), in the KIMO earthy palette. Loaded only when a stage scrolls into view.
import {
  ACESFilmicToneMapping, BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group,
  HemisphereLight, LatheGeometry, MathUtils, Mesh, MeshStandardMaterial, Object3D, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry,
  PMREMGenerator, QuadraticBezierCurve3, Raycaster, Scene, ShadowMaterial, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry,
  Vector2, Vector3, WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { haptic } from "@/lib/haptics";

export type ClayKind = "home" | "study" | "work" | "visas" | "travel" | "tours" | "safety" | "contact" | "plan" | "privacy" | "saved";

const P = {
  forest: 0x2e3a2f, sage: 0x7d9168, leaf: 0x93a67c, sand: 0xdcccb4, terra: 0xc96f4f, peach: 0xe7a57f,
  cream: 0xf6f1e6, white: 0xffffff, ink: 0x2a2d2b, sky: 0xe9e4d6, gold: 0xc9b48f, stone: 0xbfb6a6,
};

const mats = new Map<number, MeshStandardMaterial>();
const clay = (c: number) => {
  let m = mats.get(c);
  if (!m) { m = new MeshStandardMaterial({ color: new Color(c), roughness: 0.82, metalness: 0, envMapIntensity: 0.9 }); mats.set(c, m); }
  return m;
};
const mesh = (g: BufferGeometry, c: number) => { const m = new Mesh(g, clay(c)); m.castShadow = true; m.receiveShadow = true; return m; };
const rbox = (w: number, h: number, d: number, r: number, c: number) => mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2) * 0.999), c);
const ball = (r: number, c: number) => mesh(new SphereGeometry(r, 32, 20), c);
const cyl = (r: number, h: number, c: number, seg = 32) => mesh(new CylinderGeometry(r, r, h, seg), c);
const at = <T extends Object3D>(o: T, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): T => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const group = (...k: Object3D[]) => { const g = new Group(); g.add(...k); return g; };
const extrude = (s: Shape, depth: number, c: number, bevel = 0.06) =>
  mesh(new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6, curveSegments: 24 }), c);

// ---------- little clay objects ----------
function plane(body = P.white, accent = P.terra) {
  const g = group(
    at(mesh(new CapsuleGeometry(0.11, 0.62, 8, 20), body), 0, 0, 0, 0, 0, Math.PI / 2),
    at(rbox(0.2, 0.035, 0.98, 0.017, body), 0.02, 0, 0),
    at(rbox(0.13, 0.2, 0.03, 0.014, accent), -0.36, 0.12, 0),
    at(rbox(0.1, 0.03, 0.36, 0.014, body), -0.36, 0.03, 0),
    at(ball(0.045, P.sky), 0.33, 0.04, 0),
    at(cyl(0.035, 0.12, accent, 16), 0.04, -0.05, 0.27, 0, 0, Math.PI / 2),
    at(cyl(0.035, 0.12, accent, 16), 0.04, -0.05, -0.27, 0, 0, Math.PI / 2),
  );
  return g;
}
function suitcase(c = P.terra) {
  const handle = at(mesh(new TorusGeometry(0.08, 0.022, 10, 24, Math.PI), P.ink), 0, 0.2, 0);
  return group(rbox(0.52, 0.4, 0.22, 0.07, c), handle,
    at(rbox(0.04, 0.41, 0.23, 0.015, P.sand), -0.13, 0, 0), at(rbox(0.04, 0.41, 0.23, 0.015, P.sand), 0.13, 0, 0),
    at(cyl(0.035, 0.03, P.ink, 16), -0.19, -0.22, 0.06, Math.PI / 2), at(cyl(0.035, 0.03, P.ink, 16), 0.19, -0.22, 0.06, Math.PI / 2));
}
function passport(c = P.forest) {
  return group(rbox(0.5, 0.7, 0.07, 0.035, c),
    at(cyl(0.11, 0.02, P.gold, 32), 0, 0.08, 0.037, Math.PI / 2),
    at(rbox(0.28, 0.035, 0.02, 0.01, P.gold), 0, -0.14, 0.037), at(rbox(0.2, 0.03, 0.02, 0.01, P.gold), 0, -0.21, 0.037));
}
function stamp() {
  return group(at(cyl(0.12, 0.08, P.terra), 0, 0.04, 0), at(cyl(0.05, 0.16, P.forest), 0, 0.16, 0), at(ball(0.08, P.forest), 0, 0.28, 0));
}
function book(c: number, w = 0.75, h = 0.13, d = 0.52) {
  return group(rbox(w, h, d, 0.03, c), at(rbox(w - 0.06, h - 0.04, 0.02, 0.008, P.cream), 0.02, 0, d / 2));
}
function gradCap() {
  const top = at(rbox(0.62, 0.05, 0.62, 0.02, P.ink), 0, 0.12, 0, 0, Math.PI / 4);
  const tassel = group(at(cyl(0.008, 0.2, P.gold, 8), 0.26, 0.02, 0), at(ball(0.035, P.gold), 0.26, -0.09, 0));
  return group(at(cyl(0.2, 0.18, P.ink), 0, 0, 0), top, at(ball(0.035, P.gold), 0, 0.16, 0), tassel);
}
function briefcase() {
  return group(rbox(0.8, 0.54, 0.24, 0.07, P.forest), at(mesh(new TorusGeometry(0.1, 0.025, 10, 24, Math.PI), P.ink), 0, 0.27, 0),
    at(rbox(0.8, 0.06, 0.25, 0.02, P.sage), 0, 0.06, 0), at(rbox(0.1, 0.07, 0.04, 0.015, P.gold), 0, 0.06, 0.13));
}
function badge() {
  return group(rbox(0.42, 0.56, 0.05, 0.05, P.white), at(ball(0.08, P.peach), 0, 0.08, 0.03), at(rbox(0.26, 0.04, 0.02, 0.01, P.sand), 0, -0.1, 0.03),
    at(rbox(0.18, 0.03, 0.02, 0.01, P.sand), 0, -0.17, 0.03), at(rbox(0.12, 0.05, 0.03, 0.01, P.terra), 0, 0.3, 0));
}
function shield(c = P.sage) {
  const s = new Shape();
  s.moveTo(0, 0.5); s.bezierCurveTo(0.18, 0.42, 0.32, 0.42, 0.4, 0.4); s.lineTo(0.38, -0.02);
  s.bezierCurveTo(0.34, -0.3, 0.14, -0.44, 0, -0.52); s.bezierCurveTo(-0.14, -0.44, -0.34, -0.3, -0.38, -0.02);
  s.lineTo(-0.4, 0.4); s.bezierCurveTo(-0.32, 0.42, -0.18, 0.42, 0, 0.5);
  const sh = extrude(s, 0.12, c, 0.05); sh.position.z = -0.06;
  const tick = group(at(rbox(0.09, 0.22, 0.08, 0.035, P.white), -0.09, -0.03, 0.12, 0, 0, 0.75), at(rbox(0.09, 0.4, 0.08, 0.035, P.white), 0.08, 0.05, 0.12, 0, 0, -0.6));
  return group(sh, tick);
}
function bubble(c: number, w = 0.8) {
  const tail = at(rbox(0.16, 0.16, 0.14, 0.04, c), -w / 2 + 0.12, -0.24, 0, 0, 0, 0.6);
  return group(rbox(w, 0.46, 0.14, 0.2, c), tail);
}
function pin(c = P.terra) {
  const pts = [new Vector2(0, -0.32), new Vector2(0.06, -0.18), new Vector2(0.13, -0.02), new Vector2(0.15, 0.08), new Vector2(0.13, 0.16), new Vector2(0, 0.2)].map((v) => v);
  return group(mesh(new LatheGeometry(pts, 32), c), at(ball(0.16, c), 0, 0.12, 0), at(ball(0.065, P.white), 0, 0.14, 0.12));
}
function lock() {
  return group(rbox(0.56, 0.44, 0.22, 0.08, P.gold), at(mesh(new TorusGeometry(0.17, 0.045, 14, 32, Math.PI), P.stone), 0, 0.22, 0),
    at(cyl(0.05, 0.03, P.ink), 0, 0.02, 0.11, Math.PI / 2), at(rbox(0.03, 0.1, 0.03, 0.01, P.ink), 0, -0.06, 0.11));
}
function heart(c = P.terra) {
  const s = new Shape();
  s.moveTo(0, -0.3); s.bezierCurveTo(-0.5, 0.05, -0.32, 0.42, 0, 0.2); s.bezierCurveTo(0.32, 0.42, 0.5, 0.05, 0, -0.3);
  const h = extrude(s, 0.14, c, 0.06); h.position.z = -0.07; return group(h);
}
function jeep() {
  const wheel = (x: number, z: number) => at(cyl(0.11, 0.08, P.ink, 24), x, 0.11, z, Math.PI / 2);
  return group(at(rbox(0.9, 0.24, 0.48, 0.07, P.sand), 0, 0.24, 0), at(rbox(0.5, 0.22, 0.46, 0.07, P.sand), -0.12, 0.46, 0),
    at(rbox(0.46, 0.14, 0.47, 0.04, P.sky), -0.12, 0.47, 0), at(rbox(0.6, 0.04, 0.5, 0.02, P.forest), -0.12, 0.58, 0),
    wheel(0.28, 0.24), wheel(-0.28, 0.24), wheel(0.28, -0.24), wheel(-0.28, -0.24), at(cyl(0.1, 0.07, P.ink, 24), -0.5, 0.3, 0, 0, 0, Math.PI / 2));
}
function tree(s = 1) {
  const g = group(at(cyl(0.04, 0.3, P.forest, 12), 0, 0.15, 0), at(ball(0.2, P.sage), 0, 0.42, 0), at(ball(0.15, P.leaf), 0.1, 0.52, 0.05), at(ball(0.13, P.leaf), -0.1, 0.5, -0.04));
  g.scale.setScalar(s); return g;
}
function hill(r: number, c: number) {
  const m = mesh(new SphereGeometry(r, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), c); m.scale.y = 0.55; return m;
}
function cloud() {
  return group(ball(0.18, P.white), at(ball(0.14, P.white), 0.17, -0.03, 0), at(ball(0.13, P.white), -0.17, -0.04, 0), at(ball(0.11, P.white), 0.05, 0.1, 0.04));
}
function tower() {
  return group(at(cyl(0.08, 0.7, P.white), 0, 0.35, 0), at(cyl(0.17, 0.1, P.white), 0, 0.72, 0), at(cyl(0.15, 0.12, P.sky), 0, 0.83, 0), at(cyl(0.18, 0.04, P.forest), 0, 0.91, 0));
}

// 5×5 block letters for the opening (K I M O).
const GLYPHS: Record<string, string[]> = {
  K: ["X...X", "X..X.", "XXX..", "X..X.", "X...X"],
  I: ["XXX", ".X.", ".X.", ".X.", "XXX"],
  M: ["X...X", "XX.XX", "X.X.X", "X...X", "X...X"],
  O: [".XXX.", "X...X", "X...X", "X...X", ".XXX."],
};

type Tick = (t: number, dt: number) => void;
type Built = { root: Group; tick: Tick; cam: { from: Vector3; to: Vector3; look: Vector3; lookFrom?: Vector3; intro: number }; onTap?: (t: number) => void; spin?: Object3D };

const X = new Vector3(1, 0, 0);
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const spring = (x: number) => (x >= 1 ? 1 : 1 - Math.cos(x * Math.PI * 2.5) * Math.exp(-x * 5.5));

function buildHome(): Built {
  const root = new Group();
  // KIMO in clay blocks that drop in one by one.
  const word = new Group(); root.add(word);
  const blocks: { m: Object3D; y: number; d: number }[] = [];
  const s = 0.2, gap = 0.03, letterColor = [P.terra, P.sage, P.sand, P.forest];
  let x = 0, k = 0, li = 0;
  for (const ch of "KIMO") {
    const base = letterColor[li++];
    const g = GLYPHS[ch];
    g.forEach((row, r) => [...row].forEach((c, col) => {
      if (c !== "X") return;
      const color = (k * 5 + r * 3 + col) % 11 === 0 ? P.white : base;
      const m = at(rbox(s, s, s, 0.05, color), x + col * (s + gap), (4 - r) * (s + gap) + s / 2, 0);
      blocks.push({ m, y: m.position.y, d: k * 0.028 }); word.add(m); k++;
    }));
    x += g[0].length * (s + gap) + 0.34;
  }
  word.position.x = -(x - 0.34 - gap) / 2 + s / 2;
  word.position.z = 0.4;

  // Kigali hills, the tower, routes out to the world with planes flying them.
  root.add(at(hill(0.9, P.sage), -1.7, 0, -2.4), at(hill(0.6, P.leaf), -0.8, 0, -2.9), at(hill(0.7, P.leaf), -2.7, 0, -1.9));
  root.add(at(tower(), -2.3, 0.0, -0.9), at(tree(0.9), -1.2, 0, -1.7), at(tree(0.7), -2.4, 0.2, -2.3), at(tree(0.8), -3.0, 0, -0.2));
  const pins = [new Vector3(2.7, 0, -1.4), new Vector3(3.2, 0, 0.6), new Vector3(1.2, 0, -2.7)];
  const pinColors = [P.terra, P.forest, P.gold];
  pins.forEach((p, i) => root.add(at(pin(pinColors[i]), p.x, 0.32, p.z)));
  const start = new Vector3(-2.3, 0.95, -0.9);
  const routes = pins.map((p, i) => new QuadraticBezierCurve3(start, new Vector3((start.x + p.x) / 2, 1.9 + i * 0.35, (start.z + p.z) / 2), new Vector3(p.x, 0.7, p.z)));
  routes.forEach((c) => { const tube = new Mesh(new TubeGeometry(c, 64, 0.012, 8, false), clay(P.sand)); root.add(tube); });
  const planes = routes.map((_, i) => { const pl = plane(P.white, pinColors[i]); pl.scale.setScalar(0.55); root.add(pl); return pl; });

  // Toys around the stage.
  const toys = [at(suitcase(P.terra), 1.15, 0.2, 1.35, 0, -0.5), at(suitcase(P.sky), 1.75, 0.2, 1.0, 0, 0.3), at(passport(), -1.15, 0.035, 1.5, -Math.PI / 2, 0, 0.35),
    at(passport(P.terra), -0.75, 0.105, 1.75, -Math.PI / 2, 0, -0.2), at(cloud(), 1.6, 2.4, -1.0), at(cloud(), -1.3, 2.7, -1.6)];
  toys.forEach((t) => root.add(t));
  const floaters = [P.terra, P.sage, P.sand, P.forest, P.white, P.terra].map((c, i) => {
    const m = at(rbox(0.14, 0.14, 0.14, 0.04, c), Math.cos(i * 1.1) * 2.4, 1.2 + (i % 3) * 0.45, Math.sin(i * 1.7) * 1.6, i, i * 0.5, 0); root.add(m); return m;
  });

  let hop = -10;
  const tick: Tick = (t) => {
    for (const b of blocks) {
      const p = MathUtils.clamp((t - 0.15 - b.d) / 0.75, 0, 1);
      const w = t - hop - b.m.position.x * 0.25 - b.d * 0.2;
      const jump = w > 0 && w < 0.6 ? Math.sin((w / 0.6) * Math.PI) * 0.22 : 0;
      b.m.position.y = b.y + (1 - spring(p)) * 2.6 + jump;
      b.m.scale.setScalar(Math.max(0.001, Math.min(1, p * 3)));
    }
    planes.forEach((pl, i) => {
      const u = ((t * 0.09 + i * 0.33) % 1), c = routes[i];
      pl.position.copy(c.getPoint(u));
      pl.quaternion.setFromUnitVectors(X, c.getTangent(u));
      pl.rotateX(Math.sin(t * 2 + i) * 0.15);
      pl.visible = t > 1.2;
    });
    floaters.forEach((f, i) => { f.position.y += Math.sin(t * 1.3 + i) * 0.0015; f.rotation.x += 0.004; f.rotation.y += 0.006; });
    toys[4].position.x = 1.6 + Math.sin(t * 0.25) * 0.4; toys[5].position.x = -1.3 + Math.sin(t * 0.2 + 2) * 0.35;
  };
  return {
    root, tick, onTap: (t) => { hop = t; },
    cam: { from: new Vector3(0, 0.9, 4.6), lookFrom: new Vector3(0, 0.6, 0.4), to: new Vector3(1.5, 2.5, 7.4), look: new Vector3(0, 0.75, 0), intro: 3.4 },
  };
}

function hero(objects: Object3D[]): Built {
  const root = new Group(), spin = new Group();
  spin.add(...objects); root.add(spin);
  const tick: Tick = (t) => {
    const p = MathUtils.clamp((t - 0.1) / 0.9, 0, 1);
    spin.scale.setScalar(Math.max(0.001, spring(p)));
    spin.position.y = 0.05 + Math.sin(t * 1.1) * 0.06;
  };
  root.scale.setScalar(1.12);
  return { root, tick, spin, cam: { from: new Vector3(0, 1.3, 3.5), to: new Vector3(0, 1.45, 3.95), look: new Vector3(0, 0.55, 0), intro: 1.4 } };
}

function build(kind: ClayKind): Built {
  switch (kind) {
    case "home": return buildHome();
    case "study": return hero([at(book(P.forest), 0, 0.07, 0, 0, 0.1), at(book(P.terra, 0.7), 0.04, 0.2, 0.02, 0, -0.15), at(book(P.sand, 0.66), -0.02, 0.33, 0, 0, 0.25), at(gradCap(), 0, 0.5, 0, 0, 0.3), at(ball(0.1, P.gold), 0.7, 0.1, 0.4), at(rbox(0.2, 0.2, 0.2, 0.05, P.sky), -0.75, 0.1, 0.3, 0, 0.4)]);
    case "work": return hero([at(briefcase(), 0, 0.27, 0, 0, -0.25), at(badge(), 0.75, 0.32, 0.25, 0, -0.4, 0.15), at(rbox(0.2, 0.2, 0.2, 0.05, P.terra), -0.75, 0.1, 0.35, 0, 0.5)]);
    case "visas": return hero([at(passport(), -0.12, 0.36, 0, 0, 0.35, 0.08), at(passport(P.terra), 0.32, 0.36, -0.3, 0, -0.2, -0.1), at(stamp(), 0.65, 0, 0.35), at(ball(0.09, P.sky), -0.7, 0.09, 0.4)]);
    case "travel": return hero([at(plane(P.white, P.terra), 0, 0.75, 0, 0.15, -0.6, 0.12), at(suitcase(P.sage), -0.55, 0.2, 0.3, 0, 0.4), at(suitcase(P.terra), 0.45, 0.2, 0.45, 0, -0.3), at(cloud(), 0.75, 1.15, -0.3), at(cloud(), -0.8, 1.0, -0.4)]);
    case "tours": return hero([at(hill(0.9, P.sage), 0, 0, -0.5), at(jeep(), 0.05, 0, 0.35, 0, -0.5), at(tree(1), -0.85, 0, 0.1), at(tree(0.75), 0.85, 0, -0.1), at(ball(0.16, P.gold), 0.7, 1.25, -0.6)]);
    case "safety": return hero([at(shield(), 0, 0.62, 0, 0, -0.25), at(ball(0.08, P.terra), 0.65, 0.08, 0.35), at(rbox(0.18, 0.18, 0.18, 0.05, P.sand), -0.6, 0.09, 0.4, 0, 0.6)]);
    case "contact": return hero([at(bubble(P.white), -0.15, 0.75, 0, 0, 0.2), at(bubble(P.sage, 0.6), 0.35, 0.3, 0.25, 0, -0.25, 0), ...[0, 1, 2].map((i) => at(ball(0.05, P.ink), -0.35 + i * 0.18, 0.75, 0.1))]);
    case "plan": return hero([at(pin(P.terra), -0.4, 0.33, 0), at(pin(P.forest), 0.55, 0.33, -0.25), at(plane(P.white, P.gold), 0.05, 0.95, 0.1, 0.1, -0.4, 0.1), at(rbox(1.6, 0.04, 1, 0.02, P.sand), 0.05, 0.02, 0)]);
    case "privacy": return hero([at(lock(), 0, 0.3, 0, 0, -0.3), at(ball(0.09, P.sage), 0.6, 0.09, 0.35)]);
    case "saved": return hero([at(heart(), 0, 0.55, 0, 0, -0.25), at(heart(P.peach), 0.6, 0.25, 0.3, 0, 0.3), at(rbox(0.16, 0.16, 0.16, 0.04, P.sand), -0.6, 0.08, 0.3, 0, 0.5)]);
  }
}

export function mountClay(host: HTMLElement, kind: ClayKind, onReady?: () => void) {
  const poster = !!(window as unknown as { __clayPoster?: boolean }).__clayPoster;
  const still = poster || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: poster });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap;
  const cvs = renderer.domElement;
  cvs.className = "clay-canvas";
  host.appendChild(cvs);

  const scene = new Scene();
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const sun = new DirectionalLight(0xfff4e6, 1.5);
  sun.position.set(-3, 7, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 8; sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 25 });
  scene.add(sun, new HemisphereLight(0xfff8ee, 0xd9c9b2, 0.5));
  const ground = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ opacity: 0.14 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const b = build(kind);
  scene.add(b.root);
  const cam = new PerspectiveCamera(kind === "home" ? 34 : 30, 1, 0.1, 100);

  // Wide stages put the scene to the right so the headline has room on the left.
  let shift = 0, zoom = 1;
  const size = () => {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix();
    const wide = kind === "home" && w / h > 1.5; shift = 0; zoom = wide ? 1.12 : 1;
    if (wide) cam.setViewOffset(w, h, -w * 0.27, 0, w, h); else cam.clearViewOffset();
    if (kind === "home" && w / h < 0.95) cam.fov = 44; else cam.fov = kind === "home" ? 34 : 30;
    cam.updateProjectionMatrix();
  };
  size();
  const ro = new ResizeObserver(() => { size(); if (still || !running) draw(); });
  ro.observe(host);

  const dark = () => document.documentElement.dataset.theme === "dark";
  const tone = () => { (ground.material as ShadowMaterial).opacity = dark() ? 0.34 : 0.14; sun.intensity = dark() ? 1.25 : 1.5; };
  tone();
  const mo = new MutationObserver(() => { tone(); if (still || !running) draw(); });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // Pointer: the scene leans toward the pointer; on page objects you can grab and spin them.
  const ptr = new Vector2(), lean = new Vector2();
  let vel = 0, grab: number | null = null, lastX = 0;
  const onMove = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
    if (grab !== null && b.spin) { const dx = e.clientX - lastX; lastX = e.clientX; b.spin.rotation.y += dx * 0.012; vel = dx * 0.012; }
  };
  const ray = new Raycaster();
  const onDown = (e: PointerEvent) => {
    lastX = e.clientX;
    if (b.spin) { grab = e.pointerId; vel = 0; haptic("tick"); }
    if (b.onTap) {
      const r = host.getBoundingClientRect();
      ray.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)), cam);
      if (ray.intersectObject(b.root, true).length) { b.onTap(clock); haptic("tap"); }
    }
  };
  const onUp = () => { grab = null; };
  host.addEventListener("pointermove", onMove, { passive: true });
  host.addEventListener("pointerdown", onDown, { passive: true });
  window.addEventListener("pointerup", onUp, { passive: true });

  // Scroll: the scene turns as the page scrolls past it (like a turntable under your thumb), eased so it never jumps.
  const baseY = b.root.rotation.y;
  let turn = 0;
  const scrollAim = () => {
    const r = host.getBoundingClientRect(), vh = innerHeight || 1;
    return Math.max(-1, Math.min(1, (vh / 2 - (r.top + r.height / 2)) / vh));
  };

  const pos = new Vector3(), look = new Vector3();
  let clock = still ? 99 : 0, last = performance.now(), raf = 0, running = false, readySent = false;
  const draw = () => {
    const c = b.cam, p = Math.min(1, clock / c.intro), e = ease(p);
    pos.lerpVectors(c.from, c.to, e);
    pos.z *= 1 + (zoom - 1) * e; pos.y *= 1 + (zoom - 1) * e * 0.6;
    look.lerpVectors(c.lookFrom ?? c.look, c.look, e);
    lean.lerp(ptr, 0.05);
    const sway = still ? 0 : Math.sin(clock * 0.18) * 0.35;
    cam.position.set(pos.x + shift * e + sway + lean.x * 0.35, pos.y - lean.y * 0.2, pos.z);
    cam.lookAt(look.x + shift * e, look.y, look.z);
    if (b.spin && grab === null && !still) { b.spin.rotation.y += vel + 0.003; vel *= 0.94; }
    if (!still) { turn += (scrollAim() - turn) * 0.08; b.root.rotation.y = baseY + turn * (kind === "home" ? 0.35 : 0.7); }
    b.tick(clock, 1 / 60);
    renderer.render(scene, cam);
    if (!readySent) { readySent = true; cvs.classList.add("on"); onReady?.(); }
  };
  // Keep weaker phones smooth: if frames run slow, draw fewer pixels; if still slow, hold a still frame.
  const times: number[] = []; let tier = 0;
  const loop = (now: number) => {
    const raw = now - last, dt = Math.min(0.05, raw / 1000); last = now; clock += dt;
    draw();
    if (clock > 1.5 && tier < 2) {
      times.push(raw);
      if (times.length >= 90) {
        const med = [...times].sort((a, b) => a - b)[45]; times.length = 0;
        if (med > 26) { tier++; if (tier === 1) { renderer.setPixelRatio(1); size(); } else { b.tick(Math.max(clock, b.cam.intro), 0); draw(); running = false; return; } }
      }
    }
    raf = requestAnimationFrame(loop);
  };
  const play = () => { if (running || still) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); };
  const pause = () => { running = false; cancelAnimationFrame(raf); };
  const io = new IntersectionObserver(([en]) => (en.isIntersecting && !document.hidden ? play() : pause()));
  io.observe(host);
  const vis = () => (document.hidden ? pause() : play());
  document.addEventListener("visibilitychange", vis);
  if (still) { b.tick(99, 0); draw(); }

  return () => {
    pause(); io.disconnect(); ro.disconnect(); mo.disconnect();
    document.removeEventListener("visibilitychange", vis);
    host.removeEventListener("pointermove", onMove); host.removeEventListener("pointerdown", onDown); window.removeEventListener("pointerup", onUp);
    scene.traverse((o) => { if ((o as Mesh).geometry) (o as Mesh).geometry.dispose(); });
    pm.dispose(); renderer.dispose(); cvs.remove();
  };
}
