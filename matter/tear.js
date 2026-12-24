// The opening. The skin tears where it was pressed and runs over the edge of the picture; what lies UNDER this canvas is what he opened.
//   const tear = await createTear(canvas, { base });   canvas: transparent, above everything, pointer-events none
//   tear.open(x, y, { colour: [r, g, b], skin: home.shot() })   colour linear; skin = the picture that tears (without it: plain wet black)
//   tear.heal(x, y, { skin })                                   the same way back
// Both give a promise that nobody has to wait for. The hole is alpha 0, premultiplied.
import { makeGL } from "./gl.js";

const OPEN = 430, HEAL = 420; // ms. The threads outlive the opening by 300 ms; they are never in the way of a click
const NOISE = `float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x+p.y*7.13); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }\n`;
// map: height of a torn opening (black = through, white = the rolled lip, mid grey = flat skin). size: half width and half height of the map in px.
// threads: what still holds across the hole. ends=(x0,y0,x1,y1) px, how=(half width px, torn 0..1, sag px, place where it breaks)
const TEAR = NOISE + `in vec2 uv; out vec4 o; uniform sampler2D map, skin; uniform vec2 at, size, view; uniform vec3 colour; uniform float flash, pull, have; uniform vec4 ends[5]; uniform vec4 how[5];
float H(vec2 p){ vec2 u=p*.5+.5; return textureLod(map,u,1.2).r*.55+textureLod(map,u,2.6).r*.45; }
void main(){ vec2 P=vec2(uv.x,1.-uv.y)*view, d=P-at; vec2 q=d/size; float far=max(abs(q.x),abs(q.y)), in_=step(far,1.); float e=.009;
 float h=far<1.?H(q):.6, sharp=far<1.?textureLod(map,q*.5+.5,0.).r:.6; vec2 g=far<.99?vec2(H(q+vec2(e,0))-H(q-vec2(e,0)),H(q+vec2(0,e))-H(q-vec2(0,e)))/(2.*e):vec2(0);
 float through=(1.-smoothstep(.10,.26,sharp))*in_;
 // the skin itself is dragged outward with the lip
 float len=length(d)+.001, drag=pull*exp(-len/(pull*1.6+30.)); vec2 from=P-d/len*drag; vec3 col=vec3(.0015,.0018,.0022); if(have>.5){ vec3 s=texture(skin,clamp(from/view,0.,1.)).rgb; col=s*s; }
 // the lip is the same skin, a finger thick: wet black, the tube from the upper left runs over it in sharp lines
 float lip=smoothstep(.61,.70,h)*in_, wall=smoothstep(.55,.38,h)*in_, near=exp(-max(0.,length(q/vec2(.36,.64))-1.)*3.); vec3 N=normalize(vec3(-g*.34+(vn(P*.05)-.5)*.10,1.)), L=normalize(vec3(-.55,-.72,.42)), Hv=normalize(L+vec3(0,0,1));
 float nh=max(dot(N,Hv),0.), relief=smoothstep(.15,.9,length(g)), wet=(pow(nh,140.)*2.6+pow(nh,18.)*.035)*relief; vec3 N2=normalize(vec3(-g*.34,1.)); float back=pow(max(dot(N2,normalize(vec3(.75,.35,.6))),0.),40.)*.10;
 col=mix(col,vec3(.0016,.0019,.0022),clamp(lip*.96+wall,0.,1.)*mix(.5,1.,near))+vec3(.88,.95,1.)*(wet+back)*near*in_*smoothstep(1.,.86,far)*(1.-.8*wall);
 // light only on the innermost rim, in the colour of what is behind
 float rim=smoothstep(.57,.30,h)*in_; float wide=far<1.?textureLod(map,q*.5+.5,4.6).r:.6, body=smoothstep(.10,.34,wide); // a strand has nothing behind it: it stays black
 col+=colour*body*(.85*rim*rim+.055*smoothstep(.56,.30,wide)*smoothstep(.2,1.4,length(g)))*(.6+1.1*flash);
 float a=mix(1.,clamp(flash,0.,1.),through); vec3 light=mix(colour,vec3(1.),.70)*flash; col=mix(col,light*light,through);
 for(int i=0;i<5;i++){ vec4 E=ends[i], K=how[i]; if(K.x<=0.) continue; vec2 ab=E.zw-E.xy; float l2=dot(ab,ab), t=dot(P-E.xy,ab)/l2; if(t<0.||t>1.) continue; bool drip=K.w<0.; float c=K.y, tb=abs(K.w), grow, fall=0.;
  if(drip) grow=.42+3.*exp(-t*16.)+1.5*smoothstep(.62,.90,t)*sqrt(max(0.,1.-pow(max(0.,(t-.88)/.12),2.))); // hangs from the lip, a drop at its end
  else { if(c>0.&&t>tb*(1.-c)&&t<1.-(1.-tb)*(1.-c)) continue; fall=K.z*4.*t*(1.-t)*(1.+.35*sin(t*9.+tb*20.))+c*c*90.*(t<tb?t/tb:(1.-t)/(1.-tb)); grow=.42+4.2*exp(-t*17.)+4.2*exp(-(1.-t)*17.)+.9*exp(-pow((t-tb)*16.,2.))+c*c*.8; } // a web at both ends, a bead that sags
  vec2 n=vec2(-ab.y,ab.x)/sqrt(l2); n*=sign(n.y+1e-4); float w=K.x*grow, x=(dot(P-E.xy,n)-fall)/w, cover=1.-smoothstep(1.-1.3/w,1.,abs(x)); if(cover<=0.) continue;
  float free=drip?smoothstep(.05,.3,t):smoothstep(.05,.2,min(t,1.-t)), hi=pow(max(0.,1.-abs(x+.45)*3.4),2.)*free*.9; vec3 th=vec3(.0016)+vec3(.9,.96,1.)*hi+colour*.5*pow(max(0.,1.-abs(x-.7)*2.6),2.)*free; col=mix(col,th,cover); a=max(a,cover); }
 col=sqrt(col/(1.+col*.35)); o=vec4(col*a,a); }`;
