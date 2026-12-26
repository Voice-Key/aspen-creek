// Procedural 16x16 block textures (DataArrayTexture) + a prop atlas canvas.
import * as THREE from 'three';
import {rng,hex,clamp,vnoise} from './core.js?v=7a9d0426';

export const LAYERS=[]; const LNAME={};
function px16(fn,seed){const d=new Uint8Array(16*16*4);const r=rng(seed||7);
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){const c=fn(x,y,r);const i=((15-y)*16+x)*4;d[i]=clamp(c[0],0,255);d[i+1]=clamp(c[1],0,255);d[i+2]=clamp(c[2],0,255);d[i+3]=c[3]===undefined?255:c[3];}return d;}
function L(name,fn,seed){LNAME[name]=LAYERS.length;LAYERS.push(px16(fn,seed||(LAYERS.length*31+5)));}
export const layer=n=>{if(!(n in LNAME))throw new Error('no layer '+n);return LNAME[n]};
const mul=(c,f)=>[c[0]*f,c[1]*f,c[2]*f];
const jit=(c,r,a)=>{const f=1+(r()-0.5)*a;return mul(c,f)};

// ---------- block textures ----------
L('brick',(x,y,r)=>{ // 4 courses, staggered, mixed red/brown/dark like the photos
  const row=Math.floor(y/4),off=(row%2)*4,bx=Math.floor((x+off)/8);
  if(y%4===3||(x+off)%8===7) return jit(hex('#8f8a82'),r,0.08);
  const pal=['#8a3b2a','#9a4a32','#7a3324','#6e3a2c','#a2563b','#5a3a32','#8c4430','#4f3b36'];
  const c=hex(pal[Math.floor(Math.abs(Math.sin((row*7+bx*13)*1.7))*pal.length)%pal.length]);
  return jit(c,r,0.12);
},11);
L('concrete',(x,y,r)=>{const n=vnoise(x/5,y/5,3);return mul(hex('#a6a6a0'),0.97+n*0.05)},12);
L('tile',(x,y,r)=>{ if(x%8===0||y%8===0) return hex('#8e7c66'); const tI=(Math.floor(x/8)+Math.floor(y/8)*3)%3;
  const c=hex(['#c9a982','#c2a07a','#ceb08a'][tI]);return mul(c,0.97+vnoise(x/3,y/3,5)*0.06)},13);
L('frp',(x,y,r)=>mul(hex('#d9d9d2'),0.97+r()*0.04),14);
L('ceil',(x,y,r)=>{ if(x===0||y===0) return hex('#b9b9b4'); if(x===15||y===15) return hex('#f0f0ea'); return mul(hex('#e4e3dc'),0.97+(r()<0.12?-0.05:0)+r()*0.03)},15);
L('lightpanel',(x,y,r)=>{ if(x===0||y===0||x===15||y===15) return hex('#bdbdb7'); if(x===1||y===1||x===14||y===14) return hex('#ececE6'); return hex('#fffcf1')},16);
L('steel',(x,y,r)=>{const s=0.93+0.07*Math.sin(x*1.9+Math.floor(r()*2))*0.5+r()*0.04; const e=(y===0||y===15)?0.85:1;return mul(hex('#c3c7cb'),s*e)},17);
L('darkwood',(x,y,r)=>{ if(y%4===0) return hex('#22170f'); const p=Math.floor(y/4); return mul(hex('#3c2a1d'),0.92+((x*3+p*5)%7)*0.02+r()*0.05)},18);
L('blacktop',(x,y,r)=>mul(hex('#201e1d'),0.9+r()*0.2),19);
L('plank',(x,y,r)=>{ const p=Math.floor(y/4); if(y%4===3) return hex('#6b4f2e'); if((x+p*6)%16===0) return hex('#73552f');
  return mul(hex('#b08752'),0.9+vnoise(x/4,y,p)*0.15+r()*0.04)},20);
