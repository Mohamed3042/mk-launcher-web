// The matter. Lengths are CSS px, y down, z toward the eye. See NOTES.md for the order of the passes.
import { HEAD } from "./gl.js";
const BIC = `vec4 bic(sampler2D t, vec2 uv){ vec2 sz=vec2(textureSize(t,0)); vec2 p=uv*sz-.5, i=floor(p), f=p-i, f2=f*f, f3=f2*f; vec2 w0=(1.-3.*f+3.*f2-f3)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3; vec2 g0=w0+w1, g1=w2+w3, a=(i-.5+w1/g0)/sz, b=(i+1.5+w3/g1)/sz;
 return (texture(t,a)*g0.x+texture(t,vec2(b.x,a.y))*g1.x)*g0.y+(texture(t,vec2(a.x,b.y))*g0.x+texture(t,b)*g1.x)*g1.y; }\n`;
const NOISE = `float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x+p.y*7.13); }
vec2 hash2(vec2 p){ vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }\n`;
// a thing: a=(x,y,half size,turn) b=(push px, layer, crisp, light) c=(colour, seed) d=(dry, wet, red, flash; +2 = came forward) e=(place of the light in it x,y, how narrow it shines, side that is out or 0) f=(warm line, 0, 0, 0)
export const THING_VS = HEAD + `in vec4 a,b,c,d,e,f; out vec2 q; out vec2 P; flat out vec4 A,B,C,D,E,F0; uniform vec4 frame; uniform float grow;
void main(){ vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; q=k*grow; float s=sin(a.w), co=cos(a.w); P=a.xy+mat2(co,s,-s,co)*q*a.z; A=a;B=b;C=c;D=d;E=e;F0=f; gl_Position=vec4((P-frame.xy)/frame.zw*2.-1.,0,1); }`;
const THING = `in vec2 q; in vec2 P; flat in vec4 A,B,C,D,E,F0; uniform sampler2DArray rel; uniform float relSize, cell;
bool big(){ return D.w>=2.; } // the first one: only its highest parts really touch the skin
float out_(vec2 p){ return E.w==0.?1.:smoothstep(-.42,.38,dot(p,vec2(cos(E.w),sin(E.w)))); } // some lie slanted: one side is still under
float R(vec2 p, float lod){ vec2 t=p*.5+.5; vec2 e=step(vec2(0),t)*step(t,vec2(1)); return e.x*e.y*textureLod(rel,vec3(t,B.y),lod).r*out_(p); }
float body(vec2 p){ return exp(-dot(p,p)*1.35)*.58; } // the soft hill round it: this is what makes one tent of two that lean on each other
float press(float r){ return smoothstep(0.,1.05,r)*(big()?.62:.52); }
float lodFor(float px){ return max(0.,log2(relSize/(2.*A.z)*px)); }\n`;
export const OBST = THING + `layout(location=0) out vec4 o; void main(){ float b=body(q), h=abs(B.x)*(b+press(R(q,lodFor(cell*2.6)))); bool in_=b>.012; o = B.x>=0. ? vec4(in_?h:-999.,-999.,0,0) : vec4(-999.,in_?h:-999.,0,0); }`;
export const DETAIL = THING + BIC + `layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; uniform sampler2D F; uniform vec4 world; uniform float px, t, gain;
void main(){ float sg=B.x<0.?-1.:1., H=abs(B.x); vec4 f=bic(F,(P-world.xy)/world.zw);
 float lc=lodFor(cell*2.6), lf=lodFor(px)+(1.-B.z)*3.2+(big()?.5:.7); float rc=R(q,lc), rf=R(q,lf); float gap=sg*f.x-H*(body(q)+press(rc));
 float con=smoothstep(H*.16+3.+cell*2.2*min(length(f.yz),2.5),.0,gap)*smoothstep(1.5,11.,H); // what does not press leaves no trace
  float inside=smoothstep(1.,.94,max(abs(q.x),abs(q.y)));
 float e=max(exp2(lf)/relSize*1.4,.004); vec2 X=vec2(e,0), Y=vec2(0,e); float k=sg*H*gain;
 vec2 gf=vec2(press(R(q+X,lf))-press(R(q-X,lf)),press(R(q+Y,lf))-press(R(q-Y,lf)))/(2.*e*A.z), gc=vec2(press(R(q+X,lc))-press(R(q-X,lc)),press(R(q+Y,lc))-press(R(q-Y,lc)))/(2.*e*A.z);
 vec2 g=(gf-gc*.8)*k*con; float s=sin(A.w), co=cos(A.w); g=mat2(co,s,-s,co)*g; g*=1./sqrt(1.+dot(g,g)*.16); // cliffs become round lips
 o0=vec4((press(rf)-press(rc))*k*con*inside, g*inside, 0.);
 // the light inside sits in ONE place (E) and comes out through the thinnest skin round it; the rest of the thing stays black skin
 float bd=dot(q-E.xy,q-E.xy), r1=R(q,lodFor(px*3.)), r3=R(q,lodFor(A.z*.10)), sil=smoothstep(.10,.6,r1), rid=clamp(1.+(r1-r3)*3.,.35,1.5);
 float L=B.w*(.50*exp(-bd*E.z)+.95*exp(-bd*E.z*6.))*mix(.16,1.,sil)*rid*(1.+fract(D.w)*2.); vec3 col=mix(C.rgb*mix(vec3(1.,.55,.30),vec3(1.),smoothstep(.0,.45,L)),pow(C.rgb,vec3(.66)),smoothstep(.35,1.25,L))*L; // hotter is brighter, never white: the tube is the only white light
 // off the first one there is no colour, only one thin warm line on the crest, where the skin is stretched thinnest
 float r2=R(q,lodFor(A.z*.05)), crest=smoothstep(.55,.92,r1)*smoothstep(.012,.05,rf-r2+.02*(r1-r3))*exp(-bd*5.); col+=C.rgb*F0.x*crest*con;
 // one thread of red, only when it needs him
 float y=q.y-.10*sin(q.x*4.+C.w)-.05*sin(q.x*9.+C.w*2.); float w=.016+.010*sin(q.x*6.+C.w*3.); float th=smoothstep(w+px/A.z,w*.2,abs(y))*smoothstep(1.02,.7,abs(q.x)); col+=vec3(1.,.02,.012)*th*D.z*2.6;
 o1=vec4(col, 1.); float near=smoothstep(1.35,.75,length(q)); o2=vec4(D.x*near, D.y*near, 0., con*inside*(big()?1.:.6)*smoothstep(.05,.3,r1)); }`;
