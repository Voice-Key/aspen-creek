// Final picture: glow, cinematic focus, colour grade, vignette and fades. Falls back to a plain render on slow phones.
import * as THREE from 'three';
const VS=`varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }`;
const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)); quad.frustumCulled=false; const qs=new THREE.Scene(); qs.add(quad); const qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const mat=(u,fs)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:`varying vec2 vUv; ${fs}`,depthTest:false,depthWrite:false});
export function makePost(renderer){
  const gl=renderer.getContext(); const half=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')); const type=half?THREE.HalfFloatType:THREE.UnsignedByteType;
  const rt=(depth,samples)=>{ const t=new THREE.WebGLRenderTarget(4,4,{type,samples,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:depth}); t.texture.colorSpace=THREE.NoColorSpace; return t; };
  const P={on:true,glow:1,focus:0,near:2,far:9,warp:0,tint:new THREE.Vector3(1,1,1),sat:1.08,fade:0,flash:0,vig:0.42};
  let main=null; const a4=rt(false,0),b4=rt(false,0),a8=rt(false,0),b8=rt(false,0),a16=rt(false,0),b16=rt(false,0);
  const down=mat({t:{value:null},p:{value:new THREE.Vector2()}},`uniform sampler2D t;uniform vec2 p;void main(){gl_FragColor=(texture2D(t,vUv+p*vec2(-1,-1))+texture2D(t,vUv+p*vec2(1,-1))+texture2D(t,vUv+p*vec2(-1,1))+texture2D(t,vUv+p*vec2(1,1)))*0.25;}`);
  const bright=mat({t:{value:null},p:{value:new THREE.Vector2()}},`uniform sampler2D t;uniform vec2 p;void main(){vec3 c=(texture2D(t,vUv+p*vec2(-1,-1))+texture2D(t,vUv+p*vec2(1,-1))+texture2D(t,vUv+p*vec2(-1,1))+texture2D(t,vUv+p*vec2(1,1))).rgb*0.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(min(c*smoothstep(0.86,1.25,l),vec3(3.0)),1.0);}`);
  const blur=mat({t:{value:null},p:{value:new THREE.Vector2()}},`uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,vUv).rgb*0.227;c+=(texture2D(t,vUv+p*1.385).rgb+texture2D(t,vUv-p*1.385).rgb)*0.316;c+=(texture2D(t,vUv+p*3.231).rgb+texture2D(t,vUv-p*3.231).rgb)*0.0703;gl_FragColor=vec4(c,1.0);}`);
  const comp=mat({t:{value:null},d:{value:null},b:{value:null},g1:{value:null},g2:{value:null},glow:{value:1},focus:{value:0},fr:{value:new THREE.Vector2(2,9)},nf:{value:new THREE.Vector2(0.1,420)},warp:{value:0},tint:{value:P.tint},sat:{value:1},fade:{value:0},flash:{value:0},vig:{value:0.4},time:{value:0},asp:{value:1}},
    `uniform sampler2D t,d,b,g1,g2;uniform float glow,focus,warp,sat,fade,flash,vig,time,asp;uniform vec2 fr,nf;uniform vec3 tint;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){ vec2 uv=vUv; if(warp>0.001){vec2 q=(uv-0.5)*vec2(asp,1.0);float r=length(q);float a=warp*2.2*exp(-r*2.2);float c=cos(a),s=sin(a);q=mat2(c,-s,s,c)*q*(1.0-warp*0.35*exp(-r*3.0));uv=q/vec2(asp,1.0)+0.5;}
      vec3 c=texture2D(t,uv).rgb;
      if(focus>0.001){float z=texture2D(d,uv).x;float vz=nf.x*nf.y/(nf.y-z*(nf.y-nf.x));float k=clamp(max((vz-fr.y)/(fr.y*0.9),(fr.x-vz)/(fr.x*0.55)),0.0,1.0)*focus;c=mix(c,texture2D(b,uv).rgb,k);}
      c+=(texture2D(g1,uv).rgb*0.55+texture2D(g2,uv).rgb*0.65)*glow;
      c*=tint; float l=dot(c,vec3(0.3,0.59,0.11)); c=mix(vec3(l),c,sat); c=c/(1.0+max(c-0.82,0.0)*0.75); c=mix(c,c*c*(3.0-2.0*c),0.16);
      vec2 v=(vUv-0.5)*vec2(min(asp,1.35),min(1.0/asp,1.35)*0.86); c*=1.0-vig*smoothstep(0.30,0.95,length(v)*1.25);
      c+=flash; c*=1.0-fade; c+=(h(vUv*vec2(913.0,717.0)+fract(time))-0.5)*0.012; gl_FragColor=vec4(c,1.0);} `);
  const pass=(m,to)=>{ quad.material=m; renderer.setRenderTarget(to); renderer.render(qs,qc); };
  P.size=(w,h,dpr)=>{ if(main) { main.depthTexture?.dispose(); main.dispose(); } main=rt(true,dpr>=1.7?2:4); main.depthTexture=new THREE.DepthTexture(w,h); main.depthTexture.type=THREE.UnsignedIntType; main.setSize(w,h); const s=(t,k)=>t.setSize(Math.max(2,w/k|0),Math.max(2,h/k|0)); for(const t of[a4,b4])s(t,4); for(const t of[a8,b8])s(t,8); for(const t of[a16,b16])s(t,16); comp.uniforms.asp.value=w/h; };
  P.render=(scene,cam,time)=>{ const auto=renderer.autoClear; if(!P.on){ renderer.setRenderTarget(null); renderer.render(scene,cam); return; }
    renderer.setRenderTarget(main); renderer.clear(); renderer.render(scene,cam); renderer.autoClear=false; const W=main.width,H=main.height;
    down.uniforms.t.value=main.texture; down.uniforms.p.value.set(1/W,1/H); pass(down,a4);
    bright.uniforms.t.value=a4.texture; bright.uniforms.p.value.set(1/a4.width,1/a4.height); pass(bright,a8);
    const bl=(src,tmp,n)=>{ for(let i=0;i<n;i++){ blur.uniforms.t.value=src.texture; blur.uniforms.p.value.set(1/src.width,0); pass(blur,tmp); blur.uniforms.t.value=tmp.texture; blur.uniforms.p.value.set(0,1/src.height); pass(blur,src); } }; bl(a8,b8,1); down.uniforms.t.value=a8.texture; down.uniforms.p.value.set(1/a8.width,1/a8.height); pass(down,a16); bl(a16,b16,2);
    if(P.focus>0.01) bl(a4,b4,2);
    const u=comp.uniforms; u.t.value=main.texture; u.d.value=main.depthTexture; u.b.value=a4.texture; u.g1.value=a8.texture; u.g2.value=a16.texture; u.glow.value=P.glow; u.focus.value=P.focus; u.fr.value.set(P.near,P.far); u.nf.value.set(cam.near,cam.far); u.warp.value=P.warp; u.sat.value=P.sat; u.fade.value=P.fade; u.flash.value=P.flash; u.vig.value=P.vig; u.time.value=time; pass(comp,null); renderer.autoClear=auto; };
  return P; }

