// Plans: a waterskin of heavy black leather hangs from an iron ring by two straps, sewn up one side, its neck bound with cord. Embers lie in it; they glow through where the hide is thin and through the holes of the needle, and rise with what is done.
// What waits for his hand is a seal of black wax on a cord. They hang from the binding in a loose bunch over the belly, most of them only an edge in the dark. The next one hangs lowest and in front, larger, its rim glows. He holds it, the wax cracks and falls; the cord stays, empty, with a crumb at its end.
// The room says which seals there are (room.seals(): [{ id, done, next }], always in one order) and how full it is (room.full(): 0..1). press(id, 0..1) while he holds, burst(id) when it breaks, where(id): its place on the window.
// One unit = R px (more than a third of the window's height), y up. Passes: the skin itself, height only, drawn anew only when the window or the neck changes | the bunch laid over it, only when a seal moves | light: one lamp from the left, one colour from inside, four samples a point. The heights are twice as fine as the picture. It sleeps when nothing moves.
import { ROOM } from "./stage.js";
import { LEATHER, bake } from "./leather.js";
const MAX = 24, FORE = [.225, -.565, .135], NECK = .47, SHAPE = `uniform vec4 at; /* middle x, y in px, px per unit, how far it swings */ uniform vec2 size; uniform vec4 box; /* the part of the window it hangs in: left, bottom, width, height, 0..1 */ uniform float pour; /* 0 bound .. 1 the neck stands open */
float sm(float a, float b, float k){ float h = max(k - abs(a - b), 0.)/k; return min(a, b) - h*h*k*.25; }
float cap(vec2 p, vec2 a, vec2 b, float r0, float r1){ vec2 d = b - a; float t = clamp(dot(p - a, d)/dot(d, d), 0., 1.); return length(p - a - d*t) - mix(r0, r1, t); }
const vec2 RING = vec2(.03, 1.10);
vec2 hang(vec2 px_){ vec2 p = (px_ - at.xy)/at.z - RING; float a = at.w, c = cos(a), s = sin(a); return vec2(c*p.x - s*p.y, s*p.x + c*p.y) + RING; }
`;
const FORM = ROOM + SHAPE + `in vec2 uv; out vec4 o;
// o: height in steps of 1/256 | matter 0 leather 1 cord 2 wax 3 iron 4 horn, + how much light is held back here | light that gets out here | the rest of the height (half numbers alone are too coarse: the light would show the steps)
float H, M, OPEN, KEEP; void put(float h, float m, float keep){ if(h > H){ H = h; M = m; KEEP = max(KEEP, keep); } }
void rope(float d, float along, float r, float base){ if(abs(d) < r){ float z = sqrt(1. - d*d/(r*r)); put(base + r*z + r*.22*z*sin(along/r*2.1 + d/r*1.5), 1., 1.); } }
void band(vec2 p, vec2 a, vec2 b, float w, float base){ vec2 d = b - a; float l = length(d); d /= l; vec2 q = p - a; float t = dot(q, d), s = dot(q, vec2(-d.y, d.x)); s += .012*sin(t*5. + a.x*9.); if(t < -.02 || t > l + .02 || abs(s) > w) return; float e = abs(s)/w, h = base + .030*(1. - pow(e, 6.)) + .006*(noise(vec2(t*9., s*20.)) - .5); h -= .010*exp(-pow((abs(s) - w*.68)/.006, 2.)); vec2 z = vec2(abs(s) - w*.68, (fract(t/.050) - .5)*.050); if(length(vec2(z.x, max(abs(z.y) - .013, 0.))) < .0055) { put(h + .008, 1., 1.); return; } put(h, 0., 1.); }
// old hide cracks in plates: how far a spot lies from the nearest edge between two of them
float plates(vec2 p){ vec2 i = floor(p), f = p - i; float a = 9., b = 9.; for(int y = -2; y <= 2; y++) for(int x = -2; x <= 2; x++){ vec2 c = vec2(x, y), k = i + c, z = c + .20 + .60*vec2(hash12(k + 3.7), hash12(k + 41.3)) - f; float d = dot(z, z); if(d < a){ b = a; a = d; } else b = min(b, d); } return sqrt(b) - sqrt(a); }
// the skin itself: a broad heavy belly, soft shoulders, a short neck; it hangs a little askew, and no edge of it is a circle
float bag(vec2 p){ p += vec2(-.045*p.y, .045*p.x) + .030*(vec2(noise(p*2.1 + 3.), noise(p*2.1 + 17.)) - .5); vec2 b = abs(p - vec2(0., -.41)) - vec2(.20, .07); float d = length(max(b, 0.)) + min(max(b.x, b.y), 0.) - .57; d = sm(d, length((p - vec2(0., .02))*vec2(.95, 1.)) - .40, .42); d = sm(d, cap(p, vec2(0., .32), vec2(0., .60), .20, .125), .22); return d; }
float lip(vec2 p){ float w = pour*.05; return cap(p, vec2(.035, .55), vec2(.04, .655), .115 + w*.6, .165 + w); }
float dome(float d, float y){ float R = mix(.57, .13, smoothstep(-.12, .50, y)), t = clamp(-d/R, 0., 1.); return sqrt(1. - (1. - t)*(1. - t))*R*.84; }
vec4 pack(){ float whole = floor(H*256.)/256.; return vec4(whole, M + clamp(KEEP, 0., 1.)*.9, OPEN, (H - whole)*256.); }
`;
const BODY = FORM + `
void main(){ vec2 p = hang((box.xy + uv*box.zw)*size); float d = bag(p); H = -.02; M = 0.; OPEN = 0.; KEEP = 0.;
 if(d < .08){ // the leather: folds that begin under the binding and run down the whole belly, deep and long, softer the fuller it is
  float h = dome(d, p.y); vec2 n = p - vec2(.035, .53); float r = length(n), a = atan(n.x, -n.y);
  float pleat = pow(.5 + .5*cos(a*15. + 2.6*noise(vec2(a*3., r*1.3)) + 1.), 2.)*(.4 + noise(vec2(a*4. + 3., 1.))); h += .060*pleat*smoothstep(.05, .22, r)*exp(-r*3.2);
  float b = a + .16*(noise(vec2(a*2.2 + 5., r*1.5)) - .5), f1 = noise(vec2(b*5.2 + 9., r*.42)) - .5, f2 = noise(vec2(b*10.5 + 31., r*.70 + 5.)) - .5, long_ = smoothstep(.12, .34, r)*smoothstep(1.62, .80, r);
  h += (.120*f1 - .050*exp(-f1*f1*230.)*smoothstep(1.10, .45, r) - .020*exp(-f2*f2*150.)*smoothstep(1.0, .6, r)*smoothstep(.40, .66, noise(vec2(b*4. + 2., r*1.6))))*long_; KEEP = .75*exp(-f1*f1*230.)*long_;
  h += .050*(noise(p*1.7 + 6.) - .5); float c1 = abs(noise(p*vec2(4.2, 2.6) + 37.) - .5); h -= .005*exp(-c1*c1*300.)*smoothstep(.42, .7, noise(p*2.7 + 1.));
  // the hide is old: where it is worn it has cracked, fine and broken lines, and behind them lie the embers
  vec2 cw = p + .045*(vec2(noise(p*6.1), noise(p*6.1 + 7.)) - .5) + .012*(vec2(noise(p*31.), noise(p*31. + 5.)) - .5); float worn = smoothstep(.38, .62, noise(p*2.6 + 20.)), wide_ = .35 + .9*noise(p*13. + 2.), k1 = plates(cw*vec2(6.2, 5.2))/(.060*wide_), k2 = plates(cw*vec2(15., 13.) + 9.)/(.075*wide_), ck = max(exp(-k1*k1)*worn, .6*exp(-k2*k2)*smoothstep(.62, 1., worn)*smoothstep(.45, .6, noise(p*5. + 40.)))*smoothstep(.2, -.2, p.y); h -= .012*ck;
  if(d < 0.) put(h, 0., KEEP); if(d < -.035) OPEN = max(OPEN, .47*ck);
  // sewn up the left side: two edges laid together, a thick saddle stitch through both
  float side = smoothstep(.12, -.02, p.x + .16)*smoothstep(.42, .30, p.y); if(side > 0. && d < .062*smoothstep(0., .6, side)){ float flat_ = .035 + .012*noise(p*14.); if(d > -.050) put(mix(flat_, h, smoothstep(-.012, -.055, d))*side, 0., 1.); h = mix(h, h - .030, exp(-pow((d + .052)/.016, 2.))*side); if(d < -.02) OPEN = max(OPEN, .30*exp(-pow((d + .054)/.0042, 2.))*side*smoothstep(.42, .70, noise(p*17. + 3.))); if(d < 0.) H = min(H, max(h, flat_)); float run = atan(p.y + .30, -(p.x - .15))*.80; vec2 q = vec2(d - .006, (fract(run/.082) - .5)*.082); q.x += q.y*.35; float l = clamp(q.y, -.026, .026); q.y -= l; float k = length(q)/.0135; if(k < 1.) put(flat_ + .012 + .020*sqrt(1. - k*k) - .010*pow(l/.026, 2.) - .06*(1. - smoothstep(.2, .8, side)), 1., 1.); vec2 z = vec2(d - .006, (fract(run/.082 + .5) - .5)*.082); if(length(z) < .010){ H -= .02; OPEN = .10 + .55*fract(sin(floor(run/.082 + .5)*7.7)*43.7); OPEN = min(OPEN, .49); } }
 }
 // the collar of the neck, gathered above the cord
 { float l = lip(p); if(l < 0. && p.y > .52){ float t = clamp(-l/.15, 0., 1.), a = (p.x - .04)/.2; put((sqrt(1. - (1. - t)*(1. - t))*.15 + .030*pow(.5 + .5*cos(a*17. + 2.*noise(p*6.)), 2.)*(1. - t*.4))*smoothstep(.75, .69, p.y) + .02, 0., 1.); } }
 // the cord that binds the neck: five turns and a hanging end
 for(int j = 0; j < 5; j++){ float y0 = .425 + .040*float(j) - pour*(.10 + .05*float(j)), x = p.x - .035, wide = .168 + .008*sin(float(j)*2.2) + pour*.05; float y = p.y - y0 + .10*x*x*6. - .012*sin(x*9. + float(j)*2.); if(abs(x) < wide) rope(y, x + float(j)*.013, .024, .135*sqrt(1. - x*x/(wide*wide)) + .045); }
 // two straps from the shoulders to the ring, and the one the ring hangs on
 band(p, vec2(-.455, .195), vec2(-.055, 1.005), .055, .19); band(p, vec2(.485, .160), vec2(.115, 1.005), .055, .19); band(p, vec2(.03, 1.215), vec2(.02, 3.2), .068, .10);
 for(int j = 0; j < 2; j++){ vec2 q = p - (j == 0 ? vec2(-.430, .250) : vec2(.463, .213)); float k = length(q)/.026; if(k < 1.) put(.225 + .022*sqrt(1. - k*k), 3., 1.); }
 { float k = (length(p - RING) - .135)/.026; if(abs(k) < 1.) put(.14 + .026*sqrt(1. - k*k) + mix(.10, -.02, smoothstep(-.05, .05, p.y - RING.y)), 3., 1.); }
 // the stopper: the tip of a horn on a turned foot, tied to the neck. When all is done it hangs down beside it and the neck is open
 { vec2 c = vec2(.035, .685) + pour*vec2(.31, -.36), z = p - c; float an = -pour*2.2, cs = cos(an), sn = sin(an); z = vec2(cs*z.x + sn*z.y, cs*z.y - sn*z.x); float y = z.y, t = clamp((y - .045)/.185, 0., 1.), r = y < .045 ? .138*sqrt(max(0., 1. - pow((y - .018)/.034, 2.)*.55)) : .102*pow(max(1. - t, 0.), .70); float x = z.x + (y > .045 ? .075*t*t : 0.); if(y > -.012 && y < .23 && abs(x) < r) put(.13 + sqrt(r*r - x*x) - .012*exp(-pow((y - .052)/.007, 2.)), 4., 1.);
  vec2 a = vec2(.15, .47), b = c + vec2(.10, .02), dd = b - a; float l = length(dd); dd /= l; vec2 q = p - a; float s = clamp(dot(q, dd)/l, 0., 1.), w = dot(q, vec2(-dd.y, dd.x)) + .055*sin(s*3.1416); if(s > 0. && s < 1.) rope(w, s*l, .013, .17); }
 o = pack(); }`;
