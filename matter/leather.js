// The leather seen from near: pebbles, creases that cross, a wet coat that pools in them. For the places where the eye is a hand's width away (between the plates of the flank, the pockets).
// bake(S) once -> a tile, give it to a program as "tile". In a shader: LEATHER, then a Coat from coat(), then lamp() for every light. One unit of p holds about 35 pebbles.
export const LEATHER = `
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*f*(f*(f*6. - 15.) + 10.); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
uniform sampler2D tile; const mat2 HR = mat2(.7986, .6018, -.6018, .7986);
struct Coat { vec3 m, c; float a, k, cav, wet; };   // m normal of the leather, c normal of the wet over it, a and k their roughness, cav 0 in a crease .. 1 on a pebble
vec4 grainAt(vec2 p){ vec4 a = texture(tile, p), b = texture(tile, HR*p*.53 + .31); b.xy = b.xy*HR; return vec4(a.xy*.62 + b.xy*.75, a.z*.5 + b.z*.5, max(0., a.w - dot(a.xy, a.xy))*.38 + max(0., b.w - dot(b.xy, b.xy))*.56); }   // slope, height, slope lost by distance
// n smooth normal; x, y the two directions of p in space; loose 0 drawn tight .. 1 loose; wet 0 .. 1
Coat coat(vec3 n, vec3 x, vec3 y, vec4 g, float loose, float wet){ Coat s; vec3 d = (x*g.x + y*g.y)*loose; float cav = smoothstep(.16, .62, g.z), pool = smoothstep(.50, .15, g.z)*wet, lost = g.w*loose*loose; s.wet = wet; s.cav = mix(1., cav, min(1., loose*2.));
  s.m = normalize(n - d); s.c = normalize(n - d*mix(.62, .30, wet)*(1. - .7*pool)); s.a = clamp(sqrt(.09 + lost), .2, .7); float k = mix(.16, .055, wet); s.k = clamp(sqrt(k*k + lost*.35), .05, .5); return s; }
float ggx(vec3 n, vec3 v, vec3 l, float a){ vec3 h = normalize(l + v); float nh = max(dot(n, h), 0.), nl = max(dot(n, l), 0.), nv = max(dot(n, v), .02), a2 = a*a, q = nh*nh*(a2 - 1.) + 1., k = a*.5; return a2/(3.1416*q*q)*.25/((nl*(1. - k) + k)*(nv*(1. - k) + k))*(.045 + .955*pow(clamp(1. - dot(v, h), 0., 1.), 5.))*nl; }
vec3 near(vec3 n, vec3 v, vec3 o, vec3 a, vec3 b, float rad, out float d){ vec3 r = reflect(-v, n), L0 = a - o, L = b - a; float ll = dot(L, L), rl = dot(r, L), t0 = clamp(-dot(L0, L)/ll, 0., 1.), t = mix(t0, clamp((dot(r, L0)*rl - dot(L0, L))/max(ll - rl*rl, 1e-4), 0., 1.), smoothstep(-.1, .45, dot(r, normalize(L0 + L*t0)))); vec3 l = L0 + L*t, c = dot(l, r)*r - l; l += c*clamp(rad/max(length(c), 1e-4), 0., 1.); d = length(l); return l/d; }
// a long lamp from a to b with radius rad, seen from the place o: the satin of the leather, the wet coat, the little the black itself gives back
float lamp(Coat s, vec3 v, vec3 o, vec3 a, vec3 b, float rad){ float d, e; vec3 l = near(s.m, v, o, a, b, rad, d), w = near(s.c, v, o, a, b, rad, e); float f = min(1., s.a/(s.a + rad/(2.*d))), g = s.k/(s.k + rad/(2.*e)); vec3 ab = b - a, q = a + ab*clamp(dot(o - a, ab)/dot(ab, ab), 0., 1.) - o; float qd = dot(q, q);
  return (ggx(s.m, v, l, s.a)*f*mix(1., .26, s.wet)/max(d, .2) + .0016*max(dot(s.m, q/sqrt(qd)), 0.)/max(qd, .04))*mix(.05, 1., s.cav) + ggx(s.c, v, w, s.k)*g*s.wet*mix(.25, 1., s.cav)/max(e, .2); }
`;
const TILE = `in vec2 uv; out vec4 o;
vec2 h2(vec2 p){ vec3 q = fract(p.xyx*vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz)*q.zy); }
float vn(vec2 p, float n){ vec2 i = floor(p), f = p - i; f = f*f*f*(f*(f*6. - 15.) + 10.); return mix(mix(h2(mod(i, n)).x, h2(mod(i + vec2(1,0), n)).x, f.x), mix(h2(mod(i + vec2(0,1), n)).x, h2(mod(i + vec2(1,1), n)).x, f.x), f.y); }
float dome(vec2 p, float n, float k){ vec2 i = floor(p), f = p - i; float s = 0.; for(int y = -2; y <= 2; y++) for(int x = -2; x <= 2; x++){ vec2 g = vec2(x, y), c = mod(i + g, n), r = g + .5 + .86*(h2(c) - .5) - f; float w = h2(c + 71.).x; s += (.25 + 1.5*w*w)*exp(-k*dot(r, r)); } return clamp(1. + log(s + 1e-5)/k*1.9, 0., 1.4); }   // soft round pebbles that run into each other, no hard edges
float line(vec2 p, mat2 m, float n, float wide){ float v = abs(vn(m*p*n, n) - .5); return v*v/(v*v + wide*wide); }   // m has whole numbers, so it still tiles while it lies slanted
float H(vec2 p){ vec2 w = p + .030*(vec2(vn(p*6., 6.), vn(p*6. + 3.5, 6.)) - .5) + .010*(vec2(vn(p*19., 19.), vn(p*19. + 9.5, 19.)) - .5) + .003*(vec2(vn(p*61., 61.), vn(p*61. + 29.5, 61.)) - .5);
  float A = dome(w*34., 34., 7.), B = dome(w*83., 83., 6.);
  float l = line(w, mat2(2, 1, -1, 2), 6., .05)*.6 + line(w, mat2(1, -2, 2, 1), 9., .06)*.4 + line(w, mat2(3, 1, -1, 3), 7., .04)*.35;
  return A*.50 + B*.17*(.35 + .65*A) + .20*l + .10*vn(p*13. + 2., 13.) + .012*vn(p*260., 260.); }
void main(){ float e = .75/1024., h = 0.; vec2 g = vec2(0.); for(int i = 0; i < 4; i++){ vec2 d = vec2(i == 0 ? 1. : i == 1 ? -1. : 0., i == 2 ? 1. : i == 3 ? -1. : 0.); float x = H(uv + d*e); g += d*x; h += x*.25; } g *= .0155/(2.*e); // once in a loop: five calls take a Windows card's compiler five times as long
  g /= sqrt(1. + dot(g, g)*.5); o = vec4(g, h, dot(g, g)); }`;
/** a program built while the page goes on (where the stage can do that) */
export const later = (S, ...a) => (S.later || S.program)(...a);
export async function bake(S, size = 1024) {
  const { gl } = S, P = await later(S, TILE, undefined, "leather"), t = S.target(size, size, { wrap: gl.REPEAT, mips: true }); S.pass(P, t, {}); S.mips(t); gl.deleteProgram(P.p);
  const an = gl.getExtension("EXT_texture_filter_anisotropic"); if (an) { gl.bindTexture(gl.TEXTURE_2D, t.t); gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); } return t;
}