// ---- the membrane. State: (h, v) in 32 bit, or (h rounded, rest, v) in 16 bit
export const SIM = (half) => `out vec4 o; uniform sampler2D S, O; uniform float c2, k, damp, time, breath, cell; uniform vec4 fold; uniform vec4 world; uniform vec4 fing[2];
float H(ivec2 c){ c=clamp(c,ivec2(0),textureSize(S,0)-1); ${half ? "vec4 s=texelFetch(S,c,0); return s.x+s.y;" : "return texelFetch(S,c,0).x;"} }
void main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec4 s=texelFetch(S,c,0); float h=H(c), v=${half ? "s.z" : "s.y"};
 float lap=((H(c+ivec2(1,0))+H(c-ivec2(1,0))+H(c+ivec2(0,1))+H(c-ivec2(0,1)))*4.+H(c+ivec2(1,1))+H(c-ivec2(1,1))+H(c+ivec2(1,-1))+H(c+ivec2(-1,1))-20.*h)/6.;
 vec2 P=world.xy+(vec2(c)+.5)*cell; float pr=breath*(sin(P.x*.0071+time*.23)*sin(P.y*.0093-time*.17)+.6*sin(P.y*.013+time*.31)*sin(P.x*.011-time*.12));
 vec2 w=P-fold.xy; w=vec2(cos(fold.z)*w.x+sin(fold.z)*w.y,cos(fold.z)*w.y-sin(fold.z)*w.x); w.y+=34.*sin(w.x*.011+fold.z*3.); pr+=fold.w*exp(-w.y*w.y/520.-w.x*w.x/90000.); // one long fold that wanders
 v=(v+c2*lap-k*h+pr)*damp; v=clamp(v,-24.,24.); h+=v; vec2 ob=texelFetch(O,c,0).xy;
 if(h<ob.x){ float n=ob.x-h; h=ob.x; v=max(v,0.)*.3+n*.03; } if(h>-ob.y){ float n=h+ob.y; h=-ob.y; v=min(v,0.)*.3-n*.03; }
 for(int i=0;i<2;i++){ if(fing[i].w<=0.) continue; vec2 q=P-fing[i].xy; float f=-fing[i].w+dot(q,q)/(2.*fing[i].z); if(h>f){ h=mix(h,f,.35); v*=.6; } }
 ${half ? "float hi=floor(h*4.)*.25; o=vec4(hi,h-hi,v,1.);" : "o=vec4(h,v,0,1);"} }`;