L('stone',(x,y,r)=>mul(hex('#7c7c7c'),0.85+vnoise(x/3,y/3,9)*0.25+r()*0.06),21);
L('cobble',(x,y,r)=>{const cx=Math.floor((x+(Math.floor(y/5)%2)*3)/5),cy=Math.floor(y/5);const edge=((x+(Math.floor(y/5)%2)*3)%5===0)||(y%5===0);
  if(edge) return mul(hex('#4d4d4d'),0.9+r()*0.15); return mul(hex('#8a8a8a'),0.8+((cx*7+cy*3)%5)*0.06+r()*0.08)},22);
L('mossy',(x,y,r)=>{const cx=Math.floor((x+(Math.floor(y/5)%2)*3)/5),cy=Math.floor(y/5);const edge=((x+(Math.floor(y/5)%2)*3)%5===0)||(y%5===0);
  const m=vnoise(x/3,y/3,4)>0.58; if(m) return mul(hex('#4f6e33'),0.85+r()*0.25); if(edge) return mul(hex('#404040'),0.9+r()*0.15); return mul(hex('#7a7a78'),0.8+((cx*7+cy*3)%5)*0.06+r()*0.08)},23);
L('stonebrick',(x,y,r)=>{const row=Math.floor(y/8),off=(row%2)*8;if(y%8===7||(x+off)%16===15) return hex('#4a4a4a');
  const c=vnoise(x/2,y/2,row)*0.2;const crack=(row===1&&x>3&&x<9&&Math.abs(y-11-(x-6)*0.4)<0.6);return crack?hex('#505050'):mul(hex('#7a7a7a'),0.85+c+r()*0.05)},24);
L('deep',(x,y,r)=>mul(hex('#56575c'),0.85+vnoise(x/3,y/3,2)*0.25+r()*0.06),25);
L('grass_top',(x,y,r)=>mul(hex('#64a03f'),0.93+vnoise(x/4,y/4,6)*0.1+r()*0.03),26);
L('grass_side',(x,y,r)=>{const drip=3+((x*7)%3===0?1:0)+((x*5)%4===0?1:0); if(y<drip) return mul(hex('#64a03f'),0.93+r()*0.08); return mul(hex('#866043'),0.9+vnoise(x/3,y/3,7)*0.15+r()*0.04)},27);
L('dirt',(x,y,r)=>mul(hex('#866043'),0.88+vnoise(x/3,y/3,7)*0.18+r()*0.04),28);
L('asphalt',(x,y,r)=>mul(hex('#3d3d40'),0.97+vnoise(x/6,y/6,8)*0.05),29);
L('sidewalk',(x,y,r)=>{if(x===0||y===0)return hex('#8f8c85');return mul(hex('#b9b6ae'),0.97+vnoise(x/5,y/5,1)*0.05)},30);
L('log_side',(x,y,r)=>{const b=(x%4===0)?0.75:1;return mul(hex('#5e4426'),b*(0.9+r()*0.15))},31);
L('log_top',(x,y,r)=>{const d=Math.hypot(x-7.5,y-7.5);if(d>7)return hex('#5e4426');return mul(hex('#b4905a'),0.85+0.15*Math.sin(d*2.2))},32);
L('leaves',(x,y,r)=>{const v=r();if(v<0.13)return[0,0,0,0];return mul(hex('#3f7a2a'),0.75+r()*0.4)},33);
L('glass',(x,y,r)=>{if(x===0||y===0||x===15||y===15)return hex('#dfe8ea');if((x===3&&y<6&&y>1)||(x===4&&y<5&&y>2)||(x===11&&y>9&&y<14))return[255,255,255,150];return[180,215,230,48]},34);
L('roof',(x,y,r)=>{const row=Math.floor(y/4),off=(row%2)*4;if(y%4===3)return hex('#2a2f2a');if((x+off)%8===0)return hex('#30362f');return mul(hex('#3f4a3c'),0.88+r()*0.18)},35);
L('veneer',(x,y,r)=>{const row=Math.floor(y/5),off=(row*3)%7,bx=Math.floor((x+off)/7);if(y%5===4||(x+off)%7===6)return hex('#5f5a52');
  const c=hex(['#a39a8a','#8f8676','#b0a794','#9c8f7a'][(row*5+bx*3)%4]);return jit(c,r,0.1)},36);
