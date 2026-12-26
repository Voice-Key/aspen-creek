// Voxel grid, light (sky + block BFS), chunk mesher with AO + smooth light, shared shaders.
import * as THREE from 'three';
import {layer} from './tex.js?v=7a9d0426';

export const W=120,H=34,D=84;
export const grid=new Uint8Array(W*H*D);
export const sky=new Uint8Array(W*H*D), blk=new Uint8Array(W*H*D);
const idx=(x,y,z)=>x+W*(z+D*y);
export const inb=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<W&&y<H&&z<D;

// ---------- block registry ----------
export const B={}; export const REG=[null];
function reg(name,o){o.name=name;o.id=REG.length;REG.push(o);B[name]=o.id;
  const t=o.tex; o.top=layer(o.top||t); o.side=layer(o.side||t); o.bot=layer(o.bot||o.top_||t);
  if(o.opaque===undefined)o.opaque=!(o.cut||o.trans||o.cross); return o.id;}
reg('brick',{tex:'brick'}); reg('concrete',{tex:'concrete'}); reg('tile',{tex:'tile'}); reg('frp',{tex:'frp'});
reg('frpbase',{tex:'frpbase'}); reg('ceil',{tex:'ceil'}); reg('light',{tex:'lightpanel',emit:15,lum:true});
reg('steel',{tex:'steel'}); reg('darkwood',{tex:'darkwood'}); reg('blacktop',{tex:'blacktop'}); reg('plank',{tex:'plank'});
reg('stone',{tex:'stone'}); reg('cobble',{tex:'cobble'}); reg('mossy',{tex:'mossy'}); reg('stonebrick',{tex:'stonebrick'}); reg('deep',{tex:'deep'});
reg('grass',{tex:'grass_side',top:'grass_top',bot:'dirt'}); reg('dirt',{tex:'dirt'}); reg('asphalt',{tex:'asphalt'}); reg('sidewalk',{tex:'sidewalk'});
reg('log',{tex:'log_side',top:'log_top',bot:'log_top'}); reg('leaves',{tex:'leaves',cut:true}); reg('glass',{tex:'glass',trans:true});
reg('roof',{tex:'roof'}); reg('veneer',{tex:'veneer'}); reg('siding',{tex:'siding'}); reg('cobweb',{tex:'cobweb',cross:true});
reg('trim',{tex:'trim'}); reg('dfloor',{tex:'dungeonfloor'}); reg('lamp',{tex:'lamp',emit:15,lum:true}); reg('line',{tex:'paint_line'});
reg('coolwall',{tex:'coolwall'}); reg('coolwallf',{tex:'coolwallf'}); reg('coolfloor',{tex:'coolfloor'}); reg('coolceil',{tex:'coolceil'});
reg('bars',{tex:'bars',cut:true}); reg('mud',{tex:'mud'}); reg('moss',{tex:'mud',top:'mosst',bot:'mud'}); reg('reed',{tex:'reed',cross:true}); reg('bark',{tex:'bark',top:'log_top',bot:'log_top'}); reg('sleaf',{tex:'sleaf',cut:true}); reg('cream',{tex:'cream'});

export function set(x,y,z,id){ if(inb(x,y,z)) grid[idx(x,y,z)]=typeof id==='string'?B[id]:id; }
export function get(x,y,z){ return inb(x,y,z)?grid[idx(x,y,z)]:0; }
export function fill(x0,y0,z0,x1,y1,z1,id){ for(let y=Math.min(y0,y1);y<=Math.max(y0,y1);y++)for(let z=Math.min(z0,z1);z<=Math.max(z0,z1);z++)for(let x=Math.min(x0,x1);x<=Math.max(x0,x1);x++)set(x,y,z,id); }
export const opaqueAt=(x,y,z)=>{const b=get(x,y,z);return b>0&&REG[b].opaque};
export const solidAt=(x,y,z)=>{const b=get(x,y,z);return b>0&&!REG[b].cross};
// extra (non-block) light emitters
export const extraLights=[]; export function addLight(x,y,z,l){extraLights.push([Math.floor(x),Math.floor(y),Math.floor(z),l]);}

