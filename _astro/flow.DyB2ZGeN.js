import{n as e,t}from"./frame.-Mk2kN-p.js";var n=`
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`,r=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;      // backing-store pixels
uniform float uTime;    // seconds (frozen under reduced motion)
uniform vec2 uP;        // light / pointer position, host uv (0..1, y up)
uniform vec2 uPV;       // pointer velocity, uv per second (smoothed)
uniform float uLight;   // strength of the visitor's light (0..1)
uniform float uSway;    // scroll velocity, screen heights per second (smoothed, signed)
uniform vec3 uA0; uniform vec3 uA1; uniform vec3 uA2; uniform vec3 uA3;  // palette A: deep, body, warm, highlight
uniform vec3 uB0; uniform vec3 uB1; uniform vec3 uB2; uniform vec3 uB3;  // palette B
uniform float uMix;     // A -> B
uniform vec4 uK;        // material: frequency, stretch / fibre width, wave, curl
uniform vec4 uL;        // gloss, intensity, speed, angle
uniform vec4 uQ;        // quiet zone (uv x0, y0, x1, y1): the copy reads there
uniform float uQA;      // how quiet
uniform float uScroll;  // scroll since the canvas joined this host (screen heights): depth layers drift at their own rates
uniform vec4 uM;        // hair material: highlight ribbons, their breadth, lowlights, fibre contrast

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float quiet(vec2 uv) {
  vec2 a = smoothstep(uQ.xy - 0.1, uQ.xy + 0.08, uv);
  vec2 b = smoothstep(uQ.zw + 0.1, uQ.zw - 0.08, uv);
  return a.x * a.y * b.x * b.y;
}
vec3 dither(vec3 c) { return c + (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * (1.5 / 255.0); }
`,i={silk:r+`
const vec3 CRIMSON = vec3(0.6, 0.045, 0.11); // deeper than the strand's red: the strand stays the brightest red on stage
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * asp, uv.y);
  float t = uTime * uL.z;
  vec3 c0 = mix(uA0, uB0, uMix), c1 = mix(uA1, uB1, uMix), c2 = mix(uA2, uB2, uMix), c3 = mix(uA3, uB3, uMix);
  float qz = 1.0 - quiet(uv) * uQA;

  float ca = cos(uL.w), sa = sin(uL.w);
  vec2 q = mat2(ca, sa, -sa, ca) * (p - vec2(asp * 0.5, 0.5) + vec2(0.0, uScroll * 0.035));
  q.y /= uK.y;
  q *= uK.x * 2.3;
  vec2 w = vec2(noise(q * 0.6 + vec2(0.0, t * 0.11)), noise(q * 0.6 + vec2(7.3, 2.1) - t * 0.09)) - 0.5;
  q += w * uK.w * 2.4;

  float h = 0.0; vec2 g = vec2(0.0);
  vec2 k = vec2(2.6, 0.5 * uK.z);
  float ph = dot(k, q) + t * 0.42; h += sin(ph); g += cos(ph) * k;
  k = vec2(3.5, -1.2 * uK.z); ph = dot(k, q) - t * 0.31 + 1.3; h += 0.55 * sin(ph); g += 0.55 * cos(ph) * k;
  k = vec2(0.9, 2.2) * uK.z; ph = dot(k, q) + t * 0.23 + 4.0; h += 0.4 * sin(ph); g += 0.4 * cos(ph) * k;
  k = vec2(8.5, 0.4); ph = dot(k, q) + w.x * 5.0; h += 0.1 * sin(ph); g += 0.1 * cos(ph) * k;

  vec3 n = normalize(vec3(-g * 0.42, 1.0));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 Lk = normalize(vec3(0.78, 0.5, 0.38));
  vec2 dp = (uP - uv) * vec2(asp, 1.0);
  vec3 Lp = normalize(vec3(dp * 1.8, 0.42));
  float near = exp(-dot(dp, dp) * 2.2);
  float dk = max(dot(n, Lk), 0.0), dpl = max(dot(n, Lp), 0.0);
  float hk = max(dot(n, normalize(Lk + V)), 0.0), hp = max(dot(n, normalize(Lp + V)), 0.0);
  // satin: a broad sheen and a narrow glint along the crests
  float sk = pow(hk, uL.x) * 0.6 + pow(hk, uL.x * 5.0) * 0.9;
  float sp = pow(hp, uL.x * 0.8) * 0.6 + pow(hp, uL.x * 4.0) * 0.9;
  float fold = clamp(0.5 + h * 0.26, 0.0, 1.0);

  vec3 col = mix(c0, c1, smoothstep(0.0, 0.85, dk)) * (0.55 + 0.8 * fold);
  col += c2 * dpl * near * 0.55 * uLight;
  col += c3 * (sk * 0.3 + sp * near * uLight * 0.7);

  // the travelling crimson light: grazes the folds, with its own sheen
  vec2 lc = vec2(asp * (0.52 + 0.36 * sin(uTime * 0.061 + 1.1) * cos(uTime * 0.0237)), 0.5 + 0.3 * sin(uTime * 0.0443 + 0.4));
  vec2 dc = (lc - p);
  vec3 Lc = normalize(vec3(dc * 1.7, 0.45));
  float nearC = exp(-dot(dc, dc) * 2.6);
  float hc = max(dot(n, normalize(Lc + V)), 0.0);
  col += CRIMSON * (max(dot(n, Lc), 0.0) * 0.12 + pow(hc, uL.x * 1.3) * 0.3) * nearC * (0.5 + 0.5 * qz);

  // mid: broad light and shade drifting across
  float veil = noise(p * 0.85 + vec2(uTime * 0.019, -uTime * 0.014 + uScroll * 0.09));
  col *= mix(0.78, 1.14, smoothstep(0.22, 0.82, veil));

  // near: silk filaments in front, out of focus (the wider, the nearer and the softer), drifting faster with the scroll
  vec2 r = mat2(ca, sa, -sa, ca) * (p - vec2(asp * 0.5, 0.5));
  r.y += uScroll * 0.16;
  float fil = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float f1 = 1.9 + fi * 0.8, f2 = 4.1 - fi * 0.9;
    float x0 = -0.62 + fi * 0.56 + 0.14 * sin(uTime * (0.041 + fi * 0.013) + fi * 2.1);
    float ph = r.y * f1 + uTime * (0.17 + fi * 0.045) + fi * 1.7;
    float ph2 = r.y * f2 - uTime * (0.1 + fi * 0.027) + fi;
    float a1 = 0.085 + 0.03 * fi;
    float x = x0 + a1 * sin(ph) + 0.03 * sin(ph2);
    float dx = a1 * f1 * cos(ph) + 0.03 * f2 * cos(ph2);
    float d = (r.x - x) * inversesqrt(1.0 + dx * dx);
    float w = fi == 0.0 ? 0.0045 : (fi == 1.0 ? 0.016 : 0.032);
    float glint = pow(0.5 + 0.5 * sin(r.y * 2.4 - uTime * (0.33 + fi * 0.07) + fi * 2.3), 4.0);
    fil += exp(-d * d / (w * w)) * (0.2 + 0.8 * glint) * sqrt(0.0045 / w);
  }
  col += mix(c3, CRIMSON * 1.6, 0.3 + 0.3 * nearC) * fil * 0.16 * qz;

  float vig = smoothstep(1.3, 0.2, length((uv - vec2(0.55, 0.55)) * vec2(asp, 1.0) * 0.85));
  col *= mix(0.45, 1.0, vig);
  col = mix(col, c0, quiet(uv) * uQA);
  // the exposure breathes, slowly and slightly
  col *= 1.0 + 0.035 * sin(uTime * 0.31) * sin(uTime * 0.19 + 1.7);
  gl_FragColor = vec4(dither(col * uL.y), 1.0);
}
`,hair:r+`
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * asp, uv.y);
  float t = uTime * uL.z;
  float along = 1.0 - uv.y;

  float lowN = noise(vec2(p.x * 1.4 + 3.0, t * 0.06));
  float phase = p.y * 6.5 * uK.x + lowN * 3.5 + t * 0.55;
  float amp = uK.z * 0.05 * (0.3 + 0.7 * along);
  float cph = p.y * 22.0 + lowN * 9.0 + t * 0.3;
  float camp = uK.w * 0.016 * along;
  float x = p.x + amp * sin(phase) + camp * sin(cph);
  float dxdy = amp * cos(phase) * 6.5 * uK.x + camp * 22.0 * cos(cph);
  float sw = uSway * 0.06 * along * along;
  x += sw * sin(p.y * 2.5 + t * 0.8);
  vec2 dp = p - vec2(uP.x * asp, uP.y);
  float f = exp(-dot(dp, dp) / 0.02) * uLight;
  x += sign(dp.x) * f * 0.022 + uPV.x * f * 0.035;
  dxdy += uPV.x * f * 0.4;

  float zs = 0.95 * cos(p.y * 3.2 + 0.4 + lowN * 1.3) + 0.4 * cos(p.y * 8.5 + x * 2.0);
  vec3 T = normalize(vec3(dxdy, 1.0, zs));

  float fx = x * uRes.y / uK.y;
  float n1 = noise(vec2(fx, p.y * 2.0));
  float n3 = noise(vec2(fx * 2.3 + 5.0, p.y * 3.0));
  float n2 = noise(vec2(fx * 0.18 + 11.0, p.y * 0.6 + 2.0));
  float fib = n1 * 0.45 + n3 * 0.25 + n2 * 0.3;
  float occ = smoothstep(0.12, 0.9, fib);

  float wpos = uMix * 1.6 - 0.3;
  float m = smoothstep(wpos + 0.22, wpos - 0.22, along + (n2 - 0.5) * 0.25);
  vec3 r0 = mix(uA0, uB0, m), r1 = mix(uA1, uB1, m), r2 = mix(uA2, uB2, m), r3 = mix(uA3, uB3, m);
  float paint = smoothstep(0.5, 0.85, noise(vec2(fx * 0.045 + 3.0, p.y * 0.25)));
  vec3 base = mix(r0, r1, smoothstep(0.02, 0.5, along));
  base = mix(base, r2, smoothstep(0.42, 1.05, along + paint * 0.4));
  float band = noise(vec2(fx * 0.026 / uM.y + 7.0, p.y * 0.16 + 1.0));
  float hi = smoothstep(0.56, 0.8, band) * uM.x * smoothstep(0.08, 0.7, along + (n2 - 0.5) * 0.3);
  float lo = smoothstep(0.44, 0.16, band) * uM.z;
  base = mix(base, mix(r2, r3, 0.3), hi * 0.85);
  base *= 1.0 - lo * 0.42 * (0.6 + 0.4 * along);

  vec2 lp = vec2(uP.x * asp, uP.y) - p;
  vec3 L = normalize(vec3(lp * 0.9 + vec2(0.2, 0.45), 0.75));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float th = dot(T, H);
  float s1 = pow(sqrt(max(0.0, 1.0 - th * th)), uL.x);
  vec3 T2 = normalize(T + vec3(0.0, 0.0, 0.32));
  float th2 = dot(T2, H);
  float s2 = pow(sqrt(max(0.0, 1.0 - th2 * th2)), uL.x * 0.3);
  float tl = dot(T, L);
  float diff = 0.3 + 0.7 * sqrt(max(0.0, 1.0 - tl * tl));

  vec3 col = base * diff * mix(1.0, 0.22 + 0.78 * occ, uM.w);
  col += r3 * s1 * (0.25 + 0.75 * occ) * 0.85 * (1.0 + hi * 0.4);
  col += base * s2 * 0.75 * occ;
  float vig = smoothstep(1.35, 0.25, length((uv - 0.5) * vec2(asp, 1.0) * 0.9));
  col *= mix(0.5, 1.0, vig);
  col = mix(col, col * 0.3, quiet(uv) * uQA);
  gl_FragColor = vec4(dither(col * uL.y), 1.0);
}
`,ember:r+`
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * asp, uv.y);
  float t = uTime * uL.z;
  vec3 c0 = mix(uA0, uB0, uMix), c1 = mix(uA1, uB1, uMix), c2 = mix(uA2, uB2, uMix), c3 = mix(uA3, uB3, uMix);

  vec2 q = p * uK.x;
  float n = noise(q + vec2(t * 0.05, -t * 0.07)) * 0.62 + noise(q * 2.2 + vec2(-t * 0.06, -t * 0.11) + 4.0) * 0.38;
  vec2 r = vec2(p.x + p.y * 0.42, p.y);
  float lowN = noise(vec2(r.x * 1.1, t * 0.04));
  float sx = r.x + sin(r.y * 2.6 + t * 0.35 + lowN * 5.0) * 0.07 * uK.z;
  float fx = sx * uRes.y / uK.y;
  float fib = noise(vec2(fx, r.y * 0.9 - t * 0.18)) * 0.7 + noise(vec2(fx * 0.2 + 9.0, r.y * 0.5 - t * 0.12)) * 0.3;
  float lines = smoothstep(0.6, 0.97, fib);

  float rise = (1.0 - uv.y) * 0.65 + n * 0.6;
  vec3 col = mix(c0, c1, smoothstep(0.15, 1.1, rise));
  col += c2 * smoothstep(0.5, 1.0, n) * 0.6 * (1.0 - uv.y * 0.55);
  col += c3 * lines * (0.18 + 0.5 * smoothstep(0.35, 0.9, n)) * uK.w;
  vec2 dp = (uP - uv) * vec2(asp, 1.0);
  col += c2 * exp(-dot(dp, dp) * 3.5) * 0.3 * uLight;
  float vig = smoothstep(1.4, 0.3, length((uv - vec2(0.5, 0.35)) * vec2(asp, 1.0) * 0.8));
  col *= mix(0.55, 1.0, vig);
  col = mix(col, c0 * 0.9, quiet(uv) * uQA);
  gl_FragColor = vec4(dither(col * uL.y), 1.0);
}
`},a=e=>{let t=parseInt(e.slice(1),16);return[(t>>16&255)/255,(t>>8&255)/255,(t&255)/255]},o=(e,t,n)=>e+(t-e)*n,s=e=>e*e*(3-2*e),c=[{res:1,idleFps:30},{res:.8,idleFps:30},{res:.64,idleFps:30},{res:.5,idleFps:24}],l=[2,2,2,2],u=[`uA0`,`uA1`,`uA2`,`uA3`],d=[`uB0`,`uB1`,`uB2`,`uB3`],f=[0,1,0,1],p=e=>[...e.m??f],m=[],h=new URLSearchParams(location.search).get(`nowebgl`)!==`1`&&null,g=matchMedia(`(prefers-reduced-motion: reduce)`).matches,_=!1,v=matchMedia(`(hover: none), (pointer: coarse)`).matches,y=class{canvas=document.createElement(`canvas`);gl;buf=null;progs=new Map;host=null;raf=0;lost=!1;q=+!!v;lastDraw=0;lastTick=0;t=7;activeUntil=0;samples=[];stableWins=0;lastChange=0;pTarget=[.62,.62];pCur=[.62,.62];pWeight=0;pLastMove=-1e9;pv=[0,0];sway=0;swayTarget=0;lastScrollY=scrollY;lastScrollT=performance.now();scroll0=scrollY;kk=[0,0,0,0];ll=[0,0,0,0];mm=[0,0,0,0];constructor(){let e=this.canvas.getContext(`webgl`,{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1,preserveDrawingBuffer:!1,powerPreference:`default`})??null;if(!e)throw Error(`no WebGL`);this.gl=e,this.canvas.className=`flow-canvas`,this.canvas.setAttribute(`aria-hidden`,`true`),this.init(),this.canvas.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),this.lost=!0,this.stop()},!1),this.canvas.addEventListener(`webglcontextrestored`,()=>{this.lost=!1,this.progs.clear(),this.init(),this.kick()},!1),new ResizeObserver(()=>{this.resize(),this.drawNow()}).observe(this.canvas),document.addEventListener(`visibilitychange`,()=>{document.hidden||this.kick()}),v||addEventListener(`pointermove`,e=>this.onPointer(e),{passive:!0}),addEventListener(`scroll`,()=>this.onScroll(),{passive:!0})}init(){let e=this.gl;this.buf=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.buf),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW)}program(e){let t=this.progs.get(e);if(t)return t;let r=this.gl,a=(e,t)=>{let n=r.createShader(e);if(r.shaderSource(n,t),r.compileShader(n),!r.getShaderParameter(n,r.COMPILE_STATUS))throw Error(r.getShaderInfoLog(n)??`shader`);return n},o=r.createProgram();if(r.attachShader(o,a(r.VERTEX_SHADER,n)),r.attachShader(o,a(r.FRAGMENT_SHADER,i[e])),r.bindAttribLocation(o,0,`aPos`),r.linkProgram(o),!r.getProgramParameter(o,r.LINK_STATUS))throw Error(r.getProgramInfoLog(o)??`link`);let s={p:o,u:Object.fromEntries([`uRes`,`uTime`,`uP`,`uPV`,`uLight`,`uSway`,`uA0`,`uA1`,`uA2`,`uA3`,`uB0`,`uB1`,`uB2`,`uB3`,`uMix`,`uK`,`uL`,`uQ`,`uQA`,`uScroll`,`uM`].map(e=>[e,r.getUniformLocation(o,e)]))};return this.progs.set(e,s),s}attach(e){this.host!==e&&(this.host=e,this.scroll0=scrollY,this.canvas.classList.remove(`on`),e.el.prepend(this.canvas),this.resize(),this.drawNow(),this.kick())}detach(){this.host=null,this.stop()}resize(){let e=this.host;if(!e)return;let t=this.canvas.clientWidth,n=this.canvas.clientHeight,r=e.opts.res*c[this.q].res*Math.min(1.5,devicePixelRatio||1),i=Math.max(1,Math.round(t*r)),a=Math.max(1,Math.round(n*r));(this.canvas.width!==i||this.canvas.height!==a)&&(this.canvas.width=i,this.canvas.height=a),e.quiet=e.opts.quiet?.(t,n)??l}kick(t=!1){t&&(this.activeUntil=performance.now()+700),!this.host||this.lost||document.hidden||(g||_?this.drawNow():this.raf||(this.lastTick=0,this.raf=1,e(this.frame)))}stop(){this.raf&&t(this.frame),this.raf=0}frame=t=>{if(this.raf=0,!this.host||this.lost||document.hidden||g||_)return;let n=t<this.activeUntil||this.transitioning(t),r=n?60:c[this.q].idleFps;if(t-this.lastDraw>=1e3/r-3){let e=t-this.lastDraw;this.draw(t),n&&e<250&&this.govern(e,t)}this.raf=1,e(this.frame)};transitioning(e){let t=this.host;return!!t&&(t.dur>0&&e-t.t0<t.dur*1e3||!!t.next)}govern(e,t){if(this.samples.push(e),this.samples.length<40)return;let n=this.samples.sort((e,t)=>e-t),r=n[20],i=n[36];this.samples.length=0,t-this.lastChange<2500||((r>21||i>30)&&this.q<c.length-1?(this.q++,this.stableWins=0,this.lastChange=t,this.resize()):r<17.5&&i<20?++this.stableWins>=5&&this.q>+!!v&&(this.q--,this.stableWins=0,this.lastChange=t,this.resize()):this.stableWins=0)}onPointer(e){let t=this.host;if(!t)return;let n=t.el.getBoundingClientRect();if(e.clientY<n.top||e.clientY>n.bottom)return;let r=(e.clientX-n.left)/n.width,i=1-(e.clientY-n.top)/n.height;this.pTarget=[r,i],this.pLastMove=performance.now(),this.kick(!0)}onScroll(){let e=performance.now(),t=scrollY,n=Math.max(8,e-this.lastScrollT)/1e3;this.swayTarget=Math.max(-3,Math.min(3,(t-this.lastScrollY)/innerHeight/n)),this.lastScrollY=t,this.lastScrollT=e,this.host&&this.kick(!0)}drawNow(){this.host&&!this.lost&&this.draw(performance.now())}draw(e){let t=this.host,n=this.gl,r=this.lastTick?Math.min(.1,(e-this.lastTick)/1e3):0;this.lastTick=e,this.lastDraw=e;let i=!(g||_);i&&(this.t+=r);let a=this.t*.6,c=[.58+.28*Math.sin(a*.21),.6+.2*Math.sin(a*.33+1.3)],l=+(e-this.pLastMove<4e3);this.pWeight+=(l-this.pWeight)*(i?1-Math.exp(-(l?4:.6)*r):1);let f=o(c[0],this.pTarget[0],this.pWeight),p=o(c[1],this.pTarget[1],this.pWeight),m=i?1-Math.exp(-5*r):1,h=this.pCur[0],y=this.pCur[1];if(this.pCur[0]+=(f-this.pCur[0])*m,this.pCur[1]+=(p-this.pCur[1])*m,r>0){let e=1-Math.exp(-6*r);this.pv[0]+=((this.pCur[0]-h)/r-this.pv[0])*e,this.pv[1]+=((this.pCur[1]-y)/r-this.pv[1])*e}if(e-this.lastScrollT>120&&(this.swayTarget=0),this.sway+=(this.swayTarget-this.sway)*(i?1-Math.exp(-3*r):0),t.next&&t.dur>0&&e-t.t0>=t.dur*1e3){let e=t.next;t.next=null,w(t,e.look,e.seconds)}let b=t.mix,x=this.kk,S=this.ll,C=this.mm,T=t.dur>0?s(Math.min(1,(e-t.t0)/(t.dur*1e3))):1;t.dur>0&&(b=T);for(let e=0;e<4;e++)x[e]=o(t.k0[e],t.k1[e],T),S[e]=o(t.l0[e],t.l1[e],T),C[e]=o(t.m0[e],t.m1[e],T);let{p:E,u:D}=this.program(t.mode);n.viewport(0,0,this.canvas.width,this.canvas.height),n.useProgram(E),n.bindBuffer(n.ARRAY_BUFFER,this.buf),n.enableVertexAttribArray(0),n.vertexAttribPointer(0,2,n.FLOAT,!1,0,0),n.uniform2f(D.uRes,this.canvas.width,this.canvas.height),n.uniform1f(D.uTime,this.t),n.uniform2f(D.uP,this.pCur[0],this.pCur[1]),n.uniform2f(D.uPV,Math.max(-2,Math.min(2,this.pv[0])),Math.max(-2,Math.min(2,this.pv[1]))),n.uniform1f(D.uLight,v?.55:.45+.55*this.pWeight),n.uniform1f(D.uSway,this.sway);for(let e=0;e<4;e++){let r=t.a[e],i=t.b[e];n.uniform3f(D[u[e]],r[0],r[1],r[2]),n.uniform3f(D[d[e]],i[0],i[1],i[2])}n.uniform1f(D.uMix,b),n.uniform1f(D.uScroll,(scrollY-this.scroll0)/innerHeight),n.uniform4f(D.uK,x[0],x[1],x[2],x[3]),n.uniform4f(D.uL,S[0],S[1],S[2],S[3]),n.uniform4f(D.uM,C[0],C[1],C[2],C[3]),n.uniform4f(D.uQ,t.quiet[0],t.quiet[1],t.quiet[2],t.quiet[3]),n.uniform1f(D.uQA,t.opts.qa??.7),n.drawArrays(n.TRIANGLES,0,3),this.canvas.classList.contains(`on`)||requestAnimationFrame(()=>this.canvas.classList.add(`on`))}stats(){return{q:this.q,w:this.canvas.width,h:this.canvas.height,mode:this.host?.mode,raf:!!this.raf}}},b=null;function x(){if(h===!1)return;let e=null;for(let t of m)t.visible>0&&(!e||t.visible>e.visible)&&(e=t);if(!e)h?.detach();else{if(!h)try{h=new y,window.__flow=h}catch{h=!1;for(let e of m)e.el.classList.add(`flow-off`);return}try{h.attach(e)}catch(e){console.info(`[flow] off:`,e),h=!1;for(let e of m)e.el.classList.add(`flow-off`)}}}var S=(e,t)=>e.b.every((e,n)=>{let r=a(t.c[n]);return e[0]===r[0]&&e[1]===r[1]&&e[2]===r[2]}),C=e=>{let t=e.dur>0?s(Math.min(1,(performance.now()-e.t0)/(e.dur*1e3))):e.mix,n=e.dur>0?t:1;return{a:e.a.map((n,r)=>n.map((n,i)=>o(n,e.b[r][i],t))),k:e.k0.map((t,r)=>o(t,e.k1[r],n)),l:e.l0.map((t,r)=>o(t,e.l1[r],n)),m:e.m0.map((t,r)=>o(t,e.m1[r],n))}};function w(e,t,n){let r=C(e);e.a=r.a,e.k0=r.k,e.l0=r.l,e.m0=r.m,e.b=t.c.map(a),e.k1=[...t.k],e.l1=[...t.l],e.m1=p(t),e.mix=0,g||_||n<=0?(e.a=e.b.map(e=>[...e]),e.k0=[...e.k1],e.l0=[...e.l1],e.m0=[...e.m1],e.dur=0,e.mix=1):(e.t0=performance.now(),e.dur=n)}var T=.8;function E(e,t){let n=t.look.c.map(a),r={el:e,opts:t,a:n,b:n.map(e=>[...e]),mix:1,k0:[...t.look.k],k1:[...t.look.k],l0:[...t.look.l],l1:[...t.look.l],m0:p(t.look),m1:p(t.look),t0:0,dur:0,next:null,quiet:l,visible:0,mode:t.mode};return m.push(r),h===!1&&e.classList.add(`flow-off`),b??=new IntersectionObserver(e=>{for(let t of e){let e=m.find(e=>e.el===t.target);e&&(e.visible=t.isIntersecting?t.intersectionRect.height:0)}x()},{threshold:[0,.05,.25,.5,.75,1]}),b.observe(e),{el:e,setLook(e,t=1.4){let n=S(r,e)&&r.k1.every((t,n)=>t===e.k[n]),i=performance.now(),a=r.dur>0?(i-r.t0)/(r.dur*1e3):1;if(r.mode===`hair`&&a<1&&!(g||_)&&t>0){if(r.next=n?null:{look:e,seconds:t},(1-a)*r.dur>T){let e=T/(1-a);r.t0=i-a*e*1e3,r.dur=e}}else{if(r.next=null,n)return;w(r,e,t)}h&&h.host===r&&h.kick(!0)},scrub(e,t,n){r.next=null,r.a=e.c.map(a),r.b=t.c.map(a),r.dur=0,r.mix=Math.max(0,Math.min(1,n));let i=s(r.mix);r.k1=e.k.map((e,n)=>o(e,t.k[n],i)),r.l1=e.l.map((e,n)=>o(e,t.l[n],i));let c=p(e),l=p(t);r.m1=c.map((e,t)=>o(e,l[t],i)),r.m0=[...r.m1],h&&h.host===r&&h.kick(!0)}}}function D(e){_=e,h&&h.kick()}matchMedia(`(prefers-reduced-motion: reduce)`).addEventListener(`change`,e=>{g=e.matches,h&&h.kick()}),new URLSearchParams(location.search).get(`motion`)===`reduce`&&(g=!0);export{D as flowCalm,E as flowHost};