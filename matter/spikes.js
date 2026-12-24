// The prices: black steel spikes push through the leather from the left edge and lie flat, one for each model. Its length is what it costs; the leather is drawn tight and cracked around the turned ring where it comes through.
// A price that fell: the spike has slid back, and its old length stays as a scratch in the leather.
// Passes: height of the leather (once for each layout) | light: leather, shadow, scratch, and the steel, which is turned on a lathe, so its normals are exact. Lengths are CSS px, y up in the shader. Still when nothing moves: then nothing is drawn.
import { ROOM } from "./stage.js";
const MAX = 12, IO = `in vec2 uv; out vec4 o; uniform vec2 size; uniform float shift, u; uniform vec4 row[${MAX}]; /* y of the axis from the top, length now, length before (0: none), how much he touches it */ uniform vec4 set; /* x of the ring, radius of the root, first y, step */ uniform int many; `;
const HEIGHT = ROOM + IO + `
float ridge(float s){ float c=.5+.5*cos(6.2832*s); return c*c*(1.7-.7*c); }
void main(){ vec2 P=vec2(uv.x,1.-uv.y)*size, q=P/u; float R=set.y;
 float h=(noise(q*vec2(.0042,.0030)+3.)-.5)*64.*u+(noise(q*vec2(.011,.0085)+9.)-.5)*17.*u+(noise(q*vec2(.030,.024)+5.)-.5)*3.2*u, crack=0., near_=0.;
 for(int i=0;i<many;i++){ vec2 d=P-vec2(set.x,row[i].x); float r=length(d)/R; if(r>12.) continue; vec2 to=d/max(r*R,1e-3); float a=atan(d.y,d.x), k=float(i)*7.3, w=(noise(to*1.6+k)-.5)*1.3+(noise(vec2(r*.5,k))-.5)*.12;
  // lifted to the ring like a tent, and drawn into straight creases that run away from it, no two alike
  float tent=exp(-max(r-1.35,0.)*.60), long_=.35+1.1*noise(to*3.4+k+5.), f=pow(.5+.5*cos(a*15.+w*6.2832),4.)*long_+.5*pow(.5+.5*cos(a*31.-w*9.),5.)*exp(-max(r-1.5,0.)*.9);
  h+=R*(.62*tent+.175*f*smoothstep(1.2,2.1,r)*exp(-max(r-1.6,0.)*.30/long_)); near_=max(near_,tent);
  // drawn too tight: it has cracked, across the pull
  vec2 z=vec2(r*2.6,a*1.9+k)+.55*vec2(noise(d/R*1.5+k),noise(d/R*1.5+k+7.)); float n=abs(noise(z*1.25+2.)-.5); crack=max(crack,smoothstep(.050,.012,n)*smoothstep(5.2,1.7,r+noise(z*.7)*1.8)); }
 o=vec4(h-crack*2.2*u,crack,near_,1.); }`;
