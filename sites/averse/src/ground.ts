// Canvas A: the road. Lives inside the document and is locked to it, so text and stone never slip.
import * as THREE from 'three';
import { W, weather, FREEZE, clamp } from './world';
import { paintNear, type Painted } from './paint';
import { ironwork } from './ironwork';

const VERT = /* glsl */`
in vec3 position; out vec2 vUv;
void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }`;

const RIPPLE = /* glsl */`
precision highp float; in vec2 vUv; out vec4 o; uniform float uT, uRain;
vec3 h3(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
vec3 layer(vec2 p,float n,float t,float seed){
  p*=n; vec2 c=floor(p), f=fract(p); vec3 s=vec3(0);
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 g=vec2(i,j); vec2 id=mod(c+g,n);
    float ph=h3(id+seed).z; float cyc=floor(t+ph); vec3 h=h3(id+seed+cyc*7.31);
    float age=fract(t+ph); vec2 d=f-g-h.xy; float r=length(d);
    float x=(r-age*.95)*20.; float win=1.-smoothstep(0.,3.14159,abs(x));
    float a=sin(x*2.)*win*(1.-age)*(1.-age)*step(h3(id.yx+cyc+seed).x,.12+.42*uRain);
    s.xy+=(r>1e-4?d/r:vec2(0))*a; s.z+=win*(1.-age)*(1.-age);
  } return s; }
void main(){ vec3 s=layer(vUv,4.,uT*1.0,3.)+layer(vUv,6.,uT*1.22,41.)*.75;
  o=vec4(s*step(.001,uRain),1.); }`;

const DISC_V = /* glsl */`
in vec3 position; in vec4 iPos; in vec4 iCol; uniform vec4 uView; out vec2 vP; out vec4 vC;
void main(){ vP=position.xy; vC=iCol; vec2 p=iPos.xy+position.xy*iPos.z*(iPos.w>0.?vec2(1./iPos.w,iPos.w):vec2(1.));
  vec2 c=(p-uView.xy)/uView.zw; gl_Position=vec4(c.x*2.-1.,1.-c.y*2.,0.,1.); }`;
const DISC_F = /* glsl */`
precision highp float; in vec2 vP; in vec4 vC; out vec4 o; uniform float uHard;
void main(){ float r=length(vP); float a=vC.a*mix(1.-smoothstep(.1,1.,r),1.-smoothstep(.42,1.,r),uHard); o=vec4(vC.rgb*a,a); }`;

