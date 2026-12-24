// One linkage drives everything: cloth, ribs, stretchers and runner all read the same curve.
// Units: rib length = 1, crown at the origin, shaft down -y.
export const RIB = /* glsl */`
const float TAU=6.28318530718, GA=.78539816339;
vec2 ribAng(float open,float inv){ vec2 a=mix(vec2(1.475,.05),vec2(.085,.80),open); return mix(a,vec2(-.16,-.72),inv); }
vec2 ribAt(float v,vec2 k){ float b=abs(k.y)<.002?.002:k.y; return vec2((sin(k.x+b*v)-sin(k.x))/b+.022, -(cos(k.x)-cos(k.x+b*v))/b); }
vec3 cloth(float u,float v,float g,float open,float inv,float t,float gust){
  vec2 k=ribAng(open,inv); float m=1.-u*u, fold=1.-open;
  float ve=v*(1.-.078*m*v*v*(1.-fold));
  vec2 r=ribAt(ve,k);
  r.x*=mix(cos(GA*.5)/cos(u*GA*.5),1.,.12);
  float sag=m*sin(3.14159*min(v,1.)*.92)*.040*open; r.y+=mix(-sag,sag,inv);
  float fl=m*v*v*v*(sin(t*7.+g*2.4+u*2.)*.010+sin(t*11.3+g*4.1)*.006)*gust; r.y+=fl; r.x+=fl*.5;
  r.x+=fold*m*(.03+.13*v*(1.-fold*.35)); float th=(g+u*.5)*GA+fold*m*(.9*v+.2);
  return vec3(cos(th)*r.x,r.y,sin(th)*r.x); }
vec3 rot(vec4 q,vec3 p){ return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p); }
const float SL=.50, JV=.48, SHAFT=1.44;
float runnerY(vec2 k){ vec2 j=ribAt(JV,k); float dx=j.x-.045; return j.y-sqrt(max(SL*SL-dx*dx,.0004)); }
`;
export function ribAt(v: number, open: number, inv: number): [number, number] {
  let a = 1.475 + (0.085 - 1.475) * open, b = 0.05 + (0.8 - 0.05) * open;
  a += (-0.16 - a) * inv; b += (-0.72 - b) * inv; if (Math.abs(b) < 0.002) b = 0.002;
  return [(Math.sin(a + b * v) - Math.sin(a)) / b + 0.022, -(Math.cos(a) - Math.cos(a + b * v)) / b];
}
export function runnerY(open: number, inv: number) { const j = ribAt(0.48, open, inv), dx = j[0] - 0.045; return j[1] - Math.sqrt(Math.max(0.25 - dx * dx, 0.0004)); }
/** apparent open radius in rib lengths */
export const OPEN_R = ribAt(1, 1, 0)[0];
