// The body is a convolution surface: every vein is a segment smeared by a Gaussian, written analytically and
// summed, so joints never bead and junctions web together the way a real plasmodium does.
const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;`;

export const FIELD_VS = `${HEAD}
layout(location=0) in vec2 corner;
layout(location=1) in vec4 live;   // x0 y0 x1 y1 on the dish
layout(location=2) in vec4 mapp;   // the same two ends on the published map
layout(location=3) in vec4 body;   // r0 r1 s0 s1
layout(location=4) in vec4 life;   // on0 on1 off0 off1
layout(location=5) in vec4 misc;   // kind, line + 8 * swap mode, then order at each end (fine veins: start delay, order)
uniform vec4 uView;                // px per unit, offset x, offset y, min radius in units
uniform vec2 uRes;                 // field size in px
uniform float uT, uPulse, uFan, uPub, uMapR, uDry;
uniform vec4 uLamps[10]; uniform int uLampN, uTerrain; uniform float uDose;
uniform float uSwap;               // progress of a replan, 0..1
out vec2 vP; flat out vec4 vSeg; flat out vec4 vR; flat out vec3 vInfo; flat out float vThick;
float ease(float x){ x=clamp(x,0.,1.); return x*x*x*(x*(x*6.-15.)+10.); }
float dim(vec2 p){ float l=0.; for(int i=uTerrain;i<uLampN;i++){ float d=distance(p,uLamps[i].xy)/uLamps[i].z; l=max(l,(1.-smoothstep(.72,1.12,d))*uLamps[i].w); } return l; }
float gMode;
/** How far a fine vein has got during a replan: new ones grow out from their root, old ones draw back to it. */
float front(float other){ return gMode>3.5?1.04*(1.-smoothstep(0.,.55,uSwap)):gMode>2.5?1.04*smoothstep(.42,1.,uSwap):other; }
vec2 vein(vec2 p, float r, float s, float on, float off, float kind){ // radius, amplitude
  float a=1.;
  if(kind>3.5) return vec2(r,.27);          // the print of a tube that is gone
  if(kind<.5){
    float age=uT-on, sheet=8.6*smoothstep(-.02,.05,age)*exp(-max(age-.07,0.)/.21);
    float gone=smoothstep(off,off+.75,uT);
    float v=r*smoothstep(0.,.3,age);
    r=max(v*(1.-gone), sheet); a=step(0.,age)*mix(1.,.0,gone); r=max(r,.6);
  } else if(kind<1.5){
    float d=(front(min(uFan,(uT-misc.z)*.42))-on)*off;                    // distance behind the front, in units
    float sheet=7.4*smoothstep(-2.,5.,d)*exp(-max(d-20.,0.)/20.);
    r=max(r*smoothstep(0.,20.,d), sheet); a=step(0.,d);
  } else if(kind<2.5){
    float d=(front(clamp((uT-misc.z-.9)*.8,-.01,1.02))-on)*off; r=max(r*smoothstep(0.,6.,d), 2.6*smoothstep(-1.,3.,d)*exp(-max(d-3.,0.)/7.)); a=step(0.,d);
  } else {
    r*=smoothstep(on,on+1.3,uT);
    float p=sin(s*.041-uPulse*1.7)+.5*sin(s*.017+uPulse*1.1+1.3);
    r*=1.+.10*p*(1.-uPub);
    a=smoothstep(.0,.6,r);
  }
  return vec2(r*(1.-.28*uDry),a);
}
void main(){
  float kind=misc.x, mode=floor(misc.y/8.), za=kind>2.5?misc.z:misc.w, zb=misc.w;
  float ma=ease(uPub*1.12-za*.12), mb=ease(uPub*1.12-zb*.12);
  vec2 A=mix(live.xy,mapp.xy,ma), B=mix(live.zw,mapp.zw,mb);
  vec2 rad=mode>4.5?mix(body.xy,life.zw,uSwap):body.xy;   // 5: a tube on its way to another width
  gMode=mode>4.5?0.:mode; vec2 a=vein(A,rad.x,body.z,life.x,life.z,kind), b=vein(B,rad.y,body.w,life.y,life.w,kind);
  if(uLampN>0){ float la=dim(A), lb=dim(B); float q=uDose*(1.-uPub); a.x*=1.-la*q; b.x*=1.-lb*q; a.y*=1.-smoothstep(.75,1.,la*q); b.y*=1.-smoothstep(.75,1.,lb*q); }
  if(kind>2.5){
    // Replans: 1 fades in where a tube already ran, 2 fades out there, 3 grows, 4 withdraws.
    float w=1.;
    if(mode>.5&&mode<1.5) w=uSwap; else if(mode>1.5&&mode<2.5) w=1.-uSwap;
    else if(mode>2.5&&mode<3.5){ float g=uSwap*1.12-za*.86, k=uSwap*1.12-zb*.86; // a blunt tip pushes ahead, the tube fills in behind it
      float ga=smoothstep(0.,.09,g), kb=smoothstep(0.,.09,k); a.x=max(a.x*ga,5.4*smoothstep(-.004,.010,g)*exp(-max(g,0.)*13.)); b.x=max(b.x*kb,5.4*smoothstep(-.004,.010,k)*exp(-max(k,0.)*13.)); w=1.; a.y*=step(-.004,g); b.y*=step(-.004,k); }
    else if(mode>3.5&&mode<4.5){ float g=1.-smoothstep(za*.62,za*.62+.17,uSwap), k=1.-smoothstep(zb*.62,zb*.62+.17,uSwap); a.x*=g; b.x*=k; w=step(.001,max(g,k)); }
    a.y*=w; b.y*=w;
  }
  if(kind>2.5){ a.x=mix(a.x,uMapR,smoothstep(.25,1.,ma)); b.x=mix(b.x,uMapR,smoothstep(.25,1.,mb)); }
  else { float away=1.-smoothstep(0.,.3,uPub); a.x*=away; b.x*=away; a.y*=step(.01,away); b.y*=step(.01,away); }
  if(max(a.y,b.y)<=.001||max(a.x,b.x)<.05){ gl_Position=vec4(2.,2.,2.,1.); return; }
  float lo=uView.w; // below about a pixel, keep the width and lower the weight instead
  vec2 rr=vec2(a.x,b.x), am=vec2(a.y,b.y);
  am*=clamp(rr/lo,0.,1.); rr=max(rr,vec2(lo));
  vec2 sg=rr/1.449;                            // threshold .35 falls exactly at the radius
  vec2 d=B-A; float L=max(length(d),1e-4); vec2 t=d/L, n=vec2(-t.y,t.x);
  float e=max(sg.x,sg.y)*2.9;
  vec2 q=vec2(corner.x<.5?-e:L+e, corner.y*e);
  vec2 P=A+t*q.x+n*q.y;
  vP=q; vSeg=vec4(L,body.z,body.w,kind); vR=vec4(sg,am); vInfo=vec3(mod(misc.y,8.),za,zb);
  vThick=kind>3.5?0.:kind>2.5||max(body.x,body.y)>2.9?1.:0.;
  vec2 px=(P+uView.yz)*uView.x;
  gl_Position=vec4(px.x/uRes.x*2.-1.,1.-px.y/uRes.y*2.,0.,1.);
}`;

export const FIELD_FS = `${HEAD}
in vec2 vP; flat in vec4 vSeg; flat in vec4 vR; flat in vec3 vInfo; flat in float vThick;
uniform float uFlow; uniform int uMode; uniform vec3 uLine[6]; uniform float uFlood; uniform vec3 uRaw;
layout(location=0) out vec4 o; layout(location=1) out vec4 o1;
float erf1(float x){ float s=sign(x); x=abs(x); float t=1./(1.+.3275911*x); return s*(1.-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*exp(-x*x)); }
float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float nz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){
  float k=clamp(vP.x/vSeg.x,0.,1.), sg=mix(vR.x,vR.y,k), am=mix(vR.z,vR.w,k), c=.70711/sg;
  float f=am*exp(-.5*vP.y*vP.y/(sg*sg))*.5*(erf1(vP.x*c)-erf1((vP.x-vSeg.x)*c));
  if(f<.0012) discard;
  if(uMode==1){ // dye: line colour behind a moving front
    int li=int(vInfo.x+.5); float z=mix(vInfo.y,vInfo.z,k), s=smoothstep(z*.8,z*.8+.2,uFlood*1.02);
    o=vec4(mix(uRaw,uLine[li],s)*f,f); o1=vec4(0.); return;
  }
  float g=.5;
  if(vSeg.w>2.5){ float s=vSeg.y+vP.x; g=nz(vec2((s-uFlow)*.11,vP.y*.34+vSeg.y*.0))*.65+nz(vec2((s-uFlow*1.6)*.33,vP.y*.7+9.))*.35; }
  else g=nz(vec2((vSeg.y+vP.x)*.16-uFlow*.05,vP.y*.5));
  // Fine veins and tubes are summed apart, so a hair-thin vein never dents a tube it runs into.
  o=vThick>.5?vec4(0.,0.,f,f*sg):vec4(f,f*sg,0.,0.); o1=vec4(f*g,f,0.,0.);
}`;

export const FULL_VS = `${HEAD}
layout(location=0) in vec2 corner; out vec2 uv;
void main(){ vec2 c=vec2(corner.x*2.-1.,corner.y); uv=c*.5+.5; gl_Position=vec4(c,0.,1.); }`;

export const BLUR_FS = `${HEAD}
in vec2 uv; uniform sampler2D uTex; uniform vec2 uStep; uniform vec2 uClip; uniform bool uFirst; out vec4 o;
vec4 g(vec2 p){ vec4 f=texture(uTex,min(p,uClip)); if(!uFirst) return f;
  float c=smoothstep(.2,.5,max(f.r,f.b)), s=max(f.r>.2?f.g/max(f.r,.01):0.,f.b>.2?f.a/max(f.b,.01):0.); return vec4(c, c*min(s,12.)*.12, 0., 1.); }