const SHADE = ROOM + IO + `uniform sampler2D H; uniform float px, cold, tall; float at(vec2 p){ return texture(H,p/size).x; }
// the turned steel: how thick it is t radii behind the ring's middle; len: the point, in radii
float thick(float t, float len){ float a=1.46-.16*pow(clamp(abs(t+.50)/.26,0.,1.),6.), b=1.08+.24*sqrt(max(0.,1.-pow((t-.10)/.27,2.))), r=0.; if(t>-.76&&t<-.24) r=a; else if(t>=-.24&&t<.40) r=max(1.08,b); if(t>=.34) r=max(t<.40?r:0.,min(1.,.92+.4*(t-.34))*(1.-(t-.34)/max(len-.34,.05))); return r; }
void main(){ vec2 P=vec2(uv.x,1.-uv.y)*size; P.y+=shift; vec2 G=vec2(P.x,size.y-P.y); float R=set.y, hf=size.y*.5, k=size.x/size.y; vec2 c=(vec2(P.x,size.y-P.y)-size*.5)/hf;
 vec2 vg=vec2(uv.x,(size.y-P.y)/size.y); vec4 a=texture(H,vg); float E=2.2*u; vec2 gr=vec2(at(G+vec2(E,0.))-at(G-vec2(E,0.)),at(G+vec2(0.,E))-at(G-vec2(0.,E)))/(2.*E);
 int i=int(clamp(floor((P.y-set.z)/set.w+.5),0.,float(many-1))); vec4 m=row[i]; vec4 up=row[max(i-1,0)]; float y=m.x-P.y, x=P.x-set.x, L=m.y, t=x/R, len=max(L/R,.6);
 // the leather, and the shadow of the steel on it: down and to the right, softer the further
 vec3 n=normalize(vec3(-gr,1.)), v=normalize(vec3(-c*.32,1.)); Hide s=hideOf(n,G/hf+5.,.10,1.,mat2(1.)); 
 float sh=1.; { vec2 off=vec2(.55,-.95)*R; float ts=(x-off.x)/R, r=thick(ts,len); float on=smoothstep(-1.6,-.3,ts); if(ts<len+1.) sh=1.-on*(1.-smoothstep(-.35,.75,abs(y-off.y)/R-max(r,.02)*.9+max(0.,ts-len))); if(i>0){ float y2=up.x-P.y, l2=max(up.y/R,.6), r2=thick(ts,l2); if(ts<l2) sh=min(sh,1.-on*(1.-smoothstep(-.35,.75,abs(y2-off.y)/R-r2*.9))); } }
 float edge=smoothstep(12.,1.5,P.x/R)*smoothstep(set.z-4.6*R,set.z-1.2*R,P.y)*(1.-smoothstep(2.4*R,4.8*R,P.y-set.z-set.w*float(many-1))), lamp=sheen(s,v,normalize(vec3(-.74,.34,.58)))*13.*edge*edge*4.2*mix(.10,1.,sh);
 vec3 col=vec3(.90,.965,1.)*lamp*(1.-.9*a.y);
 // the scratch: where the point lay before
 if(m.z>L+1.){ float q=x-L, e=m.z-L, j=(noise(vec2(x*.05,float(i)*9.))-.5)*3.*u, w0=mix(.75,.35,q/e)*u; float in_=smoothstep(-2.,3.,q)*smoothstep(1.,-1.,q-e), ln=smoothstep(w0+.6,w0-.3,abs(y-j)), l2=smoothstep(.9*u,.2*u,abs(y-j+2.6*u+1.2*u*noise(vec2(x*.03,4.))))*smoothstep(.45,.6,noise(vec2(x*.045,float(i)*5.+2.))), l3=smoothstep(.8*u,.2*u,abs(y-j-2.1*u))*smoothstep(.5,.62,noise(vec2(x*.06,float(i)*3.+8.)));
  float rough=.55+.75*noise(vec2(x*.8,y*1.4)); col=mix(col,vec3(.52,.55,.57)*.34*rough,in_*max(ln*.9,max(l2,l3)*.38)); col*=1.-.6*in_*smoothstep(2.4*u,.8*u,abs(y-j-1.6*u))*(1.-ln); }
 // the steel
 float r=thick(t,len)*R, tip=x-L, cover=smoothstep(.5*px,-.5*px,abs(y)-r)*step(-.78,t)*smoothstep(.5*px,-.5*px,tip);
 if(cover>0.){ float d=.06, slope=clamp((thick(t+d,len)-thick(t-d,len))/(2.*d),-2.5,2.5), g=clamp(y/max(r,.5),-1.,1.), nz=sqrt(max(0.,1.-g*g)); float turn=(noise(vec2(x*1.9,float(i)))-.5)*.10+(noise(vec2(x*.35,float(i)+4.))-.5)*.07; if(t<.4) turn*=2.; vec3 sn=normalize(vec3(-slope+turn,g,nz)), e=reflect(-v,sn);
  float f=atan(e.y,e.z), along=e.x, fall=mix(1.,.42,smoothstep(.0,.95,P.x/size.x)), fr=mix(.42,1.,pow(1.-nz*.96,3.));
  float line=exp(-pow((f-1.72)/.20,2.))*1.9+exp(-pow((f-1.55)/.62,2.))*.17, low=exp(-pow((f+1.95)/.34,2.))*.13, body_=.006+.030*smoothstep(-.6,1.6,f); line*=exp(-pow((along+.10)/.75,2.))*(.80+.4*noise(vec2(x*.7,float(i)*3.)));
  float shade=1.; if(i>0){ float y2=up.x-P.y; shade=1.-.5*smoothstep(2.6,1.2,abs(y2/R-.2))*step(x,up.y); }
  vec3 st=vec3(.86,.94,1.)*(line*fr*fall*(1.+.55*m.w)+low+body_)*shade; float slit=smoothstep(.05,.0,abs(t+.24))+smoothstep(.05,.0,abs(t-.37)); st*=1.-.85*slit; if(m.z>L+1.) st*=1.; col=mix(col,st,cover); }
 { float z=-tip/u, w0=.85*px+.35*u*smoothstep(0.,60.,z); // the point: the steel runs out into one thin line of light, nothing stands on it
   float ln=exp(-pow((y-.10*u)/w0,2.))*smoothstep(-1.2*px/u,.6,z)*smoothstep(min(190.,len*R/u*.55),0.,z); col+=vec3(.88,.95,1.)*ln*(.62+.5*m.w)*step(2.,L); }
 col+=vec3(.0010,.0013,.0016); o=vec4(max(mix(col,vec3(dot(col,vec3(.3,.6,.1)))*.42,cold),0.),1.); }`;