const BUNCH = FORM + `uniform sampler2D bare_; uniform vec4 seal[${MAX}]; /* x, y, how far he has pressed it (1..2: the wax falls, 2: gone), its number + how large it is. The last one hangs in front */ uniform int many;
void main(){ vec4 was = texelFetch(bare_, ivec2(gl_FragCoord.xy), 0); vec2 p = hang((box.xy + uv*box.zw)*size); H = was.x + was.w/256.; M = floor(was.y); KEEP = (was.y - M)/.9; OPEN = was.z;
 // the bunch: cords of many lengths from the binding, a seal of wax on each
 if(p.y < ${NECK} && p.y > -.95 && abs(p.x - .04) < .62){ float d = bag(p), ground = d < .08 ? dome(d, p.y) : 0.;
  for(int i = 0; i < many; i++){ vec4 k = seal[i]; float s = floor(k.w)*7.31, big = fract(k.w), top = ${NECK}, end = k.y + big*(k.z >= 1.5 ? 0. : .9); if(p.y < end - .02) continue; float x0 = .035 + (fract(s) - .5)*.21; if(abs(p.x - .5*(k.x + x0)) > .5*abs(k.x - x0) + .05) continue; /* nowhere near this cord */ float u = clamp((top - p.y)/max(top - end, .05), 0., 1.), e = 1. - u, x = mix(k.x, x0, e*e) + .010*sin(p.y*13. + s)*u*e*4., slope = 2.*e*(k.x - x0)/max(top - end, .05); rope((p.x - x)/sqrt(1. + slope*slope), (top - p.y)*sqrt(1. + slope*slope), .0105, ground + .030 + .016*fract(s*1.7)); }
  for(int i = 0; i < many; i++){ vec4 k = seal[i]; float s = floor(k.w)*7.31, big = fract(k.w), w = min(k.z, 1.), off = clamp(k.z - 1., 0., 1.); vec2 q0 = (p - k.xy)/big; if(dot(q0, q0) > (k.z < 1. ? 1.7 : k.z < 2. ? 20. : .5)) continue; /* a whole seal, one that falls in two, the crumb that stays */ float z0 = ground + .050 + .0065*float(i), own = smoothstep(.095, .125, big);
   if(off > .25){ vec2 q = q0 - vec2(.05, -.05); float r = length(q), a = atan(q.y, q.x), edge = .34 + .34*(noise(vec2(cos(a), sin(a))*1.6 + s) - .4); if(r < edge){ float f = sqrt(1. - r*r/(edge*edge)); H = z0 + big*(.30*f + .10*noise(q*7. + s)); M = 2.; KEEP = 1.; OPEN = 0.; } } // the crumb that stays on the cord
   if(off >= 1.) continue;
   for(int j = 0; j < (off > 0. ? 2 : 1); j++){ float sg = j == 0 ? -1. : 1., turn = (fract(s*1.37) - .5)*1.1 + sg*off*1.4, cs = cos(turn), sn = sin(turn); vec2 q = q0 - vec2(sg*off*.55, -off*off*3.2), e = mat2(cs, sn, -sn, cs)*q; e.x /= mix(.86 + .14*fract(s*3.3), 1., own); if(off > 0. && (e.x + .16*sin(e.y*5. + s))*sg < 0.) continue; float r = length(e), a = atan(e.y, e.x);
    float edge = (1.00 + mix(.26, .34, own)*(noise(vec2(cos(a), sin(a))*1.5 + s) - .45) + .03*noise(e*9. + s))*smoothstep(1., .7, off), f = smoothstep(edge, edge - .24, r); if(r >= edge) continue;
    vec2 g = vec2(abs(e.x), e.y), g1 = g - vec2(.38, clamp(g.y, -.38, .38)), g2 = g - mix(vec2(.38, .38), vec2(0., -.08), clamp(dot(g - vec2(.38, .38), vec2(-.38, -.46))/.356, 0., 1.)); float gm = min(length(g1), length(g2))/.115; if(own < .5){ vec2 b = abs(e); float box_ = abs(max(b.x, b.y) - .40), bar = max(abs(e.x + e.y)*.7071, max(b.x, b.y) - .40); gm = min(box_, max(bar, 0.))/.085; } float mark = sqrt(max(0., 1. - gm*gm)), press_ = smoothstep(.78, .62, r + .12*(noise(e*2. + s) - .5));
    float c = min(abs(noise(e*1.7 + s) - .5), abs(noise(e*3.1 + s + 4.) - .5)*1.3), crack = smoothstep(.02 + .075*w, .0, c)*smoothstep(.05, .5, w)*(1. - off); vec2 lean = vec2(cos(s*2.3), sin(s*3.1))*.24;
    H = z0 + big*(.06 + .34*sqrt(f) - .17*press_ + .17*mark*mix(.75, 1., own) + .05*noise(e*1.6 + s) - .14*crack + dot(e, lean)*(1. - .5*own)); M = 2.; KEEP = 1.; OPEN = crack*(.35 + .9*w); }
   if(off < .02){ vec2 q = q0 - vec2(.02, .92); float kn = length(q*vec2(1.05, .85))/.24; if(kn < 1.) put(H + big*.18*sqrt(1. - kn*kn) + big*.03*sin(q.x*26. + q.y*16.), 1., 1.); } // the knot the wax holds
  } }
 o = pack(); }`;
