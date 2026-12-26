// Props (atlas boxes, merged statics), humanoid rig with procedural skins + expressions, baby, items, particles.
import * as THREE from 'three';
import {rect,atlasCanvas,fillNoise,solid,brushed,pxText} from './tex.js?v=7a9d0426';
import {lightAt,entityMaterial} from './world.js?v=7a9d0426';
import {hex,rng,clamp01,lerp,hash} from './core.js?v=7a9d0426';

// ---------- generic box with per-face rects ----------
// face order: px,nx,py,ny,pz,nz ; rects {u0,v0,u1,v1}
export function boxGeo(w,h,d,faces,rot=[0,0,0,0]){ // rot = per-face uv rotation steps
  const hw=w/2,hh=h/2,hd=d/2; const P=[],N=[],U=[];
  const F=[ [[1,0,0],[[hw,-hh,hd],[hw,-hh,-hd],[hw,hh,-hd],[hw,hh,hd]]], [[-1,0,0],[[-hw,-hh,-hd],[-hw,-hh,hd],[-hw,hh,hd],[-hw,hh,-hd]]],
    [[0,1,0],[[-hw,hh,hd],[hw,hh,hd],[hw,hh,-hd],[-hw,hh,-hd]]], [[0,-1,0],[[-hw,-hh,-hd],[hw,-hh,-hd],[hw,-hh,hd],[-hw,-hh,hd]]],
    [[0,0,1],[[-hw,-hh,hd],[hw,-hh,hd],[hw,hh,hd],[-hw,hh,hd]]], [[0,0,-1],[[hw,-hh,-hd],[-hw,-hh,-hd],[-hw,hh,-hd],[hw,hh,-hd]]] ];
  F.forEach(([n,c],fi)=>{const r=Array.isArray(faces)?faces[fi]:faces; if(!r)return; let uv=[[r.u0,r.v0],[r.u1,r.v0],[r.u1,r.v1],[r.u0,r.v1]];
    for(let k=0;k<(rot[fi]||0);k++)uv=[uv[3],uv[0],uv[1],uv[2]];
    for(const i of [0,1,2,0,2,3]){P.push(...c[i]);N.push(...n);U.push(...uv[i]);}});
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); return g; }

// ---------- static prop collector (merged, per-vertex light) ----------
export const SOLIDS=[]; // {x0,z0,x1,z1,y0,y1,name}
export function addSolid(x0,z0,x1,z1,y0,y1,name){SOLIDS.push({x0:Math.min(x0,x1),z0:Math.min(z0,z1),x1:Math.max(x0,x1),z1:Math.max(z0,z1),y0,y1,name});}
export class Statics{ constructor(){this.P=[];this.N=[];this.U=[];this.L=[];this.pending=[];}
  // box centred at (x, y0+h/2, z), rotated ry; faces rect or array; emis: bool or array per face
  box(x,y0,z,w,h,d,faces,o={}){ const g=boxGeo(w,h,d,faces,o.rot); const m=new THREE.Matrix4().compose(new THREE.Vector3(x,y0+h/2,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx||0,o.ry||0,o.rz||0)),new THREE.Vector3(1,1,1));
    g.applyMatrix4(m); this.pending.push([g,o.emis]); if(o.solid) addSolid(x-w/2,z-d/2,x+w/2,z+d/2,y0,y0+h,o.solid); return g; }
  finalize(material){ for(const [g,emis] of this.pending){ const p=g.attributes.position.array,n=g.attributes.normal.array,u=g.attributes.uv.array; const nv=p.length/3;
      for(let i=0;i<nv;i++){ this.P.push(p[i*3],p[i*3+1],p[i*3+2]); this.N.push(n[i*3],n[i*3+1],n[i*3+2]); this.U.push(u[i*2],u[i*2+1]);
        const fi=Math.floor(i/6); const e=Array.isArray(emis)?!!emis[fi]:!!emis;
        const [s,b]=lightAt(p[i*3]+n[i*3]*0.45,p[i*3+1]+n[i*3+1]*0.45-0.3,p[i*3+2]+n[i*3+2]*0.45); this.L.push(s,b,e?1:0,0);} }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(this.P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(this.N,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.U,2)); g.setAttribute('aL',new THREE.Float32BufferAttribute(this.L,4)); g.computeBoundingSphere();
    const mesh=new THREE.Mesh(g,material); mesh.frustumCulled=false; return mesh; } }

