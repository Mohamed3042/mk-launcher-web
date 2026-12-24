// Settings: the back side of the same black leather, like the inside of a coat. One raw edge with its seam, dull metal eyelets, one waxed cord for every choice.
// Pulled tight = on: light runs along the cord and the leather puckers. Loose = off: the cord hangs from one eyelet in the dark. Three steps = how many crossings are laced.
// The room says where its rows stand (room.rows(), room.shift()); this draws them. Lengths are CSS px, y up in the shader, z towards the eye.
// Passes: nap (once, a tile) | height (leather, seam, eyelets, cords) | light (one low lamp from the side, real shadows).
const N = `float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } vec3 hash3(vec2 p){ vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
float vn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
`, IO = `in vec2 uv; out vec4 o; `;
// the flesh side: short flat fibres. One tile, 590 px wide
const NAP = IO + N + `float pn(vec2 p,float n){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(hash(mod(i,n)),hash(mod(i+vec2(1,0),n)),f.x),mix(hash(mod(i+vec2(0,1),n)),hash(mod(i+vec2(1,1),n)),f.x),f.y); }
float layer(vec2 u,float n,float s){ vec2 g=u*n,i=floor(g),f=g-i; float h=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 c=mod(i+vec2(x,y),n); vec3 r=hash3(c+s), q=hash3(c+s+71.); vec2 d=f-vec2(x,y)-r.xy; float a=(pn(c/n*7.,7.)-.5)*5.+(q.x-.5)*4.4; vec2 t=vec2(cos(a),sin(a)); float l=dot(d,t), len=.22+.36*r.z; float e=l/len; float w=dot(d,vec2(-t.y,t.x))+.34*(q.y-.5)*e*e*2.; float rad=.075+.05*q.z; float k=1.-w*w/(rad*rad); if(k>0.&&abs(e)<1.) h=max(h,(.35+.65*q.y)*(1.-e*e*.8)*sqrt(k)); } return h; }
void main(){ float h=0.; for(int k=0;k<4;k++) h=max(h,layer(uv,84.,float(k)*17.+3.)*(.66+.11*float(k))); for(int k=0;k<4;k++) h=max(h,layer(uv,124.,float(k)*23.+90.)*.8); float c=pn(uv*96.,96.)*.55+pn(uv*150.,150.)*.45, m=pn(uv*34.,34.); o=vec4(h*.55+smoothstep(.30,.72,c)*.55+m*.22,0,0,1); }`;
const MAX = 14, LEN = 8 /* pieces of a loose end */;
// lace[i]: x first eyelet, x last eyelet, y, how far it is laced 0..1 (from the right) | pull[i]: how tight, seed, number of crossings, room to its neighbours
const ROWS = `const int MAX=${MAX}; uniform vec4 lace[MAX], pull[MAX]; uniform int many; uniform vec2 size; uniform float u, rim, pitch, shift; /* u: one unit of the drawing in px, 1 on a PC. rim: where the leather ends, on the left. shift: how far he has scrolled */
int nearest(float y){ int b=0; float d=1e9; for(int i=0;i<many;i++){ float e=abs(y-lace[i].z); if(e<d){ d=e; b=i; } } return b; }
float edge(float y){ y-=shift; return rim+(vn(vec2(y*.006/u,3.))-.5)*16.*u+(vn(vec2(y*.05/u,7.))-.5)*2.6*u+(vn(vec2(y*.18/u,1.))-.5)*.9*u; }
`;
const HEIGHT = IO + N + ROWS + `uniform float dark; /* from here on (part of the width) the lamp does not reach and no cord hangs */ uniform sampler2D nap; uniform vec4 rope[MAX*${LEN / 2 + 1}];
float seg(vec2 p, vec2 a, vec2 b, out float t){ vec2 d=b-a; t=clamp(dot(p-a,d)/max(dot(d,d),1e-3),0.,1.); return length(p-a-d*t); }
vec2 knot(int i, int k){ vec4 r=rope[i*${LEN / 2 + 1}+k/2]; return k%2==0?r.xy:r.zw; }
void main(){ if(uv.x>dark+.02){ o=vec4(0.); return; } vec2 P=uv*size, q=(P-vec2(0.,shift))/u; float fib=texture(nap,q/590.).r, metal=0., cord=0., raw=0., h=(fbm(q*.010)-.5)*20.*u+(fbm(q*.034+7.)-.5)*4.*u+fib*1.5*u;
 // the raw edge and the seam that holds it
 float ex=P.x-edge(P.y), e=ex/u; h+=(3.*smoothstep(31.,26.,e)-9.*exp(-max(e,0.)/2.2))*u; raw=smoothstep(6.,.5,e)*step(0.,e);
 for(int k=0;k<2;k++){ float x0=k==0?13.:22., d=e-x0; h-=2.6*u*exp(-d*d/10.); float s=q.y/13.+float(k)*.5, c=floor(s), f=(s-c-.5)*13., r=hash(vec2(c,float(k))); vec2 w=vec2(d+(r-.5)*.8+f*.10,f); float l=clamp(w.y,-3.7,3.7), dd=length(w-vec2(0.,l))/1.55; if(dd<1.){ h+=(sqrt(1.-dd*dd)*1.7+1.6-.10*l*l+.35*sin(w.y*2.6+w.x*2.))*u; cord=.55; } }
 int i=nearest(P.y); 
 if(many>0){ vec4 c=lace[i], m=pull[i]; float n=m.z, sp=(c.y-c.x)/n, dy=P.y-c.z, k0=(P.x-c.x)/sp, front=n*(1.-c.w), tight=m.x; // front: how far (counted from the left) the lacing has not come yet
  float G=17.*u*(1.-.13*tight), on_=tight*smoothstep(front-.6,front+.4,k0)*smoothstep(n+.9,n-.1,k0), lx=(P.x-c.x)/u;
  // between the rows the leather is pressed into a soft roll; the cord bites into it at every crossing
  h+=on_*u*(11.*exp(-dy*dy/(200.*u*u))*(.62+.38*cos(k0*6.2832)));
  for(int s=-1;s<=1;s+=2) for(int a=0;a<2;a++){ float k=clamp(floor(k0)+float(a),0.,n), j=hash(vec2(k*3.+float(s),m.y*71.))-.5; vec2 E=vec2(c.x+k*sp+j*2.*u,c.z+float(s)*G); vec2 d=(P-E)/u; float r=length(d), t=tight*step(front-.5,k), out_=dot(d,vec2(0.,float(s)))/max(r,1.); 
   // it draws the leather in: short creases run away from every eyelet
   float ang=atan(d.x,d.y*float(s)); h+=u*t*(-3.4*exp(-r*r/210.)+ (3.6+2.*j)*exp(-r/21.)*cos(ang*(5.+floor(3.*hash(vec2(k,m.y+float(s))))) + j*9.)*smoothstep(8.,16.,r)*smoothstep(-.35,.45,out_)*smoothstep(.49,.30,abs(dy)/pitch));
   if(r<10.5){ float z=(r-7.1)/3.1, dome=abs(z)<1.?sqrt(1.-z*z)*2.9+1.2:-1.; if(r<4.4) { h-=9.*u*smoothstep(4.4,2.6,r); metal=max(metal,.5*smoothstep(4.4,3.8,r)); } if(dome>0.){ h+=dome*u; metal=1.; } } }
  // the cord: two ends cross from pair to pair, once this one on top, once that one
  float zc=-1e3, al=0., ar=0.; float base=h; for(int a=-1;a<=1;a++){ float k=floor(k0)+float(a); if(k<0.||k>=n) continue; float got=clamp(k+1.-front,0.,1.); if(got<=0.) continue; for(int s=-1;s<=1;s+=2){ float j0=hash(vec2(k*3.-float(s),m.y*71.))-.5, j1=hash(vec2((k+1.)*3.+float(s),m.y*71.))-.5; vec2 A=vec2(c.x+(k+1.)*sp+j1*2.*u,c.z+float(s)*G), B=vec2(c.x+k*sp+j0*2.*u,c.z-float(s)*G); vec2 T=mix(A,B,got); float t, d=seg(P,A,T,t)/(3.5*u); if(d>=1.) continue;
    float L=length(T-A)/u, w=min(t,1.-t)*L, over=(int(k)%2==0)==(s>0)?1.:0.; float z=(sqrt(1.-d*d)*3.7+mix(-9.,5.2+3.*(1.-tight)*sin(t*3.14159),smoothstep(0.,6.,got<1.&&t>.5?9.:w))+over*4.6*exp(-pow((t*got-.5)*L/got/8.,2.)))*u; if(z>zc){ zc=z; vec2 g=normalize(T-A+1e-3); al=t*L; ar=dot(P-A,vec2(-g.y,g.x))/(3.5*u); } } }
  // the loose end, of this row or of the one above it
  for(int b=0;b<2;b++){ int r=i-b; if(r<0) continue; vec2 a=knot(r,0); if(P.x<a.x-120.*u||P.x>a.x+120.*u) continue; float run=0.; for(int k=0;k<${LEN};k++){ vec2 z1=knot(r,k+1); float t, l=length(z1-a), d=seg(P,a,z1,t)/((3.2-.3*float(k==${LEN - 1}?1:0))*u); if(d<1.){ float w=run+t*l/u, z=(sqrt(1.-d*d)*3.4+mix(-9.,3.4,smoothstep(0.,6.,w)))*u; if(z>zc){ zc=z; vec2 g=normalize(z1-a+1e-3); al=w; ar=dot(P-a,vec2(-g.y,g.x))/(3.2*u); } } run+=l/u; a=z1; } }
  if(zc>-1e2){ float lie=(fbm(q*.010)-.5)*20.*u+on_*3.*u; if(zc+lie>h-3.*u||metal>.4){ if(zc+lie>h-(metal>.4?7.*u:1.*u)){ h=zc+lie+.50*u*sin(al*1.05+ar*1.7); cord=1.; metal=0.; } } }
 }
 o=vec4(h,metal,cord,ex<0.?-1.:raw); }`;
