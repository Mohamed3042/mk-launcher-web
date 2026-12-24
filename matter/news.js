// The news: something behind the skin writes to him. The words of the headline (real text, any length, laid out by the page) push the skin out from behind; what he rubs goes back in.
// Passes: letters -> soft blocks (once for each headline) | each frame: obstacle, membrane x STEPS, folds, all heights, shadow, light. Lengths are CSS px, y up, z towards the eye.
// The page gives (room): sheet() -> { em, items, short }, wiped(), pressed(x, y), turned(+1 or -1). It calls write() when the words changed.
const N = `float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } vec2 hash2(vec2 p){ vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
vec4 bic(sampler2D t, vec2 uv){ vec2 sz=vec2(textureSize(t,0)); vec2 p=uv*sz-.5, i=floor(p), f=p-i, f2=f*f, f3=f2*f; vec2 w0=(1.-3.*f+3.*f2-f3)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3; vec2 g0=w0+w1, g1=w2+w3, a=(i-.5+w1/g0)/sz, b=(i+1.5+w3/g1)/sz;
 return (texture(t,a)*g0.x+texture(t,vec2(b.x,a.y))*g1.x)*g0.y+(texture(t,vec2(a.x,b.y))*g0.x+texture(t,b)*g1.x)*g1.y; }
`, IO = `in vec2 uv; out vec4 o; `;
// r letters blurred, g when each letter comes, b how hard it pushes (both carried by the blur)
const BLUR = IO + `uniform sampler2D a; uniform vec2 dir; uniform float first; vec4 S(vec2 p){ vec4 c=texture(a,p); return first>.5?vec4(c.r,c.g,c.b,1.):c; } void main(){ vec4 s=vec4(0); float w=0.; for(int i=-7;i<=7;i++){ float k=exp(-float(i*i)/14.); s+=S(uv+dir*float(i))*k; w+=k; } o=s/w; }`;
// one letter as the skin takes it: a round crest all along the stroke, never a flat face. r height 0..1, g time, b force, a how deep inside a word
const BLOCK = IO + `uniform sampler2D fine, wide; void main(){ vec4 f=texture(fine,uv), w=texture(wide,uv); float b=(1.-exp(-2.6*pow(f.r,1.45)))*1.08; /* a thin bar comes out nearly as far as a thick one, where strokes meet nothing swells */ o=vec4(b, w.g/max(w.r,1e-3), w.b/max(w.r,1e-3), w.r); }`;
const RISE = `float rise(float t){ return t<=0.?0.:1.-exp(-5.2*t)*(cos(9.5*t)+.55*sin(9.5*t)); }
float push(vec4 l, vec4 a){ float late=a.x-l.g*a.y; return rise(late)*(.86+.24*l.b)*(1.-a.z); } // a: seconds since it began, how long the writing takes, sunk 0..1
`;
const OBST = IO + RISE + `uniform sampler2D A, B, W; uniform vec4 ta, tb; uniform float amp, lod, press; uniform vec2 wiped; uniform vec4 hand; uniform vec2 size;
void main(){ vec4 a=textureLod(A,uv,lod), b=textureLod(B,uv,lod); float w=texture(W,uv).r; float ha=a.r*push(a,ta)*(1.-w*wiped.x), hb=b.r*push(b,tb)*(1.-w*wiped.y); vec2 q=uv*size-hand.xy; float in_=max(b.a*step(0.,tb.x),a.a*(1.-ta.z)); o=vec4(max(max(ha,hb)*.80-.02,0.)*amp*(1.+press), hand.w>0.?-hand.w+dot(q,q)/(2.*hand.z):1e4, mix(1.,9.,smoothstep(.015,.16,in_))+7.*smoothstep(.86,.97,b.b)*step(.02,b.a),1); } // z: between the letters and in their holes the wall sucks hard, so they stay deep; outside the skin stands like a tent`;
// height kept as (coarse, rest) so that half floats are enough
const SIM = IO + `uniform sampler2D S, O; uniform float c2, k, damp; float H(ivec2 c){ c=clamp(c,ivec2(0),textureSize(S,0)-1); vec4 s=texelFetch(S,c,0); return s.x+s.y; } float V(ivec2 c){ return texelFetch(S,clamp(c,ivec2(0),textureSize(S,0)-1),0).z; }
void main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec4 s=texelFetch(S,c,0); float h=s.x+s.y, v=s.z; v+=.16*(V(c+ivec2(1,0))+V(c-ivec2(1,0))+V(c+ivec2(0,1))+V(c-ivec2(0,1))-4.*v); /* thick: it swallows short waves */ float lap=((H(c+ivec2(1,0))+H(c-ivec2(1,0))+H(c+ivec2(0,1))+H(c-ivec2(0,1)))*4.+H(c+ivec2(1,1))+H(c-ivec2(1,1))+H(c+ivec2(1,-1))+H(c+ivec2(-1,1))-20.*h)/6.;
 vec4 ob=texelFetch(O,c,0); v=(v+c2*lap-k*ob.z)*damp; h+=v; if(h<0.){ h=0.; v=0.; } if(h<ob.x){ h=ob.x; v=max(v,0.)*.2; } if(h>ob.y){ h=mix(h,ob.y,.30); v*=.6; } float hi=floor(h*4.)*.25; o=vec4(hi,h-hi,v,1); }`;