export function computeLight(){
  sky.fill(0); blk.fill(0); const q=[];
  for(let z=0;z<D;z++)for(let x=0;x<W;x++){let l=15;for(let y=H-1;y>=0;y--){const b=get(x,y,z);if(b&&REG[b].opaque){l=0;}else if(b&&REG[b].cut)l=Math.max(0,l-2);
    sky[idx(x,y,z)]=l; if(l>0)q.push(x,y,z);} }
  const spread=(arr,q)=>{let h=0;const N=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
    while(h<q.length){const x=q[h++],y=q[h++],z=q[h++];const l=arr[idx(x,y,z)];if(l<=1)continue;
      for(const n of N){const a=x+n[0],b=y+n[1],c=z+n[2];if(!inb(a,b,c)||opaqueAt(a,b,c))continue;const i=idx(a,b,c);if(arr[i]<l-1){arr[i]=l-1;q.push(a,b,c);}}}};
  spread(sky,q);
  const q2=[]; const N=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  for(let y=0;y<H;y++)for(let z=0;z<D;z++)for(let x=0;x<W;x++){const b=get(x,y,z);if(b&&REG[b].emit){const e=REG[b].emit;
    for(const n of N){const a=x+n[0],bb=y+n[1],c=z+n[2];if(inb(a,bb,c)&&!opaqueAt(a,bb,c)){const i=idx(a,bb,c);if(blk[i]<e-1){blk[i]=e-1;q2.push(a,bb,c);}}}}}
  for(const [x,y,z,l] of extraLights){if(!inb(x,y,z))continue;const i=idx(x,y,z);if(blk[i]<l){blk[i]=l;q2.push(x,y,z);}}
  spread(blk,q2);
}
export function lightAt(x,y,z){ // smooth-ish sample for entities, 0..1
  let s=0,b=0,n=0; for(const [dx,dy,dz] of [[0,0,0],[0,1,0]]){const X=Math.floor(x+dx),Y=Math.floor(y+dy),Z=Math.floor(z+dz);if(!inb(X,Y,Z)||opaqueAt(X,Y,Z))continue;s=Math.max(s,sky[idx(X,Y,Z)]);b=Math.max(b,blk[idx(X,Y,Z)]);n++;}
  if(!n){s=0;b=8;} return [s/15,b/15]; }

// ---------- shared lighting uniforms ----------
export const LU={ uDay:{value:1}, uSkyTint:{value:new THREE.Vector3(1,1,1)}, uBlkTint:{value:new THREE.Vector3(1.17,1.07,0.93)},
  uAmb:{value:new THREE.Vector3(0.05,0.05,0.06)}, uFog:{value:new THREE.Vector3(0.7,0.8,0.95)}, uFogR:{value:new THREE.Vector2(60,160)},
  uPL:{value:Array.from({length:8},()=>new THREE.Vector4(0,-999,0,1))}, uPC:{value:Array.from({length:8},()=>new THREE.Vector3())},
  uGrade:{value:new THREE.Vector3(1,1,1)},
  uColdA:{value:new THREE.Vector2(13,38)}, uColdB:{value:new THREE.Vector2(25.2,47)}, uColdMul:{value:1},
  uPow:{value:1}, uLum:{value:1}, uWet:{value:0}, uT:{value:0}, uSh:{value:null}, uShM:{value:new THREE.Matrix4()}, uShK:{value:0}, uShMode:{value:0}, uShL:{value:new THREE.Vector3(0,1,0)}, uSpP:{value:new THREE.Vector3()}, uSpD:{value:new THREE.Vector3(0,0,1)}, uSpC:{value:new THREE.Vector3()}, uRim:{value:new THREE.Vector3(0,0,0)} };
