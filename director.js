// The scene director. Scenes are generators: yield a number to wait, or a function to wait until it is true.
import {C,FY,PI} from './ctx.js?v=7a9d0426';
import {clamp,angDiff,hash,lerp} from './core.js?v=7a9d0426';
import {sub,story} from './talk.js?v=7a9d0426';
class Co{ constructor(g){this.g=g;this.w=0;this.done=false;} tick(dt){ if(this.done) return; if(typeof this.w==='function'){ if(!this.w(dt)) return; } else if(this.w>0){ this.w-=dt; if(this.w>0) return; } const r=this.g.next(dt); if(r.done) this.done=true; else this.w=r.value??0; } stop(){ this.done=true; try{this.g.return();}catch(_){ } } }
let main=null,side=[],tapT=0; const hot=[];
export const D={ run(g){ main?.stop(); side.forEach(s=>s.stop()); side=[]; main=new Co(g); }, also(g){ const c=new Co(g); side.push(c); return c; }, stop(){ main?.stop(); main=null; side.forEach(s=>s.stop()); side=[]; }, tick(dt,dt0){ main?.tick(dt); for(const s of side) s.tick(dt); side=side.filter(s=>!s.done); }, tap(){ tapT=1; }, took(){ const r=tapT; tapT=0; return r; }, get busy(){return main&&!main.done;} };
C.D=D;

// ---------- cinematic mode ----------
export function* cine(ease=0){ const S=C.S; S.ctl=false; S.bars=true; C.P1.path=[]; C.P1.v=0; C.inp.x=C.inp.y=0; C.closeMenu(); C.hush(); if(C.P1.faceYaw==null) C.P1.faceYaw=C.P1.yaw; tapT=0; if(ease) yield ease; }
export function endCine(yaw,d=0.9){ const S=C.S; sub(null); S.bars=false; if(yaw!=null) S.cy=yaw; else { const c=C.camera.position; S.cy=Math.atan2(C.P1.x-c.x,C.P1.z-c.z); } S.cp=0.10; S.px=null; S.dist=9; S.sh=null; C.unshot(); S.ctl=true; S.look=9; C.P1.lookAt=null; for(const n in C.X){ C.X[n].lookAt=null; } }

// ---------- finding a good angle ----------
const head=a=>a.head3?a.head3():[a.x,(a.y??FY)+1.62*(a.scale||1),a.z];
function open(p,h){ if(C.camBlocked(...p,0.14)) return false; const d=Math.hypot(h[0]-p[0],h[1]-p[1],h[2]-p[2]),n=Math.ceil(d/0.16); for(let i=1;i<n-2;i++){ const u=i/n; if(C.camBlocked(lerp(p[0],h[0],u),lerp(p[1],h[1],u),lerp(p[2],h[2],u),0.05)) return false; } return true; }
const crowd=(p,h,skip)=>{ for(const n in C.X){ const a=C.X[n]; if(!a.shown||a===skip||a.free) continue; const dx=h[0]-p[0],dz=h[2]-p[2],L=dx*dx+dz*dz; const u=clamp(((a.x-p[0])*dx+(a.z-p[2])*dz)/L,0,0.86); if(Math.hypot(a.x-p[0]-dx*u,a.z-p[2]-dz*u)<0.40) return true; } return false; };
let flip=1;
export function faceShot(a,b,o={}){ const h=head(a),port=innerHeight>innerWidth; const dy=b?Math.atan2((b.x)-a.x,(b.z)-a.z):a.yaw; const R=(o.d||1)*(port?2.05:1.85); flip=o.side||-flip; let best=null;
  search: for(const k of [1,0.82,0.66,0.52]) for(const ang of [0.50,0.72,0.95,0.30,1.25]) for(const s of [flip,-flip]){ const y=dy+s*ang; const p=[h[0]+Math.sin(y)*R*k,h[1]+(o.h??0.02),h[2]+Math.cos(y)*R*k]; if(open(p,h)&&!crowd(p,h,a)){ best=[p,s]; flip=s; break search; } }
  if(!best) more: for(const k of [0.8,0.6,0.46]) for(const ang of [1.6,2.0,2.4,0.1,2.8]) for(const s of [flip,-flip]) for(const up of [0.02,0.35]){ const y=dy+s*ang; const p=[h[0]+Math.sin(y)*R*k,h[1]+up,h[2]+Math.cos(y)*R*k]; if(open(p,h)&&!crowd(p,h,a)){ best=[p,s]; break more; } }
  if(!best) best=[[h[0]+Math.sin(dy+0.5)*1.1,h[1],h[2]+Math.cos(dy+0.5)*1.1],flip]; const p=best[0],s=best[1]; const vx=h[0]-p[0],vz=h[2]-p[2],L=Math.hypot(vx,vz)||1; const off=(port?0.06:0.24)*s; return {p,l:[h[0]+vz/L*off,h[1]-0.14*(a.scale||1),h[2]-vx/L*off],f:o.f||38,push:o.push??0.03,slide:o.slide??0.03*s,who:a}; }