void main(){ vec2 p=uv*uClip; vec4 s=g(p)*.1964825;
  s+=(g(p+uStep*1.4118)+g(p-uStep*1.4118))*.2969069; s+=(g(p+uStep*3.2941)+g(p-uStep*3.2941))*.0944703; s+=(g(p+uStep*5.1765)+g(p-uStep*5.1765))*.0103814; o=s; }`;

const COMMON = `
uniform sampler2D uField, uBlur, uGran, uCraze; uniform vec2 uClip, uBlurClip; uniform vec2 uWorld; uniform vec2 uTexel;
uniform vec2 uDryBand; uniform float uPub, uPaper, uDry, uScale, uTime, uSeed; uniform vec3 uWet; uniform vec4 uSign; uniform vec4 uLamps[10]; uniform int uLampN, uTerrain; uniform float uDark; uniform vec4 uDish;
const float T=.35;
float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float nz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
// Standing light (water, high ground) merges into one smooth-edged area; lamps held by hand stay round.
float lampAt(vec2 p){ float l=0., s=0., on=0.; for(int i=0;i<uLampN;i++){ if(i<uTerrain){ s+=exp(-(distance(p,uLamps[i].xy)-uLamps[i].z)/34.); on=uLamps[i].w; continue; } float d=distance(p,uLamps[i].xy)/uLamps[i].z; l=max(l,(1.-smoothstep(.76,1.08,d))*uLamps[i].w); } if(on>0.) l=max(l,smoothstep(-34.,20.,34.*log(max(s,1e-6)))*on); return l; }
float lampGlow(vec2 p){ float l=0.; for(int i=0;i<uLampN;i++){ float d=distance(p,uLamps[i].xy)/uLamps[i].z; l+=exp(-d*d*.55)*uLamps[i].w; } return min(l,1.); }
float dryAt(vec2 p){ float w=uWet.z<=0.?0.:1.-smoothstep(uWet.z*.72,uWet.z,distance(p,uWet.xy)+30.*(nz(p*.03)-.5)); float b=uDryBand.y>uDryBand.x?smoothstep(uDryBand.x-6.,uDryBand.x+6.,p.y)*(1.-smoothstep(uDryBand.y-6.,uDryBand.y+6.,p.y)):0.; return max(uDry*(1.-w),b); }
vec4 field(vec2 uv){ return texture(uField,clamp(uv,vec2(0.),vec2(1.))*uClip); }
float sdRect(vec2 p){ vec2 c=(uSign.xy+uSign.zw)*.5,h=(uSign.zw-uSign.xy)*.5,d=abs(p-c)-h; return length(max(d,0.))+min(max(d.x,d.y),0.); }
float inDish(vec2 p){ return uDish.z<=0.?1.:1.-smoothstep(uDish.z-1.2/uScale,uDish.z,distance(p,uDish.xy)); }
`;

// The cracks never move, so their distance field is worked out once per dish and then only looked up.
export const CRAZE_FS = `${HEAD}
in vec2 uv; out vec4 o; uniform vec2 uWorld;
float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float nz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
// Distance to the nearest crack: cell borders of a jittered grid.
float craze(vec2 p){ vec2 ip=floor(p),fp=fract(p),mr=vec2(0.),mg=vec2(0.); float md=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),r=g+vec2(h1(ip+g),h1(ip+g+17.))-fp; float q=dot(r,r); if(q<md){md=q;mr=r;mg=g;} }
  md=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=mg+vec2(x,y),r=g+vec2(h1(ip+g),h1(ip+g+17.))-fp; if(dot(mr-r,mr-r)>1e-4) md=min(md,dot(.5*(mr+r),normalize(r-mr))); } return md; }
