// The alligator: an original blocky model with a chained tail, hinged jaw and splayed legs, all animated in code.
import * as THREE from 'three';
import {rect} from './tex.js?v=7a9d0426';
import {boxGeo} from './models.js?v=7a9d0426';
import {entityMaterial,lightAt} from './world.js?v=7a9d0426';
import {rng,clamp,lerp} from './core.js?v=7a9d0426';
const S=Math.sin,q=1/16;
const cols=(a,seed,extra)=>(g,w,h)=>{const r=rng(seed);for(let y=0;y<h;y++)for(let x=0;x<w;x++){g.fillStyle=a[r()*a.length|0];g.fillRect(x,y,1,1);}if(extra)extra(g,w,h,r);};
const HIDE=['#4c5f2c','#54682f','#445628','#5c7034','#4a5b2a'],DARK=['#3a4a22','#33421e','#425326'],BELLY=['#d3c78f','#c9bc82','#dccf9a','#c2b57a'];
const P={
  top:cols(HIDE,1,(g,w,h)=>{g.fillStyle='#37471f';for(let y=1;y<h;y+=3)for(let x=1+(y%2);x<w-1;x+=3)g.fillRect(x,y,1,1);}),
  side:cols(HIDE,2,(g,w,h)=>{const r=rng(9);for(let x=0;x<w;x++){g.fillStyle='#6d7f45';if(r()<0.5)g.fillRect(x,h-3,1,1);g.fillStyle=BELLY[x%4];g.fillRect(x,h-2,1,2);if(r()<0.4){g.fillStyle='#3a4a22';g.fillRect(x,1,1,2);}}}),
  dark:cols(DARK,3), belly:cols(BELLY,4), mouth:cols(['#c9606a','#b9505c','#d4707a'],5), tongue:cols(['#e08a92','#d67d86'],6), tooth:cols(['#fbf7e6','#efe9d0'],7), claw:cols(['#2a2a22','#35352c'],8),
  iris:(g,w,h)=>{g.fillStyle='#e9b826';g.fillRect(0,0,w,h);g.fillStyle='#ffe36a';g.fillRect(0,0,w,1);},
  eye:(g,w,h)=>{g.fillStyle='#f2c62e';g.fillRect(0,0,w,h);g.fillStyle='#ffe36a';g.fillRect(0,0,w,1);g.fillStyle='#14140e';g.fillRect(Math.floor(w/2),0,1,h);},
};
const R=(m,a,b)=>rect(`gator_${m}_${a}x${b}`,a,b,P[m]); const px=v=>Math.max(1,Math.round(v*16));
function faces(w,h,d,m){ const t=m==='hide'?'top':m,s=m==='hide'?'side':m,b=m==='hide'?'belly':m; return [R(s,px(d),px(h)),R(s,px(d),px(h)),R(t,px(w),px(d)),R(b,px(w),px(d)),R(s,px(w),px(h)),R(s,px(w),px(h))]; }
export function merge(list){ const p=[],n=[],u=[]; for(const g of list){p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);u.push(...g.attributes.uv.array);} const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); return g; }
function bx(w,h,d,x,y,z,m,rx=0,ry=0,rz=0,f){ const g=boxGeo(w,h,d,f||faces(w,h,d,m)); if(rz)g.rotateZ(rz); if(rx)g.rotateX(rx); if(ry)g.rotateY(ry); g.translate(x,y,z); return g; }