const SHADE = IO + N + ROWS + `uniform sampler2D G, nap; uniform float px; uniform vec3 lamp; uniform vec4 beam; uniform float calm, dead, dark;
float H(vec2 p){ return texture(G,p/size).x; }
void main(){ if(uv.x>dark){ o=vec4(vec3(.62,.74,.86)*.0011*2.1*smoothstep(.9,.0,uv.x),1.); return; } vec2 P=uv*size, Q=(P-vec2(0.,shift))/u; vec4 g=texture(G,uv); float ex=P.x-edge(P.y); float e=max(px,.75*u); vec2 gr=vec2(H(P+vec2(e,0))-H(P-vec2(e,0)),H(P+vec2(0,e))-H(P-vec2(0,e)))/(2.*e); float metal=clamp(g.y,0.,1.), cord=clamp(g.z,0.,1.), here=smoothstep(-.6*px,.6*px,ex);
 vec3 n=normalize(vec3(-gr,1.)), v=normalize(vec3((uv-.5)*vec2(-.5,-.4),1.)), Lp=vec3(lamp.xy*size,lamp.z)-vec3(P,g.x); float far=length(Lp); vec3 l=Lp/far, hv=normalize(l+v);
 float jit=hash(gl_FragCoord.xy)*.6, sh=1.; vec2 dir=normalize(l.xy); float rise=l.z/length(l.xy); for(int k=0;k<12;k++){ float d=(.9+float(k)+jit)*(.9+float(k)*.55)*u; vec2 S=P+dir*d; if(S.x<edge(S.y)) break; float hh=H(S); sh=min(sh,1.-smoothstep(-.2,1.+d*.10,(hh-g.x)/u-d*rise/u)); }
 vec2 b=uv; float reach=length((b-beam.xy)*vec2(1.,beam.w)), light=smoothstep(beam.z,beam.z*.08,reach); light*=light; int ni=nearest(P.y); float row=P.y-lace[ni].z, tight=many>0?pull[ni].x*smoothstep(-.08,.04,(P.x-mix(lace[ni].y,lace[ni].x,lace[ni].w))/size.x):0.; light*=mix(1.,.08+.92*exp(-pow((row-2.*u)/(26.*u),2.)),calm); light*=1.-.45*dead;
 float nl=max(dot(n,l),0.), nh=max(dot(n,hv),0.); vec3 warm=mix(vec3(1.,.955,.90),vec3(.86,.93,1.),dead), cold=vec3(.62,.74,.86);
 float tuft=texture(nap,Q/590.).r*.6+texture(nap,Q.yx/870.+.4).r*.4, patchy=.72+.56*fbm(Q*.013+9.);
 // near black, matt, a breath of satin where it bends to the light
 vec3 col=warm*(nl*.092*mix(.70,1.30,smoothstep(.42,.86,tuft))+pow(nh,7.)*.030)*sh*light*patchy+cold*.0011*smoothstep(.9,.0,b.x);
 col=mix(col,warm*(.05+nl*.62)*mix(.35,1.,sh)*(light+.03)*(.55+.9*tuft)*.62,clamp(g.w,0.,1.)*(1.-cord)); // the raw edge is lighter
 // dull metal
 vec3 r=reflect(-v,n); float ring=pow(nh,22.)*1.5+pow(nh,5.)*.16+.05*smoothstep(.2,.9,r.y)*step(0.,r.y); vec3 met=vec3(.90,.93,.96)*(ring*mix(.25,1.,sh)*(light*.9+.035)+.0012); col=mix(col,met,smoothstep(.55,.9,metal)); col*=1.-.96*smoothstep(.02,.4,metal)*smoothstep(.62,.5,metal);
 // waxed cord: tight it carries the light along itself, loose it is only just there
 float wax=pow(nh,34.)*2.3+pow(nh,8.)*.30; vec3 thread=warm*(nl*.16+wax*mix(.22,1.,tight))*mix(.30,1.,sh)*(light*mix(1.1,1.45,tight)+.034)+cold*.0060*smoothstep(.0,.8,n.y*.5+.5); col=mix(col,mix(warm*(nl*.30+pow(nh,20.)*.5)*mix(.4,1.,sh)*(light+.02),thread,smoothstep(.6,.95,cord)),smoothstep(.2,.5,cord));
 o=vec4(max(col,0.)*2.1*here,1.); }`;
