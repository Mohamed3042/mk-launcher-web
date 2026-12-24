// Where the two hems of the coat stand when it is spread: the same few lines for the page (which cuts the film to it) and for the skin (which draws the leather). Pure, tested.
// g = { cx, cy, f, up, dn, w2 }: the middle of the opening, over what height it is at its widest (f above and f below the middle), in how many px it closes above and below that, half its width; from the upper left.
// o = { mid, end }: how far it is spread, 0 shut .. 1, in the middle and at its ends (they come a little later).
export const LAP = 13; // so much one side lies over the other when it is shut
const { sin, min, max, pow } = Math, soft = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function hems(y, g, o, u = 1) {
  const v = y - g.cy, a = min(1, v < -g.f ? (-g.f - v) / g.up : v > g.f ? (v - g.f) / g.dn : 0), s = o.mid + (o.end - o.mid) * a * a, lens = pow(1 - a * a, 1.5), k = max(0, s) * g.w2 * lens, lap = LAP * u * (1 - soft(0, 0.05, s * lens)), n = min(1, max(0, s)) * lens * u;
  return [g.cx - k + lap + n * (4 * sin(y * 0.009 / u + 0.7) + 1.5 * sin(y * 0.023 / u + 2)), g.cx + k - lap + n * (4 * sin(y * 0.008 / u + 4.1) + 1.5 * sin(y * 0.026 / u + 0.4))];
}
export const HEMS = `uniform vec4 g; /* cx cy f w2 */ uniform vec2 ends, o_; uniform float u; const float LAP=${LAP}.;
float off_(float y){ float v=y-g.y; return min(1.,v<-g.z?(-g.z-v)/ends.x:v>g.z?(v-g.z)/ends.y:0.); }
vec2 hems(float y){ float a=off_(y), s=mix(o_.x,o_.y,a*a), lens=pow(1.-a*a,1.5), k=max(0.,s)*g.w*lens, lap=LAP*u*(1.-smoothstep(0.,.05,s*lens)), n=clamp(s,0.,1.)*lens*u;
 return vec2(g.x-k+lap+n*(4.*sin(y*.009/u+.7)+1.5*sin(y*.023/u+2.)), g.x+k-lap+n*(4.*sin(y*.008/u+4.1)+1.5*sin(y*.026/u+.4))); }
// the place of a hem nearest to P: where the coat closes quickly the hem lies almost flat, there "beside it" is above or below
vec2 nearest(vec2 P, bool left){ float y=P.y; for(int i=0;i<4;i++){ vec2 p=hems(y-.7), q=hems(y+.7); float x=left?p.x+q.x:p.y+q.y, k=(left?q.x-p.x:q.y-p.y)/1.4; y-=clamp(((x*.5-P.x)*k+y-P.y)/(1.+k*k),-60.*u,60.*u); } vec2 e=hems(y); return vec2(left?e.x:e.y,y); }
// how far along the hem that is (near enough for stitches)
float along(float y){ float a=off_(y), s=mix(o_.x,o_.y,a*a), dk=max(0.,s)*g.w*(1.-pow(1.-a*a,1.5)), dy=max(0.,abs(y-g.y)-g.z), l=.96*max(dy,dk)+.4*min(dy,dk); return y<g.y-g.z?g.y-g.z-l:y>g.y+g.z?g.y+g.z+l:y; }
`;
/** the opening as a closed line of points, down the left hem and up the right one; null when it is shut */
export function outline(g, o, H, u = 1) {
  const a = max(-20, g.cy - g.f - g.up), b = max(a, g.cy - g.f), d = min(H + 20, g.cy + g.f + g.dn), c = min(d, g.cy + g.f), L = [], R = []; let wide = 0;
  for (const [from, to, n] of [[a, b, 12], [b, c, 6], [c, d, 16]]) for (let i = from === a ? 0 : 1; i <= n; i++) { const y = from + ((to - from) * i) / n, [l, r] = hems(y, g, o, u), m = (l + r) / 2; wide = max(wide, r - l); L.push([min(l, m), y]); R.push([max(r, m), y]); }
  return wide <= 0 ? null : { left: L, right: R };
}
export const polygon = (s) => (s ? `polygon(${[...s.left, ...[...s.right].reverse()].map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})` : "inset(50%)");