const FRAG = /* glsl */`
precision highp float; precision highp sampler2D;
in vec2 vUv; out vec4 o;
uniform vec4 uView;          // x, y, w, h of this canvas in document px
uniform vec2 uCam; uniform float uD, uU, uT, uRain, uWet, uSun, uRight, uKerb;
uniform float uLod;
uniform sampler2D tFanC,tFanN,tSettC,tSettN,tAsC,tAsN,tSlabC,tSlabN;
uniform sampler2D tRip,tRefl,tDry,tIron;
uniform float uZ[8];         // y where each stretch of street begins
uniform vec4 uPatch[6];
uniform sampler2D tP0,tP1,tP2; uniform vec4 uP0,uP1,uP2;
uniform vec4 uCover, uGrate; // centre x, centre y, size, on
uniform vec4 uMat, uStage; uniform vec2 uRail; uniform vec3 uPool; // rails: first y, length. pool: a puddle that is always there
//     // stage: centre, radius, strength
uniform float uGutter, uKeep;       // x of the gutter channel

float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.55+vn(p*2.03+17.)*.28+vn(p*4.1+5.)*.17; }

// colour, normal.xy, height
void tex(sampler2D c, sampler2D n, vec2 uv, float lod, out vec3 col, out vec3 nh){
  col=textureLod(c,uv,lod).rgb; vec3 t=textureLod(n,uv,lod).rgb; nh=vec3((t.xy*2.-1.)*vec2(1.,-1.),t.z); }
void asphalt(vec2 p, out vec3 c, out vec3 nh){ tex(tAsC,tAsN,p/(980.*uU),uLod-.1,c,nh); }
void setts(vec2 p, float s, out vec3 c, out vec3 nh){ tex(tSettC,tSettN,p/(s*uU),uLod+log2(980./s),c,nh); }

float cover(sampler2D t, vec4 r, vec2 p){ vec2 uv=(p-r.xy)/r.zw;
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) return 0.; return textureLod(t,uv,.6).r; }
float box(vec2 p, vec4 r){ vec2 c=r.xy+r.zw*.5; vec2 q=abs(p-c)-r.zw*.5; return length(max(q,0.))+min(max(q.x,q.y),0.); }

vec3 sky(vec2 d){                                     // d: how far the mirror ray leans
  float b=smoothstep(.30,.72,fbm(d*2.3+vec2(uT*.012,uT*.007)+3.));
  float open=smoothstep(-1.1,1.0,dot(d,vec2(-.62,-.78)));
  vec3 c=mix(vec3(.37,.42,.47),vec3(.85,.90,.94),open*.55+b*.62-.10);
  return mix(c, c*vec3(1.12,1.03,.9)+vec3(.05,.03,0.), uSun); }

void main(){
  vec2 p=uView.xy+vec2(vUv.x,1.-vUv.y)*uView.zw;
  float U=uU;
  float n0=fbm(p/(620.*U)), n1=vn(p/(90.*U)), n2=vn(p/(17.*U));
  vec3 c; vec3 nh; float rough=1., pudBias=0., nk=1.;
  int m;                                              // 0 fan 1 asphalt 2 setts 3 slab 4 gutter street 5 porch
  if(p.y<uZ[1]) m=0; else if(p.y<uZ[2]) m=1; else if(p.y<uZ[3]) m=2; else if(p.y<uZ[4]) m=3; else if(p.y<uZ[5]) m=4; else if(p.y<uZ[6]) m=5; else m=0;
  bool porch=m==5; float porchIn=0.;

  if(m==0||m==4){ tex(tFanC,tFanN,p/(900.*U)+vec2(.13,.31),uLod+1.1,c,nh); }
  else if(m==1){ asphalt(p,c,nh); nk=.8; pudBias=-.06; }
  else if(m==2){ setts(p,560.,c,nh); c*=.92; nk=.9; }
  else { tex(tSlabC,tSlabN,p/(1000.*U),uLod,c,nh); c*=m==3?.80:1.06; nk=.8; pudBias=m==3?-.14:-.05; }

  // joins between stretches: a course of long stones
  float edge=1e5; for(int i=1;i<7;i++){ edge=min(edge,abs(p.y-uZ[i])); }
  float bw=34.*U;
  if(edge<bw){ float k=edge/bw; vec2 q=vec2(p.x/(150.*U),0.); float id=floor(q.x), f=fract(q.x);
    vec3 cc,nn; asphalt(p*1.3+id*77.,cc,nn);
    c=cc*(1.25+.3*h1(vec2(id,3.))); float j=smoothstep(0.,.03,min(f,1.-f))*smoothstep(1.,.93,k);
    nh=vec3(nn.xy*.4,mix(.15,.72,j)); nh.x+=(smoothstep(.06,0.,f)-smoothstep(.94,1.,f))*-.5; nh.y+=smoothstep(.86,1.,k)*.5*sign(p.y-uZ[1]); c*=mix(.45,1.,j); nk=1.; pudBias=.08; }

  // tram rails snake through the making stretch
  float rail=0., groove=0.;
  if(m==2&&p.y>uRail.x&&p.y<uRail.x+uRail.y){ float t=(p.y-uRail.x)/uRail.y; float s=t*t*(3.-2.*t);
    float cx=mix(-.55,1.55,s)*uRight; float slope=6.*t*(1.-t)*2.10*uRight/uRail.y; float cs=inversesqrt(1.+slope*slope);
    for(int k=0;k<2;k++){ float d=(p.x-cx-(k==0?-210.:210.)*U/cs)*cs/U;
      float bed=smoothstep(30.,27.,abs(d)); if(bed>0.){ vec3 cc,nn; asphalt(p*1.1,cc,nn); c=mix(c,cc*.8,bed); nh=mix(nh,vec3(nn.xy*.5,.5),bed); }
      float head=smoothstep(8.2,7.4,abs(d+5.)), lip=smoothstep(4.,3.3,abs(d-13.)); float gr=smoothstep(6.,5.,abs(d-6.));
      rail=max(rail,max(head,lip)); groove=max(groove,gr*(1.-max(head,lip)));
      nh.x+=head*(d+5.)*.09; } 
    c=mix(c,vec3(.42,.45,.48)*(.82+.25*vn(vec2(p.x/4./U,p.y/160./U))),rail); c*=1.-.8*groove; nh=mix(nh,vec3(nh.x,nh.y*.2,.75),rail); }

  // gutter: the street falls to a stone channel, with a kerb behind it
  float chan=0.;
  if(m==4){ float d=(p.x-uGutter)/U; 
    if(d>-74.){ vec3 cc,nn;
      if(d<74.){ vec2 q=vec2((d+74.)/148.,p.y/(210.*U)); float id=floor(q.y), f=fract(q.y);
        tex(tSlabC,tSlabN,(p+id*133.)/(1000.*U),uLod,cc,nn); float j=smoothstep(0.,.02,min(f,1.-f))*smoothstep(0.,.04,min(q.x,1.-q.x));
        c=cc*(.8+.12*h1(vec2(id,9.)))*mix(.4,1.,j); nh=vec3(nn.xy*.7,mix(.2,.6,j)); nh.x+=-d/74.*.55; chan=smoothstep(66.,10.,abs(d)); nk=1.; }
      else if(d<150.){ vec2 q=vec2((d-74.)/76.,p.y/(330.*U)); float id=floor(q.y), f=fract(q.y);
        tex(tSlabC,tSlabN,(p+id*217.)/(900.*U),uLod,cc,nn); float j=smoothstep(0.,.012,min(f,1.-f));
        c=cc*(1.38+.14*h1(vec2(id,2.)))*mix(.4,1.,j)*mix(.55,1.,smoothstep(.0,.2,q.x)); nh=vec3(nn.xy*.6,mix(.2,.9,j)); nh.x-=smoothstep(.25,0.,q.x)*.8; nk=1.; pudBias=-.3; }
      else { tex(tSlabC,tSlabN,p/(1000.*U),uLod,c,nh); c*=1.12*mix(.62,1.,smoothstep(150.,190.,d)); nk=.8; pudBias=-.1; } } }

  // asphalt repairs under the small print
  float patchM=0., tar=0.;
  for(int i=0;i<6;i++){ if(uPatch[i].z<1.) continue; float d=box(p,uPatch[i])+(n1-.5)*11.*U+(n2-.5)*3.5; 
    float k=smoothstep(1.,-1.,d); patchM=max(patchM,k); tar=max(tar,smoothstep(3.6*U+1.4,2.*U,abs(d-1.+(n2-.5)*3.))*(.55+.45*n1)); }
  rail*=1.-patchM; groove*=1.-patchM;
  if(patchM>0.||tar>0.){ vec3 cc,nn; asphalt(p+vec2(311.,97.),cc,nn);
    c=mix(c,cc*.50,patchM); nh=mix(nh,vec3(nn.xy*.55,.62),patchM); c=mix(c,vec3(.065,.07,.078),tar); nh=mix(nh,vec3((n2-.5)*.5,0.,.7),tar); }

  // cast iron
  float iron=0.;
  for(int i=0;i<2;i++){ vec4 r=i==0?uCover:uGrate; if(r.w<.5) continue; vec2 q=(p-r.xy)/r.z; 
    float hx=i==0?.5:.5, hy=i==0?.5:.25; if(abs(q.x)>hx||abs(q.y)>hy) continue;
    vec2 uv=i==0?vec2(q.x+.5,(q.y+.5)*.6667):vec2(q.x+.5,.6667+(q.y+.25)*.6667);
    float e=1.4/1024.; vec2 t=textureLod(tIron,uv,1.).rg; if(t.g<.02) continue;
    float hx1=textureLod(tIron,uv+vec2(e,0),1.).r-textureLod(tIron,uv-vec2(e,0),1.).r, hy1=textureLod(tIron,uv+vec2(0,e),1.).r-textureLod(tIron,uv-vec2(0,e),1.).r;
    vec3 ic=mix(vec3(.05,.055,.06),vec3(.30,.315,.33),smoothstep(.1,.9,t.r))*(.8+.4*n1); ic=mix(ic,vec3(.30,.20,.14),smoothstep(.55,.9,n0)*.35*(1.-t.r));
    c=mix(c,ic,t.g); nh=mix(nh,vec3(-hx1*2.6,-hy1*2.6,t.r*.6+.12),t.g); iron=max(iron,t.g); }

  // coir mat in the doorway
  float matM=0.;
  if(porch){ float d=box(p,uMat); if(d<3.){ matM=smoothstep(3.,0.,d); vec2 q=(p-uMat.xy); 
      float f=vn(vec2(q.x*.9,q.y*.28)/U)*.5+vn(q*vec2(.5,1.3)/U+9.)*.5; float g=vn(q*1.7/U);
      vec3 mc=mix(vec3(.13,.135,.14),vec3(.34,.35,.355),f*g*1.5); float bd=smoothstep(-26.*U,-24.*U,d); mc=mix(mc,vec3(.07,.075,.08),bd);
      c=mix(c,mc,matM); nh=mix(nh,vec3((f-.5)*1.5,(g-.5)*1.5,.6),matM); } else c*=mix(.45,1.,smoothstep(0.,26.*U,d-3.)); }

  // paint
  float pc=max(cover(tP0,uP0,p),max(cover(tP1,uP1,p),cover(tP2,uP2,p)));
  float paint=0.; if(pc>.01){
  float wear=smoothstep(.16,.50,nh.z+(m==2?.16:m==1?.24:0.)+(n2-.5)*.14+(n1-.5)*.20-.02)*mix(1.,m==1?.92:.70,smoothstep(.60,.86,fbm(p/(150.*U)+40.)));
  if(m==1) wear=mix(wear,1.,.74);                    // on the crossing the paint bridges the cracks, so none of them can pass for a letter
  vec2 cq=mat2(.8,.6,-.6,.8)*p/U; vec2 cw=vec2(vn(cq/3.1+7.),vn(cq/2.9+31.))*2.6; float chips=smoothstep(.62,.84,vn((cq+cw)/3.4)*.34+vn(mat2(.6,-.8,.8,.6)*cq/1.7)*.16+vn((cq-cw)/9.+3.)*.20+vn(cq/60.+9.)*.42);
  paint=smoothstep(.35,.65,pc)*wear*(1.-chips*(m==1?.34:.7))*(1.-matM)*(1.-patchM*(1.-uKeep))*(1.-.9*max(rail,groove));
  float ring=smoothstep(.12,.42,pc)*(1.-smoothstep(.5,.8,pc))*wear*.3;
  vec3 white=vec3(.86,.885,.89)*(.87+.18*n1)*(.80+.26*clamp(nh.z,0.,1.));
  white*=1.-.17*uSun; c=mix(c,white,paint); c*=1.-ring*.5; }
  nh.xy*=mix(nk,nk*.55,paint); 

  // water
  vec4 dryS=textureLod(tDry,vec2(vUv.x,vUv.y),0.);
  // stones dry one by one, the high ones first and the joints last
  float dw=smoothstep(.02,.30,dryS.a), shel=smoothstep(.34,.80,dryS.a*1.12+((n1-.5)*.46+(nh.z-.64)*1.05+(vn(p/(34.*U)+61.)-.5)*.40)*dw*(1.15-.75*dryS.a));
  if(porch){ porchIn=smoothstep(0.,90.*U,p.y-uZ[5]-60.*U+(n1-.5)*70.*U)*smoothstep(0.,90.*U,uZ[6]-p.y-60.*U+(n1-.5)*70.*U); }
  float dryT=(1.-uWet)*1.5; float dryN=n0*.62+n1*.13+nh.z*.42;
  float wet=1.-smoothstep(-.10,.05,dryT-1.12+dryN-.55*step(uWet,.999)*0.);
  wet*=1.-porchIn*.94; wet=mix(wet,wet*.16,shel*(1.-patchM*.6));
  float level=.392+.05*uRain-(1.-uWet)*.42+pudBias; 
  float deep=level+.30*(1.-smoothstep(.35,1.,length(p-uPool.xy)/uPool.z))*uRain-n0*.80-(nh.z-.62)*.13; 
  float pud=smoothstep(0.,.045,deep)*(1.-porchIn)*(1.-patchM*.96)*(1.-iron*.6); 
  float damp_=smoothstep(-.09,.0,deep);
  float joint=smoothstep(.50,.26,nh.z)*wet*(1.-patchM*.7);
  pud=max(pud,chan*smoothstep(.34,.50,vn(vec2(p.x/(60.*U),p.y/(300.*U)))+.25*wet)*wet);
  pud*=1.-shel*.96;

  float stg=uStage.w*(1.-smoothstep(.25,1.,length((p-uStage.xy)/uStage.z))); pud*=1.-.85*stg;
  float live=(1.-.8*stg)*uRain*(1.-shel)*(1.-porchIn);
  vec2 rip=vec2(0.); if(live>.001) rip=(textureLod(tRip,p/(310.*U),0.).xy+textureLod(tRip,p.yx/(450.*U)+.37,0.).yx*.8)*live; 
  if(chan>0.){ rip+=vec2(vn(vec2(p.x/9.,p.y/40.-uT*2.4)/U)-.5,vn(vec2(p.x/14.+40.,p.y/30.-uT*3.)/U)-.5)*.9*chan*wet; }
  vec2 breeze=pud<.004?vec2(0.):vec2(vn(p/(38.*U)+uT*.5)-.5,vn(p/(31.*U)-uT*.43+9.)-.5)*.10;

  vec2 film=nh.xy*(1.-pud)*1.0; 
  vec2 N=film+(rip*mix(.04,.36,pud)+breeze*pud);
  vec3 nn=normalize(vec3(N,1.));
  vec3 L=normalize(mix(vec3(-.46,-.55,.72),vec3(-.62,-.50,.52),uSun));
  float diff=.52+.62*max(dot(nn,L),0.)+uSun*.30;
  float ao=mix(.42,1.,smoothstep(.18,.62,nh.z)); ao=mix(ao,1.,paint*.45+pud*.3);
  vec3 lin=pow(c,vec3(2.2));
  float porous=mix(.60,.38,max(damp_*.8,pud)); porous=mix(porous,.80,paint); 
  lin*=mix(1.,porous,wet*(1.-rail)); 
  vec3 light=mix(vec3(.93,1.0,1.08),vec3(1.32,1.13,.95),uSun);
  vec3 col=lin*light*diff*ao*1.90;

  // mirror
  vec2 lean=(p-uCam)/uD; vec2 R=N*1.9+lean*1.15;
  vec3 sk=wet>.002?pow(sky(R),vec3(2.2)):vec3(0.);
  float F=mix(.045,.40,pud); F=mix(F,.17,joint*(1.-pud)); F+=pow(clamp(dot(nn,normalize(L+vec3(-lean,1.))),0.,1.),46.)*.16*(1.-pud)*(1.-patchM*.55); F*=mix(1.,.55,patchM); F*=mix(1.,.72,paint); F=max(F,rail*.36);
  F*=wet;
  // colour of the canopies overhead, dragged about by the ripples
  vec2 ruv=vUv+vec2(1.,-1.)*(rip*mix(8.,26.,pud)+nh.xy*14.*(1.-pud))*U/uView.zw;
  vec4 rf=textureLod(tRefl,ruv,0.); vec3 rc=rf.a>.001?rf.rgb/rf.a:vec3(0);
  // a reflection is pulled into broken strokes along the water, and is gone a canopy's width away
  float ra=0.; if(rf.a>.004){ vec2 q=(p+rip*vec2(34.,60.)*U)/U; q.x+=(vn(vec2(q.y/17.,uT*.35))-.5)*13.+(vn(vec2(q.y/6.,uT*.5+4.))-.5)*5.; float st=vn(vec2(q.x/9.,q.y/26.)+vec2(0.,uT*.16))*.55+vn(vec2(q.x/14.,q.y/7.)+11.)*.45; float br=smoothstep(.36,.74,st+(rf.a-.5)*.24); ra=rf.a*rf.a*mix(1.,br,.35+.65*pud); }
  sk=mix(sk,mix(rc,sk,.40),clamp(ra*1.25,0.,1.));
  col=mix(col,sk,clamp(F+ra*mix(.01+.20*joint,.38,pud)*wet*(1.-patchM*.5),0.,.86));
  col+=pow(vec3(.86,.92,.96),vec3(2.2))*(smoothstep(.18,.9,dot(rip,vec2(-.62,-.78)))*mix(.0,.30,pud))*wet*(1.-patchM*.5);
  

  col=mix(col,vec3(dot(col,vec3(.3,.6,.1)))*vec3(.92,1.,1.09),stg*.45)*(1.-.50*stg);

  { float w0=uRain*shel*(1.-porchIn); col*=1.+.34*w0*(1.-paint*.55); col*=1.-.13*uRain*smoothstep(0.,.45,shel)*(1.-smoothstep(.45,.95,shel)); }      // dry stone is pale, and its edge drinks

  // the kerb that carries the navigation
  float kd=p.x-uRight+uKerb;
  if(kd>-16.){ float q=p.y/(260.*U+60.); float id=floor(q), f=fract(q)*(260.*U+60.); float len=260.*U+60.;
    vec3 cc,nk2; tex(tSlabC,tSlabN,(p+id*191.)/(820.*U),uLod+.25,cc,nk2);
    if(kd>0.){ float j=smoothstep(.5,2.5,min(f,len-f)); float bev=smoothstep(7.,0.,kd);
      vec3 g=pow(vec3(.60,.63,.66)*(.86+.36*cc.g)*(.94+.1*h1(vec2(id,5.))),vec3(2.2)); 
      col=g*(.86+nk2.x*-.25+nk2.y*-.25)*mix(.35,1.,j)*mix(1.,1.16,bev)*mix(1.,.74,wet*(.6+.4*n1)); col+=sky(lean+nk2.xy).ggg*.03*wet; col*=mix(vec3(1.),vec3(1.22,1.10,.94),uSun); }
    else col*=mix(.42,1.,smoothstep(0.,-16.,kd)); }

  float vig=1.-.10*smoothstep(.35,1.1,length(lean*vec2(uD/uRight,uD/uRight)*1.2)); col*=vig;
  col=pow(max(col,0.),vec3(1./2.2));
  col+=(h1(gl_FragCoord.xy)-.5)/255.;
  o=vec4(col,1.);
}`;