const SHADE = LEATHER + SHAPE + `in vec2 uv; out vec4 o; uniform sampler2D G; uniform float level, slosh, flash, px, dead; uniform vec4 fore; /* the next one: x, y, how large, how much glows at its rim */ uniform vec2 words; /* where the words stand: it is dark there */
const vec3 EMBER = vec3(1., .245, .040), CORE = vec3(1., .47, .12), COLD = vec3(.80, .92, 1.), A = vec3(-2.9, -1.1, 1.05), B = vec3(-1.9, 2.1, 1.35);
float fbm(vec2 p){ return .55*vn(p) + .30*vn(HR*p*2.1 + 5.) + .15*vn(p*4.3 + 11.); }
vec2 to(vec2 u){ return (u - box.xy)/box.zw; } float hh(vec2 u){ return dot(textureLod(G, to(u), 0.).xw, vec2(1., 1./256.)); }
vec3 warm_(vec3 q, vec3 n, vec3 v, vec3 f, float k, float gloss){ vec3 l = f - q; float d2 = dot(l, l); l /= sqrt(d2); return EMBER*(max(dot(n, l), 0.)*.05 + gloss*ggx(n, v, l, .34))*k/(d2*d2*60. + d2*3. + .03); }
vec3 look(vec2 u, vec2 p, float glow, vec3 fire, float dark){ vec2 t = to(u); if(any(lessThan(t, vec2(0.))) || any(greaterThan(t, vec2(1.)))) return vec3(0.); vec4 g = texelFetch(G, ivec2(t*vec2(textureSize(G, 0))), 0); float m = floor(g.y), keep = (g.y - m)/.9; g.x += g.w/256.; if(g.x <= 0.) return vec3(0.);
 vec2 e = vec2(px, 0.); vec2 gr = vec2(hh(u + e/size) - hh(u - e/size), hh(u + e.yx/size) - hh(u - e.yx/size))*at.z/(2.*px); gr *= 1./sqrt(1. + dot(gr, gr)*.12);
 vec3 n = normalize(vec3(-gr, 1.)), v = normalize(vec3(-p*.16, 1.)), q = vec3(p, g.x), Ld = normalize(mix(A, B, .5) - q), X = normalize(vec3(n.z, 0., -n.x)); Coat s;
 if(m < .5 || m > 1.5 && m < 2.5) { s = coat(n, X, cross(n, X), grainAt(p*(m < 1. ? 2.05 : 2.4)), m < 1. ? .60 : .12, m < 1. ? .22 : .9); if(m > 1.) { s.k = .13; s.cav = 1.; } } else { s.m = s.c = n; s.cav = 1.; s.a = m < 1.5 ? .60 : .32; s.k = m < 3.5 ? .16 : .13; s.wet = m < 1.5 ? .0 : .6; }
 float L = lamp(s, v, q, A, B, .34)*mix(.04, 1., dark)*mix(1., .34, smoothstep(.45, 1.05, p.y)), df = max(dot(n, Ld), 0.); df *= df*mix(.10, 1., dark);
 vec3 col = m < .5 ? COLD*L*12. : m < 1.5 ? vec3(.80, .77, .70)*(df*.062 + .0015) + COLD*L*5. : m < 2.5 ? COLD*L*mix(5., 13., smoothstep(.095, .125, fore.z)*step(length(p - fore.xy), fore.z*1.3)) : m > 3.5 ? mix(vec3(.20, .16, .11), vec3(.66, .58, .45), smoothstep(.25, .85, vn(vec2(p.x*46. + 9.*vn(p*5.), p.y*5.)))*smoothstep(.94, .72, p.y + pour))*(df*.20 + .004) + COLD*L*9. : COLD*(L*16. + df*.012);
 if(m > 1.5 && m < 2.5) col += vec3(.060, .009, .007)*(df*.55 + .012);   // black wax with a red in it
 // a lamp behind it, to the right: it shows only as a thin line on the edge that turns away from his eye, so the skin has its other side
 if(m < 1.5 && n.x > .30 && n.z < .60) if(hh(u + vec2(.034*at.z/size.x, 0.)) < .01) col += COLD*(m < .5 ? .16 : .08)*(.20 + .30*step(hh(u + vec2(.022*at.z/size.x, 0.)), .01) + .50*step(hh(u + vec2(.011*at.z/size.x, 0.)), .01))*smoothstep(.60, .36, n.z)*smoothstep(.30, .80, n.x)*(.15 + .85*s.cav*s.cav)*mix(1., .45, smoothstep(.3, 1., p.y))*smoothstep(-1.02, -.55, p.y + .25*p.x)*(1. - .5*dead);
 // the embers behind the hide, and what gets out through the needle's holes and the cracks
 if(m < .5) col = col*(1. - .5*min(fire.r, 1.)) + fire*(1. - .9*keep)*(.10 + .90*s.cav*s.cav)*(.35 + .65*n.z)*smoothstep(.10, .44, g.x);
 float open = m > .5 && m < 1.5 ? 0. : g.z > .5 ? g.z : g.z*2.2*glow; col += mix(EMBER, CORE, .55)*open*(1. - .7*dead);
 // the next one: a rim of fire round the wax, and its light on what hangs beside it
 if(fore.w > 0.){ vec2 k = p - fore.xy; float r = length(k)/fore.z, a = atan(k.y, k.x); vec3 f = vec3(fore.xy + k*min(1.05*fore.z/max(length(k), .001), 1.) , g.x + .055); float under = smoothstep(.9, -.9, k.y/fore.z); if(r > 1.2 || m < .5) col += warm_(q, s.m, v, f, fore.w*.045*under, .8); else if(m > 1.5) col += COLD*(df*.150 + .0014) + EMBER*fore.w*.55*smoothstep(.80, .42, n.z)*smoothstep(.15, -.75, n.y)*smoothstep(.7, 1., r); if(m < .5) { float x = max(r - .95, 0.); col += EMBER*fore.w*.26*exp(-x*3.4)*under*(.35 + .65*s.cav)*(.30 + 1.0*vn(p*7. + 4.))*(1. - .6*keep); } }   // the thin edge of the wax lets it through where it looks down to the embers
 if(pour > .01) col += warm_(q, s.m, v, vec3(.04, .80, .30), pour*.55, .7);
 return min(col, vec3(1.15)); } // no sample is brighter than the picture can show, else the edges in front of the fire turn jagged
void main(){ vec2 p = hang(uv*size), U = (at.xy + p*at.z)/size, at_ = to(U); // U: the same spot of the skin when it hangs still, so its swing needs no new heights
 vec3 col = vec3(0.); if(pour < .01 && (uv.x > words.x + .04 || any(lessThan(at_, vec2(0.))) || any(greaterThan(at_, vec2(1.))) || textureLod(G, at_, 0.).x < -.02)) { o = vec4(0., 0., 0., 1.); return; }
 float dark = 1., mid = hh(U); vec3 Ld = normalize(mix(A, B, .5) - vec3(p, mid)); for(int i = 1; i < 7; i++){ float t = float(i)*float(i)*.0066; dark = min(dark, 1. - smoothstep(.0, .020 + t*.25, hh(U + Ld.xy*t*at.z/size) - mid - Ld.z*t)); }
 // where the embers lie: a heap, not a level; dark lumps between them; the thin places of the hide let most of it out. Brightest at the bottom
 vec2 w = p + .09*(vec2(vn(p*3.1), vn(p*3.1 + 9.)) - .5); float y = p.y - slosh*p.x - .34*(fbm(w*1.9 + 2.) - .5) - .10*p.x*p.x - level, glow = smoothstep(.16, -.26, y)*(.45 + .75*vn(p*11. + 2.)), low = smoothstep(level + .15, -1.02, p.y);
 vec3 fire = vec3(0.); if(glow > .001){ float thin = smoothstep(.36, .68, fbm(w*2.1 + 7.)), heap = .45 + .75*vn(w*vec2(5.2, 6.4) + 3.), T = glow*(.18 + .82*low)*thin*heap*(1. + flash*1.3);   // through the hide itself it comes deep red and soft, never as a flame
  fire = (EMBER*vec3(1., .62, .5)*T*(.095 + .13*T)*(.55 + .75*vn(HR*w*47.)) + EMBER*.030*glow*low)*(1. - .85*dead); }
 vec2 e = px*vec2(.25, -.25)/size; col = (look(U + e.xx, p, glow, fire, dark) + look(U + e.xy, p, glow, fire, dark) + look(U + e.yx, p, glow, fire, dark) + look(U + e.yy, p, glow, fire, dark))*.25;
 if(pour > .01){ vec2 z = p - vec2(.038, .690); float in_ = smoothstep(1.08, .80, length(z/vec2(.150 + .02*pour, .040*pour + .004))), wide = .12 + .34*max(z.y, 0.), up = exp(-z.x*z.x/(wide*wide))*exp(-max(z.y, 0.)*2.3)*smoothstep(-.02, .05, z.y)*(.30 + 1.1*fbm(vec2(z.x/wide*1.7, z.y*2.6 + 3.))); // all is done: the neck stands open and the light of the embers stands over it
  col = mix(col, mix(EMBER, CORE, .85)*(.75 + .5*vn(z*vec2(40., 90.))), in_*pour*(1. - .7*dead)); col += mix(EMBER, CORE, .75*exp(-max(z.y, 0.)*5.))*up*.62*pour*(1. - .7*dead); }
 col *= mix(1., .03, smoothstep(words.x, words.x + .04, uv.x))*mix(1., .12, smoothstep(words.y + .04, words.y - .05, uv.y))*(1. - .4*dead); o = vec4(min(max(col, 0.), 6.), 1.); }`;