// ---------- dynamic prop (entity material on atlas) ----------
export const DYN=[]; // objects whose light uniform gets refreshed
let atlasTex=null; export function setAtlasTex(t){atlasTex=t;} export function atlasDirty(){if(atlasTex)atlasTex.needsUpdate=true;}
export function dynBox(w,h,d,faces,o={}){ const m=entityMaterial(atlasTex,{emit:o.emit||0}); const mesh=new THREE.Mesh(boxGeo(w,h,d,faces,o.rot),m); mesh.userData.dyn=true; return mesh; }
export function refreshLight(obj){ const p=new THREE.Vector3(); obj.getWorldPosition(p); const [s,b]=lightAt(p.x,p.y+0.2,p.z);
  obj.traverse(o=>{ if(o.material&&o.material.uniforms&&o.material.uniforms.uS){o.material.uniforms.uS.value=s;o.material.uniforms.uB.value=b;} }); }

// ---------- skins ----------
// standard 64x64 layout. paintSkin(spec) returns canvas.
function F(g,c,x,y,w=1,h=1){g.fillStyle=c;g.fillRect(x,y,w,h);}
function shadeC(c,f){const a=hex(c);return `rgb(${Math.min(255,a[0]*f)|0},${Math.min(255,a[1]*f)|0},${Math.min(255,a[2]*f)|0})`}
function noiseFill(g,c,x,y,w,h,amt,seed){const r=rng(seed);for(let j=0;j<h;j++)for(let i=0;i<w;i++)F(g,shadeC(c,1+(r()-0.5)*amt),x+i,y+j);}
// box regions for a w,h,d box at (u,v)
function regions(u,v,w,h,d){return{top:[u+d,v,w,d],bot:[u+d+w,v,w,d],right:[u,v+d,d,h],front:[u+d,v+d,w,h],left:[u+d+w,v+d,d,h],back:[u+2*d+w,v+d,w,h]};}
export {regions};
const R_HEAD=regions(0,0,8,8,8),R_HAT=regions(32,0,8,8,8),R_BODY=regions(16,16,8,12,4),R_ARMR=regions(40,16,4,12,4),R_LEGR=regions(0,16,4,12,4),R_ARML=regions(32,48,4,12,4),R_LEGL=regions(16,48,4,12,4);
function fillReg(g,R,c,amt,seed){for(const k in R){const [x,y,w,h]=R[k];noiseFill(g,c,x,y,w,h,amt,seed+x*3+y);}}
export function paintSkin(S){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const sk=S.skin, hr=S.hair;
  fillReg(g,R_HEAD,sk,0.06,1);
  // hair on head
  const [tx,ty]=R_HEAD.top;noiseFill(g,hr,tx,ty,8,8,0.18,2);
  const [bx,by]=R_HEAD.back; noiseFill(g,hr,bx,by,8,S.hairBack||5,0.18,3);
  for(const side of ['left','right']){const [sx,sy]=R_HEAD[side];noiseFill(g,hr,sx,sy,8,S.hairSide||2,0.18,4);
    if(S.hairSide>=3){} F(g,hr,side==='right'?sx+6:sx,sy,2,S.hairSide>4?S.hairSide:3);}
  const [fx,fy]=R_HEAD.front; noiseFill(g,hr,fx,fy,8,S.fringe||1,0.15,5); if(S.fringeSide){F(g,hr,fx,fy+1,S.fringeSide,1);}
  if(S.longHair){F(g,hr,fx,fy+1,1,6);F(g,hr,fx+7,fy+1,1,6);}
  // body
  fillReg(g,R_BODY,S.shirt,0.06,6);
  const [bfx,bfy]=R_BODY.front;
  if(S.zip){ F(g,'#9a9a9a',bfx+4,bfy,1,12); F(g,shadeC(S.shirt,1.5),bfx+2,bfy,1,2); F(g,shadeC(S.shirt,1.5),bfx+5,bfy,1,2); // collar
    F(g,'#e8e3d6',bfx+1,bfy+3,2,1);F(g,'#c9853a',bfx+1,bfy+4,2,1); // logo
    F(g,shadeC(S.shirt,0.7),bfx,bfy+11,8,1);}
  if(S.tee){ F(g,'#e8e8e8',bfx+1,bfy+3,4,1); F(g,'#bdbdbd',bfx+1,bfy+5,6,1); F(g,'#bdbdbd',bfx+1,bfy+6,5,1); F(g,shadeC(S.shirt,1.4),bfx+3,bfy,2,1); }
  if(S.apron){ noiseFill(g,S.apron,bfx+1,bfy+5,6,7,0.08,9); }
  if(S.belt){ F(g,'#2a2018',bfx,bfy+11,8,1); F(g,'#2a2018',R_BODY.back[0],R_BODY.back[1]+11,8,1); F(g,'#2a2018',R_BODY.left[0],R_BODY.left[1]+11,4,1);F(g,'#2a2018',R_BODY.right[0],R_BODY.right[1]+11,4,1);}
  // arms
  for(const R of [R_ARMR,R_ARML]){ fillReg(g,R,sk,0.06,7); const sl=S.sleeve===undefined?4:S.sleeve;
    for(const k of ['front','back','left','right']){const [x,y,w]=R[k];noiseFill(g,S.shirt,x,y,w,sl,0.06,8);} const [x0,y0]=R.top;noiseFill(g,S.shirt,x0,y0,4,4,0.06,9);
    if(S.cuff&&sl>=11)for(const k of ['front','back','left','right']){const [x,y,w]=R[k];F(g,shadeC(S.shirt,0.75),x,y+sl-1,w,1);} }
  // legs
  for(const R of [R_LEGR,R_LEGL]){ fillReg(g,R,S.pants,0.08,10); for(const k of ['front','back','left','right']){const [x,y,w]=R[k];noiseFill(g,S.shoes,x,y+10,w,2,0.1,11);} const [x1,y1]=R.bot;noiseFill(g,shadeC(S.shoes,0.7),x1,y1,4,4,0.1,12);}
  // overlay (hat layer) transparent except extras
  if(S.cap){ for(const k of ['front','left','right','back']){const [x,y,w]=R_HAT[k];noiseFill(g,S.cap,x,y,w,3,0.1,13);} const [x,y]=R_HAT.top;noiseFill(g,S.cap,x,y,8,8,0.1,14);}
  if(!S.cap&&!S.bob){ // raised hair layer so heads are not flat cubes
    const [x4,y4]=R_HAT.top; noiseFill(g,hr,x4,y4,8,8,0.2,18); const [x3,y3]=R_HAT.back; noiseFill(g,hr,x3,y3,8,S.hairBack||5,0.18,17);
    for(const k of ['left','right']){ const [x,y]=R_HAT[k]; noiseFill(g,hr,x,y,8,2,0.18,15); const bx=k==='right'?x:x+4; noiseFill(g,hr,bx,y+2,4,Math.max(0,(S.hairBack||5)-3),0.18,16); }
    const [x5,y5]=R_HAT.front; noiseFill(g,hr,x5,y5,8,S.fringe||1,0.16,19); if(S.fringeSide)F(g,hr,x5,y5+1,S.fringeSide,1); if(S.longHair){F(g,hr,x5,y5+1,1,5);F(g,hr,x5+7,y5+1,1,5);} }
  if(S.bob){ const [x,y]=R_HAT.left;noiseFill(g,hr,x,y,8,7,0.15,15); const [x2,y2]=R_HAT.right;noiseFill(g,hr,x2,y2,8,7,0.15,16); const [x3,y3]=R_HAT.back;noiseFill(g,hr,x3,y3,8,7,0.15,17);
    const [x4,y4]=R_HAT.top;noiseFill(g,hr,x4,y4,8,8,0.15,18); const [x5,y5]=R_HAT.front;noiseFill(g,hr,x5,y5,8,2,0.15,19);F(g,hr,x5,y5+2,1,5);F(g,hr,x5+7,y5+2,1,5);}
  if(S.shades){ const [x,y]=R_HAT.front; F(g,'#0c0c0e',x,y+3,8,2); F(g,'#3a4a5a',x+1,y+3,2,1); F(g,'#3a4a5a',x+5,y+3,2,1); const [lx,ly]=R_HAT.left;F(g,'#0c0c0e',lx,ly+3,7,1); const [rx,ry]=R_HAT.right;F(g,'#0c0c0e',rx+1,ry+3,7,1);}
  if(S.glasses){ const [x,y]=R_HAT.front; const fr='#9a9aa6'; F(g,fr,x+1,y+3,2,1);F(g,fr,x+5,y+3,2,1);F(g,fr,x+3,y+4,2,1);
    const [lx,ly]=R_HAT.left;F(g,fr,lx,ly+3,6,1); const [rx,ry]=R_HAT.right;F(g,fr,rx+2,ry+3,6,1);}
  return c; }
