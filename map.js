// Aspen Creek: exterior lot, To Go lobby + station (photo 1), hallway, back room (photo 5), Expo (photos 2-4), cook line, secret dungeon.
import {set,fill,get,addLight,B} from './world.js?v=7a9d0426';
import {rect,solid,brushed,fillNoise,pxText} from './tex.js?v=7a9d0426';
import {addSolid} from './models.js?v=7a9d0426';
import {hex,rng} from './core.js?v=7a9d0426';
export const FY=14;

// ---------- material painters ----------
const PAINT={
  steel:brushed('#c3c7cb',3), steelD:brushed('#9ea3a8',4), black:solid('#1f1f21',0.08,5), blackP:solid('#2a2a2d',0.05,6), darkwood:(g,w,h)=>{fillNoise(g,w,h,'#3c2a1d',0.12,7);g.fillStyle='rgba(0,0,0,0.35)';for(let y=3;y<h;y+=4)g.fillRect(0,y,w,1);},
  white:solid('#ecebe6',0.04,8), cream:solid('#e6dcc4',0.05,9), card:(g,w,h)=>{fillNoise(g,w,h,'#b88d5c',0.1,10);g.fillStyle='rgba(90,60,30,0.5)';g.fillRect(0,Math.floor(h/2),w,1);},
  cardW:(g,w,h)=>{fillNoise(g,w,h,'#e9e6dd',0.05,11);g.fillStyle='#2f6fa8';g.fillRect(1,1,Math.max(1,w-2),Math.max(1,Math.floor(h/3)));},
  red:solid('#a3282a',0.08,12), redD:solid('#5c1f1c',0.12,13), blue:solid('#2f5ea8',0.08,14), green:solid('#2f6a3a',0.1,15), yellow:solid('#d7b13a',0.08,16),
  wire:(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#2d5a39';for(let x=0;x<w;x+=3)g.fillRect(x,0,1,h);g.fillRect(0,0,w,1);g.fillRect(0,h-1,w,1);},
  wireC:(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#b9bcbf';for(let x=0;x<w;x+=3)g.fillRect(x,0,1,h);g.fillRect(0,0,w,1);g.fillRect(0,h-1,w,1);},
  zip:solid('#1a1a1c',0.10,71), babySkin:solid('#f1c9a5',0.04,72), rubber:solid('#1a1a1a',0.15,17), plateW:solid('#f2f1ec',0.03,18), heat:(g,w,h)=>{g.fillStyle='#ffb347';g.fillRect(0,0,w,h);g.fillStyle='#fff1c9';g.fillRect(0,Math.floor(h/2),w,1);},
  grill:(g,w,h)=>{fillNoise(g,w,h,'#2b2b2b',0.2,19);g.fillStyle='#444';for(let x=0;x<w;x+=2)g.fillRect(x,0,1,h);},
  oil:solid('#b8862a',0.12,20), glassD:solid('#2d3a40',0.05,21), screen:(g,w,h)=>{g.fillStyle='#1d2a3a';g.fillRect(0,0,w,h);}, wood:solid('#9a7246',0.1,22),
  brass:solid('#b08a3a',0.1,23), chain:(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#555';for(let y=0;y<h;y+=3)g.fillRect(0,y,w,2);}, moss:solid('#4f6e33',0.2,24),
  stoneP:solid('#7a7a7a',0.18,25), iron:solid('#5a5d60',0.12,26), cauldron:solid('#2a2a2a',0.12,27), potion:solid('#59d34a',0.15,28),
  jeans:solid('#2f4a6d',0.08,29), hand:solid('#d8a076',0.05,47), tan:solid('#c7a57a',0.08,30), orange:solid('#d7752a',0.08,31), carRed:solid('#9b2f2b',0.06,32), carBlue:solid('#3d5f8a',0.06,33), carWhite:solid('#d9d9d4',0.05,34), carGray:solid('#6d7176',0.06,35), carGreen:solid('#3f7a4a',0.06,37), carYel:solid('#d9a92f',0.06,38), bun:solid('#d08a3c',0.10,39), bunT:solid('#e9b265',0.08,40), gooseB:solid('#8a7a66',0.12,41), gooseL:solid('#d8cfbe',0.08,42), shoe:solid('#7a2f2a',0.08,43), juice:solid('#e8c22e',0.05,44), juiceG:solid('#4d8a34',0.06,45), redB:solid('#b3142a',0.10,46), tire:solid('#191919',0.1,36),
  lampHead:solid('#fff3c8',0.02,37), pole:solid('#3a3d40',0.08,38), signGreen:solid('#1f4a35',0.06,39), mat:(g,w,h)=>{fillNoise(g,w,h,'#202020',0.12,40);g.fillStyle='#2c2c2c';for(let y=0;y<h;y+=3)g.fillRect(0,y,w,1);},
  paper:(g,w,h)=>{fillNoise(g,w,h,'#f4f2ea',0.03,41);g.fillStyle='#555';for(let y=3;y<h-2;y+=3)g.fillRect(2,y,Math.max(1,w-4-((y*7)%5)),1);},
  bagP:(g,w,h)=>{fillNoise(g,w,h,'#b98e5e',0.08,42);g.fillStyle='#8e6a43';g.fillRect(0,0,w,1);}, food:solid('#c8742c',0.25,43), lettuce:solid('#5fa043',0.25,44), tomato:solid('#c9352b',0.2,45), cheese:solid('#e8b938',0.15,46), fries:solid('#e8bf55',0.2,47), cream2:solid('#efe6cf',0.08,48), sauce:solid('#7a2a1c',0.15,49),
};
export const MAT=PAINT;
const P16=v=>Math.max(1,Math.round(v*16));
export function faces(name,w,h,d,ov={}){ const p=PAINT[name]; const r=(a,b)=>rect(`${name}_${P16(a)}x${P16(b)}`,P16(a),P16(b),p);
  const f=[r(d,h),r(d,h),r(w,d),r(w,d),r(w,h),r(w,h)]; const map={px:0,nx:1,py:2,ny:3,pz:4,nz:5}; for(const k in ov)f[map[k]]=ov[k]; return f; }
export function custom(key,w,h,paint){return rect(key,w,h,paint);}
// lettering is painted at 5x so signs stay readable up close
export function sign(key,w,h,paint){const K=5;return rect(key,w*K,h*K,g=>{g.scale(K,K);paint(g,w,h);});}

let S=null; const box=(x,y0,z,w,h,d,mat,o={})=>S.box(x,y0,z,w,h,d,faces(mat,w,h,d,o.f||{}),o);
export const POI={};
export {PAINT};

// ---------- signage painters ----------
function signPaint(lines,bg,fg,border){return (g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);if(border){g.fillStyle=border;g.fillRect(0,0,w,2);g.fillRect(0,h-2,w,2);g.fillRect(0,0,2,h);g.fillRect(w-2,0,2,h);}
  const n=lines.length;lines.forEach((L,i)=>{const sz=L.size||Math.floor(h/(n+1)*0.9);pxText(g,L.t,w/2,(i+0.5)*h/n-sz*0.55+(L.dy||0),sz,L.c||fg,700,'center');});}}
function boardPaint(lines){return (g,w,h)=>{g.fillStyle='#f2f2ee';g.fillRect(0,0,w,h);g.fillStyle='#9a9a9a';g.fillRect(0,0,w,2);g.fillRect(0,h-2,w,2);g.fillRect(0,0,2,h);g.fillRect(w-2,0,2,h);
  lines.forEach(([t,c,y,sz])=>{pxText(g,t,3.4,y,sz||9,c,400);});}}

export function buildMap(statics){
  S=statics;
  // ===== terrain =====
  fill(0,0,0,119,FY-2,83,'stone'); fill(0,FY-1,0,119,FY-1,83,'grass');
  // parking lot + sidewalk
  fill(4,FY-1,1,100,FY-1,13,'asphalt'); fill(4,FY-1,14,100,FY-1,16,'sidewalk');
  for(let x=8;x<=96;x+=4){ for(let z=4;z<=8;z++) set(x,FY-1,z,'line'); } for(let x=6;x<=98;x++) set(x,FY-1,9,'line');
  for(let x=8;x<=96;x+=4){ for(let z=10;z<=12;z++) if(x<12||x>20) set(x,FY-1,z,'line'); }
  // the back lot: everything east of the building, joined to the front lot by the drive-through lane
  fill(93,FY-1,1,117,FY-1,56,'asphalt'); fill(93,FY-1,17,94,FY-1,56,'sidewalk'); for(let z=20;z<=52;z+=4) for(let x=112;x<=116;x++) set(x,FY-1,z,'line'); for(let x=98;x<=109;x++) if(x!==103&&x!==104) set(x,FY-1,55,'line'); for(let z=49;z<=54;z++){ set(100,FY-1,z,'line'); set(107,FY-1,z,'line'); } for(let x=100;x<=107;x++) set(x,FY-1,49,'line'); for(let z=2;z<=12;z+=1) if(z%3) set(101,FY-1,z,'line');
  // ===== building envelope =====
  fill(8,FY-1,17,92,FY-1,56,'concrete'); fill(8,FY,17,92,FY+5,56,'brick');
  // exterior facade
  fill(8,FY,17,92,FY+1,17,'veneer'); fill(8,FY+2,17,92,FY+4,17,'siding'); fill(8,FY+5,17,92,FY+5,17,'trim');
  fill(8,FY+6,17,92,FY+6,17,'trim'); for(let x=8;x<=92;x+=6) fill(x,FY,17,x,FY+5,17,'veneer'); fill(8,FY+5,19,92,FY+5,56,'roof');
  fill(8,FY,18,8,FY+4,56,'veneer'); fill(92,FY,18,92,FY+4,56,'veneer');
  // ===== To Go lobby (x10-22,z19-24) =====
  const room=(x0,z0,x1,z1,floor,wall,ceil=true)=>{ fill(x0,FY,z0,x1,FY+3,z1,0); fill(x0,FY-1,z0,x1,FY-1,z1,floor); if(ceil)fill(x0,FY+4,z0,x1,FY+4,z1,'ceil'); };
  room(10,19,22,24,'tile'); room(10,25,23,35,'concrete'); fill(10,FY,25,22,FY+3,25,0);
  // door + windows in north wall
  fill(15,FY,17,16,FY+2,18,0); fill(11,FY+1,17,13,FY+2,17,'glass'); fill(18,FY+1,17,21,FY+2,17,'glass'); fill(11,FY+1,18,13,FY+2,18,0); fill(18,FY+1,18,21,FY+2,18,0);
  // To Go -> hallway opening
  room(24,28,34,33,'concrete'); fill(23,FY,28,23,FY+3,33,0);
  // back room
  room(26,35,33,41,'tile'); fill(28,FY,34,30,FY+2,34,0);
  // dungeon hole in back-room east wall (covered by boards) + stair tunnel
  fill(34,FY,36,34,FY+1,37,0);
  for(let i=0;i<=11;i++){ const x=35+i; const fy=FY-i; fill(x,fy,36,x,fy+3,37,0); fill(x,fy-1,36,x,fy-1,37,'stonebrick'); fill(x,fy+4,36,x,fy+4,37,'stonebrick');
    fill(x,fy,35,x,fy+3,35,i%3===0?'mossy':'stonebrick'); fill(x,fy,38,x,fy+3,38,i%4===1?'mossy':'stonebrick'); }
  // dungeon corridor + chamber (floor y=3 top, i.e. blocks at FY-12=2)
  const DY=FY-11; POI.DY=DY;
  fill(47,DY,36,54,DY+3,37,0); fill(47,DY-1,36,54,DY-1,37,'dfloor'); fill(47,DY+4,35,54,DY+4,38,'stonebrick');
  for(let x=47;x<=54;x++){set(x,DY,35,x%3?'stonebrick':'mossy');set(x,DY+1,35,'cobble');set(x,DY+2,35,'stonebrick');set(x,DY+3,35,'stonebrick');
    set(x,DY,38,x%4?'cobble':'mossy');set(x,DY+1,38,'stonebrick');set(x,DY+2,38,x%2?'stonebrick':'mossy');set(x,DY+3,38,'stonebrick');}
  fill(55,DY-1,32,66,DY-1,47,'dfloor'); fill(55,DY,32,66,DY+6,47,0);
  for(let x=54;x<=67;x++)for(let z=31;z<=48;z++)for(let y=DY;y<=DY+7;y++){ if(x===54||x===67||z===31||z===48||y===DY+7){ if(x===54&&(z===36||z===37)&&y<=DY+3)continue; const r=(x*7+z*13+y*3)%11; set(x,y,z,r<2?'mossy':(r<5?'cobble':'stonebrick')); } }
  fill(56,DY+6,33,65,DY+6,46,0); // vault air
  for(const [x,z] of [[56,33],[65,33],[56,46],[65,46]]) fill(x,DY,z,x,DY+6,z,'stonebrick'); // pillars
  // cobwebs
  for(const [x,y,z] of [[55,DY+6,32],[66,DY+6,32],[55,DY+6,47],[66,DY+5,47],[57,DY+6,33],[47,DY+3,36],[54,DY+3,37],[41,FY-6+3,36],[44,FY-9+3,37],[60,DY+6,32],[66,DY,47],[55,DY,32],[64,DY+6,47]]) if(get(x,y,z)===0) set(x,y,z,'cobweb');
  fill(56,DY,46,58,DY+2,46,'bars');
  // ===== Expo + cook line =====
  room(35,20,80,25,'concrete'); room(35,26,80,33,'concrete'); fill(23,FY,25,23,FY+3,25,'brick'); fill(24,FY,28,35,FY+3,33,0);
  fill(35,FY+3,26,80,FY+3,26,'frp'); // header above the pass window
  // white walls in expo/cook areas
  for(let x=35;x<=80;x++){ for(let y=FY;y<=FY+3;y++){ if(get(x,y,34)===B.brick)set(x,y,34,y===FY?'frpbase':'frp'); set(x,y,19,y===FY?'frpbase':'frp'); } }
  for(let z=20;z<=33;z++)for(let y=FY;y<=FY+3;y++){ set(81,y,z,y===FY?'frpbase':'frp'); }
  // hood over cook line
  fill(36,FY+3,20,79,FY+3,21,'steel');
  fill(81,FY,29,86,FY+2,30,0); fill(82,FY-1,29,86,FY-1,30,'concrete');
  fill(87,FY,29,92,FY+2,30,0); fill(87,FY-1,29,92,FY-1,30,'concrete'); // out the back
  fill(51,FY,34,52,FY+2,34,0); fill(51,FY,34,52,FY+2,34,'darkwood');
  // ceiling lights
  const lights=[[12,21],[19,21],[13,28],[19,28],[13,33],[20,33],[27,30],[32,30],[29,38],[38,30],[44,30],[50,30],[56,30],[62,30],[68,30],[74,30],[40,23],[48,23],[56,23],[64,23],[72,23]];
  for(const [x,z] of lights) set(x,FY+4,z,'light');

  // ===== exterior scenery =====
  const tree=(x,z,h=5)=>{for(let y=FY;y<FY+h;y++)set(x,y,z,'log'); for(let dy=-2;dy<=1;dy++)for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){ const r=Math.abs(dx)+Math.abs(dz)+(dy>0?1:0); if(r>3||(dy===1&&r>1))continue; if((Math.abs(dx)===2&&Math.abs(dz)===2))continue; const X=x+dx,Y=FY+h-1+dy,Z=z+dz; if(get(X,Y,Z)===0)set(X,Y,Z,'leaves'); }};
  for(const [x,z,h] of [[2,3,5],[2,10,6],[1,16,5],[3,24,6],[2,30,5],[30,-1,0]]) if(h)tree(x,z,h);
  for(let x=5;x<=100;x+=1){ if(x%9===0) set(x,FY,0,'leaves'); }
  buildWalkinBlocks(); buildLairBlocks(); buildSwampBlocks();
  // ===== PROPS =====
  buildWalkin(); buildLair(); buildLobby(); buildToGo(); buildHall(); buildBackRoom(); buildExpo(); buildDungeon(); buildExterior();
  // dungeon lights
  for(const [x,y,z,w] of POI.torchList) addLight(x+(w==='w'?0.4:w==='e'?-0.4:0),y,z+(w==='n'?0.4:w==='s'?-0.4:0),14);
  for(const L of POI.lamps) addLight(L[0],L[1],L[2],15); addLight(93.6,FY+2,40,9); addLight(87,FY+2,29.6,11); addLight(93.8,FY+2,29.8,12);
  addLight(56.5,FY+2,26.6,10); addLight(66.5,FY+2,26.6,10); addLight(46.5,FY+2,26.6,10); // heat lamps glow
}

function buildLobby(){
  // menu board on west wall
  box(9.98+0.04,FY+1.2,21.5,0.06,1.4,3.2,'black',{f:{px:sign('menuboard',52,23,(g,w,h)=>{g.fillStyle='#1b1d1c';g.fillRect(0,0,w,h);pxText(g,'ASPEN CREEK',w/2,1,6,'#e9d9a8',700,'center');pxText(g,'TO GO MENU',w/2,8,4,'#d7752a',700,'center');g.fillStyle='#cfcfcf';for(let y=14;y<h-1;y+=3){g.fillRect(4,y,18,1);g.fillRect(30,y,18,1);}})}});
  // bench + plant + trash
  box(10.6,FY,22.6,0.9,0.45,2.4,'darkwood',{solid:'bench'}); box(10.6,FY+0.45,22.6,0.9,0.08,2.4,'darkwood');
  box(21.9,FY,19.6,0.6,0.5,0.6,'darkwood'); box(21.9,FY+0.5,19.6,0.7,0.7,0.7,'green',{solid:'plant'});
  box(10.6,FY,19.6,0.6,0.9,0.6,'black',{solid:'trash'});
  // "PICK UP HERE" hanging sign
  box(15.5,FY+3.0,24.6,2.2,0.5,0.06,'signGreen',{f:{nz:sign('pickup',35,8,signPaint([{t:'PICK UP HERE',size:6}],'#1f4a35','#efe6cf')),pz:sign('pickup2',35,8,signPaint([{t:'TO GO',size:6}],'#1f4a35','#efe6cf'))}});
  box(14.6,FY+3.5,24.6,0.04,0.5,0.04,'pole'); box(16.4,FY+3.5,24.6,0.04,0.5,0.04,'pole');
  // counter (customer side faces north, -z)
  box(15,FY,25.5,10.6,1.0,0.9,'darkwood',{solid:'counter'}); box(15,FY+1.0,25.45,10.9,0.07,1.15,'black');
  box(15,FY,25.04,10.7,0.12,0.06,'black'); // kick
  // gate at 21-22
  // wall section east of lobby counter already brick (x=23). POS terminals (screens face +z staff)
  for(const x of [12.6,19.3]){ box(x,FY+1.07,25.6,0.5,0.12,0.35,'blackP'); box(x,FY+1.19,25.55,0.08,0.25,0.08,'blackP');
    box(x,FY+1.25,25.6,0.62,0.45,0.06,'blackP',{rx:-0.25,f:{pz:custom('pos'+x,10,7,(g,w,h)=>{g.fillStyle='#16324f';g.fillRect(0,0,w,h);g.fillStyle='#3fa0d8';g.fillRect(1,1,w-2,1);g.fillStyle='#e8e8e8';for(let i=0;i<3;i++)g.fillRect(1+i*3,3,2,2);g.fillStyle='#d7752a';g.fillRect(w-3,h-2,2,1);})},emis:[0,0,0,0,1,0]});
    box(x+0.55,FY+1.07,25.3,0.18,0.1,0.28,'blackP'); } // card reader
  box(14.9,FY+1.07,25.6,0.35,0.22,0.3,'blackP'); box(14.9,FY+1.29,25.6,0.2,0.02,0.15,'white'); // receipt printer
  box(20.05,FY+1.07,25.6,0.3,0.1,0.22,'black'); // phone
  POI.napkinHolder=[13.9,FY+1.07,25.2]; box(13.9,FY+1.07,25.2,0.3,0.25,0.16,'steel'); box(13.9,FY+1.2,25.2,0.24,0.14,0.12,'white');
  POI.counterTop=FY+1.07;
  // lobby door (dynamic) at x 15..17 z 18 -> handled in story
  POI.door={x:16,z:17.5};
  addSolid(9.8,24.9,20.4,26.1,FY,FY+1.1,'counter');
}
function buildToGo(){
  // ice machine (west wall, faces +x)
  const ix=10.65,iz=28.5; box(ix,FY,iz,1.2,1.15,1.5,'steel',{solid:'icemachine',f:{px:custom('icebin',24,18,(g,w,h)=>{brushed('#c3c7cb',5)(g,w,h);g.fillStyle='#8f9499';g.fillRect(2,3,w-4,8);g.fillStyle='#b8bdc2';g.fillRect(3,4,w-6,6);g.fillStyle='#6e7378';g.fillRect(w/2-2,5,4,1);g.fillStyle='#2f5ea8';g.fillRect(2,h-3,6,2);})}});
  box(ix,FY+1.15,iz,1.25,0.1,1.55,'steelD'); box(ix-0.05,FY+1.25,iz,1.1,1.1,1.5,'steel',{f:{px:custom('icehead',24,18,(g,w,h)=>{brushed('#c9cdd1',6)(g,w,h);g.fillStyle='#f4f4f0';g.fillRect(2,2,9,8);pxText(g,'DO NOT',3,3,3,'#222',400);pxText(g,'STACK',3,6,3,'#222',400);g.fillStyle='#1d3d6a';g.beginPath();g.arc(17,6,3,0,7);g.fill();g.fillStyle='#ffffff';g.fillRect(16,5,2,2);g.fillStyle='#e8e8e8';g.fillRect(14,13,6,3);})}});
  addSolid(10,27.7,11.3,29.3,FY,FY+2.4,'ice');
  // blue ice tub on floor next to it
  box(11.0,FY,35.3,0.7,0.35,0.9,'blue');
  // bagging island (stainless table)
  POI.island={x:16,z:32.2,top:FY+0.95};
  box(16,FY+0.88,32.2,4.0,0.07,1.25,'steel',{solid:'island'}); box(16,FY+0.25,32.2,3.9,0.04,1.15,'steelD');
  for(const dx of [-1.9,1.9])for(const dz of [-0.55,0.55]) box(16+dx,FY,32.2+dz,0.08,0.88,0.08,'steel');
  addSolid(13.95,31.55,18.05,32.85,FY,FY+0.95,'island');
  // stacked containers + bags on the island
  for(let i=0;i<4;i++) box(18.4,FY+0.95+i*0.11,35.3,0.5,0.1,0.42,'black');
  box(13.6,FY+0.95,35.6,0.32,0.12,0.45,'bagP');
  box(15.2,FY+0.29,32.2,0.8,0.4,0.5,'card'); box(16.6,FY+0.29,32.2,1.0,0.25,0.6,'bagP');
  // To Go holding shelf on south wall (two tiers)
  POI.shelf={x:13.8,z:35.55,y1:FY+1.0,y2:FY+1.55};
  for(const y of [FY+1.0,FY+1.55]) box(13.8,y-0.04,35.55,3.4,0.04,0.7,'wireC'); for(const dx of [-1.65,1.65]) box(13.8+dx,FY,35.55,0.05,1.6,0.6,'steel');
  addSolid(12.1,35.2,15.5,35.95,FY,FY+1.6,'shelf');
  // bags waiting on shelf
  const rb=rng(5); for(let i=0;i<5;i++){ const x=12.5+i*0.62; if(i===2)continue; box(x,FY+1.0,35.6,0.34,0.38+rb()*0.06,0.24,'bagP',{f:{pz:custom('bagfront',6,7,(g,w,h)=>{PAINT.bagP(g,w,h);g.fillStyle='#1f4a35';g.fillRect(1,3,4,2);g.fillStyle='#fff';g.fillRect(1,1,3,1);})}}); }
  for(let i=0;i<3;i++) box(12.7+i*0.9,FY+1.55,35.6,0.5,0.12,0.42,'black');
  // stainless table with bus tubs + folded aprons (photo 1 right)
  box(19.0,FY+0.88,35.25,3.6,0.07,1.2,'steel',{solid:'table'}); box(19.0,FY+0.25,35.25,3.5,0.04,1.1,'steelD'); for(const dx of [-1.7,1.7])for(const dz of [-0.5,0.5]) box(19+dx,FY,35.25+dz,0.07,0.88,0.07,'steel');
  addSolid(17.2,34.6,20.8,35.95,FY,FY+0.95,'table');
  box(18.2,FY+0.95,35.25,1.2,0.3,0.8,'black'); box(18.2,FY+1.25,35.25,1.1,0.12,0.7,'rubber'); box(19.6,FY+0.95,35.2,1.0,0.25,0.75,'black'); box(19.6,FY+1.2,35.2,0.9,0.08,0.65,'rubber');
  box(18.6,FY+0.29,35.25,1.6,0.35,0.8,'rubber');
  // fire extinguisher
  box(21.25,FY,35.5,0.28,0.85,0.28,'steel'); box(21.25,FY+0.85,35.5,0.12,0.18,0.12,'black'); box(21.32,FY+0.6,35.37,0.12,0.18,0.02,'paper');
  // overhead shelf with boxes (south wall) + boxes
  box(17,FY+2.45,35.6,6.5,0.05,0.75,'steel'); const rc=rng(9);
  for(let i=0;i<5;i++){const w=0.9+rc()*0.4; box(14.4+i*1.3,FY+2.5,35.6,w,0.55+rc()*0.25,0.6,i%2?'card':'cardW');}
  // wall panel (black electrical box) + papers on brick
  box(22.8,FY+1.8,35.9,1.2,0.9,0.18,'blackP',{f:{nz:custom('vent',19,14,(g,w,h)=>{PAINT.blackP(g,w,h);g.fillStyle='#111';for(let x=3;x<w-3;x+=2)g.fillRect(x,h-5,1,3);})}});
  for(const [x,y] of [[12.2,FY+1.9],[13.0,FY+1.85],[20.5,FY+1.6]]) box(x,y,35.93,0.5,0.66,0.02,'paper');
  // wire rack (containers + cups) in NE corner of To Go
  box(22.9,FY,26.9,1.4,1.8,0.7,'wireC',{solid:'rack'}); for(const y of [0.1,0.7,1.3]) box(22.9,FY+y,26.9,1.4,0.04,0.7,'steel');
  for(const y of [0.14,0.74]) for(let i=0;i<3;i++) box(22.45+i*0.45,FY+y,26.9,0.4,0.4,0.55,'black'); box(22.9,FY+1.34,26.9,1.2,0.35,0.5,'cardW');
  addSolid(22.2,26.55,23.6,27.25,FY,FY+1.8,'rack');
  // trash can
  box(22.4,FY,35.2,0.7,0.95,0.7,'black',{solid:'trashTG'}); box(22.4,FY+0.95,35.2,0.75,0.04,0.75,'rubber');
  // floor mat by island
  box(16,FY+0.005,34.1,3.4,0.025,0.9,'mat');
}
function buildHall(){
  // hand sink + time clock + bulletin on hallway north wall (z=27 face is at 28)
  box(26.2,FY+0.8,28.25,0.9,0.25,0.5,'steel',{solid:'sink'}); box(26.2,FY,28.15,0.08,0.8,0.08,'steel');
  box(26.2,FY+1.6,28.04,0.5,0.6,0.06,'white'); // towel dispenser
  box(30.5,FY+1.4,28.04,1.6,1.0,0.04,'cream',{f:{pz:custom('bulletin',26,16,(g,w,h)=>{PAINT.tan(g,w,h);g.fillStyle='#5a3a20';g.fillRect(0,0,w,1);g.fillRect(0,h-1,w,1);g.fillRect(0,0,1,h);g.fillRect(w-1,0,1,h);for(const [x,y,c] of [[2,2,'#fff'],[9,3,'#f4e27a'],[16,2,'#fff'],[4,9,'#9fd0e8'],[13,9,'#fff'],[20,8,'#f4a3a3']]){g.fillStyle=c;g.fillRect(x,y,5,5);g.fillStyle='#c33';g.fillRect(x+2,y,1,1);}})}});
  box(33.2,FY+1.3,28.05,0.4,0.5,0.1,'blackP',{f:{pz:custom('clock',6,8,(g,w,h)=>{g.fillStyle='#222';g.fillRect(0,0,w,h);g.fillStyle='#7cd67c';g.fillRect(1,1,4,2);g.fillStyle='#aaa';g.fillRect(1,5,4,1);})},emis:[0,0,0,0,1,0]});
  addSolid(25.7,28,26.7,28.5,FY,FY+1.1,'sink');
}
function buildBackRoom(){
  // whiteboards on south wall (interior face z=42)
  box(28.2,FY+1.3,41.96,2.6,1.4,0.06,'white',{f:{nz:sign('wb1',42,22,boardPaint([['*Bar drink screen->Double','#1d2a6b',3,2.5],['Peanut butter knuckles','#3a7bd5',6.6,2.5],['*Crystals Hot Sauce in house!','#1d2a6b',10.2,2.3],['*Sam Adams = Boston Lager','#1d2a6b',13.6,2.4],['Go vote for the pumpkin!','#1d2a6b',17,2.5]]))}});
  box(31.3,FY+1.1,41.96,1.6,1.8,0.06,'white',{f:{nz:sign('wb2',26,29,(g,w,h)=>{boardPaint([['Silver','#222',3,3.6],['Baskets','#d7752a',12,3],['Ice/Spoons','#d7752a',16,3],['Cups/Tea','#d7752a',20,3],['Swap','#3a9d4a',24,3]])(g,w,h);g.fillStyle='#8a1f2a';g.fillRect(12,2,12,8);pxText(g,'HIGH',13,3,3,'#fff',700);pxText(g,'FIVE',13,6,3,'#fff',700);})}});
  // cubby with sauces
  box(28.2,FY,41.55,2.2,1.2,0.75,'darkwood',{solid:'cubby',f:{pz:custom('cubby',35,19,(g,w,h)=>{g.fillStyle='#2b1d14';g.fillRect(0,0,w,h);g.fillStyle='#0f0b08';for(let i=0;i<3;i++)for(let j=0;j<2;j++)g.fillRect(2+i*11,2+j*8,9,6);
    const C=['#5a1d12','#a3282a','#d7752a','#7a2a1c','#e8b938'];for(let i=0;i<3;i++)for(let j=0;j<2;j++)for(let k=0;k<4;k++){g.fillStyle=C[(i+j*2+k)%5];g.fillRect(3+i*11+k*2,4+j*8,1,4);}})}});
  addSolid(27.1,41.15,29.3,42,FY,FY+1.25,'cubby');
  for(let i=0;i<3;i++){ box(27.6+i*0.25,FY+1.2,41.55,0.1,0.32,0.1,'redD'); box(27.6+i*0.25,FY+1.52,41.55,0.06,0.06,0.06,'black'); }
  box(28.8,FY+1.2,41.55,0.18,0.2,0.18,'paper'); // cup with pens
  // green wire rack
  box(30.4,FY,41.6,1.5,1.45,0.65,'wire',{solid:'grack'}); for(const y of [0.05,0.6,1.15,1.45]) box(30.4,FY+y,41.6,1.5,0.03,0.65,'green');
  for(let i=0;i<3;i++) box(30.0+i*0.4,FY+0.08,41.6,0.36,0.45,0.5,'white'); for(let i=0;i<6;i++) box(29.85+i*0.22,FY+1.48,41.5,0.1,0.28,0.1,'black');
  addSolid(29.6,41.25,31.2,42,FY,FY+1.5,'grack');
  // tray stands folded against east wall
  for(let i=0;i<3;i++) box(33.75-i*0.06,FY,37.6+i*0.7,0.08,1.5,0.6,'redD',{rz:0.06});
  addSolid(33.5,37.2,34,39.7,FY,FY+1.5,'trays');
  // mats
  box(29.6,FY+0.005,37.2,3.2,0.025,1.2,'mat'); box(29.5,FY+0.005,35.2,2.0,0.025,0.6,'mat');
  // slatted shelf overhead with boxes (entry side)
  box(29.5,FY+3.0,35.5,6.8,0.06,1.0,'wood'); for(let i=0;i<4;i++) box(27.2+i*1.6,FY+3.06,35.5,1.2,0.5,0.8,'card');
  // loose boards over the dungeon hole, torchlight leaking between them
  addSolid(33.75,35.9,34.2,38.1,FY,FY+2,'boards');
  POI.boards={x:33.92,z:36.5,y:FY}; POI.backRoom={x:29.5,z:38};
}
function buildExpo(){
  // ---- cook line equipment against north wall ----
  const eq=(x0,x1,kind)=>{const w=x1-x0,x=(x0+x1)/2,z=20.75;
    box(x,FY,z,w,0.9,1.4,'steel',{solid:kind}); addSolid(x0,20,x1,21.5,FY,FY+1,kind);
    if(kind==='grill') box(x,FY+0.9,z,w-0.1,0.06,1.3,'grill');
    if(kind==='fryer'){ box(x,FY+0.9,z,w-0.1,0.02,1.3,'steelD'); for(const dx of [-w/4,w/4]){box(x+dx,FY+0.88,z,w/2-0.15,0.04,0.9,'oil'); box(x+dx,FY+1.05,z+0.3,w/2-0.25,0.2,0.5,'wireC');} }
    if(kind==='range') for(const dx of [-w/3,0,w/3])for(const dz of [-0.3,0.3]) box(x+dx,FY+0.9,z+dz,0.4,0.05,0.4,'black');
    if(kind==='steam') for(let i=0;i<Math.floor(w/0.7);i++) box(x0+0.4+i*0.7,FY+0.86,z,0.6,0.06,1.1,'food');
    box(x,FY+0.9,20.06,w,0.7,0.1,'steelD'); };
  eq(36,39.5,'grill'); eq(39.6,42,'fryer'); eq(42.1,45.5,'range'); eq(45.6,49,'grill'); eq(49.1,53,'steam'); eq(53.1,56,'fryer'); eq(56.1,60,'range'); eq(60.1,64,'steam'); eq(64.1,70,'steam');
  box(74,FY,20.75,6,0.9,1.4,'steel',{solid:'counterC'}); addSolid(70.5,20,77,21.5,FY,FY+1,'counterC');
  // shelves above equipment
  box(57,FY+2.1,20.3,42,0.05,0.5,'steel'); const rr=rng(3); for(let i=0;i<20;i++) box(37+i*2.1,FY+2.15,20.3,0.5,0.3+rr()*0.3,0.4,i%3?'steelD':'card');
  // front cook counter (reach-ins) z 24.2..25.6
  box(57,FY,24.9,42,0.92,1.3,'steel',{solid:'reachin',f:{pz:custom('reachin',64,15,(g,w,h)=>{brushed('#c3c7cb',8)(g,w,h);g.fillStyle='#8f9499';for(let x=0;x<w;x+=16){g.fillRect(x,0,1,h);g.fillRect(x+3,2,10,1);}})}});
  addSolid(36,24.25,78,25.55,FY,FY+0.95,'reachin');
  for(let i=0;i<14;i++) box(37+i*3,FY+0.92,24.6,0.6,0.1,0.5,'steelD');
  // ---- the pass ----
  box(57,FY+1.36,26.6,42.5,0.08,1.5,'steel'); // pass shelf top (y 15.36..15.44)
  box(57,FY+0.92,25.9,42.5,0.44,0.1,'steelD'); // back lip
  for(let x=37;x<=77;x+=4) box(x,FY+0.92,26.3,0.06,0.44,0.06,'steel');
  POI.passTop=FY+1.44;
  // food pans on pass (heat-lit)
  const rf=rng(11); const foodM=['food','lettuce','tomato','cheese','fries','sauce','cream2'];
  for(let x=37.4;x<77;x+=0.78){ if(Math.abs(x-44.4)<0.5||Math.abs(x-42.5)<0.75||Math.abs(x-50)<0.75||Math.abs(x-57.5)<0.75)continue; box(x,FY+1.44,26.15,0.62,0.1,0.5,'steelD'); box(x,FY+1.5,26.15,0.52,0.05,0.4,foodM[Math.floor(rf()*foodM.length)]); }
  // upper plate shelf (y FY+2.3) + heat strip
  box(57,FY+2.55,26.4,42.5,0.06,1.2,'steel'); for(let x=37;x<=77;x+=5) box(x,FY+1.44,25.95,0.05,1.11,0.05,'steel');
  box(57,FY+2.47,26.7,41.5,0.08,0.18,'heat',{emis:true});
  const rp=rng(13);
  for(let x=37.2;x<77;x+=1.15){ if(Math.abs(x-44.1)<0.7)continue; const kind=rp(); if(kind<0.45){ const n=6+Math.floor(rp()*8); box(x,FY+2.61,26.3,0.62,n*0.025,0.62,'plateW'); }
    else if(kind<0.7){ box(x,FY+2.61,26.25,0.8,0.2,0.55,'steelD'); } else { box(x,FY+2.61,26.4,0.75,0.14,0.75,'black'); } }
  POI.plateStack={x:44.1,y:FY+2.61,z:26.55};
  // ticket monitor
  box(49,FY+3.0,27.3,1.4,0.85,0.1,'blackP',{f:{pz:sign('kds',28,17,(g,w,h)=>{g.fillStyle='#0e1420';g.fillRect(0,0,w,h);g.fillStyle='#2b4a7a';g.fillRect(0,0,w,2);pxText(g,'6:39PM',1,0,2,'#ffd34a',400);
    for(let i=0;i<4;i++){g.fillStyle=i===1?'#7a2a2a':'#e9e9e9';g.fillRect(1+i*7,3,6,12);g.fillStyle='#555';for(let y=5;y<14;y+=2)g.fillRect(2+i*7,y,4,1);} })},emis:[0,0,0,0,1,0]});
  box(49,FY+3.42,27.3,0.12,0.6,0.12,'blackP'); box(49,FY+2.98,27.22,0.6,0.1,0.25,'steelD');
  box(52,FY+1.44,27.2,0.9,0.05,0.22,'blue',{f:{py:custom('bump',14,4,(g,w,h)=>{g.fillStyle='#1f4f9a';g.fillRect(0,0,w,h);g.fillStyle='#dfe8ff';for(let i=1;i<w-1;i+=2)g.fillRect(i,1,1,1);})}});
  // papers above the pass (on the frp header, z face 26)
  for(const x of [55,57.5,62]) box(x,FY+3.15,26.98+0.05,1.2,0.75,0.02,'paper');
  // ---- expo side tables (z 27.2..28.5) ----
  const table=(x0,x1,extra)=>{const x=(x0+x1)/2,w=x1-x0; box(x,FY+0.88,27.85,w,0.07,1.3,'steel'); box(x,FY+0.25,27.85,w-0.1,0.04,1.2,'steelD');
    for(const dx of [-w/2+0.08,w/2-0.08])for(const dz of [-0.55,0.55]) box(x+dx,FY,27.85+dz,0.07,0.88,0.07,'steel');
    box(x,FY+0.55,28.48,0.3,0.25,0.06,'steelD'); addSolid(x0,27.2,x1,28.5,FY,FY+0.95,'table'); if(extra)extra(x,w); };
  table(36,41.3,(x,w)=>{ box(x+0.6,FY+0.9,27.7,1.6,0.06,0.9,'steelD'); for(const [dx,c] of [[-1.8,'white'],[-1.2,'white'],[2.0,'cream2']]) box(x+dx,FY+0.95,28.0,0.5,0.04,0.35,c); box(x-1.0,FY+0.29,27.85,1.1,0.4,0.9,'steelD'); });
  // prep cooler (Beverage-Air style, original)
  box(43.5,FY,27.95,4.2,0.9,1.15,'steel',{solid:'cooler',f:{pz:custom('cooler',67,14,(g,w,h)=>{brushed('#b9bdc2',9)(g,w,h);g.fillStyle='#8a8f94';g.fillRect(33,0,1,h);g.fillStyle='#d4d7da';g.fillRect(10,1,14,2);g.fillRect(43,1,14,2);g.fillStyle='#6a5d3a';g.fillRect(56,3,9,2);g.fillStyle='#333';g.fillRect(0,h-1,w,1);})}});
  box(43.5,FY+0.9,28.25,4.2,0.07,0.55,'white'); box(43.5,FY+0.9,27.55,4.2,0.12,0.5,'steelD');
  for(let i=0;i<8;i++) box(41.9+i*0.46,FY+1.0,27.55,0.4,0.04,0.38,['lettuce','cheese','tomato','food','cream2','lettuce','sauce','cream2'][i]);
  for(const dx of [1.2,1.45,1.7]) box(43.5+dx,FY+1.02,27.75,0.1,0.25,0.1,dx===1.45?'red':'white');
  addSolid(41.4,27.3,45.6,28.6,FY,FY+1,'cooler');
  table(45.7,52.2,(x,w)=>{ box(x-1.2,FY+0.9,27.8,1.8,0.06,1.0,'steelD'); for(const dx of [1.0,1.8,2.6]) box(x+dx,FY+0.95,27.8,0.55,0.05,0.55,'plateW'); box(x+1.6,FY+0.29,27.85,1.4,0.4,0.9,'steelD'); box(x-1.5,FY+0.95,28.15,0.7,0.06,0.3,'white'); });
  // drawers
  box(53.6,FY,27.9,2.4,0.9,1.2,'steel',{solid:'drawers',f:{pz:custom('drawers',38,14,(g,w,h)=>{brushed('#c3c7cb',10)(g,w,h);g.fillStyle='#8a8f94';g.fillRect(0,7,w,1);g.fillStyle='#e8eaec';g.fillRect(8,3,22,1);g.fillRect(8,10,22,1);})}});
  addSolid(52.4,27.3,54.8,28.5,FY,FY+0.95,'drawers'); box(53.6,FY+0.9,27.9,2.4,0.06,1.2,'steel');
  table(55,62,(x,w)=>{ for(let i=0;i<5;i++) box(x-2.6+i*0.3,FY+0.95,27.7,0.1,0.25,0.1,i%2?'white':'yellow'); box(x+1.2,FY+0.95,27.7,0.8,0.25,0.6,'white'); box(x+2.4,FY+0.95,27.9,0.6,0.2,0.45,'steelD'); });
  table(62.2,70);
  // plate shelf under the pass (between pass and tables)
  box(57,FY+1.08,27.3,42,0.04,0.55,'steel'); for(let x=37.5;x<77;x+=0.9){ const n=5+((x*3|0)%7); box(x,FY+1.12,27.3,0.48,n*0.025,0.48,((x*7|0)%5)===0?'cream2':'plateW'); }
  // ---- south side of the aisle: shelving + dish racks + speed rack ----
  box(43,FY,33.6,10,0.05,0.7,'steel'); for(const y of [0.05,0.9,1.75,2.55]) box(43,FY+y,33.6,10,0.04,0.7,'steel'); for(const x of [38.05,47.95]) box(x,FY,33.6,0.06,2.6,0.7,'steel');
  addSolid(38,33.2,48,34,FY,FY+2.6,'shelves'); const rs=rng(21);
  for(const y of [0.09,0.94,1.79,2.59]) for(let x=38.6;x<47.6;x+=1.1+rs()*0.2) box(x,FY+y,33.6,0.9,0.4+rs()*0.35,0.55,rs()<0.5?'cardW':(rs()<0.5?'card':'white'));
  // dish racks stack
  const RC=['blue','red','yellow','green','blue','red'];
  for(let s=0;s<3;s++) for(let i=0;i<7;i++) box(66+s*1.1,FY+i*0.25,33.4,1.0,0.24,1.0,RC[(i+s)%6]); addSolid(65.4,32.9,68.9,34,FY,FY+1.8,'racks');
  // speed rack with sheet pans
  box(57,FY,33.4,0.8,1.9,0.7,'wireC',{solid:'speed'}); for(let i=0;i<8;i++) box(57,FY+0.15+i*0.22,33.4,0.75,0.03,0.65,'steelD'); addSolid(56.6,33.05,57.4,34,FY,FY+1.9,'speed');
  // mysterious closet door frame
  box(52,FY+2.95,33.93,2.4,0.15,0.12,'darkwood'); box(50.92,FY,33.93,0.15,3.0,0.12,'darkwood'); box(53.08,FY,33.93,0.15,3.0,0.12,'darkwood');
  // dish area east end
  box(76,FY,31.5,3.5,0.95,1.3,'steel',{solid:'dish'}); box(76,FY+0.95,31.5,3.4,0.05,1.2,'steelD'); addSolid(74.2,30.8,77.8,32.2,FY,FY+1,'dish');
  // floor drains
  for(const [x,z] of [[40,31],[60,31]]) box(x,FY+0.006,z,0.4,0.02,0.4,'grill');
  // wall papers in expo (above pass header, done) + "hand wash" sign
  box(36,FY+1.6,33.96,0.6,0.4,0.02,'paper');
  // trash
  box(36.2,FY,29.0,0.7,0.95,0.7,'black',{solid:'trashE'}); box(36.2,FY+0.95,29.0,0.75,0.04,0.75,'rubber'); addSolid(35.85,28.65,36.55,29.35,FY,FY+1,'trash');
  POI.expoStand=[44,29.4];
}
function buildDungeon(){
  const DY=POI.DY; POI.torches=[];
  const torch=(x,y,z,wall)=>{ POI.torches.push([x,y,z]); (POI.torchList=POI.torchList||[]).push([x,y,z,wall]); };
  // stair torches + corridor + chamber torches (flames are dynamic)
  torch(37.5,FY-0.2,36.3,'n'); torch(41.5,FY-4.2,37.7,'s'); torch(45.5,FY-8.2,36.3,'n'); torch(50.5,DY+2,36.3,'n'); torch(52.5,DY+2,37.7,'s');
  torch(55.3,DY+2.5,38,'w'); torch(66.7,DY+2.5,38,'e'); torch(55.3,DY+2.5,43,'w'); torch(66.7,DY+2.5,43,'e'); torch(60.5,DY+2.5,32.3,'n'); torch(61.5,DY+2.5,47.7,'s');
  // altar
  POI.altar={x:61,z:40.5,top:DY+1.15};
  box(61,DY,40.5,1.3,0.25,1.3,'stoneP',{solid:'altar'}); box(61,DY+0.25,40.5,0.9,0.75,0.9,'stoneP'); box(61,DY+1.0,40.5,1.2,0.15,1.2,'stoneP');
  addSolid(60.3,39.8,61.7,41.2,DY,DY+1.2,'altar');
  for(const [dx,dz] of [[-0.45,-0.45],[0.45,0.45],[0.45,-0.45]]) box(61+dx,DY+1.15,40.5+dz,0.08,0.18,0.08,'cream'); // candles
  // steps leading to altar
  box(61,DY,42.1,2.0,0.15,0.6,'stoneP');
  // barrels, chests, cauldron, armor, chains, old menus, sword in stone, portrait
  for(const [x,z] of [[57,34.5],[57.9,34.6],[57.4,35.5]]){ box(x,DY,z,0.8,1.0,0.8,'wood',{solid:'barrel',f:{py:custom('barreltop',12,12,(g,w,h)=>{PAINT.wood(g,w,h);g.fillStyle='#4a3420';g.fillRect(0,0,w,1);g.fillRect(0,h-1,w,1);g.fillRect(0,0,1,h);g.fillRect(w-1,0,1,h);})}}); box(x,DY+0.2,z,0.84,0.06,0.84,'iron'); box(x,DY+0.75,z,0.84,0.06,0.84,'iron'); addSolid(x-0.4,z-0.4,x+0.4,z+0.4,DY,DY+1,'barrel'); }
  box(64.5,DY,34.8,1.1,0.7,0.75,'wood',{solid:'chest'}); box(64.5,DY+0.7,34.8,1.12,0.25,0.77,'redD'); box(64.5,DY+0.55,35.19,0.16,0.22,0.04,'brass'); addSolid(63.9,34.4,65.1,35.2,DY,DY+1,'chest');
  POI.cauldron=[64.5,DY,44.5]; box(64.5,DY,44.5,1.1,0.85,1.1,'cauldron',{solid:'cauldron'}); box(64.5,DY+0.7,44.5,0.9,0.04,0.9,'potion',{emis:true}); addSolid(63.9,43.9,65.1,45.1,DY,DY+0.9,'cauldron');
  // armor stand (original knight)
  box(57.5,DY,44.6,0.5,0.1,0.5,'wood'); box(57.5,DY+0.1,44.6,0.08,1.0,0.08,'wood'); box(57.5,DY+0.75,44.6,0.55,0.65,0.32,'iron'); box(57.5,DY+1.4,44.6,0.42,0.42,0.42,'iron',{f:{px:custom('helm',7,7,(g,w,h)=>{PAINT.iron(g,w,h);g.fillStyle='#111';g.fillRect(1,3,5,1);})}});
  addSolid(57.2,44.3,57.8,44.9,DY,DY+1.8,'armor');
  for(const [x,z] of [[59,33.2],[63,46.6],[66.5,40]]) box(x,DY+3.6,z,0.06,2.6,0.06,'chain');
  box(66.9,DY+2.2,40.5,0.06,0.9,1.3,'brass',{f:{nx:custom('portrait',21,14,(g,w,h)=>{g.fillStyle='#6a4a1c';g.fillRect(0,0,w,h);g.fillStyle='#2a3a2a';g.fillRect(2,2,w-4,h-6);g.fillStyle='#e8c9a0';g.fillRect(8,4,5,4);g.fillStyle='#fff';g.fillRect(7,2,7,2);pxText(g,'EMPLOYEE',w/2,h-4,3,'#e8d9a0',400,'center');})}});
  box(58.6,DY,40.2,0.8,0.5,0.8,'stoneP',{solid:'swordstone'}); box(58.6,DY+0.5,40.2,0.06,0.9,0.14,'steel'); box(58.6,DY+1.1,40.2,0.06,0.06,0.4,'brass'); box(58.6,DY+1.15,40.2,0.06,0.25,0.08,'darkwood'); addSolid(58.2,39.8,59,40.6,DY,DY+0.6,'swordstone');
  for(let i=0;i<5;i++) box(63.4+((i*7)%3)*0.15,DY+i*0.04,37.2,0.6,0.04,0.45,'paper',{ry:i*0.3}); // old menus pile
  // stair step lips (half-steps visual) along the tunnel
  POI.stairTop=[34.6,36.5]; POI.stairBot=[47.5,36.5];
}
function buildExterior(){
  POI.lamps=[];
  // big ASPEN CREEK sign over main entrance
  box(50,FY+3.2,16.75,12,2.2,0.3,'signGreen',{f:{nz:sign('acsign',96,18,(g,w,h)=>{g.fillStyle='#1d3b2c';g.fillRect(0,0,w,h);g.fillStyle='#c9a86a';g.fillRect(0,0,w,1);g.fillRect(0,h-1,w,1);g.fillRect(0,0,1,h);g.fillRect(w-1,0,1,h);
    pxText(g,'ASPEN CREEK',w/2,2,11,'#f1e6c6',700,'center');pxText(g,'GRILL',w/2,12,5,'#d7752a',700,'center');})},emis:[0,0,0,0,0,1]});
  // entrance doors + awning
  box(50,FY,16.92,3.2,2.6,0.12,'darkwood',{f:{nz:custom('frontdoor',26,21,(g,w,h)=>{PAINT.darkwood(g,w,h);g.fillStyle='#2d3a40';g.fillRect(2,2,10,16);g.fillRect(14,2,10,16);g.fillStyle='#c9a86a';g.fillRect(11,9,1,3);g.fillRect(14,9,1,3);})}});
  box(50,FY+2.7,16.2,5,0.12,1.6,'signGreen');
  // TO GO sign over to-go door
  box(15.5,FY+3.0,16.8,3.4,0.8,0.2,'signGreen',{f:{nz:sign('togosign',27,7,signPaint([{t:'TO GO',size:6}],'#1d3b2c','#f1e6c6','#c9a86a'))},emis:[0,0,0,0,0,1]});
  box(15.5,FY+2.55,16.4,2.6,0.08,1.0,'signGreen');
  // to-go door frame
  box(15.5,FY+2.5,16.92,2.3,0.12,0.15,'black');
  // parking sign
  box(12.5,FY,14.6,0.08,1.6,0.08,'pole'); box(12.5,FY+1.6,14.6,0.8,0.55,0.05,'white',{f:{nz:sign('togopark',13,9,signPaint([{t:'TO GO',size:4},{t:'PARKING',size:3}],'#f4f2ea','#1d3b2c','#1d3b2c'))}});
  // lamp posts
  for(const x of [10,30,58,74,90]){ box(x,FY,9.5,0.2,4.2,0.2,'pole',{solid:'lamp'}); box(x,FY+4.2,9.5,0.9,0.12,0.35,'pole'); box(x,FY+4.12,9.5,0.6,0.08,0.25,'lampHead',{emis:true}); POI.lamps.push([x,FY+3,9.5]); }
  // parked cars (original blocky sedans)
  const car=(x,z,ry,col)=>{ const o={ry}; const g=(dx,dy,dz,w,h,d,m,ex={})=>{const c=Math.cos(ry),s=Math.sin(ry);box(x+dx*c+dz*s,FY+dy,z-dx*s+dz*c,w,h,d,m,Object.assign({ry},ex));};
    g(0,0.25,0,1.8,0.6,4.0,col); g(0,0.85,-0.2,1.6,0.55,2.2,col,{f:{pz:custom('wsF',13,4,PAINT.glassD),nz:custom('wsB',13,4,PAINT.glassD),px:custom('wsS',18,4,(g2,w,h)=>{PAINT.glassD(g2,w,h);g2.fillStyle='#555';g2.fillRect(9,0,1,h);}),nx:custom('wsS',18,4,PAINT.glassD)}});
    for(const [a,b] of [[-0.8,1.3],[0.8,1.3],[-0.8,-1.3],[0.8,-1.3]]) g(a,0,b,0.3,0.55,0.62,'tire');
    g(0,0.45,2.01,1.5,0.15,0.02,'lampHead'); addSolid(x-1.2,z-2.2,x+1.2,z+2.2,FY,FY+1.4,'car'); };
  buildBackLot();
  // lit dining windows + sconces along the facade
  for(let x=27;x<=88;x+=6){ if(Math.abs(x+1-50)<4) continue; const cx=x+1.5;
    box(cx,FY+0.9,16.94,2.6,1.6,0.08,'black',{f:{nz:custom('fwin',42,26,(g,w,h)=>{g.fillStyle='#1d1612';g.fillRect(0,0,w,h);g.fillStyle='#e8b86a';g.fillRect(2,2,w-4,h-4);g.fillStyle='#f6d9a0';g.fillRect(3,3,8,h-6);g.fillStyle='#1d1612';g.fillRect(w/2-1,2,2,h-4);g.fillRect(2,h/2-1,w-4,2);g.fillStyle='#a8743a';g.fillRect(2,h-6,w-4,3);})},emis:[0,0,0,0,0,1]});
    box(cx,FY+2.6,16.6,3.0,0.12,0.8,'signGreen'); box(cx,FY+0.82,16.85,2.8,0.08,0.25,'darkwood'); }
  for(let x=8;x<=92;x+=6){ box(x+0.5,FY+2.2,16.82,0.2,0.3,0.2,'lampHead',{emis:true}); }
  // roof edge (stepped)
  // bushes along facade
  for(let x=25;x<=45;x+=3) box(x,FY,15.9,1.2,0.7,0.9,'green');
  for(let x=56;x<=88;x+=3) box(x,FY,15.9,1.2,0.7,0.9,'green');
}

// ===== the walk-in: sits behind To Go, door on the back room's west wall (same spot as the episodes, sized up for a fight) =====
export const WALKIN={x0:13,x1:25,z0:38,z1:47,door:[25.5,39]};
// ===== the back lot: dumpsters, a hoop, a ramp nobody approved, and one very small door =====
export const YARD={ramp:{x0:103.6,x1:107.4,z0:24,z1:31,h:1.55},hoop:{x:103.75,z:55.1,y:3.05},potty:{x:97.2,z:53.6},ladder:{x:93.35,z:24.5},goblin:{x:93,z:33},roof:6,shack:{x:60,z:44}};
function buildBackLot(){
  // chain-link fence round the edge
  const link=custom('chainlink',36,20,(g,w,h)=>{ g.clearRect(0,0,w,h); g.fillStyle='#9aa3a8'; for(let y=0;y<h;y++)for(let x=0;x<w;x++) if((x+y)%6===0||(x-y+600)%6===0) g.fillRect(x,y,1,1); g.fillStyle='#c4cbd0'; g.fillRect(0,0,w,1); g.fillRect(0,h-1,w,1); });
  const post=(x,z)=>box(x,FY,z,0.1,2.1,0.1,'pole'); for(let z=2;z<=56;z+=4){ post(117.9,z); if(z<56) box(117.9,FY+0.1,z+2,0.02,1.9,4,'steelD',{f:{px:link,nx:link}}); } for(let x=94;x<=117;x+=4){ post(x,56.9); if(x<116) box(x+2,FY+0.1,56.9,4,1.9,0.02,'steelD',{f:{pz:link,nz:link}}); }
  addSolid(117.8,1,118.4,57,FY,FY+2.2,'fence'); addSolid(93,56.8,118,57.4,FY,FY+2.2,'fence');
  // dumpsters
  for(const [z,c] of [[41.5,'green'],[45,'blue']]){ box(95.1,FY+0.12,z,1.9,1.25,2.9,c,{solid:'dump'}); box(95.1,FY+1.37,z,2.0,0.08,3.0,'blackP'); box(95.1,FY+1.45,z,0.5,0.05,0.12,'steelD'); for(const s of [-1,1]) box(95.1+0.99*0+1.0,FY+0.7,z+s*0.9,0.1,0.12,0.5,'steelD'); for(const a of [-0.7,0.7])for(const b of [-1.2,1.2]) box(95.1+a,FY,z+b,0.16,0.14,0.16,'rubber'); }
  // the ramp
  { const R=YARD.ramp,n=14,dz=(R.z1-R.z0)/n; for(let i=0;i<n;i++) box((R.x0+R.x1)/2,FY,R.z0+dz*(i+0.5),R.x1-R.x0,R.h*(i+0.5)/n,dz+0.01,'wood',{f:{py:custom('rampT',30,4,(g,w,h)=>{PAINT.wood(g,w,h);g.fillStyle='#e0b13a';g.fillRect(0,0,3,h);g.fillRect(w-3,0,3,h);})}}); box((R.x0+R.x1)/2,FY,R.z1+0.03,R.x1-R.x0,R.h,0.08,'darkwood',{f:{pz:sign('rampsign',38,15,signPaint([{t:'NOT',size:5},{t:'APPROVED',size:5}],'#e0b13a','#1d1a12','#1d1a12'))}}); }
  // hoop
  { const H=YARD.hoop; box(H.x,FY,H.z+1.1,0.18,3.5,0.18,'pole',{solid:'hoop'}); box(H.x,FY+3.2,H.z+0.75,0.12,0.12,0.7,'pole'); box(H.x,FY+2.95,H.z+0.42,1.75,1.1,0.06,'white',{f:{nz:sign('backboard',29,18,(g,w,h)=>{g.fillStyle='#f2f1ea';g.fillRect(0,0,w,h);g.fillStyle='#b3402c';g.fillRect(0,0,w,1);g.fillRect(0,h-1,w,1);g.fillRect(0,0,1,h);g.fillRect(w-1,0,1,h);g.fillRect(9,7,11,1);g.fillRect(9,14,11,1);g.fillRect(9,7,1,8);g.fillRect(19,7,1,8);})}}); for(const [a,b,w,d] of [[0,-0.27,0.6,0.05],[0,0.27,0.6,0.05],[-0.28,0,0.05,0.55],[0.28,0,0.05,0.55]]) box(H.x+a,FY+H.y,H.z+b,w,0.05,d,'orange'); for(const [a,b] of [[-0.2,-0.2],[0.2,-0.2],[-0.2,0.2],[0.2,0.2],[0,-0.24],[0,0.24],[-0.24,0],[0.24,0]]) box(H.x+a*0.9,FY+H.y-0.42,H.z+b*0.9,0.03,0.42,0.03,'white'); }
  // porta-potty
  { const T=YARD.potty; box(T.x,FY,T.z,1.5,2.5,1.5,'blue',{solid:'potty',f:{nz:custom('pottyF',25,42,(g,w,h)=>{PAINT.blue(g,w,h);g.fillStyle='#24497f';g.fillRect(4,4,17,36);g.fillStyle='#3a6cb8';g.fillRect(5,5,15,34);g.fillStyle='#16305a';for(let y=8;y<13;y+=2)g.fillRect(8,y,9,1);g.fillStyle='#d8dde2';g.fillRect(17,22,2,3);g.fillStyle='#5fbf4a';g.fillRect(16,18,4,2);})}}); box(T.x,FY+2.5,T.z,1.6,0.14,1.6,'white'); box(T.x+0.5,FY+2.64,T.z+0.4,0.14,0.4,0.14,'white'); }
  // ladder up to the roof
  { const L=YARD.ladder; for(const s of [-0.28,0.28]) box(L.x-0.1,FY,L.z+s,0.07,6.9,0.07,'steel'); for(let y=0.35;y<6.7;y+=0.38) box(L.x-0.1,FY+y,L.z,0.06,0.05,0.56,'steel'); }
  // back door
  box(93.1,FY+3.02,30,0.2,0.12,2.3,'black'); box(93.12,FY+3.2,30,0.14,0.42,1.3,'red',{f:{px:sign('exitS',26,8,signPaint([{t:'STAFF',size:6}],'#7d1f1a','#f6ead0'))},emis:[1,0,0,0,0,0]}); box(80.93,FY+3.05,30,0.1,0.4,1.2,'red',{f:{nx:sign('exitN',24,8,signPaint([{t:'EXIT',size:6}],'#7d1f1a','#ffe9c0'))},emis:[0,1,0,0,0,0]});
  // the small door
  { const D=YARD.goblin; box(D.x+0.05,FY,D.z,0.1,0.95,0.7,'darkwood',{f:{px:custom('gobdoor',12,16,(g,w,h)=>{PAINT.darkwood(g,w,h);g.fillStyle='#1a100a';g.fillRect(0,0,w,1);g.fillRect(0,0,1,h);g.fillRect(w-1,0,1,h);g.fillStyle='#2f5a2a';g.fillRect(2,2,w-4,h-3);g.fillStyle='#244720';g.fillRect(5,2,1,h-3);g.fillStyle='#e0b13a';g.fillRect(9,8,1,2);g.fillStyle='#120c08';g.fillRect(3,4,6,2);})}}); box(D.x+0.35,FY,D.z,0.5,0.02,0.7,'red'); }
  // pallets, crates, a bench by the back wall
  for(const [x,z,n] of [[94.6,37.5,3],[94.5,26.9,2]]) for(let i=0;i<n;i++) box(x,FY+i*0.16,z,1.2,0.13,1.2,'wood',{solid:i===n-1?'pallet':undefined}); box(94.4,FY+0.42,20.6,0.5,0.1,2.2,'wood'); for(const s of [-0.9,0.9]) box(94.4,FY,20.6+s,0.4,0.42,0.1,'black'); addSolid(94.1,19.5,94.7,21.7,FY,FY+0.5,'bench');
  for(const [x,z] of [[109.5,18],[109.5,46],[96,33]]){ box(x,FY,z,0.2,4.2,0.2,'pole',{solid:'lamp'}); box(x,FY+4.2,z,0.9,0.12,0.35,'pole'); box(x,FY+4.12,z,0.6,0.08,0.25,'lampHead',{emis:true}); POI.lamps.push([x,FY+3,z]); }
  // up on the roof: Weston's place
  { const r=FY+6,W=YARD.shack; box(W.x,r,W.z,1.7,1.05,1.7,'redD',{solid:'dog',f:{nz:custom('dogF',28,17,(g,w,h)=>{PAINT.redD(g,w,h);g.fillStyle='#120b08';g.fillRect(8,3,12,14);g.fillRect(9,2,10,1);})}}); box(W.x,r+1.05,W.z,1.9,0.14,1.0,'darkwood',{}); box(W.x,r+1.19,W.z,1.4,0.14,1.0,'darkwood'); box(W.x,r+1.33,W.z,0.7,0.14,1.0,'darkwood'); box(W.x,r+0.86,W.z-0.87,0.9,0.18,0.03,'white',{f:{nz:sign('wdog',18,4,signPaint([{t:'WESTON',size:4}],'#efe6cf','#3a1d12'))}}); box(W.x+1.7,r,W.z-0.9,0.5,0.14,0.5,'steel'); box(W.x+1.7,r+0.14,W.z-0.9,0.36,0.05,0.36,'food');
    for(const [x,z] of [[30,30],[74,28],[44,50]]){ box(x,r,z,2.6,1.3,2.0,'steel',{solid:'ac'}); box(x,r+1.3,z,1.4,0.1,1.4,'blackP'); for(let i=0;i<4;i++) box(x,r+0.25+i*0.25,z-1.02,2.2,0.08,0.05,'blackP'); } }
}
function buildWalkinBlocks(){
  fill(12,FY-1,37,25,FY+4,47,'coolwall'); fill(12,FY,37,25,FY,47,'coolwallf');
  for(let z=35;z<=36;z++) fill(25,FY,z,25,FY+3,z,'coolwall');
  fill(13,FY,38,24,FY+3,46,0); fill(13,FY-1,38,25,FY-1,46,'coolfloor'); fill(13,FY+4,38,24,FY+4,46,'coolceil');
  fill(25,FY,38,25,FY+2,39,0); fill(25,FY-1,40,25,FY-1,46,'coolwall');
  for(const [x,z] of [[22,40],[16,41],[19,45]]) set(x,FY+4,z,'light');
}
function crate(x,y,z,mat,fillMat,seed){ // slatted produce crate with contents
  box(x,y,z,0.78,0.06,0.56,mat); for(const dz of [-0.26,0.26]) for(const h of [0.08,0.24]) box(x,y+h,z+dz,0.78,0.12,0.04,mat);
  for(const dx of [-0.37,0.37]) box(x+dx,y+0.06,z,0.04,0.32,0.5,mat);
  const r=rng(seed); for(let i=0;i<8;i++) box(x-0.27+(i%4)*0.18,y+0.2+r()*0.05,z-0.12+Math.floor(i/4)*0.24,0.17,0.17,0.2,fillMat);
}
function keg(x,y,z){ box(x,y,z,0.5,0.7,0.36,'steel'); box(x,y+0.001,z,0.36,0.698,0.5,'steel'); for(const h of [0.12,0.52]) { box(x,y+h,z,0.54,0.05,0.4,'steelD'); box(x,y+h+0.002,z,0.4,0.046,0.54,'steelD'); } box(x,y+0.7,z,0.14,0.05,0.14,'blackP'); }
function iceBag(x,y,z,ry){ box(x,y,z,0.46,0.24,0.62,'iceBag',{ry,f:{py:custom('icebag',8,10,(g,w,h)=>{PAINT.iceBag(g,w,h);g.fillStyle='#2f6fc0';g.fillRect(1,3,6,4);g.fillStyle='#ffffff';g.fillRect(2,4,1,2);g.fillRect(4,4,1,2);g.fillRect(6,4,1,1);})}}); }
PAINT.iceBag=(g,w,h)=>{const r=rng(61);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=200+r()*50|0;g.fillStyle=`rgb(${v-26},${v-6},${Math.min(255,v+6)})`;g.fillRect(x,y,1,1);}};
PAINT.ice=(g,w,h)=>{const r=rng(62);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=215+r()*36|0;g.fillStyle=`rgb(${v-40},${v-8},255)`;g.fillRect(x,y,1,1);}};
PAINT.frost=(g,w,h)=>{const r=rng(63);g.clearRect(0,0,w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const d=Math.hypot((x-w/2)/(w/2),(y-h/2)/(h/2));if(r()<1.15-d){const v=232+r()*20|0;g.fillStyle=`rgb(${v-10},${v},255)`;g.fillRect(x,y,1,1);}}};
PAINT.steak=(g,w,h)=>{const r=rng(64);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const e=(x===0||y===0||x===w-1||y===h-1);const m=r()<0.16;g.fillStyle=e?'#f0ded2':m?'#e9b7ac':(r()<0.5?'#a92f33':'#b93b3c');g.fillRect(x,y,1,1);}};
PAINT.lettuceB=(g,w,h)=>{const r=rng(65);for(let y=0;y<h;y++)for(let x=0;x<w;x++){g.fillStyle=['#5fa043','#76b856','#4b8a37','#8fca6b'][r()*4|0];g.fillRect(x,y,1,1);}};
PAINT.tomB=(g,w,h)=>{const r=rng(66);for(let y=0;y<h;y++)for(let x=0;x<w;x++){g.fillStyle=(y===0&&r()<0.4)?'#3f7a2a':(r()<0.2?'#e0584a':'#c23329');g.fillRect(x,y,1,1);}};
PAINT.milk=(g,w,h)=>{g.fillStyle='#2b5fae';g.fillRect(0,0,w,h);g.fillStyle='#17376b';for(let y=2;y<h-1;y+=2)for(let x=1;x<w-1;x+=2)g.fillRect(x,y,1,1);};
function rackUnit(x0,z0,x1,z1,seed,axis){ // chrome shelving run with stock
  const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2; const lv=[0.12,0.95,1.78,2.55];
  for(const y of lv) box(cx,FY+y,cz,w,0.05,d,'steel');
  for(const px of [x0+0.04,x1-0.04]) for(const pz of [z0+0.04,z1-0.04]) box(px,FY,pz,0.07,2.6,0.07,'steelD');
  addSolid(x0,z0,x1,z1,FY,FY+2.6,'wshelf');
  const r=rng(seed); const L=axis==='x'?w:d; 
  lv.slice(0,3).forEach((y,li)=>{ let p=0.12; while(p<L-0.75){ const k=r(); const bw=0.78; const px=axis==='x'?x0+p+bw/2:cx, pz=axis==='x'?cz:z0+p+bw/2; const Y=FY+y+0.05;
      if(k<0.34){ const h=0.42+r()*0.2; box(px,Y,pz,axis==='x'?0.74:0.6,h,axis==='x'?0.6:0.74,r()<0.5?'card':'cardW'); if(r()<0.4) box(px,Y+h,pz,0.5,0.12,0.42,'black'); }
      else if(k<0.55&&axis==='x') crate(px,Y,pz,'wood','lettuceB',seed+p*10|0);
      else if(k<0.72&&axis==='x') crate(px,Y,pz,'wood','tomB',seed+p*10|0);
      else if(k<0.86){ box(px,Y,pz,0.6,0.42,0.6,'milk'); for(const [a,b] of [[-0.14,-0.14],[0.14,-0.14],[-0.14,0.14],[0.14,0.14]]) box(px+a,Y+0.42,pz+b,0.17,0.13,0.17,'white'); }
      else { box(px,Y,pz,0.42,0.36,0.42,'white'); box(px,Y+0.36,pz,0.46,0.05,0.46,'blue'); }
      p+=bw+0.07+r()*0.1; } });
}
function buildWalkin(){
  // steel skin over the To Go brick, inside the walk-in
  rackUnit(13.15,38.08,20.6,38.86,301,'x'); rackUnit(13.08,39.9,13.86,46.0,302,'z'); rackUnit(14.6,46.12,18.0,46.92,303,'x');
  // ice bag pile by the door
  for(const [x,y,z,a] of [[21.35,0,38.42,0.1],[21.95,0,38.44,-0.08],[22.55,0,38.42,0.06],[21.65,0.24,38.44,-0.12],[22.25,0.24,38.42,0.1],[21.95,0.48,38.44,0.04]]) iceBag(x,FY+y,z,a);
  addSolid(21.05,38,22.85,38.8,FY,FY+0.8,'icebags');
  // steak cart
  box(23.0,FY+0.78,46.35,1.9,0.06,0.85,'steel'); box(23.0,FY+0.2,46.35,1.8,0.04,0.78,'steelD'); for(const dx of [-0.86,0.86])for(const dz of [-0.34,0.34]) box(23+dx,FY,46.35+dz,0.07,0.78,0.07,'steelD');
  for(let i=0;i<5;i++) box(22.35+i*0.32,FY+0.84+(i%2)*0.002,46.3+(i%2?0.12:-0.1),0.42,0.11,0.3,'steak',{ry:(i-2)*0.25}); for(let i=0;i<3;i++) box(22.6+i*0.36,FY+0.955,46.3,0.42,0.11,0.3,'steak',{ry:0.5-i*0.4});
  for(let i=0;i<3;i++) box(22.4+i*0.6,FY+0.24,46.35,0.5,0.3,0.6,'card');
  addSolid(22.0,45.9,24.0,46.8,FY,FY+1,'cart');
  // kegs along the east wall
  for(const z of [42.4,43.05,43.7]) keg(24.62,FY,z); keg(24.62,FY+0.76,42.72); keg(24.62,FY+0.76,43.38); addSolid(24.3,42.1,25,44.0,FY,FY+1.5,'kegs');
  // stacked boxes in the corner
  box(24.4,FY,45.0,0.9,0.6,0.85,'card'); box(24.45,FY+0.6,45.02,0.8,0.55,0.75,'cardW',{ry:0.12}); box(24.4,FY+1.15,45.0,0.6,0.4,0.6,'card',{ry:-0.2}); addSolid(23.95,44.5,24.9,45.5,FY,FY+1.6,'boxes');
  // mop bucket
  box(24.45,FY+0.08,41.15,0.5,0.4,0.62,'yellow'); box(24.45,FY+0.48,41.0,0.5,0.22,0.24,'yellow'); for(const dx of [-0.18,0.18])for(const dz of [-0.24,0.24]) box(24.45+dx,FY,41.15+dz,0.07,0.08,0.07,'black');
  box(24.55,FY+0.2,41.22,0.05,1.75,0.05,'wood',{rz:-0.08,rx:0.05}); addSolid(24.15,40.8,24.85,41.5,FY,FY+1,'mop');
  // evaporator (fans are dynamic) + pipes + icicles
  box(13.55,FY+2.95,43.2,0.95,0.85,3.4,'steelD'); box(13.55,FY+2.88,43.2,0.8,0.07,3.2,'steel'); for(const z of [41.6,44.8]) box(13.4,FY+3.8,z,0.08,0.2,0.08,'steel');
  const r=rng(71); for(let i=0;i<14;i++){ const z=41.7+i*0.23,h=0.12+r()*0.3; box(13.98,FY+2.88-h,z,0.06,h,0.06,'ice'); box(13.98,FY+2.88-h-0.09,z,0.03,0.09,0.03,'ice'); }
  for(let i=0;i<26;i++){ const e=i%2, x=13.5+r()*11, z=e?38.95:46.02, h=0.1+r()*0.28; if(!e&&(x>22)) continue; box(x,FY+4-h,z,0.07,h,0.07,'ice'); box(x,FY+4-h-0.1,z,0.035,0.1,0.035,'ice'); }
  // meat rail
  box(18.6,FY+3.86,45.35,7.0,0.06,0.06,'steelD'); for(const x of [15.4,21.8]) box(x,FY+3.9,45.35,0.06,0.1,0.06,'steelD');
  // frost patches + mess from the scuffle (all sit at different heights so nothing flickers)
  let k=0; for(const [x,z,w,d] of [[15.2,39.6,1.6,1.1],[20.6,45.2,2.0,1.0],[14.8,45.0,1.5,1.2],[23.2,43.8,1.2,1.4],[17.2,40.2,1.8,0.9],[23.4,40.6,1.3,0.9]]) box(x,FY+0.004+0.003*k++,z,w,0.012,d,'frost');
  const q=rng(72); for(let i=0;i<26;i++){ const a=q()*6.283,R=2.5+q()*1.3; const x=18.9+Math.cos(a)*R*1.25,z=42.5+Math.sin(a)*R*0.95; if(x<14.2||x>24||z<39.2||z>45.8) continue; const m=['lettuceB','ice','ice','card','tomB'][q()*5|0]; const s=0.08+q()*0.1; box(x,FY+0.03,z,s*1.5,m==='card'?0.03:s,s*1.3,m,{ry:q()*3}); }
  box(21.6,FY+0.03,40.6,0.8,0.05,0.6,'wood',{ry:0.6}); box(21.0,FY+0.03,41.1,0.78,0.1,0.05,'wood',{ry:-0.4}); box(22.1,FY+0.03,41.0,0.6,0.1,0.05,'wood',{ry:1.2});
  // back-room side: door track, sign, thermometer, switch
  box(26.1,FY+3.06,38.0,0.14,0.14,4.3,'steelD'); 
  box(26.03,FY+1.75,40.75,0.05,0.5,0.95,'white',{f:{px:sign('wksign',30,16,(g,w,h)=>{g.fillStyle='#f4f2ea';g.fillRect(0,0,w,h);g.fillStyle='#a3282a';g.fillRect(0,0,w,6);pxText(g,'WALK-IN',w/2,-1,6,'#fff',700,'center');pxText(g,'KEEP',w/2,5,5,'#222',400,'center');pxText(g,'CLOSED',w/2,9,5,'#222',400,'center');})}});
  box(26.03,FY+1.25,40.55,0.06,0.3,0.42,'blackP',{f:{px:sign('thermo',12,8,(g,w,h)=>{g.fillStyle='#101418';g.fillRect(0,0,w,h);pxText(g,'36F',w/2,0,6,'#7fd4ff',400,'center');})},emis:[1,0,0,0,0,0]});
}