export const SLOPE = (half) => `out vec4 o; uniform sampler2D S; uniform float cell; float H(ivec2 d){ ivec2 c=clamp(ivec2(gl_FragCoord.xy)+d,ivec2(0),textureSize(S,0)-1); ${half ? "vec4 s=texelFetch(S,c,0); return s.x+s.y;" : "return texelFetch(S,c,0).x;"} }
void main(){ float a=H(ivec2(-1,-1)),b=H(ivec2(0,-1)),c=H(ivec2(1,-1)),d=H(ivec2(-1,0)),e=H(ivec2(0)),f=H(ivec2(1,0)),g=H(ivec2(-1,1)),h=H(ivec2(0,1)),i=H(ivec2(1,1)); o=vec4(e,((c+2.*f+i)-(a+2.*d+g))/(8.*cell),((g+2.*h+i)-(a+2.*b+c))/(8.*cell),(b+d+f+h-4.*e)/(cell*cell)); }`;
// ---- baked once: smooth relief (8 bit steps become slopes), the grain of the skin with its condensation
export const DEBAND = `in vec2 uv; out vec4 o; uniform sampler2D a; uniform sampler2DArray rel; uniform float layer, first; uniform vec2 dir; float S(vec2 p){ return first>.5?texture(a,p).r:textureLod(rel,vec3(p,layer),0.).r; }
void main(){ float c=S(uv), s=0., w=0.; for(int i=-8;i<=8;i++){ float v=S(uv+dir*float(i)), d=(v-c)*255.; float k=exp(-float(i*i)/22.)*exp(-d*d/9.); s+=v*k; w+=k; } o=vec4(s/w,0,0,1); }`;
export const MICRO = `in vec2 uv; out vec4 o; uniform float size; ` + NOISE + `
float beads(vec2 p, float n, float have, float r0, float r1, float tall){ vec2 g=p*n, i=floor(g), f=g-i; float h=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 c=mod(i+vec2(x,y),n); vec2 j=hash2(c+n*1.7), k=hash2(c+n*3.1+9.); if(k.x>have) continue; float r=mix(r0,r1,k.y*k.y); vec2 d=vec2(x,y)+.15+.7*j-f; d.y*=mix(1.,.80,j.x); float q=1.-dot(d,d)/(r*r); if(q>0.) h=max(h,sqrt(q)*r*tall); } return h/n*size; }
float grain(vec2 p){ return beads(p,190.,.8,.25,.60,.20)+beads(p+.013,120.,.35,.2,.5,.16); }
float H(vec2 p){ return grain(p)+beads(p,96.,.20,.18,.42,.55)+beads(p,43.,.14,.10,.30,.60); }
void main(){ float e=.6/1024.; float h=H(uv); vec2 g=vec2(H(uv+vec2(e,0))-H(uv-vec2(e,0)),H(uv+vec2(0,e))-H(uv-vec2(0,e)))/(2.*e*size); o=vec4(clamp(g,-3.,3.), h, smoothstep(.5,1.6,h-grain(uv))); }`;
// ---- tension folds: noise pulled along the slope, so creases run from peak to foot, like cloth under load
export const FOLDS = BIC + NOISE + `in vec2 uv; out vec4 o; uniform sampler2D F, prev; uniform vec4 view, world; uniform float amp, reach, steps, second, size;
vec2 G(vec2 P){ return texture(F,(P-world.xy)/world.zw).yz; } float ns(vec2 P){ return second>.5?texture(prev,(P-view.xy)/view.zw).r:vn(P*.047/size)*.72+vn(P*.115/size+40.)*.28; }
void main(){ vec2 P0=view.xy+uv*view.zw; vec2 g0=bic(F,(P0-world.xy)/world.zw).yz; float sl=length(g0); if(sl<(second>.5?.03:.004)){ o=vec4(second>.5?0.:.5,0,0,1); return; } // below .03 a fold weighs nothing: do not walk there
 float s=ns(P0), w=1.; for(int d=-1;d<=1;d+=2){ vec2 P=P0, last=normalize(g0); for(float i=1.;i<=32.;i++){ if(i>steps) break; vec2 g=G(P); g=length(g)>.006?normalize(g):last; last=g; P+=g*float(d)*reach; float k=1.-i/(steps+1.); s+=ns(P)*k; w+=k; } }
 s/=w; if(second<.5){ o=vec4(s,0,0,1); return; }
 float n=clamp((s-.5)*6.,-1.6,1.6); n=n>0.?n*n*.9+n*.25:n*.30; o=vec4(n*amp*size*smoothstep(.03,.45,sl)*(1.-.5*smoothstep(1.1,2.,sl)),0,0,1); }`;
