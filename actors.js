// Jointed humanoid rig (elbows, knees, waist, chest) built from the episode skins, plus the Actor that walks, works and talks.
import * as THREE from 'three';
import {paintSkin,paintFace,regions,skinTex,solidCanvas,boxGeo,PX} from './models.js?v=7a9d0426';
import {entityMaterial,lightAt} from './world.js?v=7a9d0426';
import {GAITS,gaitPose,strideFor} from './gait.js?v=7a9d0426';
import {clamp,lerp,angDiff,hash} from './core.js?v=7a9d0426';
export const FY=14; const LE=new THREE.Euler();

const E=0.04; const uvr=(x,y,w,h)=>({u0:(x+E)/64,v0:1-(y+h-E)/64,u1:(x+w-E)/64,v1:1-(y+E)/64}); // inset so neighbouring texels never bleed into the seams
// one horizontal slice (rows r0..r1 of 12) of a skin limb/body box
function slice(w,d,u,v,r0,r1,grow=0){ const R=regions(u,v,w,12,d), k=r1-r0; const s=a=>uvr(a[0],a[1]+r0,a[2],k), cap=(a,row)=>uvr(a[0],a[1]+row,a[2],1);
  const top=r0===0?uvr(...R.top):cap(R.back,r0), bot=r1===12?uvr(...R.bot):cap(R.back,r1-1);
  return boxGeo((w+grow)*PX,(k+grow)*PX,(d+grow)*PX,[s(R.left),s(R.right),top,bot,s(R.front),s(R.back)]); }
function whole(w,h,d,u,v,grow=0){ const R=regions(u,v,w,h,d),q=a=>uvr(...a); return boxGeo((w+grow)*PX,(h+grow)*PX,(d+grow)*PX,[q(R.left),q(R.right),q(R.top),q(R.bot),q(R.front),q(R.back)]); }

export function makeRig(S){
  const root=new THREE.Group(); root.scale.setScalar(S.scale||1);
  const base=paintSkin(S), tex=skinTex(base), mat=entityMaterial(tex); const faces={};
  for(const e of ['n','t','b','s','h','a','o']) faces[e]=skinTex(paintFace(base,S,e));
  const headMat=entityMaterial(faces.n); const mats=[mat,headMat];
  const G=(p,x,y,z,o='XYZ')=>{const g=new THREE.Group();g.position.set(x*PX,y*PX,z*PX);g.rotation.order=o;p.add(g);return g;};
  const M=(p,geo,y,m=mat)=>{const a=new THREE.Mesh(geo,m);a.position.y=y*PX;p.add(a);return a;};
  const hips=G(root,0,12,0,'YXZ'), torso=G(hips,0,0,0,'YXZ'); M(torso,slice(8,4,16,16,6,12),3);
  M(torso,slice(8,4,16,16,5,7,-0.12),6);
  const chest=G(torso,0,6,0,'YXZ'); M(chest,slice(8,4,16,16,0,6),3);
  const head=G(chest,0,6,0,'YXZ'); M(head,whole(8,8,8,0,0),4,headMat); M(head,whole(8,8,8,32,0,1),4);
  const extra=(w,h,d,col,x,y,z,rx,par)=>{const m2=entityMaterial(skinTex(solidCanvas(col,8,8)));mats.push(m2);const full={u0:0,v0:0,u1:1,v1:1},thin=h<2?{u0:0,v0:0.02,u1:1,v1:0.10}:full; const m=new THREE.Mesh(boxGeo(w*PX,h*PX,d*PX,[thin,thin,full,full,thin,thin]),m2);m.position.set(x*PX,y*PX,z*PX);m.rotation.x=rx;par.add(m);return m;};
  let tail=null; if(S.ponytail){ const g=G(head,0,6.2,-4.6); extra(2.2,1.2,1.6,'#8a2f2f',0,0,-0.3,0,g); extra(2.4,6.5,2,S.hair,0,-3.4,-0.9,0.12,g); tail=g; }
  if(S.longHair){ const g=G(head,0,1.2,-4.1); extra(8.6,6.2,1.3,S.hair,0,-2.6,-0.2,0,g); tail=g; }
  if(S.capBrim) extra(8.4,0.8,3.2,S.cap,0,6.4,5.6,0.06,head);
  const arms={},elbows={},hands={},legs={},knees={},ankles={};
  for(const [k,x,u,v] of [['R',-6,40,16],['L',6,32,48]]){ const a=G(chest,x,4,0,'ZYX'); arms[k]=a; M(a,slice(4,4,u,v,0,6),-1); const e=G(a,0,-4,0); elbows[k]=e; M(e,slice(4,4,u,v,6,12),-3); const f=M(a,slice(4,4,u,v,5,7,-0.16),-4); f.scale.y=1.8; e.userData.fill=f; hands[k]=G(e,0,-5.4,0); }
  for(const [k,x,u,v] of [['R',-2,0,16],['L',2,16,48]]){ const a=G(hips,x,0,0,'XYZ'); legs[k]=a; M(a,slice(4,4,u,v,0,6),-3); const e=G(a,0,-6,0); knees[k]=e; M(e,slice(4,4,u,v,6,10),-2); const an=G(e,0,-4,0); ankles[k]=an; const ft=M(an,slice(4,4,u,v,10,12,0.12),-1); ft.scale.z=1.32; ft.position.z=0.55*PX; const f=M(a,slice(4,4,u,v,5,7,-0.16),-6); f.scale.y=1.8; e.userData.fill=f; }
  root.traverse(o=>{ if(o.isMesh) o.layers.enable(1); }); root.userData={spec:S,hips,torso,chest,head,arms,elbows,hands,legs,knees,ankles,tail,faces,headMat,mats,face:'n'};
  return root; }