L('siding',(x,y,r)=>{if(x%4===0)return hex('#2b1d13');return mul(hex('#4a3322'),0.9+r()*0.12)},37);
L('cobweb',(x,y,r)=>{const cx=x-7.5,cy=y-7.5;const a=Math.atan2(cy,cx),d=Math.hypot(cx,cy);const spoke=Math.abs(Math.sin(a*4))<0.13;const ring=Math.abs((d%3.2)-1.6)<0.35;
  return (spoke||ring)&&d<8?[230,230,230,220]:[0,0,0,0]},38);
L('trim',(x,y,r)=>mul(hex('#1f1612'),0.9+r()*0.15),39);
L('frpbase',(x,y,r)=>y>11?mul(hex('#9a9a96'),0.95+r()*0.05):mul(hex('#d9d9d2'),0.97+r()*0.04),40);
L('dungeonfloor',(x,y,r)=>{const e=(x%8===0)||(y%8===0);return e?mul(hex('#3b3b3e'),1):mul(hex('#626268'),0.85+vnoise(x/2,y/2,3)*0.2+r()*0.05)},41);
L('lamp',(x,y,r)=>{const d=Math.hypot(x-7.5,y-7.5);return d<6?hex('#fff6d8'):hex('#c9b98a')},42);
L('paint_line',(x,y,r)=>mul(hex('#e9e6dc'),0.97+r()*0.03),43);
L('bars',(x,y,r)=>{if(x%5===1||y===0||y===15)return hex('#3a3a3a');return[0,0,0,0]},44);
L('cream',(x,y,r)=>mul(hex('#e8dcc0'),0.96+r()*0.04),45);

L('coolwall',(x,y,r)=>{ if(x===0) return hex('#8d979e'); if(x===1) return hex('#e6ecef'); const dent=(x%5===3&&y%5===2)?0.94:1; return mul(hex('#c6ced3'),dent*(0.97+vnoise(x/4,y/3,6)*0.05+r()*0.02))},46);
L('coolwallf',(x,y,r)=>{ const f=(y-6+((x*7)%5)-2)/9; if(r()<f) return mul(hex('#eef7fb'),0.96+r()*0.06); if(x===0) return hex('#8d979e'); return mul(hex('#c6ced3'),0.95+r()*0.04)},47);
L('coolfloor',(x,y,r)=>{ const a=(x+y)%8,b=(x-y+32)%8; const d=((a===0&&((x-y+32)%16)<4)||(b===4&&((x+y)%16)>=6&&((x+y)%16)<10)); return d?mul(hex('#b9c2c7'),1):mul(hex('#8b959b'),0.95+vnoise(x/4,y/4,2)*0.07+r()*0.02)},48);
L('coolceil',(x,y,r)=>{ if(x===0||y===0) return hex('#98a2a8'); return mul(hex('#cfd6da'),0.97+r()*0.03)},49);
L('mud',(x,y,r)=>mul(hex('#4a3f2e'),0.82+vnoise(x/3,y/3,8)*0.3+r()*0.08),50);
L('mosst',(x,y,r)=>mul(hex(r()<0.25?'#6d8a3c':'#4f6e33'),0.82+vnoise(x/3,y/3,9)*0.3+r()*0.1),51);
L('reed',(x,y,r)=>{ const h=[3,0,6,1,0,4,2,0,5,0,2,7,0,3,1,0][x]; if(h===0||y<h) return [0,0,0,0]; const tip=y-h<3&&x%3===0; return tip?hex('#7a5230'):mul(hex('#6f8f3e'),0.8+(15-y)*0.02+r()*0.15)},52);
L('bark',(x,y,r)=>mul(hex(x%5===0?'#3b3228':'#5d5142'),0.85+vnoise(x/2,y/6,10)*0.25+r()*0.06),53);
L('sleaf',(x,y,r)=>{ if(r()<0.30) return [0,0,0,0]; return mul(hex(['#39512c','#46633a','#2f4526'][r()*3|0]),0.85+r()*0.3)},54);
export function makeBlockTexture(){
  const n=LAYERS.length; const data=new Uint8Array(16*16*4*n);
  LAYERS.forEach((d,i)=>data.set(d,i*1024));
  const t=new THREE.DataArrayTexture(data,16,16,n); t.format=THREE.RGBAFormat; t.type=THREE.UnsignedByteType;
  t.magFilter=THREE.NearestFilter; t.minFilter=THREE.NearestMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=4; t.needsUpdate=true; return t;
}

