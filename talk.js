// All talking goes through one tiny bubble above the speaker's head. Only one line is ever on screen, it always clears itself, and it keeps off people's faces.
import * as THREE from 'three';
import {C,FY} from './ctx.js?v=7a9d0426';
import {clamp,lerp} from './core.js?v=7a9d0426';
const $=id=>document.getElementById(id); const v=new THREE.Vector3(),q=new THREE.Vector3(),pj=new THREE.Matrix4();
let L=null,next=null,vt=0,ducked=false,scene=null; const met=new Set();   // L is the line on screen: kind 'story' or 'chat'
const box={w:0,h:0,x:0,y:0,side:0,shot:0,t:0,on:false}; let el,nm,tx,view='';

// long lines come out in short pieces, so the bubble never grows past two or three small rows
const MAX=46;
export function pieces(s){ if(s.length<=MAX||s.length<=60&&!/[.!?,;:\u2026\u2014]\s/.test(s)) return [s]; const mid=s.length/2; let best=-1,bs=1e9; for(let i=8;i<s.length-6;i++){ if(s[i]!==' ') continue; const p=s[i-1]; const c=Math.abs(i-mid)+(/[.!?\u2026]/.test(p)?-26:/[,;:\u2014]/.test(p)?-12:0); if(c<bs){ bs=c; best=i; } } if(best<0) return [s]; return [...pieces(s.slice(0,best)),...pieces(s.slice(best+1))]; }

function show(o,kind){ el=el||$('sub'); nm=nm||$('subN'); tx=tx||$('subT'); const S=C.S; if(S.scene!==scene){ scene=S.scene; met.clear(); }
  if(L&&L.a&&L.a!==o.a) L.a.talk=0; const talk=Math.max(0.2,o.t-o.tail),ps=pieces(o.text),n=ps.reduce((a,p)=>a+p.length+6,0); let at=0; o.ps=ps.map(p=>{ const r=[p,at]; at+=talk*(p.length+6)/n; return r; }); o.pi=-1; o.el=0; o.dur=o.t; o.kind=kind; L=o; next=null; box.side=0; box.shot=null; box.t=0;
  const who=o.a?.name||o.who; o.label=o.quietName?'':(!o.a||o.forceName||!met.has(who)); met.add(who); el.className='bub'+(o.shout?' shout':'')+(o.style?' '+o.style:'')+(kind==='chat'?' chat':''); nm.textContent=o.name||''; piece(0); }
function piece(i){ L.pi=i; tx.textContent=L.ps[i][0]; nm.hidden=!(L.label&&i===0)&&!L.lost; size(); }
const rng=document.createRange(); function size(){ el.style.width=''; if(el.offsetHeight>34){ rng.selectNodeContents(tx); const w=rng.getBoundingClientRect().width; let nw=0; if(!nm.hidden){ rng.selectNodeContents(nm); nw=rng.getBoundingClientRect().width; } const cs=getComputedStyle(el); el.style.width=Math.ceil(Math.max(w,nw)+parseFloat(cs.paddingLeft)*2+1)+'px'; } box.w=el.offsetWidth; box.h=el.offsetHeight; view=innerWidth+'x'+innerHeight; }
function clear(){ if(!L) return; if(L.a) L.a.talk=0; L=null; box.on=false; el.classList.remove('on'); if(next){ const n=next; next=null; if(n.exp>C.S.t) show(n.o,'chat'); } }

// story lines
export const sub=o=>{ if(!o){ if(L?.kind==='story') clear(); return; } next=null; show(o,'story'); }; C.sub=sub; export const story=()=>L?.kind==='story'?L:null;
// remarks out in the world. A story line always wins; a second remark waits a moment for the first
C.say=(a,text,d,o={})=>{ if(typeof a==='string') a=C.X[a]; const S=C.S; d=d||Math.max(1.5,0.7+text.length*0.05); const n={who:a.name,a,text,name:o.name||C.name(a.name),forceName:!!o.name,t:d+0.3,tail:0.3,shout:!!o.shout,style:o.style||'',far:o.far||(o.shout?26:10),y:o.y||0}; if(!a.rig){ n.pt=[a.x,(a.y??FY)+1.95*(a.scale||1)+0.2,a.z]; n.a=null; n.spk=a; } if(L?.kind==='story'&&L.t>0.1) return; if(L&&L.el<0.9&&L.t>0.2&&L.a!==n.a){ next={o:n,exp:S.t+2.4}; return; } show(n,'chat'); };
C.hush=()=>{ next=null; if(L?.kind==='chat') clear(); };