// face expressions on the head front (8x8 at 8,8). expr: n,t,b,s,h,a,o (o = O-mouth shout)
export function paintFace(base,S,expr){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.drawImage(base,0,0);
  const x=8,y=8; const sk=S.skin, eye=S.eye||'#3b5e8c', brow=S.brow||shadeC(S.hair,0.8), dark=shadeC(sk,0.55), lip=S.lip||shadeC(sk,0.72);
  const ey=y+4;
  // eyes: one white pixel + one pupil pixel on a single row; brows stay clear of the pupils
  if(expr==='b'){ F(g,shadeC(sk,0.8),x+1,ey,2,1);F(g,shadeC(sk,0.8),x+5,ey,2,1); }
  else { F(g,'#f6f6f6',x+1,ey);F(g,eye,x+2,ey);F(g,eye,x+5,ey);F(g,'#f6f6f6',x+6,ey); }
  const fr0=S.cap?0:(S.fringe||1); const by=Math.max(y+fr0,ey-2);
  if(expr==='a'){F(g,brow,x+1,by);F(g,brow,x+6,by);F(g,brow,x+3,ey-1);F(g,brow,x+4,ey-1);}
  else if(expr==='s'||expr==='o'){F(g,brow,x+1,Math.max(y+fr0,ey-3),2,1);F(g,brow,x+5,Math.max(y+fr0,ey-3),2,1);}
  else if(!S.glasses){F(g,brow,x+1,by,2,1);F(g,brow,x+5,by,2,1);}
  F(g,shadeC(sk,0.88),x+3,ey+1,2,1); // nose shade
  const my=S.mustache?y+7:y+6;
  if(S.mustache){F(g,S.mustache,x+2,y+6,4,1);F(g,S.mustache,x+1,y+6);F(g,S.mustache,x+6,y+6);}
  if(expr==='t'){F(g,'#4a1f1f',x+3,my,2,1);if(!S.mustache)F(g,'#4a1f1f',x+3,my+1,2,1);}
  else if(expr==='o'||expr==='s'){F(g,'#3a1515',x+3,my,2,S.mustache?1:2);if(!S.mustache)F(g,'#3a1515',x+2,my,4,1);}
  else if(expr==='h'){F(g,lip,x+2,my);F(g,lip,x+5,my);F(g,'#4a1f1f',x+3,my,2,1);}
  else if(expr==='a'){F(g,'#4a1f1f',x+2,my,4,1);}
  else F(g,lip,x+3,my,2,1);
  if(S.blush){F(g,'#e7a3a0',x+1,ey+1);F(g,'#e7a3a0',x+6,ey+1);}
  return c; }