// the membrane without its grid: five by five cells smoothed, height and slope
const SLOPE = IO + `uniform sampler2D S; uniform float cell; float H(ivec2 d){ ivec2 c=clamp(ivec2(gl_FragCoord.xy)+d,ivec2(0),textureSize(S,0)-1); vec4 s=texelFetch(S,c,0); return s.x+s.y; }
void main(){ float w[5]=float[5](1.,4.,6.,4.,1.), e=0., x=0., y=0.; for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ float k=w[i+2]*w[j+2]/256., h=H(ivec2(i,j)); e+=k*h; x+=k*h*float(i); y+=k*h*float(j); } o=vec4(e,x/cell,y/cell,1); }`;
// a tension fold: a thin ridge from one corner of a letter to a corner of the next, or out into the slack skin where it runs out. Laid once for each headline, the highest wins
const FOLD_VS = `#version 300 es
precision highp float; in vec4 at, line, how; uniform vec2 size; flat out vec4 L, H; flat out vec2 W; out vec2 P; void main(){ P=at.xy; W=at.zw; L=line; H=how; gl_Position=vec4(at.xy/size*2.-1.,0.,1.); }`;
const FOLD = `flat in vec4 L, H; flat in vec2 W; in vec2 P; out vec4 o; void main(){ vec2 d=L.zw-L.xy; float len=length(d); d/=len; vec2 q=P-L.xy; float f=dot(q,d)/len; if(f<=0.||f>=1.) discard; float side=dot(q,vec2(-d.y,d.x))-W.x*4.*f*(1.-f)-W.x*.35*sin(f*9.+H.y*20.); bool both=H.z>.5;
 float wide=W.y*(both?.55+.45*abs(2.*f-1.):.30+.70*sin(3.14159*min(1.,.10+f*.75))), u=abs(side)/wide; if(u>=1.) discard; float c=1.-(sqrt(u*u+.012)-.1095)/.8965; c=clamp(c,0.,1.); c*=c; float al=both?smoothstep(0.,.14,f)*smoothstep(1.,.86,f)*(1.-.4*sin(3.14159*f)):smoothstep(0.,.12,f)*pow(1.-f,1.3), h=H.x*c*al; o=vec4(h,step(1e-4,h)*H.y,0.,1.); }`;