void main(){ vec2 w=vec2(uv.x,1.-uv.y)*uWorld; o=vec4(craze(w*.0085+.25*vec2(nz(w*.02),nz(w*.02+7.))),craze(w*.026+11.+.3*vec2(nz(w*.05),nz(w*.05+7.))),0.,1.); }`;

export const AGAR_FS = `${HEAD}
in vec2 uv; out vec4 o; ${COMMON}
void main(){
  vec2 w=vec2(uv.x,1.-uv.y)*uWorld;
  float d=dryAt(w), wetk=1.-uPaper;
  vec3 agar=vec3(.868,.897,.889);
  float big=nz(w*.0021+uSeed), mid=nz(w*.011+4.);
  agar*=1.+.045*(big-.5)+.018*(mid-.5);
  agar*=mix(1.035,.955,smoothstep(0.,1.,dot(w/uWorld,vec2(.45,.55))));       // light falls from the upper left
  float fine=h1(floor(w*uScale)); agar+=(fine-.5)*.010;
  // Suspended bits in the gel.
  vec2 g=w*.055, id=floor(g); float r=h1(id+uSeed); vec2 q=fract(g)-.5-.35*(vec2(h1(id+3.),h1(id+7.))-.5);
  if(r>.86){ float s=mix(.02,.055,h1(id+1.)), dd=length(q); agar-=.07*(1.-smoothstep(s*.5,s,dd)); agar+=.10*(1.-smoothstep(0.,s*.45,length(q+s*.35))); }
  // Drying: the gel yellows, shrinks and crazes.
  if(d>0.){ vec3 dryc=vec3(.795,.785,.735)*(1.+.08*(big-.5)); 
    vec2 cz=texture(uCraze,uv).rg; float c1=cz.x, c2=cz.y;
    float open=smoothstep(.3,1.,d), wide=.012+.030*nz(w*.006+3.);
    float l1=(1.-smoothstep(wide*.4,wide,c1))*open, l2=(1.-smoothstep(.0,.045,c2))*smoothstep(.62,1.,d)*smoothstep(.35,.7,nz(w*.007+9.));
    dryc*=1.+.045*smoothstep(.0,.16,c1)-.03; dryc=mix(dryc,vec3(.46,.44,.38),l1*.75); dryc*=1.-.16*l2; dryc+=.05*(1.-smoothstep(wide,wide*2.4,c1))*(1.-l1)*open;
    agar=mix(agar,dryc,d); }
  // Shadow and the yellow light the body lets through.
  float px=1./uWorld.x, py=1./uWorld.y;
  vec4 b1=texture(uBlur,clamp(uv-vec2(8.*px,-10.*py),vec2(0.),vec2(1.))*uBlurClip), b0=texture(uBlur,clamp(uv,vec2(0.),vec2(1.))*uBlurClip);
  vec4 f0=field(uv-vec2(3.2*px,-4.2*py)), fc=field(uv);
  float thrown=smoothstep(.0,.9,b1.g)*.75+smoothstep(.04,.34,max(f0.r,f0.b))*.42*clamp(max(f0.g/max(f0.r,.01),f0.a/max(f0.b,.01))*.22,0.,1.);
  float fm=max(fc.r,fc.b), contact=smoothstep(.12,.36,fm)*.20;
  float sh=clamp(thrown*.62+contact,0.,.72)*wetk;
  agar*=mix(vec3(1.),vec3(.60,.63,.60),sh);
  vec4 b2=texture(uBlur,clamp(uv-vec2(15.*px,-19.*py),vec2(0.),vec2(1.))*uBlurClip);
  agar+=vec3(.045,.028,-.095)*clamp(b2.g*.9+b0.g*.35,0.,1.)*wetk*(1.-.8*d);
  float track=smoothstep(.015,.2,fc.r)*.03; agar-=track*wetk;
  // Lamps: a hard-edged pool on the gel. The rest of the room is darker.
  float L=lampAt(w), G=lampGlow(w);
  // The gel stays gel under a lamp: brighter, a little warm where the pool falls off, its grain still there.
  vec3 lit=agar*1.03+vec3(.085,.078,.050);
  agar*=mix(vec3(1.),vec3(.50,.55,.58),uDark*(1.-L)*(1.-.45*G));
  agar=mix(agar,lit,L); agar+=vec3(.045,.018,-.055)*4.*L*(1.-L)*(.6+.4*uDark);
  vec3 c=mix(agar,vec3(1.),uPaper);
  float a=1.;
  if(uSign.z>uSign.x){ float s=sdRect(w)*uScale; float under=clamp(.5+s,0.,1.); a=under; 
    // The sign is an enamel plate lying on the gel, so it throws a short hard shadow.
    c*=1.-.30*(1.-smoothstep(0.,9.*uScale,s))*wetk; }
  a*=inDish(w); if(uDish.z>0.){ float e=uDish.z-distance(w,uDish.xy); c*=1.-.28*(1.-smoothstep(0.,16.,e)); c+=.25*(1.-smoothstep(0.,1.6,abs(e-5.)))*wetk; }
  // On the enamel the body throws a shadow, and its colour comes back faintly in the gloss.
  if(a<1.&&uSign.z>uSign.x){ float k=1.-a; vec3 gloss=vec3(.30,.225,.01)*smoothstep(.02,.8,b2.g*.75+b0.g*.5)*(1.-.8*smoothstep(.1,.8,b1.g)); o=vec4(c*a+gloss*k,max(a,clamp(b1.g*.9,0.,.7)*k)); return; }
  o=vec4(c*a,a);
}`;

export const OAT_VS = `${HEAD}
layout(location=0) in vec2 corner; layout(location=1) in vec4 oat; layout(location=2) in vec4 more;
uniform vec4 uView; uniform vec2 uRes; out vec2 q; flat out vec4 v; 
void main(){ vec2 c=vec2(corner.x*2.-1.,corner.y)*1.5; q=c; v=more; vec2 P=oat.xy+c*oat.z; vec2 px=(P+uView.yz)*uView.x; gl_Position=vec4(px.x/uRes.x*2.-1.,1.-px.y/uRes.y*2.,0.,1.); }`;

export const OAT_FS = `${HEAD}
in vec2 q; flat in vec4 v; out vec4 o; uniform float uDim, uFade;
float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float nz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
mat2 rot; 
float shape(vec2 p){ p=rot*p; float a=atan(p.y,p.x); float r=length(p*vec2(.80,1.12)); float e=.80+.055*sin(a*2.+v.y)+.05*(nz(vec2(a*2.2+9.,v.y*7.))-.5)*2.+.05*(nz(vec2(a*6.,v.y*3.))-.5);
  float notch=.11*exp(-pow((abs(p.x)-.98)/.13,2.))*exp(-pow(p.y/.12,2.)); return e-r-notch; }
