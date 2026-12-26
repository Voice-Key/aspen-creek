// Procedural walk/run cycle carried over from the episode engine.
import { PX } from './models.js?v=7a9d0426';
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const frac = x => x - Math.floor(x);
const eio = u => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const THIGH = 6 * PX, SHIN = 4 * PX, ANK = 2 * PX, LEG = THIGH + SHIN + ANK, REACH = THIGH + SHIN, BALL = 3.2 * PX, HEEL = 2.15 * PX;
export const GAITS = {
  main: { stride: 0.52, bounce: 0.012, arm: 0.36, elbow: 0.34, elbowSwing: 0.5, sway: 0.028, lean: -0.05, twist: 0.13, roll: 0.07, nod: 0.045, shoulderOut: 0.1, lift: 0.1 },
  a: { stride: 0.5, bounce: 0.02, arm: 0.5, elbow: 0.5, elbowSwing: 0.45, sway: 0.02, lean: 0.06, twist: 0.1, roll: 0.03, nod: 0.03, shoulderOut: 0.05, lift: 0.13 },
  b: { stride: 0.42, bounce: 0.008, arm: 0.22, elbow: 0.24, elbowSwing: 0.25, sway: 0.015, lean: 0.0, twist: 0.07, roll: 0.015, nod: 0.012, shoulderOut: 0.04, lift: 0.08 },
  c: { stride: 0.48, bounce: 0.024, arm: 0.55, elbow: 0.38, elbowSwing: 0.4, sway: 0.035, lean: 0.02, twist: 0.12, roll: 0.05, nod: 0.05, shoulderOut: 0.07, lift: 0.14 },
  npc: { stride: 0.42, bounce: 0.012, arm: 0.32, elbow: 0.3, elbowSwing: 0.35, sway: 0.02, lean: 0.02, twist: 0.09, roll: 0.02, nod: 0.02, shoulderOut: 0.05, lift: 0.1 },
};
// step length grows with speed, so the legs never have to spin
export function strideFor(gp, v) { return Math.max(0.2, (0.30 + 0.23 * v) * (0.86 + 0.27 * gp.stride)); }
export function legIK(dz, dy) {
  let d = Math.hypot(dz, dy); d = clamp(d, 0.10, REACH - 0.0005);
  const cosK = (THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN);
  const knee = Math.PI - Math.acos(clamp(cosK, -1, 1));
  const theta = Math.atan2(dz, -dy);
  const alpha = Math.acos(clamp((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1));
  return [-(theta + alpha), knee];
}
// where the ankle is and how the foot is pitched at phase p of one leg's cycle: [z, y, pitch] with the ground at 0
function footAt(p, beta, s, run, lift, k) {
  const a0 = lerp(0.34, 0.10, run) * k, a1 = lerp(0.72, 0.95, run) * k, back = -0.05 * run;
  const plant = u => { const fz = s * (1 - 2 * u) * k + back; let a = 0; if (u < 0.2) a = -a0 * (1 - u / 0.2); else if (u > 0.58) a = a1 * sstep(0.58, 1.06, u);
    const sn = Math.sin(a), cs = Math.cos(a); if (a >= 0) return [fz + BALL + ANK * sn - BALL * cs, ANK * cs + BALL * sn, a]; return [fz - HEEL + ANK * sn + HEEL * cs, ANK * cs - HEEL * sn, a]; };
  if (p < beta) return plant(p / beta);
  const q = (p - beta) / (1 - beta), A = plant(1), B = plant(0); const vel = -2 * s * k * (1 - beta) / beta * 0.55;
  const q2 = q * q, q3 = q2 * q; const z = (2 * q3 - 3 * q2 + 1) * A[0] + (q3 - 2 * q2 + q) * vel + (-2 * q3 + 3 * q2) * B[0] + (q3 - q2) * vel;
  const e = sstep(0, 1, q), pk = lerp(q, Math.pow(q, 0.72), run), bump = Math.pow(Math.sin(Math.PI * pk), 1.15);
  const y = lerp(A[1], B[1], e) + lift * k * bump; const pit = lerp(A[2], B[2], sstep(0.05, 0.85, q)) + (0.30 * run + 0.05) * k * Math.sin(Math.PI * Math.min(1, q * 1.7)) * (1 - q);
  return [z, y, pit];
}
export function gaitPose(gp, info) {
  const { dist, speed, t, seed } = info;
  const run = sstep(1.95, 3.3, speed), k = sstep(0.06, 0.65, speed);
  const stride = strideFor(gp, speed), beta = Math.min(lerp(0.60, 0.46, run), 0.40 / stride), sHalf = stride * beta;
  const lift = lerp(gp.lift * 0.75, clamp(0.10 + 0.045 * speed, 0.2, 0.34), run), bounce = lerp(0.016, 0.034, run);
  const phi = info.phi !== undefined ? info.phi : dist / (2 * stride);
  const P = { torso: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], armR: [0, 0, 0], armL: [0, 0, 0], legR: [0, 0, 0], legL: [0, 0, 0], ankleR: 0, ankleL: 0, hipsPos: [0, 0, 0], hipsRot: [0, 0, 0] };
  const ib = Math.sin(t * 0.55 + seed * 2.1), ib2 = Math.sin(t * 0.9 + seed);
  const weight = ib > 0 ? 1 : -1; const iw = 1 - k;
  P.hipsPos[0] = (0.018 * ib) * iw; P.hipsRot[2] = -0.035 * ib * iw;
  P.chest[0] = 0.025 * Math.sin(t * 1.7 + seed) * iw; P.chest[2] = 0.02 * ib * iw;
  P.head[0] = 0.03 * ib2 * iw; P.head[1] = 0.06 * Math.sin(t * 0.37 + seed * 3) * iw;
  const sinP = Math.sin(TAU * phi), cosP = Math.cos(TAU * phi);
  P.hipsPos[0] += gp.sway * sinP * k * (1 - run * 0.6);
  P.hipsRot[1] = gp.twist * sinP * k; P.hipsRot[2] += 0.045 * cosP * k;
  P.torso[0] = (gp.lean * (1 - run) + 0.10 * run + 0.030 * run * Math.max(0, speed - 2.4)) * k + 0.02 * iw;
  P.chest[1] = -gp.twist * 1.35 * sinP * k; P.chest[2] += gp.roll * sinP * k;
  P.head[0] += -gp.nod * Math.cos(2 * TAU * phi) * k - P.torso[0] * 0.5;
  P.head[1] += gp.twist * 0.6 * sinP * k;
  P.torso[2] = clamp(-(info.turn || 0) * 0.06, -0.12, 0.12) * k;
  const cr = info.crouch || 0; P.hipsPos[1] -= cr; P.torso[0] += cr * 0.9; P.head[0] -= cr * 0.6;
  // hips ride as high as the planted leg allows, rising over it in a walk and dipping into it in a run
  const R = REACH * 0.997, bob = ph => lerp(1, -1, run) * bounce * Math.cos(4 * Math.PI * (ph - beta / 2)) * k;
  let top = LEG - 0.004 * k - 0.012 * run;
  if (k > 0.001) for (let i = 0; i < 24; i++) { const ph = i / 24; for (const off of [0, 0.5]) { const pp = frac(ph + off); if (pp >= beta) continue; const f = footAt(pp, beta, sHalf, run, lift, k); top = Math.min(top, f[1] + Math.sqrt(Math.max(0, R * R - f[0] * f[0])) - bob(ph)); } }
  const hipY = top + bob(phi) - cr; P.hipsPos[1] = hipY - LEG;
  for (const [side, off, sgn] of [['R', 0, -1], ['L', 0.5, 1]]) {
    let [dz, dy, pit] = footAt(frac(phi + off), beta, sHalf, run, lift, k);
    if (iw > 0.01) { const free = (side === 'R') === (weight > 0); dz += (free ? 0.035 : -0.005) * iw; }
    const [lx, kn] = legIK(dz, Math.min(dy - hipY, -0.10));
    P['leg' + side] = [lx, (sgn * 0.035) * (1 - k) - P.hipsRot[1] * 0.3, -P.hipsRot[2] * 0.6]; P['knee' + side] = kn; P['ankle' + side] = pit - lx - kn;
  }
  const A = lerp(gp.arm, 0.52 + 0.05 * speed, run); const aR = A * cosP * k + 0.10 * run, aL = -A * cosP * k + 0.10 * run; const eb = lerp(gp.elbow, 1.18, run);
  P.armR = [aR + 0.04 * iw, 0, -(gp.shoulderOut * k + 0.07 * iw + 0.03 * Math.cos(t * 1.7 + seed))];
  P.armL = [aL + 0.04 * iw, 0, (gp.shoulderOut * k + 0.07 * iw + 0.03 * Math.cos(t * 1.7 + seed))];
  P.elbowR = eb * k + 0.16 * iw + gp.elbowSwing * Math.max(0, -aR) * (1 - run * 0.5);
  P.elbowL = eb * k + 0.16 * iw + gp.elbowSwing * Math.max(0, -aL) * (1 - run * 0.5);
  if (info.airborne) { const w = clamp(info.airborne / 0.25);
    P.legR = P.legR.map((v, i) => i === 0 ? lerp(v, -0.55, w) : v); P.legL = P.legL.map((v, i) => i === 0 ? lerp(v, -0.2, w) : v);
    P.kneeR = lerp(P.kneeR, 1.1, w); P.kneeL = lerp(P.kneeL, 0.7, w); P.ankleR = P.ankleL = 0.35 * w; }
  if (info.swim) { const s = Math.sin(t * 3.2 + seed);
    P.legR = [-0.35 + 0.35 * s, 0, 0]; P.legL = [-0.35 - 0.35 * s, 0, 0]; P.kneeR = 0.8 - 0.4 * s; P.kneeL = 0.8 + 0.4 * s; P.ankleR = P.ankleL = 0.5; P.hipsPos[1] = 0.04 * Math.sin(t * 2.1 + seed); }
  P.flap = [clamp(speed * 0.08, 0, 0.5) + 0.05 * Math.sin(t * 5.3) + 0.04 * k * Math.sin(TAU * phi), clamp(speed * 0.08, 0, 0.5) + 0.05 * Math.sin(t * 5.3 + 1.3) - 0.04 * k * Math.sin(TAU * phi)];
  P.phi = phi; P.walkK = k; return P;
}
export function seatedPose(t, seed, knee = 1.3, hip = -1.5) {
  return { torso: [-0.04, 0, 0], chest: [0.02 * Math.sin(t * 1.7 + seed), 0, 0], head: [0.02 * Math.sin(t * 0.8 + seed), 0.05 * Math.sin(t * 0.33 + seed), 0], armR: [-0.42, 0.05, -0.1], armL: [-0.42, -0.05, 0.1], elbowR: 0.8, elbowL: 0.8, legR: [hip, 0.1, 0], legL: [hip, -0.1, 0], kneeR: knee, kneeL: knee, hipsPos: [0, 0, 0], hipsRot: [0, 0, 0], flap: [0, 0] };
}