const OVER = matchMedia('(hover: none)').matches ? 1.4 : 1.12;
const raw = (vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, extra = {}) =>
  new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra });

export class Ground {
  r: THREE.WebGLRenderer; dpr = 1.25; maxDpr = 1.15;
  private quad = new THREE.Mesh(new THREE.BufferGeometry()); private scene = new THREE.Scene(); private cam = new THREE.Camera();
  private rip: THREE.WebGLRenderTarget; private refl: THREE.WebGLRenderTarget; private dry: THREE.WebGLRenderTarget;
  private mRip; private mMain; private mRefl; private mDry; private discScene = new THREE.Scene(); private disc: THREE.Mesh;
  // reflections and dry spots share one small instanced draw
  pos = new Float32Array(80 * 4); col = new Float32Array(80 * 4);
  private aPos; private aCol; private discGeo;
  private grey = new THREE.DataTexture(new Uint8Array([118, 126, 132, 255]), 1, 1);
  private blank = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat);
  cover = new THREE.Vector4(); grate = new THREE.Vector4(); mat = new THREE.Vector4(); stage = new THREE.Vector4(0, 0, 1, 0); rail = new THREE.Vector2(0, 1); pool = new THREE.Vector3(0, 0, 1);
  h = 0; top = -1e9;

  constructor(private host: HTMLElement) {
    const r = (this.r = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance', depth: false, stencil: false }));
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false;
    host.append(r.domElement);
    const g = this.quad.geometry; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.quad.frustumCulled = false; this.scene.add(this.quad);
    const hf = { type: THREE.HalfFloatType, depthBuffer: false } as const;
    this.rip = new THREE.WebGLRenderTarget(320, 320, { ...hf, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    this.refl = new THREE.WebGLRenderTarget(160, 140, { ...hf }); this.dry = new THREE.WebGLRenderTarget(160, 140, { ...hf });
    const view = { value: new THREE.Vector4() };
    this.mRip = raw(VERT, 'precision highp float;' + RIPPLE, { uT: { value: 0 }, uRain: { value: 1 } });
    const blend = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
    this.mRefl = raw(DISC_V, DISC_F, { uView: view, uHard: { value: 0 } }, blend);
    this.mDry = raw(DISC_V, DISC_F, { uView: view, uHard: { value: 1 } }, { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    const dg = (this.discGeo = new THREE.InstancedBufferGeometry());
    dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); dg.setIndex([0, 1, 2, 0, 2, 3]);
    dg.setAttribute('iPos', (this.aPos = new THREE.InstancedBufferAttribute(this.pos, 4).setUsage(THREE.DynamicDrawUsage)));
    dg.setAttribute('iCol', (this.aCol = new THREE.InstancedBufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage)));
    this.mRefl.side = this.mDry.side = THREE.DoubleSide;
    this.disc = new THREE.Mesh(dg, this.mRefl); this.disc.frustumCulled = false; this.discScene.add(this.disc);
    const u = (value: any) => ({ value });
    this.mMain = raw(VERT, FRAG, {
      uView: view, uCam: u(new THREE.Vector2()), uD: u(1), uU: u(1), uT: u(0), uRain: u(1), uWet: u(1), uSun: u(0), uRight: u(1440), uKerb: u(56), uLod: u(0),
      tFanC: u(null), tFanN: u(null), tSettC: u(null), tSettN: u(null), tAsC: u(null), tAsN: u(null), tSlabC: u(null), tSlabN: u(null),
      tRip: u(this.rip.texture), tRefl: u(this.refl.texture), tDry: u(this.dry.texture), tIron: u(null),
      uZ: u(new Float32Array(8)), uPatch: u(Array.from({ length: 6 }, () => new THREE.Vector4())),
      tP0: u(this.blank), tP1: u(this.blank), tP2: u(this.blank), uP0: u(new THREE.Vector4(-1, -1, .1, .1)), uP1: u(new THREE.Vector4(-1, -1, .1, .1)), uP2: u(new THREE.Vector4(-1, -1, .1, .1)),
      uCover: u(this.cover), uGrate: u(this.grate), uMat: u(this.mat), uStage: u(this.stage), uRail: u(this.rail), uPool: u(this.pool), uGutter: u(1000), uKeep: u(0),
    });
    this.blank.needsUpdate = this.grey.needsUpdate = true;
  }

  /** the first street needs only the fan cobbles and the asphalt under the copy; the rest follows once it is on screen */
  async load(names: [string, string][]) {
    const loader = new THREE.TextureLoader();
    await Promise.all(names.map(async ([u, f]) => {
      const t = await loader.loadAsync(`./tex/${f}.webp`);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.minFilter = THREE.LinearMipmapLinearFilter;
      this.mMain.uniforms[u].value = t; this.r.initTexture(t);
    }));
  }
  first() {
    const it = new THREE.CanvasTexture(ironwork()); it.flipY = false; it.colorSpace = THREE.NoColorSpace; it.generateMipmaps = true; it.minFilter = THREE.LinearMipmapLinearFilter; this.mMain.uniforms.tIron.value = it;
    for (const u of ['tSettC', 'tSettN', 'tSlabC', 'tSlabN']) this.mMain.uniforms[u].value = this.grey;
    return this.load([['tFanC', 'fan-c'], ['tFanN', 'fan-n'], ['tAsC', 'asphalt-c'], ['tAsN', 'asphalt-n']]);
  }
  rest() { return this.load([['tSlabC', 'slab-c'], ['tSlabN', 'slab-n'], ['tSettC', 'sett-c'], ['tSettN', 'sett-n']]); }

  resize() {
    this.h = Math.min(Math.round(W.vh * OVER), W.doc);
    this.dpr = Math.min(this.maxDpr, devicePixelRatio || 1);
    this.r.setPixelRatio(this.dpr); this.r.setSize(W.vw, this.h);
    const s = Math.max(1, Math.round(W.vw / 9)); this.refl.setSize(s, Math.round(this.h / 9)); this.dry.setSize(s, Math.round(this.h / 9));
    const m = this.mMain.uniforms;
    m.uLod.value = Math.log2(1024 / (980 * W.U) / this.dpr) - 0.25;
    const z = m.uZ.value as Float32Array; W.zones.forEach((k, i) => (z[i] = k.y0)); for (let i = W.zones.length; i < 8; i++) z[i] = 1e9;
    this.top = -1e9;
  }
  setDpr(v: number) { this.maxDpr = v; this.resize(); }

  draw(t: number, nDisc: number, nDry: number) {
    const top = Math.round(clamp(W.scroll - (this.h - W.vh) / 2, 0, Math.max(0, W.doc - this.h)));
    if (top !== this.top) { this.top = top; this.host.style.transform = `translate3d(0,${top}px,0)`; }
    const r = this.r, m = this.mMain.uniforms;
    (m.uView.value as THREE.Vector4).set(0, top, W.vw, this.h);
    this.aPos.needsUpdate = this.aCol.needsUpdate = true;
    r.setClearColor(0, 0);
    this.disc.material = this.mRefl; this.discGeo.instanceCount = nDisc; r.setRenderTarget(this.refl); r.clear(); r.render(this.discScene, this.cam);
    // dry spots are stored after the reflections; shift the range by drawing them through a second offset
    this.disc.material = this.mDry; r.setRenderTarget(this.dry); r.clear();
    if (nDry) { this.swap(nDisc, nDry); r.render(this.discScene, this.cam); }
    if (weather.rain > .001) { this.quad.material = this.mRip; this.mRip.uniforms.uT.value = t; this.mRip.uniforms.uRain.value = weather.rain; r.setRenderTarget(this.rip); r.render(this.scene, this.cam); }
    m.uCam.value.set(W.vw / 2, W.scroll + W.vh / 2); m.uD.value = W.D; m.uU.value = W.U; m.uT.value = t; m.uRain.value = weather.rain; m.uWet.value = weather.wet; m.uSun.value = weather.sun; m.uRight.value = W.vw; m.uKerb.value = W.kerb;
    let k = 0; const P = m.uPatch.value as THREE.Vector4[];
    for (const a of W.patches) if (k < 6 && a.y < top + this.h + 60 && a.y + a.h > top - 60) P[k++].set(a.x, a.y, a.w, a.h);
    while (k < 6) P[k++].set(0, 0, 0, 0);
    const near: (Painted | null)[] = paintNear(top, top + this.h);
    for (let i = 0; i < 3; i++) { const n = near[i]; m['tP' + i].value = n ? n.tex : this.blank; if (n) m['uP' + i].value.set(n.x, n.y, n.w, n.h); else m['uP' + i].value.set(-9e6, -9e6, .1, .1); }
    this.quad.material = this.mMain; r.setRenderTarget(null); r.render(this.scene, this.cam);
  }
  private swap(from: number, n: number) {
    this.pos.copyWithin(0, from * 4, (from + n) * 4); this.col.copyWithin(0, from * 4, (from + n) * 4);
    this.aPos.needsUpdate = this.aCol.needsUpdate = true; this.discGeo.instanceCount = n;
  }
  setGutter(x: number) { this.mMain.uniforms.uGutter.value = x; }
}
void FREEZE;