export function makeGator(atlas,o={}){
  const mat=entityMaterial(atlas); const root=new THREE.Group(); const g=(p,x,y,z)=>{const a=new THREE.Group();a.position.set(x,y,z);a.rotation.order='YXZ';p.add(a);return a;}; const m=(p,l)=>{const a=new THREE.Mesh(merge(l),mat);p.add(a);return a;};
  const body=g(root,0,0.44,0); const B=[bx(0.94,0.46,0.9,0,0,-0.02,'hide'),bx(0.84,0.42,0.42,0,0,0.6,'hide'),bx(0.8,0.4,0.42,0,-0.005,-0.64,'hide'),bx(0.7,0.06,1.5,0,-0.25,0,'belly'),bx(0.62,0.08,1.36,0,0.26,-0.02,'top')];
  for(let i=0;i<9;i++){ const z=0.7-i*0.175; for(const x of [-0.33,-0.12,0.12,0.33]) B.push(bx(0.09,0.09+(i%2)*0.02,0.12,x,(Math.abs(x)>0.3?0.25:0.33),z,'dark')); }
  m(body,B);
  // neck + skull + upper jaw
  const neck=g(body,0,0.03,0.78); m(neck,[bx(0.68,0.38,0.42,0,0,0.16,'hide'),...[-0.2,0,0.2].map(x=>bx(0.1,0.09,0.14,x,0.22,0.1,'dark'))]);
  const head=g(neck,0,0.02,0.36); const H=[bx(0.7,0.24,0.46,0,0.07,0.2,'hide'),bx(0.54,0.17,0.46,0,0.045,0.64,'hide'),bx(0.44,0.14,0.44,0,0.03,1.08,'hide'),bx(0.3,0.08,0.16,0,0.13,1.2,'dark'),bx(0.5,0.02,1.2,0,-0.05,0.68,'mouth')];
  const eyeR=R('eye',4,3),eyeS=R('iris',3,3); for(const s of [-1,1]){ H.push(bx(0.18,0.17,0.2,s*0.21,0.24,0.2,'top')); H.push(bx(0.03,0.11,0.13,s*0.305,0.245,0.21,'top',0,0,0,[eyeS,eyeS,eyeS,eyeS,eyeS,eyeS])); H.push(bx(0.13,0.11,0.03,s*0.21,0.245,0.305,'top',0,0,0,[eyeR,eyeR,eyeR,eyeR,eyeR,eyeR])); H.push(bx(0.2,0.04,0.22,s*0.215,0.335,0.2,'dark'));
    H.push(bx(0.05,0.04,0.05,s*0.08,0.185,1.22,'claw'));
    for(let i=0;i<8;i++){ const z=0.42+i*0.112, w=z>0.86?0.2:0.25; H.push(bx(0.045,i%2?0.09:0.13,0.05,s*w,-0.07-(i%2?0.015:0.035),z,'tooth')); } }
  for(const x of [-0.12,0,0.12]) H.push(bx(0.045,0.1,0.045,x,-0.08,1.27,'tooth')); m(head,H);
  const jaw=g(head,0,-0.05,0.04); const J=[bx(0.62,0.12,0.42,0,-0.07,0.18,'hide'),bx(0.46,0.09,0.86,0,-0.065,0.8,'hide'),bx(0.4,0.02,0.94,0,-0.012,0.72,'mouth'),bx(0.22,0.05,0.62,0,0.01,0.56,'tongue')];
  for(const s of [-1,1]) for(let i=0;i<7;i++) J.push(bx(0.045,i%2?0.08:0.11,0.05,s*0.205,0.025,0.5+i*0.112,'tooth')); m(jaw,J);
  // tail chain
  const tail=[]; let par=body,z0=-0.82; const T=[[0.66,0.38,0.44],[0.54,0.34,0.44],[0.42,0.29,0.42],[0.31,0.24,0.42],[0.21,0.19,0.4],[0.12,0.13,0.36]];
  T.forEach(([w,h,l],i)=>{ const s=g(par,0,i?0:-0.01,z0); const L=[bx(w,h,l+0.06,0,0,-l/2,'hide')]; for(let k=0;k<2;k++){ const z=-l*(0.25+k*0.5); if(i<3) for(const x of [-w*0.3,w*0.3]) L.push(bx(0.07,0.11,0.13,x,h/2+0.04,z,'dark')); else L.push(bx(0.06,0.14,0.14,0,h/2+0.05,z,'dark')); } m(s,L); tail.push(s); par=s; z0=-l; });
  // legs
  const legs=[]; for(const [x,z] of [[-1,0.52],[1,0.52],[-1,-0.56],[1,-0.56]]){ const u=g(body,x*0.4,-0.04,z); m(u,[bx(0.36,0.2,0.24,x*0.14,-0.02,0,'hide')]); const lo=g(u,x*0.3,-0.04,0); const L=[bx(0.17,0.34,0.2,0,-0.17,0,'hide'),bx(0.26,0.08,0.3,x*0.03,-0.35,0.06,'hide')]; for(let i=0;i<4;i++) L.push(bx(0.045,0.05,0.1,x*0.03-0.09+i*0.06,-0.365,0.24,'claw')); m(lo,L); legs.push({u,lo,x,z}); }
  // a clip-on name tag, because he does work here
  const tag=new THREE.Group(); tag.position.set(0.46,0.09,0.36); tag.rotation.y=Math.PI/2; body.add(tag);
  if(o.jacket){ const black=cols(['#17171a','#1c1c20','#141416'],11),R2=(a,b)=>rect(`jkt_${a}x${b}`,a,b,black),zip=rect('jktzip',4,16,(g)=>{g.fillStyle='#17171a';g.fillRect(0,0,4,16);g.fillStyle='#b9b9bd';for(let y=0;y<16;y+=2)g.fillRect(1,y,2,1);}); const j=[bx(1.0,0.54,1.5,0,0.0,0.05,'dark',0,0,0,[R2(24,9),R2(24,9),R2(16,24),R2(16,24),R2(16,9),R2(16,9)]),bx(0.12,0.02,1.46,0,0.282,0.05,'dark',0,0,0,[zip,zip,zip,zip,zip,zip])]; m(body,j); }
  if(o.cap){ const cc=cols([o.cap],12),R3=rect('gcap'+o.cap,8,8,cc); m(head,[bx(0.46,0.16,0.42,0,0.42,0.12,'dark',0,0,0,[R3,R3,R3,R3,R3,R3]),bx(0.40,0.04,0.22,0,0.36,0.42,'dark',0,0,0,[R3,R3,R3,R3,R3,R3])]); }
  root.userData={body,neck,head,jaw,tail,legs,mat,tag}; root.traverse(x=>{ if(x.isMesh) x.layers.enable(1); }); return root; }