const COMPOSE = IO + N + RISE + `uniform sampler2D F, A, B, W, FA, FB; uniform vec4 ta, tb; uniform float amp, px, em, press; uniform vec2 size, wiped;
 float hA(vec2 u){ vec4 a=textureLod(A,u,0.), b=textureLod(B,u,0.); float w=texture(W,u).r; return max(max(a.r*push(a,ta)*(1.-w*wiped.x), b.r*push(b,tb)*(1.-w*wiped.y)),0.); }
 float hF(vec2 u){ vec4 a=texture(FA,u), b=texture(FB,u); float w=texture(W,u).r; return a.r*rise(ta.x-a.g*ta.y-.06)*(1.-ta.z)*(1.-w*wiped.x)+b.r*rise(tb.x-b.g*tb.y-.06)*(1.-w*wiped.y); }
void main(){ vec4 f=bic(F,uv); vec2 e=vec2(px)/size, X=vec2(e.x,0), Y=vec2(0,e.y); float k=amp*(1.+press), hf=hA(uv)*k, m=amp*.20, con=smoothstep(-m,m,hf-f.x)*smoothstep(0.,amp*.10,hf);
 vec2 gf=vec2(hA(uv+X)-hA(uv-X),hA(uv+Y)-hA(uv-Y))*k/(2.*px), gf2=vec2(hF(uv+X)-hF(uv-X),hF(uv+Y)-hF(uv-Y))*em/(2.*px); float tight=con*smoothstep(.12,.55,hf/amp);
 vec2 Q=uv*size/em, z=vec2(.04,0.); vec2 slack=vec2(fbm(Q*.9+z)-fbm(Q*.9-z),fbm(Q*.9+z.yx)-fbm(Q*.9-z.yx))/.08*.05; float fo=hF(uv); // the skin at rest is not a pane of glass
 o=vec4(mix(f.x,max(hf,f.x),con)+fo*em*(1.-tight),mix(f.yz,gf,con)+gf2*(1.-.92*tight)+slack*(1.-tight)+tight*.20*(vec2(vn(Q*3.3),vn(Q*2.9+9.))-.5),tight-(1.-tight)*smoothstep(.001,.008,fo)); }` /* w: 1 on a letter, minus on a fold */;
const SHADOW = IO + `uniform sampler2D G; uniform vec2 size; uniform float em, amp; float hs(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){ float h=textureLod(G,uv,0.).x, j=hs(gl_FragCoord.xy)*.8, s=1.; vec3 d=normalize(vec3(-.66,.60,.46)); for(int i=0;i<9;i++){ float t=em*.016*(float(i)+.5+j)*(1.+float(i)*.22); vec3 q=vec3(uv*size,h+em*.003)+d*t; float hh=textureLod(G,q.xy/size,.6+float(i)*.2).x; s=min(s,.5+(q.z-hh)/(t*.22+em*.012)); }
 float a2=textureLod(G,uv,2.5).x, a4=textureLod(G,uv,4.).x, a5=textureLod(G,uv,5.2).x; float ao=1./(1.+(max(0.,a2-h)*16.+max(0.,a4-h)*12.+max(0.,a5-h)*7.)/em); o=vec4(clamp(s,0.,1.),ao,0,1); }`;