export function skinTex(c){const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.colorSpace=THREE.NoColorSpace;return t;}
// geometry for a skin box w,h,d px at (u,v), mirrored uv for left limbs not needed (separate regions)
function skinBoxGeo(w,h,d,u,v,s,inflate=0){ const R=regions(u,v,w,h,d); const uv=(r)=>({u0:r[0]/64,v0:1-(r[1]+r[3])/64,u1:(r[0]+r[2])/64,v1:1-r[1]/64});
  // faces order px(left of char = +x),nx(right of char),py,ny,pz(front),nz(back)
  const g=boxGeo((w+inflate)*s,(h+inflate)*s,(d+inflate)*s,[uv(R.left),uv(R.right),uv(R.top),uv(R.bot),uv(R.front),uv(R.back)],[0,0,0,0,0,0]);
  // bottom face should be flipped vertically
  return g; }

export const PX=0.9375/16;
// humanoid rig. spec: skin spec + scale
export function makeHuman(S){
  const s=PX*(S.scale||1); const root=new THREE.Group(); root.userData={spec:S,isActor:true};
  const base=paintSkin(S); const tex=skinTex(base); const mat=entityMaterial(tex);
  const faces={}; for(const e of ['n','t','b','s','h','a','o']) faces[e]=skinTex(paintFace(base,S,e));
  const headMat=entityMaterial(faces.n); const hatMat=entityMaterial(tex);
  const mk=(w,h,d,u,v,m,inf=0)=>new THREE.Mesh(skinBoxGeo(w,h,d,u,v,s,inf),m);
  const body=new THREE.Group(); body.position.y=12*s; root.add(body);           // hips pivot
  const torso=mk(8,12,4,16,16,mat); torso.position.y=6*s; body.add(torso);
  const head=new THREE.Group(); head.position.y=12*s; body.add(head);
  const headM=mk(8,8,8,0,0,headMat); headM.position.y=4*s; head.add(headM);
  const hat=mk(8,8,8,32,0,hatMat,1); hat.position.y=4*s; head.add(hat); hatMat.uniforms.uTex.value=tex;
  if(S.ponytail){const p=new THREE.Mesh(boxGeo(2*s,5*s,2*s,{u0:0,v0:0,u1:0,v1:0}),entityMaterial(skinTex(solidCanvas(S.hair))));p.position.set(0,4.5*s,-4.9*s);p.rotation.x=0.3;head.add(p);root.userData.extra=p;}
  if(S.longHair){const p=new THREE.Mesh(boxGeo(8.2*s,6*s,1.2*s,{u0:0,v0:0,u1:1,v1:1}),entityMaterial(skinTex(solidCanvas(S.hair,8,6))));p.position.set(0,9*s,-2.75*s);body.add(p);root.userData.extra=p;}
  if(S.capBrim){const br=new THREE.Mesh(boxGeo(8.4*s,0.8*s,3*s,{u0:0,v0:0,u1:1,v1:1}),entityMaterial(skinTex(solidCanvas(S.cap))));br.position.set(0,6.9*s,5.2*s);head.add(br);}
  const mkLimb=(u,v,px,py)=>{const piv=new THREE.Group();piv.position.set(px*s,py*s,0);const m=mk(4,12,4,u,v,mat);m.position.y=-6*s+(py===10?2*s:0);piv.add(m);return piv;};
  // arms: pivot at shoulder (y 22 from feet => 10 above hips), box centre 4 below pivot
  const armR=new THREE.Group(); armR.position.set(-6*s,10*s,0); body.add(armR); const aR=mk(4,12,4,40,16,mat); aR.position.y=-4*s; armR.add(aR);
  const armL=new THREE.Group(); armL.position.set(6*s,10*s,0); body.add(armL); const aL=mk(4,12,4,32,48,mat); aL.position.y=-4*s; armL.add(aL);
  const legR=new THREE.Group(); legR.position.set(-2*s,12*s,0); root.add(legR); const lR=mk(4,12,4,0,16,mat); lR.position.y=-6*s; legR.add(lR);
  const legL=new THREE.Group(); legL.position.set(2*s,12*s,0); root.add(legL); const lL=mk(4,12,4,16,48,mat); lL.position.y=-6*s; legL.add(lL);
  const handR=new THREE.Group(); handR.position.set(0,-10*s,0); armR.add(handR); const handL=new THREE.Group(); handL.position.set(0,-10*s,0); armL.add(handL);
  Object.assign(root.userData,{s,body,torso,head,headM,headMat,faces,armR,armL,legR,legL,handR,handL,height:32*s});
  [torso,headM,hat,aR,aL,lR,lL].forEach(m=>m.rotation.order='ZYX');
  return root; }