// ===== the room with the monitors: behind the closet door in Expo =====
export const LAIR={x:52,z:38.2};
function buildLairBlocks(){
  fill(47,FY-1,35,57,FY+4,42,'darkwood'); fill(48,FY,36,56,FY+3,41,0); fill(48,FY-1,36,56,FY-1,41,'blacktop'); fill(51,FY,35,52,FY+2,35,0);
}
function buildLair(){
  box(52,FY,41.45,8.0,0.8,0.8,'black'); box(52,FY+0.8,41.7,8.4,2.7,0.12,'blackP');
  for(let i=0;i<5;i++) box(49+i*1.5,FY+0.01,40.4-((i*3)%2)*0.3,0.08,0.02,1.2,'rubber',{ry:0.3*(i%3-1)});
  for(const [x,y] of [[49.3,0.82],[50.2,0.82],[54.6,0.82]]) { box(x,FY+y,41.2,0.12,0.2,0.09,'yellow'); box(x+0.02,FY+y+0.2,41.2,0.02,0.1,0.02,'white',{rz:-0.3}); }
  box(48.6,FY,37.2,0.9,0.9,0.9,'wood'); box(48.6,FY+0.9,37.2,0.6,0.3,0.5,'redD'); box(55.6,FY,36.9,0.8,1.2,0.8,'card');
}