// ---- all heights of the visible piece together: height, slope, tension
export const COMPOSE = BIC + `in vec2 uv; out vec4 o; uniform sampler2D F, D, L, WT; uniform vec4 view, world;
 float wa(vec2 u){ return texture(WT,u).r; }
void main(){ vec2 P=view.xy+uv*view.zw; vec4 f=bic(F,(P-world.xy)/world.zw), d=texture(D,uv); vec2 e=1./vec2(textureSize(L,0)); vec2 u=e*view.zw*2.;
 float l=texture(L,uv).r; vec2 lg=vec2(texture(L,uv+vec2(e.x,0)).r-texture(L,uv-vec2(e.x,0)).r,texture(L,uv+vec2(0,e.y)).r-texture(L,uv-vec2(0,e.y)).r)/u; vec2 we=1./vec2(textureSize(WT,0)), wu=we*view.zw*2.; float w=wa(uv); vec2 wg=vec2(wa(uv+vec2(we.x,0))-wa(uv-vec2(we.x,0)),wa(uv+vec2(0,we.y))-wa(uv-vec2(0,we.y)))/wu; wg*=1./sqrt(1.+dot(wg,wg)*.18);
 o=vec4(f.x+d.x+l+w,f.yz+d.yz+lg+wg,f.w); }`;
export const SHADOW = `in vec2 uv; out vec4 o; uniform sampler2D G; uniform vec4 view; uniform vec3 lampA, lampB; uniform float jit;
float hs(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){ vec2 P=view.xy+uv*view.zw; float h=textureLod(G,uv,0.).x+.6; vec3 p=vec3(P,h), L=mix(lampA,lampB,.35)-p; float len=length(L); vec3 d=L/len; float mx=min(len*.96,520.), j=hs(gl_FragCoord.xy)*.7, s=1.;
 for(int i=0;i<14;i++){ float t=mx*pow((float(i)+.35+j)/14.,1.7); vec3 q=p+d*t; vec2 u=(q.xy-view.xy)/view.zw; if(u.x<-.02||u.y<-.02||u.x>1.02||u.y>1.02) break; float hh=textureLod(G,u,1.6+float(i)*.22).x; s=min(s,.5+(q.z+1.5-hh)/(t*.20+3.)); }
 float a3=textureLod(G,uv,3.6).x, a5=textureLod(G,uv,5.2).x, a6=textureLod(G,uv,6.4).x; float ao=1./(1.+max(0.,a3-h)*.16+max(0.,a5-h)*.055+max(0.,a6-h)*.022); o=vec4(clamp(s,0.,1.),ao,0,1); }`;