const LIGHT_GLSL=`
uniform float uDay; uniform vec3 uSkyTint,uBlkTint,uAmb,uFog,uGrade; uniform vec2 uFogR; uniform vec4 uPL[8]; uniform vec3 uPC[8]; uniform vec2 uColdA,uColdB; uniform float uColdMul,uPow,uLum,uWet,uT,uShK,uShMode; uniform mat4 uShM; uniform highp sampler2DShadow uSh; uniform vec3 uShL,uSpP,uSpD,uSpC,uRim;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float shadowAt(vec3 wp,vec3 n){ vec4 q=uShM*vec4(wp+n*0.05,1.0); if(q.w<=0.0) return 1.0; vec3 p=q.xyz/q.w*0.5+0.5; if(p.x<=0.0||p.x>=1.0||p.y<=0.0||p.y>=1.0||p.z>=1.0) return 1.0; float r=1.15/1024.0; p.z-=uShMode>0.5?0.00045:0.0010;
  float s=texture(uSh,vec3(p.xy+vec2(-r,-r*0.4),p.z))+texture(uSh,vec3(p.xy+vec2(r*0.4,-r),p.z))+texture(uSh,vec3(p.xy+vec2(r,r*0.4),p.z))+texture(uSh,vec3(p.xy+vec2(-r*0.4,r),p.z)); s*=0.25; float e=smoothstep(0.0,0.07,min(min(p.x,1.0-p.x),min(p.y,1.0-p.y))); return mix(1.0,s,e); }
float coldAt(vec3 p){ vec2 a=smoothstep(uColdA-0.6,uColdA+0.1,p.xz),b=1.0-smoothstep(uColdB-0.1,uColdB+0.9,p.xz); return a.x*a.y*b.x*b.y; }
float curveL(float l){float c=l/(4.0-3.0*l); return mix(c,1.0-pow(1.0-l,3.0),0.62);}
vec3 lightCol(float s,float b,vec3 wp,vec3 n){ vec3 bt=mix(uBlkTint,vec3(0.77,0.98,1.17)*uColdMul,coldAt(wp)); vec3 c=max(uSkyTint*curveL(s)*uDay, bt*curveL(b)*uPow)+uAmb; float sh=1.0; if(uShK>0.0){ sh=shadowAt(wp,n); if(uShMode<0.5) c*=1.0-uShK*(1.0-sh)*smoothstep(0.0,0.35,dot(n,uShL)); }
  if(uSpC.x+uSpC.y>0.001){ vec3 d=wp-uSpP; float q=length(d); d/=max(q,0.001); float cone=smoothstep(0.80,0.93,dot(d,uSpD)); float nd=clamp(dot(n,-d),0.0,1.0)*0.85+0.15; float f=clamp(1.0-q/23.0,0.0,1.0)*mix(0.60,1.0,smoothstep(0.8,5.5,q)); c+=uSpC*cone*nd*f*f*(uShMode>0.5?sh:1.0); }
  for(int i=0;i<8;i++){ vec3 d=uPL[i].xyz-wp; float dist=length(d); float f=clamp(1.0-dist/uPL[i].w,0.0,1.0); float nd=dot(n,d/max(dist,0.001))*0.5+0.6; c+=uPC[i]*f*f*clamp(nd,0.2,1.0);} return c; }
vec3 finish(vec3 col,float depth){ col=mix(col,vec3(0.62,0.80,0.96)*uColdMul,coldAt(vWP)*clamp(depth*0.016,0.0,0.18)); col*=uGrade; float f=clamp((depth-uFogR.x)/(uFogR.y-uFogR.x),0.0,1.0); return mix(col,uFog,f); }`;
const VS_COMMON=`varying vec3 vWP; varying float vDepth;`;