export function solidCanvas(col,w=4,h=4){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');noiseFill(g,col,0,0,w,h,0.18,w*h);return c;}

// pose: st = {ls, la, swing(0..1 or -1), headYaw, headPitch, sneak, ov:{armRx..}, bob}
export function poseHuman(rig,st){ const U=rig.userData; const s=U.s;
  const ls=st.ls||0, la=st.la||0;
  let legR=Math.cos(ls*0.6662)*1.4*la, legL=Math.cos(ls*0.6662+Math.PI)*1.4*la;
  let armR=Math.cos(ls*0.6662+Math.PI)*la, armL=Math.cos(ls*0.6662)*la, armRz=0,armLz=0,armRy=0,armLy=0, bodyY=0,bodyX=0,bodyZ=0;
  const age=st.age||0; armRz+=Math.cos(age*0.09*20)*0.05+0.05; armLz-=Math.cos(age*0.09*20)*0.05+0.05; armR+=Math.sin(age*0.067*20)*0.05; armL-=Math.sin(age*0.067*20)*0.05;
  if(st.hold){armR=armR*0.5-Math.PI/10;}
  if(st.holdL){armL=armL*0.5-Math.PI/10;}
  if(st.swing>0&&st.swing<1){const f=st.swing; bodyY=Math.sin(Math.sqrt(f)*Math.PI*2)*0.2; armR-=Math.sin((1-Math.pow(1-f,4))*Math.PI)*1.2+Math.sin(f*Math.PI)*-((st.headPitch||0)-0.7)*0.75; armRz+=Math.sin(f*Math.PI)*0.4;}
  const O=st.ov||{};
  const g=(k,v)=>O[k]!==undefined?O[k]:v;
  U.legR.rotation.set(g('legRx',legR),0,g('legRz',0)); U.legL.rotation.set(g('legLx',legL),0,g('legLz',0));
  U.armR.rotation.set(g('armRx',armR),g('armRy',armRy),g('armRz',armRz)); U.armL.rotation.set(g('armLx',armL),g('armLy',armLy),g('armLz',armLz));
  U.armR.rotation.order='ZYX';U.armL.rotation.order='ZYX';
  U.body.rotation.set(g('bodyX',bodyX)+(st.sneak?0.5:0),g('bodyY',bodyY),g('bodyZ',bodyZ));
  U.body.position.y=12*s+(st.bob||0)-(st.sneak?1.5*s:0); U.legR.position.z=st.sneak?4*s:0; U.legL.position.z=st.sneak?4*s:0;
  U.head.rotation.set(g('headX',st.headPitch||0),g('headY',st.headYaw||0),g('headZ',0)); U.head.rotation.order='YXZ';
}
export function setFace(rig,e){const U=rig.userData; U.headMat.uniforms.uTex.value=U.faces[e]||U.faces.n;}

// ---------- baby ----------
export function makeBaby(){ const S={skin:'#f1c9a5',hair:'#c9a26a',eye:'#3b2a1a',shirt:'#9fd0e8',pants:'#ffffff',shoes:'#f1c9a5',fringe:1,hairBack:2,hairSide:1,sleeve:3,blush:true,scale:0.5};
  const rig=makeHuman(S); const U=rig.userData; U.head.scale.setScalar(1.55); U.baby=true; return rig; }

// ---------- item sprites as extruded 16x16 meshes (1px thick) ----------
export function spriteMesh(paint,size=0.5,emit=0){ const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');paint(g);
  const data=g.getImageData(0,0,16,16).data; const grp=new THREE.Group(); const p=size/16; const P=[],N=[],U=[],C=[];
  const mat=entityMaterial(skinTex(c),{emit});
  const geo=new THREE.BufferGeometry();
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){ if(data[(y*16+x)*4+3]<128)continue; const u0=x/16,u1=(x+1)/16,v0=1-(y+1)/16,v1=1-y/16; const g2=boxGeo(p,p,p*1.2,{u0,v0,u1,v1});
    g2.translate((x-7.5)*p,(7.5-y)*p,0); const pa=g2.attributes.position.array,na=g2.attributes.normal.array,ua=g2.attributes.uv.array; for(let i=0;i<pa.length;i++){P.push(pa[i]);N.push(na[i]);} for(let i=0;i<ua.length;i++)U.push(ua[i]); }
  geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
  const m=new THREE.Mesh(geo,mat); grp.add(m); return grp; }