export function twoShot(a,b,o={}){ const m=[(a.x+b.x)/2,((a.y??FY)+(b.y??FY))/2+(o.y??1.28),(a.z+b.z)/2],port=innerHeight>innerWidth; const ang=Math.atan2(b.x-a.x,b.z-a.z),q=Math.hypot(b.x-a.x,b.z-a.z); const R=(q*(port?1.55:0.85)+1.75)*(o.d||1); for(const k of [1,0.8,0.62]) for(const da of [0.5,0.32,0.72,0.18]) for(const s of [o.side||1,-(o.side||1)]){ const y=ang+PI*da*s; const p=[m[0]+Math.sin(y)*R*k,m[1]+(o.h??0.25),m[2]+Math.cos(y)*R*k]; if(open(p,m)&&!crowd(p,m)) return {p,l:m,f:o.f||42,push:o.push??0.02,slide:o.slide??0.05*s}; } return {p:[m[0]+Math.sin(ang+1.4)*2.2,m[1]+0.5,m[2]+Math.cos(ang+1.4)*2.2],l:m,f:52,push:0.01}; }

// ---------- lines ----------
const $=id=>document.getElementById(id);
// one spoken line: new pose, camera on the speaker, tap to move on
export function* line(who,text,o={}){ const a=typeof who==='string'?C.X[who]:who; const b=o.to===null?null:(typeof o.to==='string'?C.X[o.to]:o.to)||(a===C.P1?lastOther:C.P1); if(a!==C.P1&&a?.rig) lastOther=a; const S=C.S;
  if(o.act&&a) a.act=o.act; if(o.face&&a) a.face=o.face; if(a&&b&&o.turn!==false&&!a.free) a.faceYaw=Math.atan2(b.x-a.x,b.z-a.z); if(b&&a&&b.rig&&!b.free&&o.turnB!==false) b.faceYaw=Math.atan2(a.x-b.x,a.z-b.z);
  if(a?.rig&&b&&!o.noLook){ a.lookAt=()=>head(b); if(b.rig) b.lookAt=()=>head(a); } if(o.look) a.lookAt=o.look;
  if(o.shot!=='keep'&&(S.bars||o.shot)){ const s=o.shot&&typeof o.shot==='object'?o.shot:o.shot==='two'?twoShot(a,b,o.cam):faceShot(a,o.look&&o.turn===false&&!o.noLook?(q=>({x:q[0],z:q[2]}))(o.look()):b,o.cam); C.shot(s).who=a; }
  if(o.fx) o.fx(); const d=o.d||clamp(0.75+text.length*0.052,1.25,5.2); tapT=0; const tail=o.tail??0.35; sub({who:o.voice||(a&&a.name)||who,name:o.name??C.name(a?.name||who),text,a:a?.rig?a:null,t:d+tail,tail,shout:o.shout,style:o.style,quiet:o.quiet,mute:o.mute,vol:o.vol,forceName:!!o.name&&o.style!=='baby',at:o.at||(a&&!a.rig?()=>head(a):null)}); let el=0; yield dt=>{ el+=dt; if(tapT&&el>0.25){ tapT=0; return true; } return !story(); }; if(a?.rig) a.talk=0; if(!o.keep) sub(null); if(o.after) yield o.after; }