/** room: sheet() -> { x, r, top, step, rows: [{ id, y, to, from }] } in CSS px from the top of the page, or null; scrolled() -> px. touch(id, 1 | 0 | -1): his hand is over it, away, on it */
export default (room) => ({
  async load(S) { const [H, L] = await Promise.all([S.later(HEIGHT, undefined, "leather"), S.later(SHADE, undefined, "spikes")]); this.S = S; this.P = { H, L }; this.at = new Map(); this.size(S); },
  size(S) { this.H?.free(); this.H = S.target(S.w * .75, S.h * .75); this.u = Math.max(.72, Math.min(1.9, Math.min(...S.css) / 900 + (S.phone() ? .32 : 0))); this.laid = ""; this.fresh = true; },
  write() { this.fresh = true; this.S?.ask(); },
  touch(id, how) { for (const [k, c] of this.at) c.hand = k === id ? how : 0; this.S?.ask(); },
  /** each comes out of the leather after the one above it; one that fell comes out as long as it was, scratches, and slides back */
  frame(S, t, dt) {
    const D = room.sheet(); if (!D) return false; let moves = this.fresh; const now = new Set(D.rows.map((r) => r.id)); for (const k of this.at.keys()) if (!now.has(k)) this.at.delete(k);
    D.rows.forEach((r, i) => { let c = this.at.get(r.id); if (!c) { c = { x: 0, v: 0, t: -.09 * i - .15, hand: 0, lit: 0, mark: 0 }; this.at.set(r.id, c); if (S.less) { c.x = r.to; c.t = 9; c.mark = r.from > r.to ? r.from : 0; } }
      c.t += dt; const first = r.from && c.t < 1.05 ? r.from : r.to, to = c.t < 0 ? 0 : Math.max(0, first + (c.hand > 0 ? D.r * .45 : c.hand < 0 ? -D.r * .7 : 0)), k = first === r.from && r.from ? 190 : c.t < 2.2 && r.from ? 70 : 190, n = Math.max(1, Math.round(dt / .004)), d = dt / n;
      for (let j = 0; j < n; j++) { c.v += ((to - c.x) * k - c.v * Math.sqrt(k) * 1.45) * d; c.x += c.v * d; } if (r.from > r.to && c.t > 0) c.mark = Math.max(c.mark, Math.min(r.from, c.x)); else if (r.from <= r.to) c.mark = 0; c.lit += ((c.hand ? 1 : 0) - c.lit) * Math.min(1, dt * 12);
      if (c.t < 1.1 && r.from || c.t < 0 || Math.abs(c.v) > 1 || Math.abs(to - c.x) > .3 || Math.abs((c.hand ? 1 : 0) - c.lit) > .01) moves = true; else { c.x = to; c.v = 0; } });
    this.draw(S, D); this.fresh = false; const y = room.scrolled(), slid = y !== this.y; this.y = y; return moves || slid;
  },
  draw(S, D) {
    const row = [], rows = D.rows.slice(0, MAX); for (const r of rows) { const c = this.at.get(r.id); row.push(r.y, Math.max(0, c.x), c.mark, c.lit); } const many = rows.length; while (row.length < MAX * 4) row.push(0);
    const own = { size: S.css, u: this.u, row, many, set: [D.x, D.r, D.top, D.step] }, laid = `${many} ${D.x} ${D.r} ${D.top} ${D.step}`; if (laid !== this.laid) { this.laid = laid; S.pass(this.P.H, this.H, own); }
    S.pass(this.P.L, null, { ...own, H: this.H, shift: room.scrolled(), px: S.css[0] / S.w, cold: S.cold, tall: S.phone() ? 1 : 0 });
  },
  still(S) { const D = room.sheet(); if (!D) return; this.at.clear(); for (const r of D.rows) this.at.set(r.id, { x: r.to, v: 0, t: 9, hand: 0, lit: 0, mark: r.from > r.to ? r.from : 0 }); this.draw(S, D); },
  enter() { this.at?.clear(); this.fresh = true; }, free() { this.H?.free(); },
});