// one shadow map, used two ways: a soft overhead light normally, the flashlight beam in the dark
export function makeShadow(renderer,scene,LU,size=1024){
  const rt=new THREE.WebGLRenderTarget(size,size,{depthBuffer:true}); const d=new THREE.DepthTexture(size,size); d.type=THREE.UnsignedIntType; d.compareFunction=THREE.LessEqualCompare; d.minFilter=d.magFilter=THREE.LinearFilter; rt.depthTexture=d; LU.uSh.value=d;
  const mat=new THREE.ShaderMaterial({vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`void main(){gl_FragColor=vec4(1.0);}`,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1.6,polygonOffsetUnits:3}); mat.colorWrite=false;
  const o=new THREE.OrthographicCamera(-12,12,12,-12,0.5,48),p=new THREE.PerspectiveCamera(46,1,0.25,24); o.layers.set(1); p.layers.set(1); p.layers.enable(2); const dir=new THREE.Vector3(0.40,1,-0.30).normalize(); LU.uShL.value.copy(dir); const M=new THREE.Matrix4(),f=new THREE.Vector3(),r=new THREE.Vector3(),u=new THREE.Vector3();
  const S={on:true,strength:0.42,spot:null,focus:new THREE.Vector3(),half:12};
  let did=false; S.render=()=>{ if(!S.on&&did){ LU.uShK.value=0; return; } did=true; let cam; if(S.spot){ cam=p; p.position.copy(S.spot.pos); p.up.set(0,1,0); p.lookAt(f.copy(S.spot.pos).add(S.spot.dir)); LU.uShMode.value=1; LU.uShK.value=1; } else { cam=o; if(o.right!==S.half){o.left=o.bottom=-S.half;o.right=o.top=S.half;o.updateProjectionMatrix();} // snap to texels so edges do not crawl
      o.up.set(0,0,-1); r.crossVectors(o.up,dir).normalize(); u.crossVectors(dir,r); const tx=2*S.half/size; const a=Math.round(S.focus.dot(r)/tx)*tx,b=Math.round(S.focus.dot(u)/tx)*tx,c=S.focus.dot(dir); f.set(0,0,0).addScaledVector(r,a).addScaledVector(u,b).addScaledVector(dir,c); o.position.copy(f).addScaledVector(dir,22); o.lookAt(f); LU.uShMode.value=0; LU.uShK.value=S.strength; }
    cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); LU.uShM.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse); const ov=scene.overrideMaterial; scene.overrideMaterial=mat; renderer.setRenderTarget(rt); renderer.clear(); LU.uSh.value=null; renderer.render(scene,cam); LU.uSh.value=d; scene.overrideMaterial=ov; renderer.setRenderTarget(null); };
  return S; }