// ===== the other Aspen Creek: a swamp out past the back wall. It shares the block grid, but you can only get there through a hole =====
export const SWAMP={x0:6,x1:74,z0:61,z1:81,walkZ:70.5,deck:[50,68]}; export const LANTERNS=[];
function buildSwampBlocks(){
  const r=rng(909); const wet=(x,z)=>Math.sin(x*0.31+z*0.17)*0.5+Math.sin(x*0.13-z*0.41+2)*0.5;
  fill(0,FY-1,58,119,FY-1,83,'moss'); fill(0,FY-2,58,119,FY-2,83,'mud');
  for(let x=4;x<78;x++)for(let z=61;z<=81;z++){ if(wet(x,z)>-0.62||Math.abs(z-70)<5){ set(x,FY-1,z,0); if(wet(x,z)>0.25&&Math.abs(z-70)>=5) set(x,FY-2,z,0),set(x,FY-3,z,'mud'); } }
  // boardwalk + deck
  fill(8,FY-1,69,50,FY-1,71,'plank'); fill(50,FY-1,65,68,FY-1,73,'plank'); for(let x=8;x<=68;x+=4) for(const z of [69,71]) if(get(x,FY-2,z)!==0) set(x,FY-2,z,'bark');
  // the little restaurant on stilts
  fill(48,FY-1,60,70,FY-1,65,'plank'); fill(48,FY,60,70,FY+3,63,'siding'); fill(48,FY,63,70,FY,63,'darkwood'); fill(47,FY+4,59,71,FY+4,65,'roof'); fill(48,FY+5,60,70,FY+5,63,'roof'); for(const x of [48,54,64,70]) fill(x,FY,63,x,FY+3,63,'bark'); fill(58,FY,63,60,FY+2,63,'darkwood');
  // cypress trees, thick at the edges so the world closes in
  const tree=(x,z,h,big)=>{ for(let y=FY-3;y<FY+h;y++){ set(x,y,z,'bark'); if(big){set(x+1,y,z,'bark');set(x,y,z+1,'bark');set(x+1,y,z+1,'bark');} } for(const [a,b] of [[-1,0],[2,0],[0,-1],[1,2],[0,2]]) if(big){ fill(x+a,FY-3,z+b,x+a,FY-1+((a*3+b)&1),z+b,'bark'); }
    const R=big?4:3; for(let dy=-1;dy<=2;dy++)for(let dx=-R;dx<=R;dx++)for(let dz=-R;dz<=R;dz++){ const q=Math.hypot(dx,dz*1.1)+Math.max(0,dy)*1.3+r()*1.1; if(q>R) continue; const X=x+dx,Y=FY+h-1+dy,Z=z+dz; if(Z<58||Z>83) continue; if(get(X,Y,Z)===0) set(X,Y,Z,'sleaf'); } };
  for(let x=2;x<80;x+=5) { tree(x+(r()*2|0),60,9+(r()*4|0),false); } for(let x=0;x<80;x+=5) tree(x+(r()*2|0),82,10+(r()*4|0),false);
  for(const [x,z,h] of [[13,64,11],[22,75,12],[30,63,10],[37,76,12],[44,64,11],[43,79,10],[74,66,12],[74,75,11],[2,66,12],[2,74,11],[29,79,11],[14,78,10],[78,70,12],[66,79,12]]) tree(x,z,h,true);
  for(let i=0;i<150;i++){ const x=4+(r()*74|0),z=61+(r()*21|0); if(get(x,FY,z)===0&&(get(x,FY-1,z)===B.moss)) set(x,FY,z,r()<0.75?'reed':'reed'); }
  for(let i=0;i<70;i++){ const x=6+(r()*66|0),z=[67,68,72,73,74,66][r()*6|0]; if(get(x,FY-1,z)===0&&(x<49||z>74)) { set(x,FY-1,z,'reed'); } }
}
function buildSwamp(st){ const keep=S; S=st;
  // rope rail posts + lanterns along the boardwalk
  for(let x=9;x<50;x+=5) for(const z of [69.12,71.88]){ box(x,FY,z,0.16,1.0,0.16,'wood'); box(x+2.5,FY+0.78,z,5.0,0.05,0.05,'cream'); if((x-9)%10===(z>70?5:0)){ box(x,FY+1.0,z,0.06,0.9,0.06,'wood'); box(x,FY+1.55,z,0.26,0.34,0.26,'lampHead',{emis:true}); box(x,FY+1.89,z,0.32,0.06,0.32,'iron'); LANTERNS.push([x,FY+1.7,z]); addLight(x,FY+1,z<70?70:70,11); } }
  addSolid(8,68.6,50,69.24,FY,FY+1,'rail'); addSolid(8,71.76,50,72.4,FY,FY+1,'rail');
  for(let x=51;x<=67;x+=4){ box(x,FY,73.85,0.16,1.0,0.16,'wood'); if(x<59||x>63) box(x+2,FY+0.78,73.85,4.0,0.05,0.05,'cream'); }
  // hanging sign, awning, windows, string lights
  box(59,FY+3.35,64.12,11.5,1.5,0.2,'darkwood',{f:{pz:sign('swsign',92,12,(g,w,h)=>{g.fillStyle='#16261d';g.fillRect(0,0,w,h);g.fillStyle='#8ab86a';g.fillRect(0,0,w,1);g.fillRect(0,h-1,w,1);pxText(g,'ASPEN CREEK',w/2,-0.4,8,'#f1e6c6',700,'center');pxText(g,'WAY DOWN SOUTH',w/2,7.4,4,'#9fe07a',700,'center');})},emis:[0,0,0,0,1,0]});
  for(const x of [51,55.6,62.6,67]) box(x,FY+1.0,64.03,1.9,1.35,0.08,'black',{f:{pz:custom('swwin',30,22,(g,w,h)=>{g.fillStyle='#1d1612';g.fillRect(0,0,w,h);g.fillStyle='#e8a04a';g.fillRect(2,2,w-4,h-4);g.fillStyle='#f6c878';g.fillRect(3,3,9,h-6);g.fillStyle='#1d1612';g.fillRect(w/2-1,2,2,h-4);g.fillRect(2,h/2-1,w-4,2);})},emis:[0,0,0,0,1,0]});
  box(59.5,FY,64.04,2.6,2.7,0.06,'wood'); box(59.5,FY,64.09,0.06,2.7,0.02,'black'); 
  const bulbs=['red','yellow','green','orange']; for(let i=0;i<34;i++){ const x=49+i*0.6,y=FY+3.0-0.35*Math.sin((i%8)/8*Math.PI); box(x,y,65.9,0.11,0.13,0.11,bulbs[i%4],{emis:true}); } for(const x of [49,53.8,58.6,63.4,68.2]) box(x,FY,65.9,0.12,3.05,0.12,'wood');
  for(const x of [52,58.6,65]){ LANTERNS.push([x,FY+2.6,66]); addLight(x,FY+2,67,12); }
  // deck clutter: crates, barrels, bait cooler, menu stand
  crate(50.9,FY,66.2,'wood','tomB',41); crate(50.9,FY+0.42,66.2,'wood','lettuceB',42); addSolid(50.4,65.8,51.4,66.6,FY,FY+1,'cr'); box(67.2,FY,66.4,0.8,1.0,0.8,'wood',{solid:'brl'}); box(67.2,FY+0.25,66.4,0.84,0.06,0.84,'iron'); box(67.2,FY+0.72,66.4,0.84,0.06,0.84,'iron');
  box(56.6,FY,66.3,0.08,1.3,0.08,'wood'); box(56.6,FY+0.9,66.36,0.9,1.0,0.06,'black',{f:{pz:sign('swmenu',14,16,(g,w,h)=>{g.fillStyle='#1b1d1c';g.fillRect(0,0,w,h);pxText(g,'SPECIAL',w/2,1,3,'#9fe07a',700,'center');pxText(g,'CATFISH',w/2,6,2.6,'#efe6cf',400,'center');pxText(g,'CATFISH',w/2,9,2.6,'#efe6cf',400,'center');pxText(g,'CATFISH',w/2,12,2.6,'#efe6cf',400,'center');})}});
  // moss hanging from the canopy, lily pads
  const r=rng(77); for(let i=0;i<120;i++){ const x=4+r()*72,z=61+r()*20,X=Math.floor(x),Z=Math.floor(z); let y=0; for(let k=FY+5;k<FY+16;k++) if(get(X,k,Z)===B.sleaf&&get(X,k-1,Z)===0){y=k;break;} if(!y) continue; const h=0.7+r()*2.0; box(x,y-h,z,0.09+r()*0.12,h,0.05,'moss',{ry:r()*3}); box(x+0.12,y-h*0.7,z+0.04,0.07,h*0.7,0.05,'moss',{ry:r()*3}); }
  for(let i=0;i<70;i++){ const x=6+r()*66,z=62+r()*18; if(get(Math.floor(x),FY-1,Math.floor(z))!==0) continue; const w=0.35+r()*0.35; box(x,FY-0.31+(i%5)*0.004,z,w,0.03,w,'green',{ry:r()*3}); if(r()<0.25) box(x,FY-0.28,z,0.12,0.1,0.12,'cream'); }
  S=keep; }
export {buildSwamp};
