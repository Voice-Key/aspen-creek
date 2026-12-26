// Procedural walk/run cycle carried over from the episode engine.
import { PX } from './models.js';
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const frac = x => x - Math.floor(x);
const eio = u => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const THIGH = 6 * PX, SHIN = 6 * PX, LEG = THIGH + SHIN, HIPW = 2 * PX;
export const GAITS = {
  main: { stride: 0.52, bounce: 0.012, arm: 0.36, elbow: 0.34, elbowSwing: 0.5, sway: 0.028, lean: -0.05, twist: 0.13, roll: 0.07, nod: 0.045, shoulderOut: 0.1, lift: 0.1 },
  a: { stride: 0.5, bounce: 0.02, arm: 0.5, elbow: 0.5, elbowSwing: 0.45, sway: 0.02, lean: 0.06, twist: 0.1, roll: 0.03, nod: 0.03, shoulderOut: 0.05, lift: 0.13 },
  b: { stride: 0.42, bounce: 0.008, arm: 0.22, elbow: 0.24, elbowSwing: 0.25, sway: 0.015, lean: 0.0, twist: 0.07, roll: 0.015, nod: 0.012, shoulderOut: 0.04, lift: 0.08 },
  c: { stride: 0.48, bounce: 0.024, arm: 0.55, elbow: 0.38, elbowSwing: 0.4, sway: 0.035, lean: 0.02, twist: 0.12, roll: 0.05, nod: 0.05, shoulderOut: 0.07, lift: 0.14 },
  npc: { stride: 0.42, bounce: 0.012, arm: 0.32, elbow: 0.3, elbowSwing: 0.35, sway: 0.02, lean: 0.02, twist: 0.09, roll: 0.02, nod: 0.02, shoulderOut: 0.05, lift: 0.1 },
};
export function strideFor(gp, v) { const run = sstep(3.0, 4.2, v); const runStride = clamp(0.35 + 0.17 * v, 0.7, 1.25); return Math.max(0.2, lerp(gp.stride * (0.62 + 0.38 * clamp(v / 1.6)), runStride, run)); }
function legIK(dz, dy) {
  let d = Math.hypot(dz, dy); d = clamp(d, 0.12, LEG - 0.0005);
  const cosK = (THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN);
  const knee = Math.PI - Math.acos(clamp(cosK, -1, 1));
  const theta = Math.atan2(dz, -dy);
  const alpha = Math.acos(clamp((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1));
  return [-(theta + alpha), knee];
}
export function gaitPose(gp, info) {
  const { dist, speed, t, seed } = info;
  const run = sstep(3.0, 4.2, speed);
  const k = sstep(0.12, 0.9, speed);
  const stride = strideFor(gp, speed);
  const beta = lerp(0.6, clamp(0.5 / (2 * stride), 0.2, 0.38), run), lift = lerp(gp.lift, 0.24, run), bounce = lerp(gp.bounce, 0.055, run);
  const phi = info.phi !== undefined ? info.phi : dist / (2 * stride);
  const P = { torso: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], armR: [0, 0, 0], armL: [0, 0, 0], legR: [0, 0, 0], legL: [0, 0, 0], hipsPos: [0, 0, 0], hipsRot: [0, 0, 0] };
  const ib = Math.sin(t * 0.55 + seed * 2.1), ib2 = Math.sin(t * 0.9 + seed);
  const weight = ib > 0 ? 1 : -1; const iw = 1 - k;
  P.hipsPos[0] = (0.018 * ib) * iw; P.hipsRot[2] = -0.035 * ib * iw;
  P.chest[0] = 0.025 * Math.sin(t * 1.7 + seed) * iw; P.chest[2] = 0.02 * ib * iw;
  P.head[0] = 0.03 * ib2 * iw; P.head[1] = 0.06 * Math.sin(t * 0.37 + seed * 3) * iw;
  const sinP = Math.sin(TAU * phi), cosP = Math.cos(TAU * phi);
  const drop = (0.004 + bounce * (0.5 + 0.5 * Math.cos(2 * TAU * phi))) * k;
  P.hipsPos[1] = -drop * run;
  P.hipsPos[0] += gp.sway * sinP * k * (1 - run * 0.6);
  P.hipsRot[1] = gp.twist * sinP * k; P.hipsRot[2] += 0.045 * cosP * k;
  P.torso[0] = (gp.lean + 0.28 * run) * k + 0.02 * iw;
  P.chest[1] = -gp.twist * 1.35 * sinP * k; P.chest[2] += gp.roll * sinP * k;
  P.head[0] += -gp.nod * Math.cos(2 * TAU * phi) * k - P.torso[0] * 0.5;
  P.head[1] += gp.twist * 0.6 * sinP * k;
  P.torso[2] = clamp(-(info.turn || 0) * 0.06, -0.12, 0.12) * k;
  const cr = info.crouch || 0; P.hipsPos[1] -= cr; P.torso[0] += cr * 0.9; P.head[0] -= cr * 0.6;
  const legT = [];
  for (const [side, off, sgn] of [['R', 0, -1], ['L', 0.5, 1]]) {
    const p = frac(phi + off); let fz, fy;
    if (p < beta) { fz = stride * beta * (1 - 2 * p / beta); fy = 0.035 * sstep(beta - 0.14, beta, p) * (1 - run); }
    else { const q = (p - beta) / (1 - beta); fz = -stride * beta + 2 * stride * beta * eio(q); fy = lift * Math.sin(Math.PI * q); }
    fz *= k; fy *= k;
    const gy = info.footGround ? info.footGround(sgn * 1, off, fz, beta, stride * beta * k, k) : 0;
    let dz = fz - P.hipsPos[2], dy = fy + gy;
    if (iw > 0.01) { const free = (side === 'R') === (weight > 0); dy += free ? 0.005 * iw : 0; dz += (free ? 0.035 : -0.005) * iw; }
    legT.push([side, sgn, dz, dy, p]);
  }
  const R = LEG * (1 - 0.004 - 0.007 * k);
  let hipY = LEG + P.hipsPos[1];
  if (k > 0.001) {
    const L = stride * beta * k, hipLand = Math.sqrt(Math.max(0.05, R * R - L * L));
    const ds = Math.max(0, (1 - 2 * (1 - beta)) / 2), top = R - 0.012;
    const prof = (ph) => { const walkB = hipLand + (top - hipLand) * (0.5 - 0.5 * Math.cos(4 * Math.PI * (ph - ds / 2))); const runB = LEG - 0.024 - bounce * (0.5 + 0.5 * Math.cos(4 * Math.PI * ph)); return lerp(LEG - 0.004, lerp(walkB, runB, run), k); };
    let cn = 0;
    for (let i = 0; i < 32; i++) { const ph = i / 32, h = prof(ph); for (const off of [0, 0.5]) { const pp = frac(ph + off); if (pp >= beta) continue; const dz = stride * beta * (1 - 2 * pp / beta) * k; const fy = 0.035 * sstep(beta - 0.14, beta, pp) * (1 - run); cn = Math.max(cn, h - fy - Math.sqrt(Math.max(0, R * R - dz * dz))); } }
    const want = prof(phi) - cn - cr; P.hipsPos[1] = want - LEG; hipY = want;
  }
  let need = 0;
  for (const [, , dz, dy] of legT) { const v = Math.sqrt(Math.max(0, R * R - dz * dz)); need = Math.max(need, (hipY - dy) - v); }
  if (need > 0) { P.hipsPos[1] -= need; hipY -= need; }
  for (const [side, sgn, dz, dy0] of legT) {
    const [lx, kn] = legIK(dz, Math.min(dy0 - hipY, -0.12));
    P['leg' + side] = [lx, (sgn * 0.035) * (1 - k) - P.hipsRot[1] * 0.3, -P.hipsRot[2] * 0.6]; P['knee' + side] = kn;
  }
  const A = lerp(gp.arm, 0.95, run); const aR = A * cosP * k, aL = -A * cosP * k; const eb = lerp(gp.elbow, 1.35, run);
  P.armR = [aR + 0.04 * iw, 0, -(gp.shoulderOut * k + 0.07 * iw + 0.03 * Math.cos(t * 1.7 + seed))];
  P.armL = [aL + 0.04 * iw, 0, (gp.shoulderOut * k + 0.07 * iw + 0.03 * Math.cos(t * 1.7 + seed))];
  P.elbowR = eb * k + 0.16 * iw + gp.elbowSwing * Math.max(0, -aR) * (1 - run * 0.5);
  P.elbowL = eb * k + 0.16 * iw + gp.elbowSwing * Math.max(0, -aL) * (1 - run * 0.5);
  if (info.airborne) { const w = clamp(info.airborne / 0.25);
    P.legR = P.legR.map((v, i) => i === 0 ? lerp(v, -0.55, w) : v); P.legL = P.legL.map((v, i) => i === 0 ? lerp(v, -0.2, w) : v);
    P.kneeR = lerp(P.kneeR, 1.1, w); P.kneeL = lerp(P.kneeL, 0.7, w); }
  if (info.swim) { const s = Math.sin(t * 3.2 + seed);
    P.legR = [-0.35 + 0.35 * s, 0, 0]; P.legL = [-0.35 - 0.35 * s, 0, 0]; P.kneeR = 0.8 - 0.4 * s; P.kneeL = 0.8 + 0.4 * s; P.hipsPos[1] = 0.04 * Math.sin(t * 2.1 + seed); }
  P.flap = [clamp(speed * 0.08, 0, 0.5) + 0.05 * Math.sin(t * 5.3) + 0.04 * k * Math.sin(TAU * phi), clamp(speed * 0.08, 0, 0.5) + 0.05 * Math.sin(t * 5.3 + 1.3) - 0.04 * k * Math.sin(TAU * phi)];
  P.phi = phi; P.walkK = k; return P;
}
export function seatedPose(t, seed, knee = 1.3, hip = -1.5) {
  return { torso: [-0.04, 0, 0], chest: [0.02 * Math.sin(t * 1.7 + seed), 0, 0], head: [0.02 * Math.sin(t * 0.8 + seed), 0.05 * Math.sin(t * 0.33 + seed), 0], armR: [-0.42, 0.05, -0.1], armL: [-0.42, -0.05, 0.1], elbowR: 0.8, elbowL: 0.8, legR: [hip, 0.1, 0], legL: [hip, -0.1, 0], kneeR: knee, kneeL: knee, hipsPos: [0, 0, 0], hipsRot: [0, 0, 0], flap: [0, 0] };
}