export const DOWN = `in vec2 uv; out vec4 o; uniform sampler2D a; uniform float knee; void main(){ vec2 e=.5/vec2(textureSize(a,0)); vec4 s=texture(a,uv)*4.+texture(a,uv+e*2.)+texture(a,uv-e*2.)+texture(a,uv+vec2(e.x,-e.y)*2.)+texture(a,uv+vec2(-e.x,e.y)*2.); s/=8.; if(knee>0.){ float l=max(s.r,max(s.g,s.b)); s.rgb*=max(0.,l-knee)/max(l,1e-4); s.rgb=min(s.rgb,vec3(24.)); } o=s; }`;
export const UP = `in vec2 uv; out vec4 o; uniform sampler2D a, b; uniform float mixin; void main(){ vec2 e=1./vec2(textureSize(a,0)); vec4 s=(texture(a,uv+vec2(e.x,e.y))+texture(a,uv+vec2(-e.x,e.y))+texture(a,uv+vec2(e.x,-e.y))+texture(a,uv-e))/16.+(texture(a,uv+vec2(e.x,0))+texture(a,uv-vec2(e.x,0))+texture(a,uv+vec2(0,e.y))+texture(a,uv-vec2(0,e.y)))/8.+texture(a,uv)/4.; o=mix(texture(b,uv),s,mixin); }`;
// ---- light on wet black
export const SHADE = NOISE + `in vec2 uv; out vec4 o; uniform float dbg, power; uniform sampler2D G, WT, LF, E, M, E2, E4, SH, MI; uniform vec4 view; uniform vec3 eye, lampA, lampB, lamp2A, lamp2B; uniform vec2 scrA, scrB; uniform float lampR, reach, key, key2, sheen, skin, film, rough, grainAmp, glowAmp, micro, on, fine;
float tube(vec3 N, vec3 V, vec3 p, vec3 a, vec3 b, float rad, float al){ vec3 R=reflect(-V,N), L0=a-p, Ld=b-a; float RL=dot(R,Ld), den=dot(Ld,Ld)-RL*RL; float t=clamp((dot(R,L0)*RL-dot(L0,Ld))/max(den,1.),0.,1.); vec3 L=L0+Ld*t, c=dot(L,R)*R-L; L+=c*clamp(rad/max(length(c),.001),0.,1.); float d=length(L); L/=d; vec3 h=normalize(L+V);
 float nh=clamp(dot(N,h),0.,1.), nl=clamp(dot(N,L),0.,1.), nv=clamp(dot(N,V),.02,1.), vh=clamp(dot(V,h),0.,1.), a2=al*al, q=nh*nh*(a2-1.)+1.; float k=al*.5; float F=.045+.955*pow(1.-vh,5.); return a2/(3.1416*q*q)*al/min(1.,al+rad/(2.*d))*.25/((nl*(1.-k)+k)*(nv*(1.-k)+k))*F*nl*min(sqrt(340./d)*.8,1.); }
void main(){ vec2 P0=view.xy+uv*view.zw; vec2 P=P0; for(int i=0;i<2;i++){ float h=textureLod(G,(P-view.xy)/view.zw,1.).x; P=P0+(eye.xy-P0)*h/eye.z; } vec2 u=(P-view.xy)/view.zw;
 vec4 g=textureLod(G,u,0.), m=texture(M,u), sh=texture(SH,u); float dry=m.r, wetx=m.g, txt=m.b, con=m.a, run=texture(WT,u).g;
 // the skin's own grain and condensation; less of it on tight places, more where the wetness lies
 float zone=smoothstep(.30,.72,fbm(P*.0042+3.))*.75+.25+wetx*.6; vec4 t1=texture(MI,P*fine/512.), t2=texture(MI,P.yx*fine/811.+.37); float tight=clamp(con*.12,0.,1.);
 vec2 mg=(t1.xy*zone+t2.yx*.35)*micro*(1.-tight)*(1.-.6*txt); float bead=t1.w*zone*(1.-tight)*(1.-dry); mg*=1.-.85*run; bead=max(bead,run);
 vec2 gr=g.yz; vec3 p=vec3(P,g.x), V=normalize(eye-p); vec3 Nr=normalize(vec3(-(gr+mg),1.)), Nw=normalize(vec3(-(gr+mg*mix(.10,1.1,bead)),1.));
 float shadow=sh.x*sh.x*(3.-2.*sh.x), ao=sh.y; float wet=(1.-dry)*(1.-.88*txt);
 float a1=mix(film,film*.6,bead), a2=rough;
 float s1=tube(Nw,V,p,lampA,lampB,lampR,a1)*wet, s2=tube(Nr,V,p,lampA,lampB,lampR,a2)*(1.-.8*txt)*mix(1.,.55,dry); float r1=tube(Nw,V,p,lamp2A,lamp2B,60.,a1+.10)*wet*smoothstep(.10,.55,length(gr)); // the far lamp only draws edges, flat skin stays black
 vec3 cool=vec3(.90,.965,1.), dim=vec3(.62,.78,.92);
 vec3 col=cool*(s1*key+s2*sheen)*shadow*mix(.35,1.,ao)*on + dim*r1*key2*ao*(.25+.75*on);
 // the black itself: a satin that the tube reaches only a little way; it gives every bump its body
 vec3 lb=lampB-lampA, L=lampA+lb*clamp(dot(p-lampA,lb)/dot(lb,lb),0.,1.)-p; float ld=length(L); L/=ld; float fall=1./(1.+ld*ld/(reach*reach)); col+=vec3(.80,.93,1.05)*(skin*(1.+3.*con)*max(dot(Nr,L),0.)*fall*shadow*on*(1.+1.6*dry*(.6+.8*vn(P*.9)*vn(P*.21)))+.0011)*ao*(1.-.6*txt);
 // light from inside: sharp on contact, a haze through the rest
 float nv=clamp(dot(Nw,V),0.,1.), F=.045+.955*pow(1.-nv,5.); vec4 e0=texture(E,u), e2=texture(E2,u), e4=texture(E4,u); // the skin is thick: only a haze comes through, least where it is steep, and its pores stay black
 vec2 du=vec2(1.5)/vec2(textureSize(E4,0)); vec2 to=vec2(dot(texture(E4,u+vec2(du.x,0)).rgb-texture(E4,u-vec2(du.x,0)).rgb,vec3(.4)),dot(texture(E4,u+vec2(0,du.y)).rgb-texture(E4,u-vec2(0,du.y)).rgb,vec3(.4))); // where the light lies from here: it falls on the skin next to it
 float facing=clamp(.55-dot(gr+mg*.6,to/(length(to)+1e-4))*1.1,0.,1.9), thin=1./(1.+dot(gr,gr)*.8), pore=1.-.16*smoothstep(.55,.05,t1.z)*(1.-tight); vec3 inner=(e0.rgb*.22+e2.rgb*.78)*(.45+.55*thin)*pore+e4.rgb*(.55*facing+1.6*run*facing); inner*=(1.-.72*run)*(1.-.85*smoothstep(.9,4.5,abs(texture(LF,u).r))); col+=inner*glowAmp*(1.-F)*(1.-.5*txt); float seam=texture(WT,u).z; col+=vec3(1.,.34,.085)*(pow(seam,16.)*.8+pow(seam,3.)*.055);
 col*=1.-.55*smoothstep(.0,1.,length((uv-.5)*vec2(1.05,1.12))*1.25-.25);
 // the lamp itself hangs in front of the skin: it is the PC. PC away = lamp out
 vec2 q=P0-view.xy-scrA, ba=scrB-scrA; float tt=dot(q,ba)/dot(ba,ba), cl=clamp(tt,0.,1.), ds=length(q-ba*cl), px=fwidth(ds), body=smoothstep(px,-px,ds-lampR*1.18); vec2 nn=normalize(vec2(-ba.y,ba.x)); float side=dot(q,nn)/(lampR*1.18);
 float along=tt*length(ba); float lit=on*smoothstep(lampR*2.6,lampR*2.9,along); float ring=smoothstep(1.2,.2,abs(along-lampR*2.1)); vec3 metal=vec3(.010,.012,.014)*(.5+7.*pow(max(0.,1.-abs(side-.30)*1.5),4.)+2.*ring)+vec3(.5,.52,.55)*.10*on*smoothstep(lampR*1.2,lampR*2.7,along)*pow(max(0.,1.-abs(side)),2.);
 vec3 glass=vec3(.96,.985,1.)*power*(1.1+7.*pow(max(0.,1.-side*side),1.5))*(.35+.65*smoothstep(lampR*2.6,lampR*9.,along)); col=mix(col,mix(metal,glass,lit),body);
 o=vec4(max(col,0.),1.); if(dbg>0.) o=dbg<1.5?vec4(vec3(g.x/140.),1.):dbg<2.5?vec4(g.yz*.5+.5,.5,1.):dbg<3.5?vec4(sh.x,sh.y,0.,1.):vec4(e0.rgb,1.); }`;