float height(vec2 p){ float s=shape(p); vec2 z=rot*p; float body=1.-pow(1.-clamp(s/.32,0.,1.),2.4); float groove=.30*exp(-pow((z.y+.05*sin(z.x*3.+v.y))/.085,2.))*(1.-.5*z.x*z.x);
  float fib=.07*nz(vec2(z.x*3.,z.y*24.)+v.y*9.)+.16*nz(z*3.4+v.y*5.)+.05*nz(z*13.); return body*(.62+fib)-groove*body; }
void main(){ float c=cos(v.x),s=sin(v.x); rot=mat2(c,-s,s,c);
  float d=shape(q), aa=fwidth(d)*.9, cov=smoothstep(-aa,aa,d);
  float sh=smoothstep(-.34,.10,shape(q-vec2(.10,.14)))*.42*(1.-v.z);
  vec3 col=vec3(0.); 
  if(cov>0.){ float e=.022; float hx=height(q+vec2(e,0.))-height(q-vec2(e,0.)), hy=height(q+vec2(0.,e))-height(q-vec2(0.,e)); vec3 n=normalize(vec3(-hx,-hy,2.*e*2.1));
    vec3 l=normalize(vec3(-.55,-.62,.62)); float lit=.66+.46*max(dot(n,l),0.);
    vec2 z=rot*q; vec3 a=mix(vec3(.93,.86,.70),vec3(1.,.965,.875),nz(z*vec2(2.6,7.)+v.y)); a=mix(a,vec3(.80,.64,.42),smoothstep(.14,.0,d)*.45); a=mix(a,vec3(.72,.54,.32),smoothstep(.76,.88,nz(z*vec2(5.,15.)+v.y*3.))*.34);
    float g=exp(-pow((z.y+.05*sin(z.x*3.+v.y))/.075,2.)); a*=1.-.24*g;
    col=a*lit*mix(1.,.62,uDim*(1.-v.z)); }
  float al=max(cov,sh); o=vec4(col*cov+vec3(.12,.14,.13)*sh*(1.-cov)*.4,cov+sh*(1.-cov))*(1.-v.w)*uFade; }`;

export const BODY_FS = `${HEAD}
in vec2 uv; out vec4 o; ${COMMON}
uniform sampler2D uDye; uniform float uFlat, uRelief;
// Height squared of the wet surface: a circular section for a lone vein, a smooth union of fine veins and tubes.
float smax(float a,float b,float k){ float q=max(k-abs(a-b),0.)/k; return max(a,b)+q*q*k*.25; }
float H(vec4 f){ float a=max(f.g/max(f.r,1e-4),.5), b=max(f.a/max(f.b,1e-4),1.4);
  float u=2.*a*a*log(max(f.r,1e-3)/T), v=2.*b*b*log(max(f.b,1e-3)/T); return smax(u,v,1.6); }
