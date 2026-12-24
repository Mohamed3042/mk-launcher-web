// The short videos: the front of a black leather coat, shut with a hem over a hem. Spread with two fingers it opens, the leather bunches up at both sides, and what lies inside lights the edges.
// The film itself is not drawn here: the page lays it into the opening (news/hems.js says where the hems stand, for both).
// Passes: height of the leather (half size) | light. Lengths are CSS px, y down in the page and up in the shader, z towards the eye. Still when the opening is still: then nothing is drawn.
import { ROOM } from "./stage.js";
import { HEMS } from "../news/hems.js";

const IO = `in vec2 uv; out vec4 o; uniform vec2 size; `;
// height | how much leather is pushed together here | how far from the hem | 0 .. 1 leather; there is nothing between the hems
const HEIGHT = ROOM + IO + HEMS + `
float smax(float a, float b, float k){ float h=clamp(.5+.5*(a-b)/k,0.,1.); return mix(b,a,h)+k*h*(1.-h); }
float ridge(float s){ float c=.5+.5*cos(6.2832*s); return c*c*(1.7-.7*c); }
void main(){ vec2 P=vec2(uv.x,1.-uv.y)*size; vec2 e=hems(P.y); float dl=e.x-P.x, dr=P.x-e.y; bool left=dl>0.; float d=left?dl:dr, side=left?-1.:1.; if(!left&&dr<=0.){ o=vec4(-60.*u,0.,min(dl,dr),0.); return; } float dn=d<130.*u||off_(P.y)>0.?min(d,length(P-nearest(P,left))):d;
 float G=max(0.,left?g.x-e.x:e.y-g.x), L=max(95.*u,G*.62), pull=G/L*exp(-d/L), m=d+G*(1.-exp(-d/L)); vec2 q=vec2(m*side,P.y)/u;
 // it hangs: long soft folds. Spread, it is gathered: folds beside the hem, deeper where more is pushed together; they run along the hem, join and part
 float h=(noise(q*vec2(.0062,.0017)+side*3.)-.5)*52.+(noise(q*vec2(.016,.0046)+9.)-.5)*13.+(noise(q*vec2(.034,.012)+5.)-.5)*3.;
 float w1=(noise(q*vec2(.0030,.0036)+side*17.)-.5)*1.5, w2=(noise(q*vec2(.0034,.0030)+side*29.+4.)-.5)*1.9, have=smoothstep(.02,1.15,pull)*smoothstep(26.*u,96.*u,dn+26.*u*noise(vec2(P.y*.009/u,side*4.)));
 float f1=ridge(m/(128.*u)+w1-.18)*(.65+.7*noise(vec2(P.y*.0036/u+side*5.,2.))), f2=ridge(m/(196.*u)+w2+.3)*(.5+.9*noise(vec2(P.y*.0046/u+side*8.,6.))); h+=have*smax(f1*21.,f2*25.,9.);
 // the hem: folded over, a hollow along the stitches
 float r=13., x=dn/u; h+=x<r?-(1.-sqrt(max(0.,1.-pow(1.-x/r,2.))))*r*1.7:0.; h+=4.*smoothstep(46.,31.,x)-1.8*exp(-pow((x-21.)/3.4,2.))-1.8*exp(-pow((x-31.)/3.4,2.))+.55*sin(P.y/u*.5236+2.*noise(vec2(P.y*.03/u,side)))*exp(-pow((x-26.)/10.,2.));
 if(left&&dr>0.) h+=9.; o=vec4(h*u,pull,dn,1.); }`;