const seed = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
/** where the i-th of n seals hangs, and how large it is. A loose bunch: the cords are of many lengths, the longest in the middle; an empty one hangs further out */
export function bunch(i, done = false) {
  const deep = (.55 + i * .7549) % 1, u = ((.22 + i * .5698) % 1) * 2 - 1, x = u * (.19 + .15 * deep), y = .15 - deep * .55 - .03 * seed(i + 9);
  return done ? { x: .0 + x * .7 + (u < 0 ? -.21 : .23), y: y - .07, s: .066 } : { x: -.05 + x, y, s: .074 + .020 * seed(i + 40) };
}
export default function flask(room) {
  let P, G = null, skin = null, tile = null, sewn = "", hung = "", h = 1, R = 1, at = [0, 0], tall = false, w = 1, box = [0, 0, 1, 1], level = null, vl = 0, slosh = 0, vs = 0, flash = 0, pour = 0, first = true, glow = 0; const seals = new Map();
  function size(S) {
    [w, h] = S.css; tall = h > w || w < 700; R = tall ? Math.min(w * .44, h * .202) : Math.min(h * .385, w * .225); at = tall ? [w * .5, h * .748] : [w * .255, h * .508]; box = tall ? [0, .5, 1, .5] : [0, .06, .5, .94];
    const k = Math.min(2, 2000 / (S.h * box[3]), 2000 / (S.w * box[2])); G?.free(); skin?.free(); [G, skin] = [0, 1].map(() => S.target(Math.round(S.w * box[2] * k), Math.round(S.h * box[3] * k))); sewn = hung = ""; first = true; room.placed?.();
  }
  /** each keeps its cord as long as he is here */
  function take(now = false) {
    const list = room.seals().slice(0, MAX), ids = new Set(list.map((x) => x.id)); for (const id of [...seals.keys()]) if (!ids.has(id)) seals.delete(id); const used = new Set([...seals.values()].map((c) => c.i)), falls = [...seals.values()].some((c) => c.big && c.w >= 1 && c.w < 1.55); // the next one comes when the broken one has fallen
    for (const x of list) { let c = seals.get(x.id); const fresh = !c; if (!c) { let i = 0; while (used.has(i)) i++; used.add(i); c = { i, w: x.done ? 2 : 0, to: 0, vx: 0, vy: 0 }; seals.set(x.id, c); }
      c.next = !!x.next && !x.done; if (x.done && c.w < 1) c.w = c.loose ? 1 : 2; if (!x.done && c.w >= 1 && !c.loose) { c.w = 0; c.to = 0; } if (x.done) c.loose = false; c.done = x.done;
      c.goal = (c.next && (!falls || c.big)) || c.loose || (c.w >= 1 && c.w < 1.6 && c.big) ? { x: FORE[0], y: FORE[1], s: FORE[2] } : bunch(c.i, c.done); c.big = c.goal.y === FORE[1]; if (fresh || now) { c.x = c.goal.x; c.y = c.goal.y; c.s = c.goal.s; c.vx = c.vy = 0; } }
  }
  const aim = () => -.80 + 1.15 * Math.max(0, Math.min(1, room.full())), all = () => seals.size > 0 && [...seals.values()].every((c) => c.w >= 2) && room.full() > .999;
  function frame(S, t, dt) {
    take(); let busy = first, front = null; first = false; const swing = vs * dt;
    for (const c of seals.values()) {
      const was = c.w; if (c.done || c.loose) { if (c.w < 2) c.w = Math.min(2, Math.max(1, c.w) + dt * 1.5); } else c.w = c.to > c.w ? c.to : Math.max(c.to, c.w - dt * 1.6); if (c.w !== was) busy = true;
      c.vx += ((c.goal.x - c.x) * 58 - c.vx * 7.5) * dt - swing * (.6 + c.i % 3 * .25); c.vy += ((c.goal.y - c.y) * 58 - c.vy * 8.5) * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.s += (c.goal.s - c.s) * Math.min(1, dt * 7);
      if (Math.abs(c.vx) + Math.abs(c.vy) + Math.abs(c.goal.x - c.x) + Math.abs(c.goal.y - c.y) > .003) busy = true; else { c.x = c.goal.x; c.y = c.goal.y; c.s = c.goal.s; c.vx = c.vy = 0; } if (c.next && c.w < 1.5) front = c;
    }
    const to = aim(), open = all() ? 1 : 0; if (level === null) { level = to; pour = open; glow = front ? 1 : 0; } vl += ((to - level) * 60 - vl * 7) * dt; level += vl * dt; vs += (-slosh * 34 - vs * 2.2) * dt; slosh += vs * dt; flash *= Math.exp(-dt * 3.4); pour += (open - pour) * Math.min(1, dt * 1.1); if (Math.abs(open - pour) < .004) pour = open; else busy = true;
    if (Math.abs(vl) + Math.abs(vs) + Math.abs(slosh) > .002 || Math.abs(to - level) > .001 || flash > .01) busy = true; else { slosh = vs = vl = 0; level = to; }
    const lit = front ? 1 + front.w * 1.6 : 0; glow += (lit - glow) * Math.min(1, dt * 6); if (Math.abs(lit - glow) > .01) busy = true; else glow = lit;
    const list = [], order = [...seals.values()].sort((a, b) => (a.big - b.big) || (b.done - a.done) || b.y - a.y || a.i - b.i); for (const c of order) list.push(c.x, c.y, c.w, c.i + 1 + c.s); while (list.length < MAX * 4) list.push(0);
    const own = { seal: list, many: order.length, at: [...at, R, 0], size: [w, h], box, pour }, body = pour.toFixed(3), all_ = body + list.map((x) => x.toFixed(4)).join();
    if (body !== sewn) { S.pass(P.b, skin, own); sewn = body; } if (all_ !== hung) { S.pass(P.h, G, { ...own, bare_: skin }); hung = all_; } S.pass(P.s, null, { ...own, at: [...at, R, slosh * .16], G, tile, px: w / S.w, level, slosh: slosh * .8, flash, fore: front ? [front.x, front.y, front.s, glow] : [0, 0, 1, 0], dead: S.cold || 0, words: tall ? [2, .46] : [.458, -1] });
    return busy || (S.cold > .01 && S.cold < .99);
  }
  return {
    async load(S) { const [a, b, c, d] = await Promise.all([S.later(BODY, undefined, "flask"), S.later(BUNCH, undefined, "flask bunch"), S.later(SHADE, undefined, "flask light"), bake(S)]); P = { b: a, h: b, s: c }; tile = d; size(S); }, size, frame,
    press(id, p) { const c = seals.get(id); if (c && !c.done && !c.loose) { c.to = p; if (p > c.w) c.w = p; } },
    burst(id) { const c = seals.get(id); if (!c) return; c.loose = true; c.w = Math.max(1, c.w); flash = 1; vs += c.x > 0 ? .55 : -.55; },
    where(id) { take(); const c = seals.get(id); return c && !c.done && !c.loose ? { x: at[0] + c.goal.x * R, y: h - at[1] - c.goal.y * R, r: Math.max(c.next ? 34 : 14, c.goal.s * R * 1.1) } : null; },
    enter() { first = true; }, still(S) { take(true); level = aim(); vl = vs = slosh = flash = 0; pour = all() ? 1 : 0; for (const c of seals.values()) c.w = c.done ? 2 : c.to; glow = [...seals.values()].some((c) => c.next) ? 1 : 0; frame(S, .5, .001); }, free() { G?.free(); skin?.free(); tile?.free(); },
  };
}