float H(vec2 p){ return H(field(p)); }
void main(){
  vec2 w=vec2(uv.x,1.-uv.y)*uWorld;
  vec4 f=field(uv);
  float h2=H(f);
  vec2 e=uTexel*1.0;
  float aa=max(fwidth(h2),1e-3);
  float cov=max(f.r,f.b)<.14?0.:clamp(h2/aa+.5,0.,1.)*inDish(w);
  if(cov<=0.) discard;
  h2=max(h2,0.); float s=f.b>.3?f.a/f.b:f.g/max(f.r,1e-4), h=sqrt(h2);
  vec2 dx=vec2(e.x,0.), dy=vec2(0.,e.y), wx=e*uWorld;
  vec2 g=vec2(H(uv+dx)-H(uv-dx), H(uv-dy)-H(uv+dy))/(2.*wx);        // d(h^2)/dw
  float dry=dryAt(w), tube=smoothstep(1.6,3.2,s);
  vec2 g1=texture(uGran,uv*uClip).rg; float gran=g1.r/max(g1.g,1e-3);
  vec2 gr=g/(2.*max(h,.75));
  float bump=.11*uRelief; 
  vec2 nb=vec2(nz(w*.33)-nz(w*.33+vec2(.35,0.)), nz(w*.33)-nz(w*.33+vec2(0.,.35)))*1.6+vec2(nz(w*.9+5.)-nz(w*.9+vec2(5.4,5.)),nz(w*.9+5.)-nz(w*.9+vec2(5.,5.4)))*.55;
  gr=gr*.92*uRelief+nb*bump*(1.+2.8*dry)*min(1.,h*.5+.25);
  vec3 n=normalize(vec3(-gr,1.));
  vec3 L=normalize(vec3(-.52,-.64,.60));
  float dif=max(dot(n,L),0.), wrap=max((dot(n,L)+.45)/1.45,0.);
  // Pigment over light coming back up through the gel.
  float depth=h*(1.+.5*(gran-.5));
  float opa=1.-exp(-depth*.52);
  vec3 through=vec3(.95,.90,.80)*exp(-depth*vec3(.015,.10,1.15));
  vec3 yel=mix(vec3(1.,.845,.075),vec3(1.,.765,.0),smoothstep(1.,10.,h));
  yel=mix(yel,vec3(1.,.87,.22),smoothstep(.52,.80,gran)*.55*mix(.6,1.,tube)); yel*=1.-.13*smoothstep(.48,.22,gran);
  vec3 lit=yel*(.60+.55*wrap);
  float rim=1.-n.z; vec3 ochre=vec3(.60,.345,.015);
  lit=mix(lit,ochre*(.62+.75*dif),smoothstep(.30,.74,rim)*(.88-.5*smoothstep(0.,.8,dif)));
  lit+=vec3(.55,.36,.02)*pow(max(dot(n,normalize(vec3(.6,.7,.35))),0.),3.)*.42;   // light gathered on the far side
  vec3 col=mix(through*vec3(1.,.93,.42),lit,opa);
  // Wet highlights: a window and a strip light, reflected.
  vec2 r=2.*n.z*n.xy; 
  vec2 a=(r-vec2(-.50,-.60)); a=mat2(.78,.62,-.62,.78)*a; float win=smoothstep(.30,.23,abs(a.x))*smoothstep(.125,.07,abs(a.y)); win*=1.-.8*smoothstep(.03,.012,abs(a.x));
  win*=.9; float strip=smoothstep(.30,.0,length(r-vec2(.60,.64)))*.05;
  float spark=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),170.);
  float wet=(1.-dry)*uRelief*smoothstep(.25,1.6,h);
  col+=(win*.86+strip+spark*.55)*wet*vec3(1.,.99,.94);
  float fres=pow(clamp(1.-n.z,0.,1.),3.)*.18; col+=fres*wet*vec3(.8,.9,.95)*.5;
  // The crust: dull, pitted, the colour of old varnish.
  vec3 crust=mix(vec3(.63,.385,.085),vec3(.80,.55,.17),nz(w*.21)*.6+gran*.4)*(.42+.72*dif); crust*=.80+.35*nz(w*1.3);
  col=mix(col,crust,dry);
  float Lm=lampAt(w); col*=mix(vec3(1.),vec3(.60,.62,.62),uDark*(1.-Lm)); col=mix(col,col*1.12+.05,Lm*uDark);
  if(uPub>0.){ vec4 dye=texture(uDye,uv*uClip); vec3 ink=dye.rgb/max(dye.a,1e-3); col=mix(col,ink,uFlat); }
  float alpha=cov*mix(mix(.86,1.,opa),1.,max(uFlat,dry));
  o=vec4(col*alpha,alpha);
}`;