// what still holds across the hole, from lip to lip in the map: x0, y0, x1, y1, breaks at this share of the opening, how thick, where it breaks
const THREADS = [[-0.20, -0.25, 0.27, -0.20, 0.62, 3.6, 0.56], [-0.27, 0.02, 0.25, 0.10, 0.98, 2.8, 0.38], [-0.21, 0.36, 0.18, 0.27, 1.34, 3.2, 0.64]];
const DRIPS = [[-0.055, -0.50, 0.20, 4.4], [0.115, -0.44, 0.13, 3.6]]; // hang from the upper lip: x, y, how long, how thick

export async function createTear(canvas, { base = "", less = matchMedia("(prefers-reduced-motion: reduce)").matches } = {}) {
  const G = makeGL(canvas, true), none = { open: async () => {}, heal: async () => {}, free() {} }; if (!G) return none;
  const { gl, program, full } = G, P = program("tear", TEAR);
  const picture = (src, old) => { const t = old || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); return t; };
  const img = new Image(); img.src = base + "relief/wound.webp"; await img.decode(); const map = picture(img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const skinTex = picture(null); let raf = 0, end = null;
  const clear = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
  const ends = new Float32Array(20), how = new Float32Array(20);
  function show(s, size, pull, flash, p) {
    const at = (x, y) => [s.x + x * size[0], s.y + y * size[1]];
    THREADS.forEach(([x0, y0, x1, y1, snap, w, tb], i) => { const torn = Math.max(0, Math.min(1, (p - snap) / 0.34)); const hold = (y) => s.y + Math.max(0.12 * s.h - s.y, Math.min(0.88 * s.h - s.y, y * size[1])); const wide = 1 + Math.min(1, Math.max(0, size[0] - 500) / 900); ends.set([s.x + x0 * size[0] * wide, hold(y0), s.x + x1 * size[0] * wide, hold(y1)], i * 4); // the lips run out of the picture, the threads stay in it until they snap
      how.set([p > 0 && torn < 1 ? w * (1.25 - 0.35 * Math.min(1, p)) : 0, torn, Math.min(0.11 * s.h, size[0] * 0.035), tb], i * 4); });
    DRIPS.forEach(([x, y, l, w], i) => { const a = at(x, y), long = Math.min(l * size[1], 190) * Math.min(1, p * 2.4); ends.set([...a, a[0] + 1, a[1] + long], 12 + i * 4); how.set([p > 0.1 && p < 1 ? w : 0, 0, 0, -1], 12 + i * 4); });
    full(P, null, { map, skin: skinTex, at: [s.x, s.y], size, view: [s.w, s.h], colour: s.colour, pull, flash: s.flash * flash, have: s.have ? 1 : 0, ends, how });
  }
  const reach = (s) => Math.max(Math.hypot(s.x, s.y), Math.hypot(s.w - s.x, s.y), Math.hypot(s.x, s.h - s.y), Math.hypot(s.w - s.x, s.h - s.y));
  function draw(p, s) { // opening. p: 0 closed, 1 the hole is larger than the picture; after that only the last threads are left
    const slit = Math.min(1, p / 0.32), rush = Math.max(0, (Math.min(p, 1.05) - 0.18) / 0.82), big = 150 * slit ** 0.6 + reach(s) * 9 * rush ** 2.6; // first a slit, then it runs
    show(s, [big * (0.30 + 0.70 * slit) * (1 + rush * 1.2), big * (1.5 - 0.35 * rush)], big * 0.16 * (1 - rush * 0.4), Math.max(0, 1 - Math.max(0, p - 0.12) / 0.5), p);
  }
  function drawHeal(p, s) { // closing. The lips come back from outside, meet, and run together from both ends to the middle
    const come = Math.min(1, p / 0.5), join = Math.max(0, (p - 0.42) / 0.58), e = 1 - (1 - come) ** 3, tall = 330 + reach(s) * 9 * (1 - e) ** 1.5, wide = 250 + reach(s) * 11 * (1 - e) ** 1.5;
    show(s, [wide * (1 - join) ** 1.5 + 0.5, tall * (1 - 0.55 * join * join)], 34 * (1 - join), 0, 0);
  }
  function run(x, y, { colour = [1, 0.9, 0.78], skin = null } = {}, back) {
    cancelAnimationFrame(raf); end?.(); end = null; if (less) { clear(); return Promise.resolve(); }
    const b = canvas.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 1.5), s = { x, y, colour, w: b.width, h: b.height, flash: back ? 0 : 1, have: !!skin }; canvas.width = Math.round(b.width * k); canvas.height = Math.round(b.height * k);
    picture(skin, skinTex);
    return new Promise((done) => {
      const t0 = performance.now(), last = back ? 1 : 1.7; end = done; (back ? drawHeal : draw)(back ? 0 : 0.02, s);
      const step = (t) => { const p = Math.max(0, (t - t0) / (back ? HEAL : OPEN)); if (p >= 1 && end) { end = null; done(); } if (p < last) { (back ? drawHeal : draw)(p, s); raf = requestAnimationFrame(step); } else clear(); };
      raf = requestAnimationFrame(step);
    });
  }
  return {
    open: (x, y, o) => run(x, y, o, false), heal: (x, y, o) => run(x, y, o, true),
    at(p, x, y, o = {}) { const b = canvas.getBoundingClientRect(); canvas.width = b.width; canvas.height = b.height; if (o.skin) picture(o.skin, skinTex); (o.back ? drawHeal : draw)(p, { x, y, colour: o.colour || [1, 0.9, 0.78], w: b.width, h: b.height, flash: o.back ? 0 : 1, have: !!o.skin }); }, // one moment of it, for the lab
    free() { cancelAnimationFrame(raf); gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}

// The colour that a picture glows in: its strongest colour, bright. For open({ colour })
export function glowOf(img) {
  const c = document.createElement("canvas"); c.width = c.height = 24; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, 24, 24); const d = x.getImageData(0, 0, 24, 24).data; let s = [0, 0, 0], n = 0.0001;
  for (let i = 0; i < d.length; i += 4) { const p = [0, 1, 2].map((k) => (d[i + k] / 255) ** 2.2), hi = Math.max(...p), w = hi * (0.05 + (hi - Math.min(...p)) / (hi + 0.001)); n += w; p.forEach((v, k) => (s[k] += v * w)); }
  const hi = Math.max(...s) || 1; const lo = 0.75 * Math.min(...s); return n < 0.02 ? [1, 0.9, 0.78] : s.map((v) => Math.max(0.02, (v - lo) / (hi - lo)));
}