const RUN = .33; // seconds to lace a whole row

/** rows(): [{ id, y (px from the top of the window), to 0..1 }], those he can see. drag(id, 0..1): the cord is in his hand; drag(id, null): he let go */
export default function lacing(room) {
  let P, nap, G = null, w = 1, h = 1, u = 1, tall = false, scrolled = 0; const rows = new Map(), held = new Map();
  function size(S) { [w, h] = S.css; tall = h > w || w < 700; G?.free(); G = S.target(S.w, S.h, {}); u = tall ? .92 : Math.max(.8, Math.min(1.5, h/900)); for (const c of rows.values()) c.rope = []; }
  const ends = () => (tall ? [w*.14, Math.min(w*.88, w*.14 + 420), 6] : [w*.135, w*.435, Math.max(7, Math.round(w*.3/(57*u)))]);
  // the loose end: a few pieces that fall, keep a little of the bend they had, and lie still
  function hang(S, c, x0, x1, n, dt) {
    const k = Math.round(n*(1 - c.f)*1e3)/1e3, sp = (x1 - x0)/n, H = 17*u*(1 - .13*c.o), at = Math.min(n, Math.ceil(k - .001)), got = at - k, ax = x0 + at*sp - got*sp, ay = h - c.y - H + got*2*H, one = (24 + 78*(1 - c.f)*(tall ? .55 : 1))*u/LEN, r = c.rope;
    if (!r.length) for (let j = 0; j <= LEN; j++) r.push({ x: ax + j*one*.5, y: ay - j*one*.8, a: ax + j*one*.5, b: ay - j*one*.8 });
    const hand = S.hand, hx = hand.x*w, hy = (1 - hand.y)*h; let go = 0; r[0].x = ax; r[0].y = ay;
    for (let j = 1; j <= LEN; j++) { const p = r[j], vx = (p.x - p.a)*.90, vy = (p.y - p.b)*.90; p.a = p.x; p.b = p.y; p.x += vx + Math.sin(j*1.15 + c.seed*17)*360*u*dt*dt*(j/LEN); p.y += vy - 1500*u*dt*dt; const d = Math.hypot(p.x - hx, p.y - hy); if (hand.in && d < 34*u) { p.x += hand.dx*w*.25*(1 - d/34/u); p.y -= hand.dy*h*.25*(1 - d/34/u); } go += Math.abs(vx) + Math.abs(vy); }
    for (let q = 0; q < 8; q++) for (let j = 1; j <= LEN; j++) { const a = r[j - 1], b = r[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, s = (d - one)/d; if (j === 1) { b.x -= dx*s; b.y -= dy*s; } else { a.x += dx*s*.5; a.y += dy*s*.5; b.x -= dx*s*.5; b.y -= dy*s*.5; }
      if (j > 1) { const z = r[j - 2], turn = Math.sin(j*.9 + c.seed*29)*.42, ux = a.x - z.x, uy = a.y - z.y, cs = Math.cos(turn), sn = Math.sin(turn); b.x += (a.x + ux*cs - uy*sn - b.x)*.05; b.y += (a.y + ux*sn + uy*cs - b.y)*.05; } }
    return go;
  }
  function step(c, dt) { // the lacing itself, then how tight it is: it overshoots and creaks into place
    const to = held.get(c.id) ?? c.to, was = c.f, most = held.has(c.id) ? dt*9 : dt/RUN*Math.max(.5, Math.min(1, .35 + Math.abs(to - c.f)*2)); c.f += Math.max(-most, Math.min(most, to - c.f)); const rest = Math.abs(to - c.f) < .001;
    if (rest && c.busy && c.f > 0) { c.vo += 9; c.creak = 0; } c.busy = !rest; const b = c.creak; c.creak += dt; for (const [at, by] of [[.13, -2.4], [.17, 3.2], [.29, -1.2], [.32, 1.8]]) if (b < at && c.creak >= at) c.vo += by;
    c.vo += (((rest ? 1 : .35)*(c.f > 0 ? 1 : 0) - c.o)*260 - c.vo*17)*dt; c.o = Math.max(0, Math.min(1.5, c.o + c.vo*dt)); return !rest || Math.abs(c.vo) > .004 || c.creak < .34;
  }
  function frame(S, t, dt) {
    const lace = [], pull = [], rope = [], [x0, x1, n] = ends(), shift = room.shift(); let busy = held.size > 0 || shift !== scrolled, many = 0, pitch = 1e3, last = null; const now = room.rows(), seen = new Set(); scrolled = shift;
    for (const r of now) {
      seen.add(r.id); let c = rows.get(r.id); if (!c) { let z = 7; for (const ch of r.id) z = (z*31 + ch.charCodeAt(0)) % 9973; rows.set(r.id, c = { id: r.id, f: r.to, o: r.to > 0 ? 1 : 0, vo: 0, creak: 9, seed: z/9973, rope: [], y: r.y }); }
      if (r.y !== c.y) { for (const p of c.rope) { p.y -= r.y - c.y; p.b -= r.y - c.y; } c.y = r.y; busy = true; } c.to = r.to; if (r.y < -80 || r.y > h + 80 || many >= MAX) { c.f = r.to; continue; }
      if (last !== null) pitch = Math.min(pitch, r.y - last); last = r.y; const a = step(c, dt), go = hang(S, c, x0, x1, n, Math.min(dt, 1/60)); if (a || go > .12) busy = true;
      many++; lace.push(x0, x1, h - c.y, c.f); pull.push(c.o, c.seed, n, 0); for (const p of c.rope) rope.push(p.x, p.y); if (LEN % 2 === 0) rope.push(0, 0);
    }
    for (const id of rows.keys()) if (!seen.has(id)) rows.delete(id);
    while (lace.length < MAX*4) { lace.push(0, 1, -9999, 0); pull.push(0, 0, 1, 0); } while (rope.length < MAX*(LEN/2 + 1)*4) rope.push(0);
    const own = { lace, pull, rope, many, u, shift, size: [w, h], pitch, rim: tall ? w*.028 : w*.052, dark: tall ? 2 : .60 };
    S.pass(P.HEIGHT, G, { ...own, nap }); S.pass(P.SHADE, null, { ...own, G, nap, px: w/S.w, calm: tall ? 1 : .2, dead: S.cold || 0, lamp: tall ? [-.5, .86, w*.42] : [-.13, .90, w*.12], beam: tall ? [.0, .60, 1.2, .60] : [.03, .57, .57, 1.0] });
    return busy || (S.cold > .01 && S.cold < .99);
  }
  return {
    load(S) { P = {}; for (const [k, s] of Object.entries({ NAP, HEIGHT, SHADE })) P[k] = S.program(s, undefined, k); nap = S.target(1024, 1024, { fmt: "rgba8", mips: true, wrap: S.gl.REPEAT }); S.pass(P.NAP, nap); S.mips(nap); size(S); },
    size, frame, drag(id, f) { if (f === null) held.delete(id); else held.set(id, f); },
    still(S) { const all = new Map(room.rows().map((r) => [r.id, r.to])); for (const c of rows.values()) if (all.has(c.id)) { c.f = all.get(c.id); c.o = c.f > 0 ? 1 : 0; c.vo = 0; c.busy = false; c.creak = 9; } for (let i = 0; i < 40; i++) for (const c of rows.values()) if (c.rope.length) { const [x0, x1, n] = ends(); hang(S, c, x0, x1, n, 1/60); } frame(S, 0, 1/60); },
    free() { G?.free(); nap?.free(); },
  };
}