// rage 0..1, snap 0..1 (jaw), aim = head yaw; step = walk cycle phase, go = how much he is walking, sad = droop, bend = spine curve
export function poseGator(G,t,o){ const U=G.userData,k=o.rage; const w=t*(2.2+3.0*k); const go=o.go||0,sad=o.sad||0,bend=o.bend||0,ph=o.step||0;
  U.body.position.y=0.44+0.10*k*(0.5+0.5*S(w*1.7))+(o.hop||0); U.body.rotation.set(0.05*S(w*0.9)-0.11*k*S(w*1.7+0.6),0.20*k*S(w),0.17*k*S(w*0.85+1.1));
  U.neck.rotation.set(-0.12-0.16*k*S(w*1.3)-0.18*o.snap,clamp(o.aim*0.5,-0.5,0.5)+0.28*k*S(w*1.05+0.9),0.12*k*S(w*1.4)); U.head.rotation.set(-0.10-0.26*o.snap,clamp(o.aim*0.4,-0.4,0.4)+0.16*k*S(w*1.05+0.4),0);
  U.jaw.rotation.x=0.10+0.16*k*(0.5+0.5*S(w*1.9))+0.62*o.snap;
  U.tail.forEach((s,i)=>{ s.rotation.y=(0.10+0.30*k)*S(w*1.0-i*0.62+0.4)*(0.7+i*0.12); s.rotation.x=(i===0?0.10:-0.02)+0.05*k*S(w*1.6-i*0.5); });
  if(go||sad||bend){ U.body.position.y+=go*0.05*Math.abs(S(ph))-sad*0.17; U.body.rotation.y+=go*0.10*S(ph)+bend*0.25; U.body.rotation.z+=go*0.05*S(ph+0.6); U.neck.rotation.x+=0.30*sad; U.neck.rotation.y-=go*0.10*S(ph)-bend*0.35; U.head.rotation.x+=0.12*sad; U.tail.forEach((s,i)=>{ s.rotation.y=s.rotation.y*(1-0.6*sad)+go*0.20*S(ph-1-i*0.55)-bend*0.20; s.rotation.x*=1-sad; if(sad&&i===0) s.rotation.x=0.02; }); }
  U.legs.forEach((L,i)=>{ if(go>0.05){ const p=ph+(i%3===0?0:Math.PI),lift=Math.max(0,S(p))*0.55*go; L.u.rotation.set(0,0.62*go*Math.cos(p)*(L.x>0?1:-1),L.x*(lift+0.02)); L.lo.rotation.z=-L.x*lift*0.7; return; } const p=w*1.6+(i%3===0?0:Math.PI); const lift=Math.max(0,S(p))*0.35*k; L.u.rotation.set(0,0.35*k*Math.cos(p)*(L.x>0?1:-1),L.x*(lift+0.02)); L.lo.rotation.z=-L.x*lift*0.7; });
}
export function lightGator(G,x,y,z){ const [s,b]=lightAt(x,y,z); const u=G.userData.mat.uniforms; u.uS.value=s;u.uB.value=Math.max(b,0.62); }