export const FINISH = `in vec2 uv; out vec4 o; uniform sampler2D a, b; uniform float seed, bloom, expo; uniform vec2 res;
float hash(vec2 p){ vec3 q=fract(p.xyx*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){ vec2 u=vec2(uv.x,1.-uv.y); vec3 c=texture(a,u).rgb+texture(b,u).rgb*bloom; c*=expo; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=clamp(c,0.,1.); c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.3,.6,.1)); c+= (hash(gl_FragCoord.xy+seed)-.5)*mix(.010,.030,smoothstep(0.,.35,l)); o=vec4(c,1); }`;
// drops and running water: a=(x,y,rx,ry) b=(turn, tall, seed, born)
// where words lie the skin is calm: a=(x,y,half width,half height)
export const PAD_VS = HEAD + `in vec4 a; out vec2 q; flat out vec4 A; uniform vec4 frame; void main(){ vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vec2 m=a.zw+90.; q=k*m; A=a; gl_Position=vec4((a.xy+q-frame.xy)/frame.zw*2.-1.,0,1); }`;
export const PAD = `in vec2 q; flat in vec4 A; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; void main(){ vec2 d=max(abs(q)-A.zw,0.); o0=vec4(0); o1=vec4(0); o2=vec4(0,0,exp(-dot(d,d)/1500.)*clamp(A.w/9.,0.,1.),0); }`;
export const DROP_VS = HEAD + `in vec4 a,b; out vec2 q; flat out vec4 A,B; uniform vec4 frame; uniform float t; void main(){ vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; q=k*1.15; float s=sin(b.x), co=cos(b.x); A=a; B=b; B.w=b.w<0.?1.:smoothstep(b.w,b.w+.5,t); vec2 P=a.xy+mat2(co,s,-s,co)*(q*a.zw*step(.001,B.w)); gl_Position=vec4((P-frame.xy)/frame.zw*2.-1.,0,1); }`;
export const DROP = `in vec2 q; flat in vec4 A,B; out vec4 o; void main(){ vec2 w=q; w*=1.+.05*sin(atan(q.y,q.x)*2.+B.z*17.); float d=dot(w,w); if(d>1.) discard; float r=min(A.z,A.w), k=sqrt(1.-d); o=vec4(k*r*B.y,smoothstep(0.,.5,k),0.,0.)*B.w; }`;
// water that ran down: a=(x0,y0,x1,y1) b=(half width at the start, tall, half width at the end, born). Drawn with MAX, so the joints do not show
export const RUN_VS = HEAD + `in vec4 a,b; out vec2 q; flat out vec4 A,B; flat out float len; uniform vec4 frame; uniform float t; void main(){ vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1); vec2 d=a.zw-a.xy; len=max(length(d),.001); d/=len; vec2 n=vec2(-d.y,d.x); float w=max(b.x,b.z)*1.1; q=vec2(mix(-w,len+w,k.x),(k.y*2.-1.)*w); A=a; B=b; B.w=b.w<0.?1.:smoothstep(b.w,b.w+.4,t); vec2 P=a.xy+d*q.x+n*q.y*step(.001,B.w); gl_Position=vec4((P-frame.xy)/frame.zw*2.-1.,0,1); }`;
export const RUN = `in vec2 q; flat in vec4 A,B; flat in float len; out vec4 o; uniform float fade, ember; void main(){ float x=clamp(q.x,0.,len), w=mix(B.x,B.z,x/len), d=length(vec2(q.x-x,q.y))/w; if(d>1.) discard; float k=sqrt(1.-d*d); o=vec4(k*w*B.y,smoothstep(0.,.5,k),k*ember*step(B.y,.95),0.)*B.w*fade; }`; // ember: the light that lay behind a wound dies in its seam