export function applyPose(rig,P){ const U=rig.userData;
  U.hips.position.set(P.hipsPos[0],12*PX+P.hipsPos[1],P.hipsPos[2]); U.hips.rotation.set(...P.hipsRot); U.torso.rotation.set(...P.torso); U.chest.rotation.set(...P.chest); U.head.rotation.set(...P.head);
  for(const k of ['R','L']){ U.arms[k].rotation.set(...P['arm'+k]); U.elbows[k].rotation.x=-P['elbow'+k]; U.elbows[k].userData.fill.rotation.x=-P['elbow'+k]/2;
    U.legs[k].rotation.set(...P['leg'+k]); U.knees[k].rotation.x=P['knee'+k]; U.ankles[k].rotation.x=P['ankle'+k]||0; U.knees[k].userData.fill.rotation.x=P['knee'+k]/2; }
  if(U.tail) U.tail.rotation.x=(P.flap?P.flap[0]*0.8:0); }
export function setFace(rig,e){ const U=rig.userData; if(U.face!==e){U.face=e;U.headMat.uniforms.uTex.value=U.faces[e];} }

// ---------- upper-body actions layered over the walk cycle ----------
const S=Math.sin;
export const ACTS={
  none:null,
  type:(t,P)=>{P.armR=[-0.78+0.07*S(t*7),0.12,0.08];P.armL=[-0.78+0.07*S(t*7+2),-0.12,-0.08];P.elbowR=0.72+0.16*S(t*9);P.elbowL=0.72+0.16*S(t*8+1);P.head[0]+=0.22;},
  pack:(t,P)=>{const a=0.5+0.5*S(t*2.6),b=0.5+0.5*S(t*2.6+Math.PI);P.torso[0]+=0.10+0.05*a;P.armR=[-0.62-0.5*a,0.15,0.18*a];P.elbowR=0.9-0.5*a;P.armL=[-0.62-0.5*b,-0.15,-0.18*b];P.elbowL=0.9-0.5*b;P.head[0]+=0.28;P.head[1]+=0.16*S(t*1.3);P.chest[1]+=0.12*S(t*2.6);},
  flip:(t,P)=>{const u=(t*0.42)%1,k=u<0.3?S(u/0.3*Math.PI):0;P.armR=[-0.85-0.55*k,0.05,0.06];P.elbowR=0.55+0.55*k;P.armL=[-0.35,-0.05,0.12];P.elbowL=1.0;P.head[0]+=0.26-0.2*k;P.torso[0]+=0.06;},
  shake:(t,P)=>{P.armR=[-0.95+0.10*S(t*6),0.1,0.05];P.elbowR=0.6;P.armL=[-0.95+0.10*S(t*6),-0.1,-0.05];P.elbowL=0.6;P.head[0]+=0.24;},
  carry:(t,P)=>{P.armR=[-0.72,0.18,0.06];P.armL=[-0.72,-0.18,-0.06];P.elbowR=0.86;P.elbowL=0.86;P.chest[1]*=0.4;},
  tray:(t,P)=>{P.armR=[-0.62,0.0,-0.1];P.elbowR=1.75;},
  wait:(t,P)=>{P.armR=[-0.5,0.55,0.02];P.elbowR=1.6;P.armL=[-0.5,-0.55,-0.02];P.elbowL=1.6;},
  phone:(t,P)=>{P.armR=[-0.66,0.28,0.05];P.elbowR=1.45;P.head[0]+=0.34;},
  clip:(t,P)=>{P.armL=[-0.7,-0.3,0];P.elbowL=1.35;P.armR=[-0.75+0.06*S(t*6),0.35,0];P.elbowR=1.25+0.08*S(t*7);P.head[0]+=0.3;},
  yell:(t,P)=>{const a=0.5+0.5*S(t*5.2);P.torso[0]+=0.16+0.05*S(t*5.2);P.armR=[-1.25-0.35*a,0.1,-0.25];P.elbowR=0.5+0.5*(1-a);P.armL=[-0.5-0.5*(1-a),-0.1,0.45];P.elbowL=1.0;P.head[0]-=0.12;},
  point:(t,P)=>{P.armR=[-1.42+0.05*S(t*4),0.0,-0.12];P.elbowR=0.06;P.armL=[0.25,0,0.55];P.elbowL=1.5;P.chest[1]+=0.18;},
  reach:(t,P)=>{P.armR=[-1.32,0.05,0.02];P.elbowR=0.16;P.armL=[-0.55,-0.1,0.2];P.elbowL=0.9;P.torso[0]+=0.12;},
  talk:(t,P)=>{P.armR=[-0.62+0.16*S(t*3.1),0.22,-0.16];P.elbowR=1.15+0.25*S(t*3.1+1);P.armL=[-0.16,-0.05,0.14];P.elbowL=0.35;P.chest[1]+=0.08*S(t*1.6);},
  talk2:(t,P)=>{P.armL=[-0.66+0.18*S(t*2.8),-0.22,0.16];P.elbowL=1.1+0.25*S(t*2.8+1);P.armR=[-0.12,0.05,-0.14];P.elbowR=0.35;P.chest[1]-=0.08*S(t*1.5);P.hipsRot[2]+=0.03;},
  explain:(t,P)=>{P.armR=[-0.85+0.12*S(t*3.4),0.35,-0.25];P.armL=[-0.85+0.12*S(t*3.4+0.6),-0.35,0.25];P.elbowR=0.95;P.elbowL=0.95;P.torso[0]+=0.07;},
  shrug:(t,P)=>{const k=Math.min(1,Math.max(0,S(t*1.6)*1.6));P.armR=[-0.42,-0.35,-0.42-0.14*k];P.armL=[-0.42,0.35,0.42+0.14*k];P.elbowR=1.5;P.elbowL=1.5;P.head[2]+=0.16;P.chest[0]-=0.05;},
  think:(t,P)=>{P.armR=[-0.36,0.46,0.02];P.elbowR=1.62;P.armL=[-0.36,-0.5,0.0];P.elbowL=1.32;P.head[0]+=0.10;P.head[2]+=0.07*S(t*0.9);},
  hips:(t,P)=>{P.armR=[0.30,0.55,-0.72];P.elbowR=1.45;P.armL=[0.30,-0.55,0.72];P.elbowL=1.45;P.chest[0]-=0.05;P.hipsRot[2]+=0.035*S(t*1.1);},
  cross:(t,P)=>{P.armR=[-0.44,0.55,0.10];P.elbowR=1.30;P.armL=[-0.36,-0.55,-0.10];P.elbowL=1.34;P.chest[0]-=0.05;P.head[0]+=0.04;},
  palm:(t,P)=>{P.armR=[-1.32,0.42,0.0];P.elbowR=1.78;P.armL=[-0.05,0,0.12];P.elbowL=0.3;P.head[0]+=0.42;P.torso[0]+=0.08;},
  cheer:(t,P)=>{const b=Math.abs(S(t*7));P.armR=[-0.35,0,-2.45-0.2*b];P.armL=[-0.35,0,2.45+0.2*b];P.elbowR=0.35;P.elbowL=0.35;P.hipsPos[1]+=0.07*b;},
  offer:(t,P)=>{P.armR=[-1.15,0.10,0.0];P.elbowR=0.42;P.armL=[-1.05,-0.16,0.0];P.elbowL=0.62;P.torso[0]+=0.08;},
  hold1:(t,P)=>{P.armR=[-0.95,0.10,-0.05];P.elbowR=1.0;P.armL=[-0.05,0,0.10];P.elbowL=0.25;},
  show:(t,P)=>{P.armR=[-1.02+0.05*S(t*3),0.16,-0.16];P.elbowR=0.98;P.armL=[-0.1,0,0.14];P.elbowL=0.35;P.head[0]-=0.14;},
  sign:(t,P)=>{P.armR=[-0.62+0.03*S(t*2.2),0.0,-0.20];P.armL=[-0.62+0.03*S(t*2.2),0.0,0.20];P.elbowR=1.15;P.elbowL=1.15;P.head[0]-=0.02;},
  lob:(t,P)=>{P.armR=[-2.3,0.1,-0.15];P.elbowR=0.85;P.armL=[-0.5,-0.1,0.3];P.elbowL=0.8;P.torso[0]-=0.14;P.chest[1]-=0.3;},
  lob2:(t,P)=>{P.armR=[-0.95,0.0,0.12];P.elbowR=0.05;P.armL=[0.1,0,0.3];P.elbowL=0.6;P.torso[0]+=0.26;P.chest[1]+=0.3;},
  basket:(t,P)=>{P.armR=[-0.98,0.22,0.04];P.armL=[-0.98,-0.22,-0.04];P.elbowR=0.62;P.elbowL=0.62;P.chest[1]*=0.4;P.torso[0]-=0.04;},
  dust:(t,P)=>{P.armR=[-0.5,0.3,0.25*S(t*11)];P.elbowR=1.0+0.3*S(t*11);P.armL=[-0.35,-0.2,0.1];P.elbowL=0.6;P.head[0]+=0.30;P.torso[0]+=0.10;},
  torch:(t,P)=>{P.armR=[-1.18,0.06,0.0];P.elbowR=0.52;},
  push:(t,P)=>{P.armR=[-1.42,0.10,0.0];P.armL=[-1.42,-0.10,0.0];P.elbowR=0.22;P.elbowL=0.22;P.torso[0]+=0.34;P.head[0]-=0.26;},
  heave:(t,P)=>{P.armR=[-2.55,0.1,-0.1];P.armL=[-2.55,-0.1,0.1];P.elbowR=0.7;P.elbowL=0.7;P.torso[0]-=0.10;},
  toss:(t,P)=>{P.armR=[-0.85,0.1,-0.05];P.armL=[-0.85,-0.1,0.05];P.elbowR=0.05;P.elbowL=0.05;P.torso[0]+=0.30;},
  pet:(t,P)=>{P.armR=[-1.02+0.10*S(t*4),0.1,0.06*S(t*4)];P.elbowR=0.12;P.torso[0]+=0.42;P.head[0]-=0.10;P.armL=[-0.35,0,0.12];P.elbowL=0.7;P.legR=[-0.75,0,-0.06];P.kneeR=1.05;P.legL=[-0.25,0,0.06];P.kneeL=1.15;P.hipsPos[1]-=0.17;},
  wipe:(t,P)=>{P.armR=[-1.72+0.06*S(t*9),0.05,0.16*S(t*9)];P.elbowR=0.42;P.armL=[0.05,0,0.10];P.elbowL=0.3;P.head[0]-=0.08;},
  mop:(t,P)=>{const s=S(t*2.6);P.armR=[-0.85+0.16*s,0.2,0.1];P.elbowR=0.75;P.armL=[-0.62+0.16*s,-0.3,0.05];P.elbowL=1.05;P.torso[0]+=0.20;P.chest[1]+=0.16*s;P.head[0]+=0.20;},
  sit:(t,P)=>{P.legR=[-1.45,0,-0.08];P.legL=[-1.45,0,0.08];P.kneeR=1.25;P.kneeL=1.25;P.armR=[-0.62,0.1,0.0];P.armL=[-0.62,-0.1,0.0];P.elbowR=0.85;P.elbowL=0.85;},
  drive:(t,P)=>{P.legR=[-1.40,0,-0.08];P.legL=[-1.40,0,0.08];P.kneeR=0.95;P.kneeL=0.95;P.armR=[-1.05,0.12,0.0];P.armL=[-1.05,-0.12,0.0];P.elbowR=0.42;P.elbowL=0.42;},
  window:(t,P)=>{ACTS.drive(t,P);P.armL=[-0.55+0.06*S(t*3),0.1,0.95];P.elbowL=0.95;P.chest[1]+=0.42;},
  fly:(t,P)=>{P.armR=[-2.95+0.12*S(t*9),0,-0.12];P.armL=[-2.95+0.12*S(t*9+1),0,0.12];P.elbowR=0.1;P.elbowL=0.1;P.legR=[0.18+0.28*S(t*10),0,-0.05];P.legL=[0.18-0.28*S(t*10),0,0.05];P.kneeR=0.25;P.kneeL=0.25;P.head[0]-=0.75;},
  flail:(t,P)=>{P.armR=[-1.4+0.9*S(t*13),0,-1.5+0.5*S(t*9)];P.armL=[-1.4+0.9*S(t*12+1),0,1.5+0.5*S(t*10)];P.elbowR=0.4;P.elbowL=0.4;P.legR=[-0.4+0.7*S(t*11),0,-0.25];P.legL=[-0.4-0.7*S(t*11),0,0.25];P.kneeR=0.7;P.kneeL=0.7;},
  down:(t,P)=>{P.armR=[-0.4,0,-1.15];P.armL=[-0.4,0,1.15];P.elbowR=0.3;P.elbowL=0.3;P.legR=[-0.28,0,-0.24];P.legL=[-0.10,0,0.24];P.kneeR=0.42;P.kneeL=0.18;P.head[0]=0.16;},
  ride:(t,P)=>{const b=S(t*9);P.hipsPos=[0,0.03*b,0];P.torso=[0.44+0.05*b,0,0];P.chest=[0.10,0,0];P.head=[-0.40,P.head[1],0];P.legR=[-0.62,0,-1.02];P.legL=[-0.62,0,1.02];P.kneeR=P.kneeL=0.9;P.armR=[-1.02+0.06*b,0.1,0.02];P.armL=[-1.02+0.06*b,-0.1,-0.02];P.elbowR=P.elbowL=0.28;},
  lift:(t,P)=>{P.armR=[-2.95+0.04*S(t*7),0.0,-0.10];P.armL=[-2.95+0.04*S(t*7+1),0.0,0.10];P.elbowR=0.22;P.elbowL=0.22;P.chest[1]*=0.3;P.head[0]-=0.05;},
  guard:(t,P)=>{P.armR=[-0.95+0.04*S(t*5),0.35,-0.05];P.elbowR=1.75;P.armL=[-1.15+0.04*S(t*5+1),-0.35,0.05];P.elbowL=1.55;P.torso[0]+=0.10;P.chest[1]+=0.22;P.head[0]-=0.02;},
  scared:(t,P)=>{P.armR=[-2.6+0.3*S(t*14),0,-0.5];P.armL=[-2.6+0.3*S(t*14+2),0,0.5];P.elbowR=0.7;P.elbowL=0.7;P.head[0]-=0.12;},
  brace:(t,P)=>{P.armR=[-1.0+0.04*S(t*9),0.35,-0.35];P.elbowR=1.0;P.armL=[-1.05+0.04*S(t*8),-0.35,0.35];P.elbowL=0.95;P.torso[0]+=0.14;P.torso[1]+=0.12;P.hipsPos[1]-=0.02;},
};
const UP=['torso','chest','head','armR','armL']; const J1=['elbowR','elbowL'];