export function blockMaterial(tex,translucent=false){
  return new THREE.ShaderMaterial({ uniforms:Object.assign({uTex:{value:tex}},LU), transparent:translucent, depthWrite:!translucent,
    vertexShader:`attribute float aLayer; attribute vec4 aL; varying vec2 vUv; varying float vLayer; varying vec4 vL; varying vec3 vN; ${VS_COMMON}
      void main(){vUv=uv;vLayer=aLayer;vL=aL;vN=normal;vec4 wp=modelMatrix*vec4(position,1.0);vWP=wp.xyz;vec4 mv=viewMatrix*wp;vDepth=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`precision highp sampler2DArray; uniform sampler2DArray uTex; varying vec2 vUv; varying float vLayer; varying vec4 vL; varying vec3 vN; ${VS_COMMON} ${LIGHT_GLSL}
      void main(){ vec4 t=texture(uTex,vec3(vUv,vLayer)); if(t.a<${translucent?'0.02':'0.5'}) discard;
        vec3 c; if(vL.y>1.5){c=t.rgb*mix(vec3(1.22,1.18,1.08),vec3(0.92,1.10,1.28)*uColdMul,coldAt(vWP))*uLum+t.rgb*0.05;} else { vec3 lc=lightCol(vL.x,vL.y,vWP,vN); c=t.rgb*lc*vL.z*vL.w;
          if(vN.y>0.5){ vec3 V=normalize(cameraPosition-vWP); float fr=pow(1.0-clamp(V.y,0.0,1.0),4.0); c+=lc*fr*0.20*vL.z*max(vL.y*uPow,vL.x*0.35);
            if(uWet>0.001&&vL.x>0.3){ float pud=smoothstep(0.46,0.60,vn(vWP.xz*0.33)*0.65+vn(vWP.xz*1.4)*0.35); float w=uWet*smoothstep(0.3,0.9,vL.x)*(0.40+0.60*pud); c*=1.0-0.42*w; vec2 rp=vec2(vn(vWP.xz*11.0+uT*2.3)-0.5,vn(vWP.xz*11.0-uT*1.9+7.0)-0.5)*mix(0.16,0.05,pud); vec3 R=reflect(-V,normalize(vec3(rp.x,1.0,rp.y))); float F=0.05+0.95*pow(1.0-clamp(V.y,0.0,1.0),5.0); c+=uFog*F*w*0.85; vec3 R2=normalize(vec3(R.x,R.y*0.34,R.z));
              for(int i=0;i<8;i++){ vec3 l=uPL[i].xyz-vWP; float dl=length(l); l=normalize(vec3(l.x,l.y*0.34,l.z)); c+=uPC[i]*pow(max(dot(R2,l),0.0),90.0)*clamp(1.0-dl/(uPL[i].w*3.0),0.0,1.0)*w*2.6; } } } }
        gl_FragColor=vec4(finish(c,vDepth),${translucent?'t.a':'1.0'}); }`});
}
// props (atlas, per-vertex light attr aL = sky,blk,emissive,unused)
export function propMaterial(tex){
  return new THREE.ShaderMaterial({ uniforms:Object.assign({uTex:{value:tex}},LU),
    vertexShader:`attribute vec4 aL; varying vec2 vUv; varying vec4 vL; varying vec3 vN; ${VS_COMMON}
      void main(){vUv=uv;vL=aL;vN=normalize(mat3(modelMatrix)*normal);vec4 wp=modelMatrix*vec4(position,1.0);vWP=wp.xyz;vec4 mv=viewMatrix*wp;vDepth=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform sampler2D uTex; varying vec2 vUv; varying vec4 vL; varying vec3 vN; ${VS_COMMON} ${LIGHT_GLSL}
      void main(){ vec4 t=texture2D(uTex,vUv); if(t.a<0.5) discard; vec3 n=normalize(vN);
        float sh = abs(n.y)>0.6 ? (n.y>0.0?1.0:0.55) : mix(0.62,0.82,abs(n.z)/(abs(n.x)+abs(n.z)+0.001));
        vec3 c = vL.z>0.5 ? t.rgb*(1.16*uLum+0.05) : t.rgb*lightCol(vL.x,vL.y,vWP,n)*sh;
        gl_FragColor=vec4(finish(c,vDepth),1.0); }`});
}
// entities: uniform light per object
export function entityMaterial(map,opts={}){
  const m=new THREE.ShaderMaterial({ uniforms:Object.assign({uTex:{value:map},uS:{value:1},uB:{value:0},uHurt:{value:0},uEmit:{value:opts.emit||0},uAlpha:{value:1}},LU),
    transparent:!!opts.transparent, side:opts.side||THREE.FrontSide,
    vertexShader:`varying vec2 vUv; varying vec3 vN; ${VS_COMMON}
      void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 wp=modelMatrix*vec4(position,1.0);vWP=wp.xyz;vec4 mv=viewMatrix*wp;vDepth=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform sampler2D uTex; uniform float uS,uB,uHurt,uEmit,uAlpha; varying vec2 vUv; varying vec3 vN; ${VS_COMMON} ${LIGHT_GLSL}
      void main(){ vec4 t=texture2D(uTex,vUv); if(t.a<0.5) discard; vec3 n=normalize(vN);
        float sh = abs(n.y)>0.6 ? (n.y>0.0?1.0:0.55) : mix(0.62,0.82,abs(n.z)/(abs(n.x)+abs(n.z)+0.001));
        vec3 c=t.rgb*mix(lightCol(uS,uB,vWP,n)*sh,vec3(1.12),uEmit); { vec3 V=normalize(cameraPosition-vWP); float rf=pow(1.0-clamp(dot(V,n),0.0,1.0),3.0); c+=uRim*rf*(0.35+0.65*max(n.y,0.0))*(t.rgb*0.6+0.4); } c=mix(c,c*vec3(1.6,0.35,0.35),uHurt);
        gl_FragColor=vec4(finish(c,vDepth),uAlpha); }`});
  return m;
}

// ---------- mesher ----------
const FACES=[ // normal, corners (relative), uv per corner
  {n:[1,0,0],c:[[1,0,1],[1,0,0],[1,1,0],[1,1,1]]}, {n:[-1,0,0],c:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]},
  {n:[0,1,0],c:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]]}, {n:[0,-1,0],c:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]},
  {n:[0,0,1],c:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]}, {n:[0,0,-1],c:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]]} ];
const UVS=[[0,0],[1,0],[1,1],[0,1]]; const AOV=[0.42,0.6,0.8,1];
const SHADE=[0.6,0.6,1,0.5,0.8,0.8];
export function buildMeshes(blockTex,scene){
  const matO=blockMaterial(blockTex,false), matT=blockMaterial(blockTex,true); const group=new THREE.Group();
  const CS=16;
  const ZE=[0,16,32,48,58,71,D]; for(let ci=0;ci<ZE.length-1;ci++)for(let cx=0;cx<W;cx+=CS){ const cz=ZE[ci],ce=ZE[ci+1];
    const A={o:{p:[],uv:[],l:[],L:[],n:[],i:[]},t:{p:[],uv:[],l:[],L:[],n:[],i:[]}};
    for(let y=0;y<H;y++)for(let z=cz;z<ce;z++)for(let x=cx;x<Math.min(W,cx+CS);x++){
      const id=get(x,y,z); if(!id)continue; const R=REG[id]; const T=R.trans?A.t:A.o;
      if(R.cross){ const i0=idx(x,y,z); const s=sky[i0]/15,b=blk[i0]/15;
        for(const q of [[[0.15,0,0.15],[0.85,0,0.85],[0.85,1,0.85],[0.15,1,0.15]],[[0.85,0,0.15],[0.15,0,0.85],[0.15,1,0.85],[0.85,1,0.15]]]){
          for(const dup of [0,1]){const base=T.p.length/3;const qq=dup?[q[1],q[0],q[3],q[2]]:q;
            qq.forEach((c,k)=>{T.p.push(x+c[0],y+c[1],z+c[2]);T.uv.push(UVS[k][0],UVS[k][1]);T.l.push(R.side);T.L.push(s,b,1,0.85);T.n.push(0,1,0);});
            T.i.push(base,base+1,base+2,base,base+2,base+3);} }
        continue; }
      for(let f=0;f<6;f++){ const F=FACES[f],n=F.n; const nx=x+n[0],ny=y+n[1],nz=z+n[2]; const nb=get(nx,ny,nz);
        if(nb){const NR=REG[nb]; if(NR.opaque)continue; if(nb===id&&(R.cut||R.trans))continue;}
        const tl=f===2?R.top:(f===3?R.bot:R.side); const base=T.p.length/3; const aos=[];
        const front=inb(nx,ny,nz)?idx(nx,ny,nz):-1; const fs=front>=0?sky[front]:15, fb=front>=0?blk[front]:0;
        for(let k=0;k<4;k++){const c=F.c[k];
          // tangent offsets for this corner
          const t1=[0,0,0],t2=[0,0,0]; let ax=0;
          for(let a=0;a<3;a++){ if(n[a]!==0)continue; const off=c[a]===1?1:-1; if(ax===0){t1[a]=off;ax=1;}else t2[a]=off; }
          const s1=opaqueAt(nx+t1[0],ny+t1[1],nz+t1[2]),s2=opaqueAt(nx+t2[0],ny+t2[1],nz+t2[2]),cc=opaqueAt(nx+t1[0]+t2[0],ny+t1[1]+t2[1],nz+t1[2]+t2[2]);
          const ao=(s1&&s2)?0:3-(s1+s2+cc); aos.push(ao);
          let ss=fs,bb=fb,cnt=1; for(const [o,isO] of [[t1,s1],[t2,s2],[[t1[0]+t2[0],t1[1]+t2[1],t1[2]+t2[2]],cc&&!(s1&&s2)]]){ if(isO)continue; const X=nx+o[0],Y=ny+o[1],Z=nz+o[2]; if(!inb(X,Y,Z))continue; const ii=idx(X,Y,Z); ss+=sky[ii];bb+=blk[ii];cnt++; }
          T.p.push(x+c[0],y+c[1],z+c[2]); T.uv.push(UVS[k][0],UVS[k][1]); T.l.push(tl);
          if(R.lum) T.L.push(1,2,1,1); else T.L.push(ss/cnt/15,bb/cnt/15,AOV[ao],SHADE[f]); T.n.push(n[0],n[1],n[2]); }
        if(aos[0]+aos[2]<aos[1]+aos[3]) T.i.push(base+1,base+2,base+3,base+1,base+3,base); else T.i.push(base,base+1,base+2,base,base+2,base+3);
      } }
    for(const key of ['o','t']){const T=A[key]; if(!T.i.length)continue; const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(T.p,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(T.uv,2));
      g.setAttribute('aLayer',new THREE.Float32BufferAttribute(T.l,1)); g.setAttribute('aL',new THREE.Float32BufferAttribute(T.L,4)); g.setAttribute('normal',new THREE.Float32BufferAttribute(T.n,3));
      g.setIndex(T.i); g.computeBoundingSphere(); const m=new THREE.Mesh(g,key==='o'?matO:matT); if(key==='t')m.renderOrder=5; else m.layers.enable(2); m.userData.swamp=cz>=58; group.add(m);}
  }
  scene.add(group); return group;
}
// ray march through voxel grid (for camera collision / LOS). returns true if blocked
export function segBlocked(a,b,step=0.15,pad=0){ const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]; const L=Math.hypot(dx,dy,dz); const n=Math.ceil(L/step);
  for(let i=1;i<n;i++){const u=i/n; if(L*u<pad||L*(1-u)<pad)continue; if(opaqueAt(Math.floor(a[0]+dx*u),Math.floor(a[1]+dy*u),Math.floor(a[2]+dz*u)))return true;} return false; }
