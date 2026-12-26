export const clamp01=x=>Math.max(0,Math.min(1,x)), lerp=(a,b,u)=>a+(b-a)*u, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const smooth=u=>{u=clamp01(u);return u*u*(3-2*u)}, ramp=(t,a,b)=>clamp01((t-a)/(b-a));
export const win=(t,a,b,f=0.2)=>smooth(ramp(t,a,a+f))*(1-smooth(ramp(t,b-f,b)));
export const easeOut=u=>1-Math.pow(1-clamp01(u),3), easeIn=u=>Math.pow(clamp01(u),3);
export const backOut=u=>{u=clamp01(u);const c=1.7;return 1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2)};
export function angLerp(a,b,u){let d=((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;return a+d*u}
export function angDiff(a,b){return ((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI}
export function hash(n){const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}
export function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function track(keys,t){ if(t<=keys[0][0])return keys[0].slice(1);
 for(let i=0;i<keys.length-1;i++){const a=keys[i],b=keys[i+1]; if(t<=b[0]){const e=smooth((t-a[0])/Math.max(1e-6,b[0]-a[0])); return a.slice(1).map((v,j)=>lerp(v,b[j+1],e));}}
 return keys[keys.length-1].slice(1); }
export function hex(h){h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return[(n>>16)&255,(n>>8)&255,n&255]}
export const vnoise=(x,y,s)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;const h=(a,b)=>hash(a*57+b*131+s*17.3);
 const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return lerp(lerp(h(xi,yi),h(xi+1,yi),u),lerp(h(xi,yi+1),h(xi+1,yi+1),u),v)};