// Light by the lean of the skin: q = how far it leans away from the one that would mirror his eye. The key is one long curved lamp, upper left: every stroke, whichever way it runs, has a side that mirrors it, so there is one hard edge of light on every letter. The other one is cold, low, from the right below
const SHADE = IO + N + `uniform sampler2D G, SH, B, hide; const mat2 HR=mat2(.7986,.6018,-.6018,.7986); // the shared hide: slope xy, height z
vec3 hideAt(vec2 p){ vec4 a=texture(hide,p), b=texture(hide,HR*p*.53+.31); return vec3(a.xy*.62+b.xy*HR*.75,a.z*.5+b.z*.5); }
 uniform vec2 size; uniform vec3 eye; uniform vec4 tb; uniform float cold, em, micro, grainOf, walk, end, fat, top;
float arc(vec2 q, float mid_, float wide, float r0, float r1, float edge, float soft){ float r=length(q), a=abs(mod(atan(q.y,q.x)-mid_+3.14159,6.28318)-3.14159); return smoothstep(r0-edge,r0+edge,r)*(1.-smoothstep(r1,r1+soft,r))*(1.-smoothstep(wide,wide+.75,a)); }
void main(){ vec2 P=uv*size; vec4 g=textureLod(G,uv,0.); vec2 sh=texture(SH,uv).xy; float tight=g.w, shd=sh.x*sh.x*(3.-2.*sh.x), ao=sh.y; vec3 hd=hideAt(P/grainOf); float cav=smoothstep(.12,.60,hd.z); vec2 mg=hd.xy*micro*mix(1.,.50,max(tight,0.));
 vec2 v=(eye.xy-P)/eye.z, q=-(g.yz+mg)-v*.5, qs=-(g.yz+mg*.3)-v*.5; float r=length(qs);
 vec4 b=textureLod(B,uv,0.); float late=tb.x-b.g*tb.y, born=exp(-max(late-.25,0.)*1.5)*step(0.,late), pass=exp(-pow((b.g-walk)/.10,2.)), on=.80+1.0*born+.75*pass; // the light goes along the words as they come, then once more, slowly
 float letter=max(tight,0.), fold=max(-tight,0.); vec2 cs=vec2(em*.024)/size; float round_=g.x-.25*(textureLod(G,uv+vec2(cs.x,0.),1.).x+textureLod(G,uv-vec2(cs.x,0.),1.).x+textureLod(G,uv+vec2(0.,cs.y),1.).x+textureLod(G,uv-vec2(0.,cs.y),1.).x), crest=smoothstep(-.003,.0055,round_/em); // only where the skin bends over a stroke, not where it hangs in a corner between two
 float key=arc(qs,2.20,1.30,.13,mix(.30,.62,fat),.035,mix(.42,1.1,fat)), wet=arc(q,2.36,1.0,.12,.50,.10,1.1), low=arc(qs,-.72,.60,.34,.62,.10,.45)*crest, satin=exp(-dot(q-vec2(-.42,.42),q-vec2(-.42,.42))/.22), thin=arc(qs,2.36,.8,.20,.42,.06,.30);
 float foot=smoothstep(.22,.80,ao), away=mix(1.,.62,smoothstep(.15,1.05,uv.x*.75+(1.-uv.y)*.45)); vec3 cool=vec3(.93,.975,1.);
 vec3 col=cool*((key*1.15*mix(.05,1.,crest)+wet*mix(.16,.42,fat)*mix(.25,1.,crest))*letter*mix(.82,1.,cav)*on*mix(.4,1.,foot)*mix(.62,1.,shd)*away + thin*fold*.30*mix(.8,1.,cav)*foot*shd*away*(1.-.9*smoothstep(size.y-em*.1-top,size.y-top*.4,P.y)) + satin*.008*foot*shd)+vec3(.50,.64,.86)*low*(.11*letter+.03*fold)*foot*smoothstep(-.25,1.,uv.x-uv.y*.4)*mix(.6,1.,cav)+vec3(.0007,.0009,.0011)*ao;
  col*=1.-.55*smoothstep(.35,1.05,length((uv-.5)*vec2(1.05,1.15))*1.25); col*=mix(1.,.10,smoothstep(end+em*.02,end-em*.30,P.y)); // where the words stand it is dark
 o=vec4(max(mix(col, vec3(dot(col, vec3(.3,.6,.1)))*.42, cold),0.),1.); }`;
const STROKE = IO + `uniform sampler2D a; uniform vec2 size; uniform vec4 seg; uniform float r, on, heal; void main(){ vec2 P=uv*size, d=seg.zw-seg.xy; float t=clamp(dot(P-seg.xy,d)/max(dot(d,d),1.),0.,1.); float k=on*smoothstep(1.,.55,length(P-seg.xy-d*t)/r); o=vec4(max(texture(a,uv).r*heal,k),0,0,1); }`;

// ---- numbers of this room
const STEPS = 6, C2 = .24, DAMP = .955, REACH = .62 /* letter sizes: how far from a word the skin touches the wall again */, DEPTH = .115 /* how far a letter comes out, in letter sizes */;
const mix = (a, b, k) => a + (b - a)*k, lerp = (a, b, k) => a + (b - a)*k, ease = (x) => x*x*(3 - 2*x), unit = (x) => Math.max(0, Math.min(1, x)), clear = (S, x) => { S.onto(x); S.gl.clearColor(0, 0, 0, 1); S.gl.clear(S.gl.COLOR_BUFFER_BIT); };
// the corners of a letter, in letter sizes from where it begins: up left, up right, down left, down right. Looked up in its own picture, once
const corners = new Map(), seekers = [[-1, 1.25], [1, 1.25], [-1, -1.25], [1, -1.25]];
function cornersOf(t, font) {
  const face = font.replace(/[\d.]+px/, "48px"), key = t + face; if (corners.has(key)) return corners.get(key); const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }); g.font = face; c.width = Math.min(900, Math.ceil(g.measureText(t).width) + 24); c.height = 96; g.font = face; g.fillText(t, 12, 66);
  const d = g.getImageData(0, 0, c.width, 96).data, best = seekers.map(() => [-1e9, 0, 0]); for (let y = 0; y < 96; y++) for (let x = 0; x < c.width; x++) if (d[(y*c.width + x)*4 + 3] > 120) seekers.forEach(([a, b], i) => { const v = a*x - b*y; if (v > best[i][0]) best[i] = [v, x, y]; });
  const out = best.map(([v, x, y]) => (v < -1e8 ? null : [(x - 12)/48, (66 - y)/48])); if (corners.size > 400) corners.clear(); corners.set(key, out); return out;
}