export class Actor{
  constructor(name,spec,x,z,yaw,o={}){ this.name=name;this.rig=makeRig(spec);this.x=x;this.y=FY;this.z=z;this.yaw=yaw;this.tilt=[0,0];this.free=false;this.fn=null;this.shown=true;this.seed=hash(name.length*7.3+x)*9;this.gait=GAITS[o.gait||'a'];this.v=0;this.phi=0;this.path=[];this.act=o.act||'none';this.home=[x,z,yaw];
    this.face=o.face||'n';this.talk=0;this.look=null;this.smooth=null;this.scale=spec.scale||1;this.walk=o.walk||1.9;this.r=0.36;this.L=[0,0.8];this.faceYaw=null;this.onArrive=null; }
  go(path,cb){ this.path=path.slice(); this.onArrive=cb||null; this.faceYaw=null; }
  // vx,vz only for the player; NPCs follow their path
  update(dt,t,cmd){
    let want=0,wy=this.yaw;
    if(cmd){ want=cmd.speed; if(want>0.05) wy=cmd.yaw; else if(this.faceYaw!=null) wy=this.faceYaw; }
    else if(this.path.length&&!this.held){ const p=this.path[0],dx=p[0]-this.x,dz=p[1]-this.z,d=Math.hypot(dx,dz);
      if(d<(this.path.length>1?0.22:0.07)){ this.path.shift(); if(!this.path.length&&this.onArrive){const f=this.onArrive;this.onArrive=null;f();} }
      else { wy=Math.atan2(dx,dz); want=this.path.length>1?this.walk:Math.min(this.walk,0.5+d*3); } }
    else if(this.faceYaw!=null) wy=this.faceYaw;
    const da=angDiff(this.yaw,wy); this.turn=da; const rate=cmd?11:7; this.yaw+=clamp(da*Math.min(1,rate*dt),-rate*dt,rate*dt);
    want*=clamp(Math.cos(da)*1.3,0,1); // turn first, then step off: nobody slides sideways or walks backwards
    this.v+=clamp(want-this.v,-14*dt,9*dt); if(this.v<0.01)this.v=0;
    this.phi+=this.v/this.scale*dt/(2*strideFor(this.gait,this.v/this.scale));
    const nx=this.x+Math.sin(this.yaw)*this.v*dt,nz=this.z+Math.cos(this.yaw)*this.v*dt; this.x=nx;this.z=nz; }
  pose(dt,t){ const rig=this.rig,U=rig.userData;
    const P=gaitPose(this.gait,{dist:0,speed:this.v/this.scale,t,seed:this.seed,phi:this.phi,turn:0}); const f=ACTS[this.act]; if(f){ const l0=P.legR,l1=P.legL; f(t+this.seed,P); if(P.legR!==l0&&!P.footR) P.ankleR=clamp(0.10-(P.legR[0]+P.kneeR)*0.35,-0.5,0.7); if(P.legL!==l1&&!P.footL) P.ankleL=clamp(0.10-(P.legL[0]+P.kneeL)*0.35,-0.5,0.7); }
    if(this.talk>0){ const u=t*6+this.seed; P.head[0]+=0.05*S(u); P.head[2]+=0.04*S(u*0.53); }
    if(this.look){ const hy=1.65*this.scale; const dx=this.look[0]-this.x,dz=this.look[2]-this.z; const yw=angDiff(this.yaw,Math.atan2(dx,dz)),pt=-Math.atan2(this.look[1]-(this.y+hy),Math.hypot(dx,dz)); if(Math.abs(yw)<2.1){ P.head[1]=clamp(yw,-1.05,1.05)-P.chest[1]; P.head[0]=clamp(pt,-0.5,0.5)-P.torso[0]; } }
    // ease every upper-body joint so changes of action never snap
    if(!this.smooth){this.smooth={};for(const k of UP)this.smooth[k]=P[k].slice();for(const k of J1)this.smooth[k]=P[k];}
    const a=1-Math.exp(-dt*(this.v>3?22:11)); for(const k of UP)for(let i=0;i<3;i++){this.smooth[k][i]+=(P[k][i]-this.smooth[k][i])*a;P[k][i]=this.smooth[k][i];} for(const k of J1){this.smooth[k]+=(P[k]-this.smooth[k])*a;P[k]=this.smooth[k];}
    if(this.mv) this.mv(P,t); if(this.fn) this.fn(P,t); applyPose(rig,P); if(this.post) this.post(rig.userData,t); if(!this.free){ rig.position.set(this.x,this.y+(this.hop||0),this.z); if(this.lean) rig.quaternion.setFromEuler(LE.set(this.lean,this.yaw,0,'YXZ')); else rig.rotation.set(this.tilt[0],this.yaw,this.tilt[1]); }
    let e=this.face; if(this.sleepy){ e='b'; } else if(this.talk>0){ e=S(t*17+this.seed)>-0.1?(this.shout?'o':'t'):this.face; } else if(((t+this.seed*3)%3.7)<0.12) e='b'; setFace(rig,e);
    this.light(dt); }
  light(dt){ const [s,b]=this.lit||lightAt(this.x,this.y+1,this.z); const k=1-Math.exp(-dt*8); this.L[0]=lerp(this.L[0],s,k); this.L[1]=lerp(this.L[1],b,k); for(const m of this.rig.userData.mats){m.uniforms.uS.value=this.L[0];m.uniforms.uB.value=this.L[1];} }
}