const SHADE = ROOM + IO + HEMS + `uniform sampler2D H; uniform float lit, cold, tall; float at(vec2 p){ return texture(H,p/size).x; }
void main(){ vec2 P=uv*size, Y=vec2(P.x,size.y-P.y); vec4 a=texture(H,uv); vec2 e=hems(Y.y); float dl=e.x-Y.x, dr=Y.x-e.y, dh=dl>0.?dl:dr, side=dl>0.?-1.:1.; if(dl<=0.&&dr<=0.){ o=vec4(0.,0.,0.,1.); return; }
 vec2 C=dh<130.*u||off_(Y.y)>0.?nearest(Y,dl>0.):vec2(Y.x-side*dh,Y.y), nr=Y-C; float d=length(nr); if(d>dh){ d=dh; nr=vec2(side*dh,0.); } nr=d>.4?nr/d:vec2(side,0.); vec2 ta=vec2(-nr.y,nr.x)*side; float run=along(Y.y-nr.y*d);
 float E=1.6; vec2 gr=vec2(at(P+vec2(E,0.))-at(P-vec2(E,0.)),at(P+vec2(0.,E))-at(P-vec2(0.,E)))/(2.*E); float thread=0.; vec3 tn=vec3(0.,0.,1.);
 for(int k=0;k<2;k++){ float w=d/u-(k==0?21.:31.), t=run/u/12.+float(k)*.5, c=floor(t), f=(t-c-.5)*12.; vec2 z=vec2(w+(hash12(vec2(c,float(k)+side))-.5)*.6,f); float l=clamp(z.y,-3.6,3.6); z.y-=l; float dd=length(z)/1.45; if(dd<1.){ thread=smoothstep(1.,.72,dd); vec2 q=nr*z.x+ta*(z.y+l*.12); tn=normalize(vec3(q.x,-q.y,1.45*sqrt(1.-dd*dd)+.35)); } }
 vec3 n=normalize(vec3(-gr,1.)); float hf=size.y*.5, k=size.x/size.y; vec2 c=(P-size*.5)/hf; vec3 v=normalize(vec3(-c*.32,1.)); float m=dh+(dl>0.?g.x-e.x:e.y-g.x)*(1.-exp(-dh/(170.*u))); Hide s=hideOf(n,vec2(m*side,P.y)/hf+3.,.38,1.,mat2(1.));
 vec3 ob=vec3(c,a.x/hf), A=vec3(-k*.98,.70,.34), B=vec3(-k*.52,1.42,.34); // the lamp of the house, upper left
 float sh=1.; vec3 l=normalize(mix(A,B,.5)-ob); for(int i=1;i<9;i++){ float t=float(i)*float(i)*1.7*u; vec2 S=P+l.xy*t; sh=min(sh,1.-smoothstep(-1.*u,6.*u+t*.35,at(S)-a.x-l.z*t)); }
 float lamp=tube(s,v,ob,A,B,.032)*13.*mix(.12,1.,sh)*mix(1.,.15,tall)*mix(1.,.30,smoothstep(.0,.55,uv.x)*(1.-tall));
 // what lies inside lights the leather: the rolled hem first, then the sides of the folds that look at it, less and less; not below or above the opening
 vec2 em=hems(g.y); float wide=max(0.,em.y-em.x), open_=smoothstep(0.,14.*u,wide)*mix(.55,1.,smoothstep(.1,.9,wide/(g.w*2.)))*exp(-max(0.,max(g.y-g.z-ends.x*.9-Y.y,Y.y-g.y-g.z-ends.y*.9))/(38.*u)), far=d/u; float hi=(g.z*2.+ends.x+ends.y)*.2; vec3 li=normalize(vec3(-nr.x*(d+30.*u),nr.y*(d+30.*u)+clamp(size.y-g.y-P.y,-hi,hi)*.4,(30.+.55*d/u)*u)); float look=max(dot(n,li)*1.25-.25,0.), hem=max(dot(n,normalize(vec3(-nr.x,nr.y,.25))),0.);
 float rim=hem*hem*exp(-far/13.)*.42+sheen(s,v,li)*11.*exp(-far/120.)+look*look*.060*exp(-far/85.)*(.6+.4*s.cav);
 vec3 col=vec3(.90,.965,1.)*lamp+vec3(1.,.97,.93)*rim*lit*open_;
 float tl=max(dot(tn,l),0.)*.10*mix(.2,1.,sh)*exp(-dot(c-A.xy,c-A.xy)*.35)+max(dot(tn,li),0.)*.12*lit*open_*exp(-far/60.)+.0035; col=mix(col,vec3(.80,.76,.68)*tl,thread*.9);
 o=vec4(max(mix(col,vec3(dot(col,vec3(.3,.6,.1)))*.42,cold),0.),1.); }`;

/** room: now() -> { want 0 shut .. 1 open .. 2 all the way, held, lit }, geo(mid) -> { cx, cy, f, up, dn, w2 }, shape(geo, { mid, end }, u) is told where the hems stand, each time they move */
export default (room) => ({
  async load(S) { const [H, L] = await Promise.all([S.later(HEIGHT, undefined, "coat"), S.later(SHADE, undefined, "coat light")]); this.P = { H, L }; this.o = { mid: 0, end: 0, vm: 0, ve: 0 }; this.lit = 0; this.size(S); },
  size(S) { this.H?.free(); const k = S.phone() ? .8 : .6; this.H = S.target(S.w * k, S.h * k); this.u = Math.max(.72, Math.min(1.35, Math.min(...S.css) / 900 + (S.phone() ? .32 : 0))); this.fresh = true; },
  frame(S, t, dt) {
    const { o } = this, { want, held, lit } = room.now(), n = Math.max(1, Math.round(dt / .004)), d = dt / n; // it has weight: it overshoots once and settles; the ends follow the middle
    for (let i = 0; i < n; i++) { const km = held ? 900 : 120, cm = held ? 46 : 14.5; o.vm += ((want - o.mid) * km - o.vm * cm) * d; o.mid += o.vm * d; o.ve += ((o.mid - o.end) * 210 - o.ve * 19) * d; o.end += o.ve * d; if (o.mid < 0) { o.mid = 0; o.vm *= -.12; } if (o.end < 0) { o.end = 0; o.ve = 0; } }
    this.lit += (lit - this.lit) * (1 - Math.exp(-dt * 7)); const rest = !held && !this.fresh && Math.abs(want - o.mid) + Math.abs(want - o.end) < .0012 && Math.abs(o.vm) + Math.abs(o.ve) < .006 && Math.abs(lit - this.lit) < .01; if (rest) { o.mid = o.end = want; o.vm = o.ve = 0; } this.fresh = false; return this.draw(S) && !rest;
  },
  draw(S) { const geo = room.geo(this.o.mid), o = this.o, own = { size: S.css, g: [geo.cx, geo.cy, geo.f, geo.w2], ends: [geo.up, geo.dn], o_: [o.mid, o.end], u: this.u }; S.pass(this.P.H, this.H, own); S.pass(this.P.L, null, { ...own, H: this.H, lit: this.lit, cold: S.cold, tall: S.phone() ? 1 : 0 }); room.shape(geo, o, this.u); return true; },
  still(S) { const { want, lit } = room.now(); Object.assign(this.o, { mid: want, end: want, vm: 0, ve: 0 }); this.lit = lit; this.draw(S); },
  enter() { this.fresh = true; }, free() { this.H?.free(); },
});