export default (room) => ({
  async load(S) {
    const P = this.P = {}, all = { BLUR, BLOCK, OBST, SIM, SLOPE, COMPOSE, SHADOW, SHADE, STROKE }; await Promise.all([...Object.entries(all).map(async ([k, s]) => { P[k] = await S.later(s, undefined, "news " + k); }), S.later(FOLD, FOLD_VS, "news folds").then((p) => { P.FOLD = p; })]);
    const gl = S.gl; this.vao = gl.createVertexArray(); this.flat = gl.createVertexArray(); this.buf = gl.createBuffer(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); for (const [k, o] of [["at", 0], ["line", 16], ["how", 32]]) { const at = gl.getAttribLocation(P.FOLD.p, k); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 48, o); } gl.bindVertexArray(this.flat);
    this.A = { t: 99, gone: 1 }; this.B = { t: 0, gone: 0, long: 1 }; this.sway = [0, 0]; this.em = 60; this.S = S; this.size(S);
  },
  size(S) {
    const [w, h] = S.css, q = Math.min(S.w/w, 1.5); this.cw = w; this.ch = h; for (const x of [this.F, this.O, this.K, this.G, this.SH, this.W, this.A.tex, this.B.tex, this.A.lay, this.B.lay]) x?.free();
    this.cell = Math.max(1.5, w/560, h/560); const sw = Math.round(w/this.cell), sh = Math.round(h/this.cell);
    this.F = S.pair(sw, sh, { filter: S.gl.NEAREST }); this.O = S.target(sw, sh); this.K = S.target(sw, sh); this.W = S.pair(w/6, h/6); this.G = S.target(w*q, h*q, { mips: true }); this.SH = S.target(w*q*.5, h*q*.5, { fmt: "rg16f" }); this.q = q;
    this.A = { t: 99, gone: 1, long: 1, tex: S.target(4, 4, { mips: true }), lay: S.target(4, 4, { fmt: "rg16f" }) }; this.B = { ...this.B }; this.B.tex = this.sheet(S, this.B, room.sheet()); this.rub = null;
  },
  // the words as heights: drawn white on black where the page has them, then softened to what a thick skin makes of them
  sheet(S, set, D) {
    if (!D?.items?.length) { set.box = []; set.long = 1; set.lay = S.target(4, 4, { fmt: "rg16f" }); return S.target(4, 4, { mips: true }); }
    const { cw: w, ch: h } = this, em = this.em = D.em; this.end = D.end; this.top = D.top; const k = Math.min(1.6, Math.max(1, S.w/w)), c = document.createElement("canvas"); c.width = Math.round(w*k); c.height = Math.round(h*k); const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.scale(k, k); g.textBaseline = "alphabetic";
    const all = D.items, rnd = (n) => { const x = Math.sin(n*127.1 + all.length)*43758.5; return x - Math.floor(x); }, when = all.map((l, i) => unit(i/all.length*.90 + rnd(i)*.10));
    all.forEach((l, i) => { const hard = /[^\p{L}\p{N}$%&]/u.test(l.t) && l.t.length === 1 ? 1 : .15 + .35*rnd(l.word + 50) + .2*rnd(i + 9); /* small marks push hardest, else the tent between two letters covers them */ g.fillStyle = `rgb(255,${Math.round(when[i]*255)},${Math.round(hard*255)})`; g.font = l.font; g.fillText(l.t, l.x, l.y); });
    set.box = all.map((l) => l.box); set.long = Math.min(1.5, .35 + all.length*.016);
    const gl = S.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); for (const e of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, e, gl.LINEAR); for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE);
    const x = S.target(c.width, c.height), y = S.target(c.width, c.height), z = S.target(c.width/2, c.height/2), z2 = S.target(c.width/2, c.height/2), out = S.target(c.width, c.height, { mips: true }), { BLUR: B, BLOCK: K } = this.P, s1 = em*.043/w/2.6, s2 = em*.075/w/2.6, ar = w/h;
    let near_ = Math.min(s1, 1.1/c.width), wide_ = Math.sqrt(Math.max(0, s1*s1 - near_*near_)); /* first in steps of one pixel, then in wide ones: wide steps over a hard edge leave a comb */ S.pass(B, x, { a: { t }, dir: [near_, 0], first: 1 }); S.pass(B, y, { a: x, dir: [0, near_*ar], first: 0 }); while (wide_ > 1e-7) { const st = Math.min(wide_, near_*2.4); S.pass(B, x, { a: y, dir: [st, 0], first: 0 }); S.pass(B, y, { a: x, dir: [0, st*ar], first: 0 }); wide_ = Math.sqrt(Math.max(0, wide_*wide_ - st*st)); near_ = Math.hypot(near_, st); if (wide_ < s1*.05) break; } S.pass(B, z, { a: y, dir: [s2, 0], first: 0 }); S.pass(B, z2, { a: z, dir: [0, s2*ar], first: 0 }); S.pass(K, out, { fine: y, wide: z2 }); S.mips(out); [x, y, z, z2].forEach((q) => q.free()); gl.deleteTexture(t);
    set.lay = this.folds(S, all, when, em, rnd); return out;
  },
  // where the skin is drawn tight: from letter to letter, from line to line, and from the outermost letters far out to where it hangs. Straight, as real tension runs, only a little bent
  folds(S, all, when, em, rnd) {
    const { cw: w, ch: h } = this, verts = [], at = all.map((l) => { const e = parseFloat(l.font.match(/([\d.]+)px/)[1]); return cornersOf(l.t, l.font).map((c) => c && [l.x + c[0]*e, h - l.y + c[1]*e]); }), lines = [...new Set(all.map((l) => l.y))].sort((a, b) => a - b); let n = 0; const r = () => rnd(++n + 200);
    const fold = (p, q, high, wide, time, both) => { const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy); if (len < em*.12) return; const nx = -dy/len, ny = dx/len, bow = (r() - .5)*.14*len, m = wide + Math.abs(bow)*1.4, k = [[p, -1], [p, 1], [q, -1], [q, 1]].map(([z, d]) => [z[0] + nx*m*d, z[1] + ny*m*d, bow, wide, p[0], p[1], q[0], q[1], high, time, both ? 1 : 0, 0]); verts.push(...k[0], ...k[1], ...k[2], ...k[1], ...k[3], ...k[2]); };
    all.forEach((l, i) => { const mx = at[i].filter(Boolean).reduce((a, p) => a + p[0]/4, 0), my = at[i].filter(Boolean).reduce((a, p) => a + p[1]/4, 0), c = at[i].map((p) => p && [mix(p[0], mx, .10), mix(p[1], my, .05)]), line = lines.indexOf(l.y), next = all[i + 1], mid = l.x; if (c.some((x) => !x)) return;
      if (next && next.y === l.y && next.word !== l.word && at[i + 1].every(Boolean)) { const d = at[i + 1]; for (const [a, b] of [[1, 0], [3, 2]]) if (r() < .7) fold(c[a], d[b], .014 + .010*r(), em*(.05 + .03*r()), when[i + 1], true); }
      if (line < lines.length - 1) for (const k of [2, 3]) { if (r() > .5 || (k === 3 && next?.y === l.y && at[i + 1][2] && at[i + 1][2][0] - c[3][0] < em*.3)) continue; let best = null; all.forEach((o, j) => { if (o.y !== lines[line + 1]) return; for (const z of [0, 1]) { const e = at[j][z]; if (!e) continue; const far = Math.abs(e[0] - c[k][0] - (r() - .5)*em*.5); if (far < em*.55 && (!best || far < best.far)) best = { far, e, j }; } }); if (best) fold(c[k], best.e, .016 + .014*r(), em*(.05 + .05*r()), Math.max(when[i], when[best.j]), true); }
      const out = (p, ax, ay) => { const a = Math.atan2(ay, ax) + (r() - .5)*.9, len = Math.min(em*(.5 + 1.7*r()*r() + .3*r()), ay < -.9 ? Math.max(em*.35, p[1] - h + (this.end ?? h) + em*.2) : 1e9); fold(p, [p[0] + Math.cos(a)*len, p[1] + Math.sin(a)*len], .018 + .026*r(), em*(.06 + .09*r()), when[i], false); }, lean = (mid/w - .5)*1.5;
      if (line === 0) { out(c[0], lean, 1); if (r() < .7) out(c[1], lean, 1); } if (line === lines.length - 1) { out(c[2], lean, -1); if (r() < .7) out(c[3], lean, -1); }
      if (!i || all[i - 1].y !== l.y) { out(c[0], -1, .35); out(c[2], -1, -.35); } if (!next || next.y !== l.y) { out(c[1], 1, .35); out(c[3], 1, -.35); if (r() < .7) out(c[1], 1, -.1); } });
    const gl = S.gl, out = S.target(w*this.q, h*this.q, { fmt: "rg16f" }), data = new Float32Array(verts); S.set(this.P.FOLD, { size: [w, h] }); S.onto(out); if (data.length) { gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.drawArrays(gl.TRIANGLES, 0, data.length/12); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); gl.bindVertexArray(this.flat); } return out;
  },
  /** the page has other words now: the old ones sink, the new ones come. wait = seconds before they begin */
  write({ wait = .95 } = {}) {
    const S = this.S, D = room.sheet(); if (!S) return; this.A.tex?.free(); this.A.lay?.free(); this.A = this.B; if (this.A.gone === 0) this.A.gone = .001; this.B = { t: -wait, gone: 0 }; if (this.rubbed) { this.old = 1; this.rubbed = 0; } this.rub = null; this.pressing = 0;
    this.B.tex = this.sheet(S, this.B, D); S.ask();
  },
  /** nothing to say: what stands sinks, the skin lies still */
  hush() { this.write({ wait: 0 }); },
  // RUB: the hand rubs the letters back under the skin; nearly half of them gone = this one is gone for good. PRESS: it comes nearer, the page opens the story. A flick up or down, the wheel: on to the next, this one stays.
  hand(S, e) {
    const x = e.x*this.cw, y = e.y*this.ch;
    if (e.type === "down") { this.rub = { x, y, x0: x, y0: y, far: 0, hit: new Set(), t: S.time }; this.pressing = 1; }
    else if (e.type === "up" || e.type === "cancel") { const r = this.rub; this.pressing = 0; this.rub = null; if (!r || e.type === "cancel") { this.heal = 1; return; } if (r.far < 12) { room.pressed(x, y); return; } this.heal = 1; const dx = x - r.x0, dy = y - r.y0; if (!S.hand.down && Math.abs(dy) > 70 && Math.abs(dy) > 1.7*Math.abs(dx) && S.time - r.t < .6) room.turned(dy < 0 ? 1 : -1); }
    else if (e.type === "wheel") { const d = e.event.deltaY; if (Math.abs(d) < 8 || S.time - (this.turnedAt ?? -9) < .55) return true; this.turnedAt = S.time; room.turned(d > 0 ? 1 : -1); return true; }
    else if (this.rub && S.hand.down) { const r = this.rub; r.far = Math.max(r.far, Math.hypot(x - r.x0, y - r.y0)); if (r.far < 12 || this.old || !this.B.box.length) return; this.pressing = 0; this.heal = 0; this.rubbed = 1; const R = Math.max(48, this.em*.62); S.pass(this.P.STROKE, this.W.write, { a: this.W.read, size: [this.cw, this.ch], seg: [r.x, this.ch - r.y, x, this.ch - y], r: R, on: 1, heal: 1 }); this.W.swap();
      this.B.box.forEach((b, i) => { const cx = (b.left + b.right)/2, cy = (b.top + b.bottom)/2, dx = x - r.x, dy = y - r.y, k = Math.max(0, Math.min(1, ((cx - r.x)*dx + (cy - r.y)*dy)/Math.max(1, dx*dx + dy*dy))); if (Math.hypot(cx - r.x - dx*k, cy - r.y - dy*k) < R*.95) r.hit.add(i); }); r.x = x; r.y = y; if (r.hit.size > this.B.box.length*.42) room.wiped(); }
  },
  frame(S, t, dt) { this.step(S, dt); this.draw(S); return this.go > .02; },
  step(S, dt) {
    if (this.old && this.B.t > -.15) { this.old = 0; clear(S, this.W.read); }
    if (this.heal) { S.pass(this.P.STROKE, this.W.write, { a: this.W.read, size: [1, 1], seg: [0, 0, 0, 0], r: 1, on: 0, heal: Math.exp(-dt*5) }); this.W.swap(); this.heal += dt; if (this.heal > 2.2) { this.heal = 0; clear(S, this.W.read); } }
    const { P, A, B, cw: w, ch: h, em, cell } = this, H = S.hand; B.t += dt; A.t += dt; if (A.gone > 0) A.gone = Math.min(1, A.gone + dt*2.6);
    const long = B.long || 1, wake = B.t < long + 4.6 || A.gone < 1 || H.down || !!this.heal || H.still < 1.2; this.go = lerp(this.go ?? 1, wake ? 1 : 0, 1 - Math.exp(-dt*(wake ? 6 : 1.6))); this.walk = -.35 + 1.75*unit((B.t - long - .5)/3.6); // the light goes over the words once more, then all of it sleeps
    const ta = [A.t, A.long || 1, ease(Math.min(1, A.gone)), 0], tb = [B.t, long, 0, 0], amp = em*DEPTH, lod = Math.log2(Math.max(1, cell*2.6*(Math.max(B.tex.w, A.tex.w)/w))), press = this.near = lerp(this.near || 0, this.pressing ? .30 : 0, 1 - Math.exp(-dt*9)), wiped = this.old ? [1, 0] : [0, 1];
    for (const [i, v] of [H.x - .5, H.y - .5].entries()) this.sway[i] = lerp(this.sway[i], H.touch ? 0 : v, 1 - Math.exp(-dt*3));
    const hand = H.down && this.rub && this.rub.far >= 12 ? [H.x*w, (1 - H.y)*h, em*1.1, em*.02] : [0, 0, 1, 0]; this.all = { wiped, ta, tb, amp, lod, press, A: A.tex, B: B.tex, FA: A.lay, FB: B.lay, W: this.W.read, size: [w, h], em, cell };
    S.pass(P.OBST, this.O, { ...this.all, hand }); for (let i = 0; i < STEPS; i++) { S.pass(P.SIM, this.F.write, { S: this.F.read, O: this.O, c2: C2, k: 2*C2*amp/(REACH*em/cell)**2, damp: DAMP }); this.F.swap(); }
  },
  draw(S) {
    const { P, cw: w, ch: h, em } = this, m = Math.max(w, h); S.pass(P.SLOPE, this.K, { S: this.F.read, cell: this.cell }); S.pass(P.COMPOSE, this.G, { ...this.all, F: this.K, px: 1/this.q }); S.mips(this.G); S.pass(P.SHADOW, this.SH, { G: this.G, size: [w, h], em });
    S.pass(P.SHADE, null, { G: this.G, SH: this.SH, B: this.B.tex, tb: this.all.tb, size: [w, h], em, walk: this.walk, cold: S.cold, eye: [w*(.5 + this.sway[0]*.6), h*(.5 - this.sway[1]*.6), m*2.2], micro: .30, grainOf: Math.max(150, Math.min(230, em*1.3)), end: h - (this.end ?? h), fat: unit(.86 - em/210), top: this.top || 0 });
  },
  enter(S) { this.go = 1; }, still(S) { if (this.stilled === this.B) return; this.stilled = this.B; for (let i = 0; i < 260; i++) this.step(S, 1/60); this.B.t = 99; this.walk = 9; this.draw(S); }, // once for each headline; the picture stays
  free() { for (const x of [this.F, this.O, this.K, this.G, this.SH, this.W, this.A?.tex, this.B?.tex, this.A?.lay, this.B?.lay]) x?.free(); },
});