// ---------- where the bubble goes ----------
const heads=[]; function headOf(a,o){ const h=a.rig.userData.head; h.updateWorldMatrix(true,false); const e=h.matrixWorld.elements,k=Math.hypot(e[4],e[5],e[6]); o.p=o.p||new THREE.Vector3(); o.p.set(e[12]+e[4]*0.234,e[13]+e[5]*0.234,e[14]+e[6]*0.234); o.r=0.32*k; return o; }
function toScreen(p,r,o){ const cam=C.camera; v.copy(p).applyMatrix4(cam.matrixWorldInverse); const z=-v.z; o.z=z; v.applyMatrix4(cam.projectionMatrix); const s=z>0?1:-1; o.x=(v.x*s*0.5+0.5)*innerWidth; o.y=(-v.y*s*0.5+0.5)*innerHeight; o.R=z>0.05?r*innerHeight/2/(Math.tan(cam.fov*Math.PI/360)*z):0; return o; }
const cover=(x,y,w,h,c)=>{ const dx=Math.max(0,Math.min(x+w,c.x+c.R)-Math.max(x,c.x-c.R)),dy=Math.max(0,Math.min(y+h,c.y+c.R)-Math.max(y,c.y-c.R)); return dx*dy; }, hit=(x,y,w,h,r)=>Math.max(0,Math.min(x+w,r[2])-Math.max(x,r[0]))*Math.max(0,Math.min(y+h,r[3])-Math.max(y,r[1]));
const rects=[]; function hudRects(){ rects.length=0; for(const id of ['mbtn','tick','job','pick','act','res','pad']){ const e=$(id); if(!e||e.hidden) continue; if(id==='tick'&&(!e.classList.contains('on')||C.S.bars)) continue; if(id==='mbtn'&&e.hidden) continue; const r=e.getBoundingClientRect(); if(r.width) rects.push([r.left-4,r.top-4,r.right+4,r.bottom+4]); } }
const me={},sc={}; let hudT=0;
export function talkTick(dt){ const S=C.S; if(!L){ if(ducked){ ducked=false; C.A.duck(false); } return; } L.t-=dt; L.el+=dt; const talking=L.t>L.tail;
  if(talking!==ducked){ ducked=talking; C.A.duck(talking); } const who=L.a||L.spk; if(L.a&&!L.mute){ L.a.talk=talking?0.2:0; L.a.shout=!!L.shout; } if(L.t<=0){ clear(); return; }
  if(L.pi+1<L.ps.length&&L.el>=L.ps[L.pi+1][1]) piece(L.pi+1); if(view!==innerWidth+'x'+innerHeight) size();
  // the anchor: a head, a point in the room, or nothing at all
  let have=false,vis=true; if(L.a){ headOf(L.a,me); toScreen(me.p,me.r,me); have=true; } else if(L.at||L.pt){ const p=L.at?L.at():L.pt; q.set(p[0],p[1]+(L.y||0),p[2]); toScreen(q,0.06,me); have=true; }
  const W=innerWidth,H=innerHeight,land=W>H,pd=!$('pad').hidden; let x0=8,x1=W-8,y0=8,y1=H-10; if(S.bars&&!pd){ y0=H*0.075+6; y1=H*0.925-6; } if(pd){ const r=$('pad').getBoundingClientRect(); if(land) x1=r.left-12; else y1=r.top-12; }
  const off=!have||me.z<0.1||me.x<-20||me.x>W+20||me.y<-20||me.y>H+20||(L.a&&!L.a.shown&&!L.a.free); const chat=L.kind==='chat';
  const edge=chat&&off&&have&&(L.forceName||L.shout)&&Math.abs(me.z)<L.far; if(chat){ vis=(!off||edge)&&me.z<L.far&&!S.shot; if(vis&&L.v!==0) L.v=0; } if(chat?vis&&talking:talking&&!L.quiet){ vt-=dt; if(vt<=0){ vt=0.085; C.A.fx.voice(C.PITCH[chat?who?.name||L.who:L.who]||220,L.shout,chat?clamp(1.3-me.z/16,0.15,1):L.vol||0.8,L.style==='baby'); } }
  if(L.style==='sign') vis=false; if(!!off!==!!L.lost){ L.lost=off; nm.hidden=!(off||(L.label&&L.pi===0)); size(); }
  const w=box.w,h=box.h; let tx0,ty0,side=box.side; const key=S.shot||S.mode; const cut=box.shot!==key; box.t-=dt; hudT-=dt; if(cut||hudT<=0){ hudT=0.5; hudRects(); }
  if(off){ side=9; if(edge){ tx0=me.x<W/2?x0:x1-w; ty0=clamp(H*0.34,y0,y1-h); } else { tx0=(x0+x1)/2-w/2; ty0=y1-h-8; } }
  else { const g=9,R=me.R; const at=k=>{ let x,y; if(k===1){ x=me.x-w/2; y=me.y-R*1.12-g-h; } else if(k===2){ x=me.x+R*1.18+g; y=me.y-R*0.5-h/2; } else if(k===3){ x=me.x-R*1.18-g-w; y=me.y-R*0.5-h/2; } else { x=me.x-w/2; y=me.y+R*1.55+g; } const cx=clamp(x,x0,Math.max(x0,x1-w)),cy=clamp(y,y0,Math.max(y0,y1-h)); return [cx,cy,Math.abs(cx-x)+Math.abs(cy-y)]; };
    if(cut||box.t<=0||!side||side===9){ box.t=0.3; heads.length=0; for(const n in C.X){ const a=C.X[n]; if(!a.shown&&!a.free||!a.rig.visible) continue; const o={}; headOf(a,o); toScreen(o.p,o.r,o); if(o.z>0.1&&o.R>7&&o.x>-o.R&&o.x<W+o.R) heads.push([o,a===L.a?3:2]); }
      let bs=1e12,bk=1; for(const k of [1,2,3,4]){ const [x,y,m]=at(k); let c=(k===1?0:k===4?260:150)+m*3; for(const [o,wt] of heads) c+=cover(x,y,w,h,o)*wt; for(const r of rects) c+=hit(x,y,w,h,r)*3; if(k===side&&!cut) c-=500; if(c<bs){ bs=c; bk=k; } } side=bk; }
    const p=at(side); tx0=p[0]; ty0=p[1]; if(L.a&&cover(tx0,ty0,w,h,me)>0.12*4*R*R) box.t=0; }
  const jump=cut||!box.on||side!==box.side; box.side=side; box.shot=key; const u=jump?1:1-Math.exp(-dt*(S.shot?14:22)); box.x=lerp(box.x,tx0,u); box.y=lerp(box.y,ty0,u); box.on=vis; el.classList.toggle('on',vis); el.dataset.s=side; el.style.transform=`translate(${Math.round(box.x)}px,${Math.round(box.y)}px)`; el.style.setProperty('--tx',clamp(me.x-box.x,12,Math.max(12,w-12)).toFixed(0)+'px'); }
if(window.__TEST) window.__TEST.talk=()=>{ if(!L||!box.on) return null; const W=innerWidth,H=innerHeight; hudRects(); let own=0,oth=0,who=''; for(const n in C.X){ const a=C.X[n]; if(!a.shown&&!a.free||!a.rig.visible) continue; const o={}; headOf(a,o); toScreen(o.p,o.r,o); if(o.z<0.1||o.R<9||o.x<-o.R||o.x>W+o.R) continue; const c=cover(box.x,box.y,box.w,box.h,o)/(4*o.R*o.R); if(a===L.a) own=c; else if(c>oth){ oth=c; who=n; } } let hud=0; for(const r of rects) hud=Math.max(hud,hit(box.x,box.y,box.w,box.h,r)/(box.w*box.h)); return {text:L.ps[L.pi][0],kind:L.kind,area:box.w*box.h/(W*H),own,oth,who,hud,side:box.side,w:box.w,h:box.h,out:box.x<0||box.y<0||box.x+box.w>W||box.y+box.h>H}; };