// ---------- prop atlas ----------
const AS=2048; export const atlasCanvas=document.createElement('canvas'); atlasCanvas.width=atlasCanvas.height=AS;
const actx=atlasCanvas.getContext('2d'); actx.imageSmoothingEnabled=false;
const shelves=[]; let sy=0; export const atlasUse=()=>[sy,shelves.length,shelves.reduce((a,s)=>a+s.u,0)/(AS*AS)]; const PAD=4; const cache={};
// rect(key,w,h,paint(ctx,w,h)) -> {u0,v0,u1,v1}
export function rect(key,w,h,paint){ if(cache[key])return cache[key];
  // every new picture goes on the shelf it fits best, so little space is wasted
  const W=w+PAD*2,H=h+PAD*2; let S=null; for(const s of shelves) if(s.x+W<=AS&&s.h>=H&&(H>=s.h*0.62||H>=s.h-12)&&(!S||s.h<S.h)) S=s; if(!S){ const nh=Math.min(AS-sy,Math.ceil(H/8)*8); if(nh>=H){ S={y:sy,h:nh,x:0,u:0}; sy+=nh; shelves.push(S); } else for(const s of shelves) if(s.x+W<=AS&&s.h>=H&&(!S||s.h<S.h)) S=s; if(!S) throw new Error('atlas full'); } const x=S.x+PAD,y=S.y+PAD; S.x+=W; S.u+=W*H;
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;paint(g,w,h);
  // padded edges
  actx.drawImage(c,0,0,1,h,x-PAD,y,PAD,h);actx.drawImage(c,w-1,0,1,h,x+w,y,PAD,h);
  actx.drawImage(c,0,0,w,1,x,y-PAD,w,PAD);actx.drawImage(c,0,h-1,w,1,x,y+h,w,PAD);
  actx.drawImage(c,0,0,1,1,x-PAD,y-PAD,PAD,PAD);actx.drawImage(c,w-1,0,1,1,x+w,y-PAD,PAD,PAD);actx.drawImage(c,0,h-1,1,1,x-PAD,y+h,PAD,PAD);actx.drawImage(c,w-1,h-1,1,1,x+w,y+h,PAD,PAD);
  actx.drawImage(c,x,y);
  const r={u0:x/AS,v0:1-(y+h)/AS,u1:(x+w)/AS,v1:1-y/AS,w,h}; cache[key]=r; return r; }
export function makeAtlasTexture(){const t=new THREE.CanvasTexture(atlasCanvas);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestMipmapNearestFilter;t.generateMipmaps=true;t.flipY=true;t.colorSpace=THREE.NoColorSpace;return t;}

// painting helpers for canvas 2d
export function fillNoise(g,w,h,base,amt=0.06,seed=1,cell=1){const r=rng(seed);const c=hex(base);
  for(let y=0;y<h;y+=cell)for(let x=0;x<w;x+=cell){const f=1+(r()-0.5)*amt*2;g.fillStyle=`rgb(${c[0]*f|0},${c[1]*f|0},${c[2]*f|0})`;g.fillRect(x,y,cell,cell);}}
export function solid(base,amt=0.06,seed=1){return (g,w,h)=>fillNoise(g,w,h,base,amt,seed)}
export function brushed(base,seed=3){return (g,w,h)=>{const r=rng(seed);const c=hex(base);for(let x=0;x<w;x++){const f=0.94+r()*0.1;for(let y=0;y<h;y++){const f2=f*(0.98+r()*0.04);g.fillStyle=`rgb(${c[0]*f2|0},${c[1]*f2|0},${c[2]*f2|0})`;g.fillRect(x,y,1,1);}}
  g.fillStyle='rgba(0,0,0,0.12)';g.fillRect(0,h-1,w,1);g.fillStyle='rgba(255,255,255,0.18)';g.fillRect(0,0,w,1);}}
export function pxText(g,txt,x,y,size,col,weight=700,align='left'){g.font=`${weight} ${size}px Silkscreen`;g.fillStyle=col;g.textAlign=align;g.textBaseline='top';g.fillText(txt,x,y);}