let lastOther=null; C.setOther=a=>{lastOther=a;};
// a beat of silence that a tap can also skip
export function* beat(d){ tapT=0; let el=0; yield dt=>{ el+=dt; if(tapT&&el>0.2){ tapT=0; return true; } return el>=d; }; }
export function* walk(n,to,yaw,o={}){ const a=typeof n==='string'?C.X[n]:n; a.busy=true; if(o.speed) a.walk=o.speed; if(o.act) a.act=o.act; else if(a.act!=='carry') a.act='none'; a.lookAt=null; let ok=false; const pts=C.route([a.x,a.z],to); a.go(pts,()=>{ok=true;}); let t=0,lim=(o.max||12); if(o.wait===false){ if(yaw!=null) D.also((function*(){ yield ()=>ok; a.faceYaw=yaw; })()); return; } yield dt=>{ t+=dt; return ok||t>lim; }; if(!ok){ a.path=[]; a.x=to[0]; a.z=to[1]; } if(yaw!=null) a.faceYaw=yaw; }
export const put=(n,x,z,yaw,act='none',o={})=>{ const a=typeof n==='string'?C.X[n]:n; Object.assign(a,{x,z,yaw,faceYaw:yaw,v:0,act,path:[],shown:true,free:false,y:o.y??FY,busy:o.busy??true,follow:null,fn:null,lookAt:null,tilt:[0,0],talk:0,sleepy:false,face:o.face||'n',onArrive:null,lit:null,air:false,b:null,mv:null,atk:null,lift:null,held:false,vy:0,lean:0,hop:0,soft:false}); if(a.smooth&&!o.soft) a.smooth=null; a.rig.scale.setScalar(a.scale); if(a.rig.parent!==C.scene){ C.scene.add(a.rig); } return a; };
export const hide=n=>{ const a=typeof n==='string'?C.X[n]:n; a.shown=false; a.rig.visible=false; a.blob.visible=false; a.path=[]; a.follow=null; a.air=false; a.b=null; a.mv=null; };
export const near=(x,z,r)=>()=>Math.hypot(C.P1.x-x,C.P1.z-z)<r;
export function* until(f){ yield f; }

// ---------- small paper ticket for the order you are carrying ----------
export function ticket(o){ const e=$('tick'); if(!o){ e.classList.remove('on'); return; } $('tkA').textContent=o.car; $('tkB').textContent=o.who; $('tkC').textContent=o.what; e.classList.add('on'); }
export function tip(n,label){ const e=$('tip'); e.textContent=label||('+$'+n); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); if(n){ C.S.tips+=n; C.A.fx.coin(); } C.save?.(); }
// two or three buttons; time keeps moving behind them
export function* choose(opts){ const e=$('pick'); e.innerHTML=''; let r=-1; opts.forEach((t,i)=>{ const b=document.createElement('button'); b.textContent=t; b.onclick=()=>{ r=i; C.A.fx.tap(); }; e.append(b); }); e.hidden=false; if(document.pointerLockElement) document.exitPointerLock?.(); C.pick=i=>{r=i;}; yield ()=>r>=0; e.hidden=true; C.pick=null; return r; }
export function* fade(to,sp=2.6){ const S=C.S; S.fadeR=sp; S.fadeT=to; yield ()=>Math.abs(S.fade-to)<0.01; }
export function title(a,b){ const e=$('card'); if(a==null){ e.classList.remove('on'); return; } $('cardA').textContent=a; $('cardB').textContent=b||''; e.classList.add('on'); }
export function initDirector(){}