export const SPR={
  bread:g=>{const C=['#5e3a14','#8a5520','#b9772f','#d79a4b','#e8b86b'];for(let y=4;y<12;y++)for(let x=2;x<14;x++){const dx=(x-7.5)/6,dy=(y-8)/4;if(dx*dx+dy*dy>1)continue;const k=Math.min(4,Math.floor((1-dy)*2+ (x%4===1&&y<7?-1:0)));g.fillStyle=C[Math.max(0,Math.min(4,k+1))];g.fillRect(x,y,1,1);} g.fillStyle='#f0d29a';for(const x of [4,7,10])g.fillRect(x,5,2,1);},
};

// ---------- particles (square pixels, deterministic) ----------
export function makeParticles(n=600){ const geo=new THREE.BufferGeometry(); const P=new Float32Array(n*3),C=new Float32Array(n*3),S=new Float32Array(n);
  geo.setAttribute('position',new THREE.BufferAttribute(P,3)); geo.setAttribute('color',new THREE.BufferAttribute(C,3)); geo.setAttribute('size',new THREE.BufferAttribute(S,1));
  const mat=new THREE.ShaderMaterial({uniforms:{uH:{value:720}},transparent:false,
    vertexShader:`attribute float size; attribute vec3 color; varying vec3 vC; uniform float uH; void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=min(uH*0.022,size*uH*0.9/max(0.5,-mv.z));}`,
    fragmentShader:`varying vec3 vC; void main(){gl_FragColor=vec4(vC,1.0);}`});
  const pts=new THREE.Points(geo,mat); pts.frustumCulled=false; pts.userData.n=n; return pts; }
