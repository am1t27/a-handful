import { RIB } from './rig';
const HEAD = /* glsl */`precision highp float; precision highp int;
uniform mat4 uVP; uniform vec3 uCam; uniform float uT, uU, uSun, uWet, uRain, uDpr;`;
export const LIGHT = /* glsl */`
vec3 keyDir(){ return normalize(mix(vec3(-.46,.72,-.55),vec3(-.62,.52,-.50),uSun)); }
vec3 keyCol(){ return mix(vec3(.96,1.,1.05),vec3(1.38,1.20,.95),uSun); }
vec3 ambCol(){ return mix(vec3(.93,1.,1.08),vec3(.92,.98,1.08),uSun); }
float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
vec2 h2(vec2 p){ return vec2(h1(p),h1(p+47.7)); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
vec4 fin(vec3 c,float a){ c=pow(max(c,0.),vec3(1./2.2)); return vec4(c*a,a); }
`;
const INST = /* glsl */`in vec4 iA, iQ, iB, iC; // iA: crown xyz, rib length | iQ: orientation | iB: yaw, open, invert, palette | iC: wetness, stripped gores, seed, wood`;

export const CANOPY_V = HEAD + RIB + INST + /* glsl */`
in vec3 position; in float aG;             // position.x = u, position.y = v
out vec3 vN, vW; out vec2 vS; flat out float vG, vPal, vL, vSeed, vOpen, vWet, vCut, vInv, vYaw;
void main(){
  float u=position.x, v=position.y; float o=iB.y, i=iB.z; float g=min(1.,uRain+.25);
  vec3 p=cloth(u,v,aG,o,i,uT+iC.z*9.,g); float e=.012;
  vec3 du=cloth(min(u+e,1.),v,aG,o,i,uT+iC.z*9.,g)-cloth(max(u-e,-1.),v,aG,o,i,uT+iC.z*9.,g);
  vec3 dv=cloth(u,v+e,aG,o,i,uT+iC.z*9.,g)-cloth(u,max(v-e,.004),aG,o,i,uT+iC.z*9.,g);
  vec3 n=normalize(cross(du,dv)); if(dot(n,n)<.5) n=vec3(0,1,0);
  vec4 yq=vec4(0.,sin(iB.x*.5),0.,cos(iB.x*.5));
  p=rot(iQ,rot(yq,p)); n=rot(iQ,rot(yq,n));
  vW=iA.xyz+p*iA.w; vN=n; vS=vec2(u,v); vG=aG; vPal=iB.w; vL=iA.w; vSeed=iC.z; vOpen=o; vWet=iC.x; vCut=iC.y; vInv=i; vYaw=iB.x;
  gl_Position=uVP*vec4(vW,1.);
}`;

export const CANOPY_F = HEAD + LIGHT + /* glsl */`
in vec3 vN, vW; in vec2 vS; flat in float vG, vPal, vL, vSeed, vOpen, vWet, vCut, vInv, vYaw; out vec4 o;
uniform vec3 uPA[8], uPB[8]; uniform float uPat[8];
// rain sitting on proofed cloth: returns slope.xy, coverage, light
vec4 beads(vec2 q,float cell,float dens,float px){
  vec2 c=floor(q/cell); vec4 r=vec4(0); 
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 id=c+vec2(i,j); vec2 h=h2(id+cell); if(h1(id*1.7+cell)>dens) continue;
    vec2 d=q-(id+.2+.6*h)*cell; float R=cell*(.16+.26*h1(id+9.)); float l=length(d*vec2(1.,.86+.2*h.x)); float k=smoothstep(R+px*.6,R-px*.6,l);
    if(k>r.z){ r.xy=d/R; r.z=k; r.w=l/R; } } return r; }
void main(){
  float u=vS.x, v=vS.y; int pi=int(vPal+.5);
  if(vCut>0.){ float gi=mod(vG+8.,8.); float k=clamp(vCut*1.0-gi,0.,1.); if(k>0.&&v>1.02-k*1.04-.05*sin(u*3.+gi)*k) discard; }
  vec3 V=normalize(uCam-vW); vec3 N=normalize(vN); bool back=dot(N,V)<0.; bool under=!gl_FrontFacing; under=back; if(back) N=-N;
  float half_=tan(.3927)*v*vL; float ex=(1.-abs(u))*half_; float ey=(1.-v)*vL;     // px to the seam and to the hem
  float px=max(fwidth(v)*vL,.35);
  vec3 A=uPA[pi], B=uPB[pi]; float pat=uPat[pi]; vec3 base=A; vec2 q=vec2(u*half_,v*vL);
  if(pat>.5&&pat<1.5) base=mod(vG,2.)<.5?A:B;
  if(pat>1.5&&pat<2.5){ float row=vL*.125; float rj=floor(v*vL/row); float cj=max(1.,floor(half_*2./row*.95)); 
      float cw=1./cj; float uu=(u*.5+.5); vec2 cc=vec2(fract(uu/cw+.5*mod(rj,2.))-.5,fract(v*vL/row)-.5); cc.x*=cw*half_*2./row; 
      float d=length(vec2(cc.x*1.55,cc.y+max(0.,-cc.y)*-.45))-.20; float aa=px/row; if(rj>0.5) base=mix(base,B,smoothstep(aa,-aa,d)*.92); }
  if(pat>2.5){ float bd=smoothstep(.80-px/vL,.80,v)*smoothstep(.93,.93-px/vL,v); base=mix(base,vec3(.80,.86,.84),bd*.9); }
  base*=1.+(h1(vec2(vG,vSeed*31.))-.5)*.13;                                         // each panel lies differently to the light
  float fine=smoothstep(1.1,.45,px);
  float weave=(sin(q.x*3.1)*sin(q.y*3.1))*.035*fine; base*=1.+weave+(vn(q*.055+vSeed*40.)-.5)*.10;
  float seam=smoothstep(2.6,.7,ex)*step(.03,v); float tuck=smoothstep(13.,0.,ex)*smoothstep(.02,.16,v);
  float stitch=smoothstep(1.0,.3,abs(ex-3.6))*smoothstep(.25,.6,abs(fract(q.y/5.2)-.5)*2.)*fine; 
  float hem=smoothstep(7.5,6.5,ey); float hemS=smoothstep(.9,.3,abs(ey-5.8))*smoothstep(.25,.6,abs(fract(q.x/5.2)-.5)*2.)*fine;
  vec3 L=keyDir(); vec3 KC=keyCol(), AC=ambCol();
  // drops
  vec4 b=vec4(0); float drop=0.; 
  if(!under&&vWet>.02&&vOpen>.4&&px<2.6){ vec2 bq=q+vec2(vG*131.,vSeed*517.); float clump=.35+.9*vn(bq*.021);
    b=beads(bq,8.5*max(uU,.62),.34*vWet*clump,px); if(b.z<=.02) b=beads(bq+77.,4.6*max(uU,.62),.48*vWet*clump,px); 
    // runs: a few beads let go and slide to the hem
    float lane=floor(bq.x/15.); float lh=h1(vec2(lane,vG+vSeed*9.)); float sp=.10+.16*lh; float head=fract(uT*sp*uRain+lh*7.)*1.25; vec2 rd=vec2((fract(bq.x/15.)-.5)*15.+sin(q.y*.05+lh*20.)*2.2,(v-head)*vL); 
    if(lh>.55&&v>.18){ float R=2.6*max(uU,.7); float l=length(rd*vec2(1.,rd.y<0.?.62:1.)); float k=smoothstep(R+px*.6,R-px*.6,l); if(k>b.z){ b=vec4(rd/R,k,l/R);} 
      float tr=smoothstep(1.6,.4,abs(rd.x))*step(rd.y,0.)*smoothstep(-90.,0.,rd.y)*.5*vWet; base*=1.-tr*.22; }
    drop=b.z*smoothstep(2.5,1.3,px); }
  float k=dot(N,L); float dif=max((k+.28)/1.28,0.); float up=.5+.5*N.y;
  vec3 col=base*(AC*(.30+.34*up)+KC*dif*dif*.92);
  col*=1.-.30*tuck*(under?.6:1.); col*=1.-.42*seam; col+=base*stitch*.35; col*=1.-.16*hem; col+=base*hemS*.3;
  // the raised line of the rib
  float ridge=smoothstep(6.,1.5,ex)*(1.-seam); col+=base*ridge*max(dot(N,normalize(vec3(L.x,.35,L.z))),0.)*.35;
  col*=mix(.62,1.,smoothstep(0.,.11,v));
  if(under){ col=base*(vec3(.34)+KC*.26*max(-k*.4+.6,0.)); col*=1.-.45*seam; col*=mix(.55,1.,smoothstep(0.,.35,v)); col*=1.-.3*hem; }
  else {
    // wet film: the cloth mirrors a pale sky, brightest where it opens
    vec3 R=reflect(-V,N); float nv=max(dot(N,V),0.);
    float win=smoothstep(.62,.985,dot(R,normalize(vec3(-.52,.70,-.50)))); float cloud=.75+.5*vn(R.xz*3.+vSeed*3.+uT*.02);
    float F=.035+.42*pow(1.-nv,3.); vec3 S=mix(vec3(.45,.54,.62),vec3(.93,.97,1.),smoothstep(-.2,.9,R.y-.35*R.x));
    float wt=mix(.35,1.,vWet*uWet); 
    col=mix(col,S,F*cloud*wt*.62); col+=vec3(.90,.96,1.)*win*cloud*.17*wt;
    col+=vec3(1.)*pow(max(dot(N,normalize(L+V)),0.),90.)*.16*wt;
    if(drop>.01){ vec2 d=b.xy; float rr=min(b.w,1.); vec2 ld=vec2(-.62,-.78); 
      float a=vG*.7854-vYaw; vec2 dw=vec2(cos(a)*d.y-sin(a)*d.x,sin(a)*d.y+cos(a)*d.x);   // slope in canopy space
      float side=dot(dw,ld); vec3 dc=base*(.42+.62*smoothstep(.7,-1.,side))*(.9+.3*AC); dc+=base*smoothstep(-.35,-.95,side)*.55; dc*=mix(1.,.62,smoothstep(.72,1.,rr));
      float spec=smoothstep(.34,.12,length(dw-ld*.46)); dc+=vec3(.95,.99,1.)*spec*.95; col=mix(col,dc,drop*min(1.,vWet*1.3)); }
  }
  o=fin(col,1.);
}`;

// ferrule, cap, rib tips; and for display umbrellas the ribs, stretchers, runner and shaft
export const METAL_V = HEAD + RIB + INST + /* glsl */`
uniform vec2 uSunS; in vec3 position; in vec3 normal; in vec4 aP; // aP: part, rib, t, tube angle. part 0 turned, 1 tip, 2 rib, 3 stretcher, 4 runner (turned, slides), 5 shaft
out vec3 vN, vW; out vec2 vS; flat out float vPart, vPal, vWood; out float vAO;
void main(){
  vec2 k=ribAng(iB.y,iB.z); vec3 p=position, n=normal; vAO=1.;
  if(aP.x>.5&&aP.x<3.5){
    float th=(aP.y+.5)*GA; vec2 a,b; float rad; float t=aP.z;
    if(aP.x<1.5){ a=ribAt(.985,k); b=ribAt(1.045,k); rad=mix(.0105,.0085,t); }
    else if(aP.x<2.5){ float v0=mix(.02,1.,t); a=ribAt(max(v0-.01,0.),k); b=ribAt(v0+.01,k); rad=.0098; }
    else { vec2 j=ribAt(JV,k); float ry=runnerY(k); a=vec2(.045,ry+.006); b=j; rad=.0068; }
    vec2 c=aP.x>1.5&&aP.x<2.5?(a+b)*.5:mix(a,b,t); vec2 d=normalize(b-a); vec2 nn=vec2(-d.y,d.x);
    if(aP.x>1.5&&aP.x<2.5) c-=nn*(nn.y>0.?.0165:-.0165);                // the rib runs just under the cloth
    if(aP.x>2.5) c-=nn*.004;
    #ifdef SHADOW
    rad=max(rad,.0125);
    #endif
    float ca=cos(aP.w), sa=sin(aP.w); vec2 q=nn*ca; vec3 off=vec3(q.x,q.y,sa);
    vec3 nrm=off; if(aP.x>1.5&&aP.x<2.5){ vec2 up=nn*(nn.y>0.?1.:-1.); off=vec3(up*position.y*.92,position.x); nrm=vec3(up*normal.y,normal.x); vAO=1.-.62*aP.w; }
    float cs=cos(th), sn=sin(th); vec3 loc=vec3(c.x,c.y,0.)+off*rad*vec3(1.,1.,aP.x>2.5?1.25:1.); 
    p=vec3(loc.x*cs-loc.z*sn,loc.y,loc.x*sn+loc.z*cs); n=vec3(nrm.x*cs-nrm.z*sn,nrm.y,nrm.x*sn+nrm.z*cs);
  } else if(aP.x>3.5&&aP.x<4.5){ p.y+=runnerY(k); }
  #ifdef SHADOW
  if(aP.x<.5||aP.x>3.5) p+=normal*.009;
  #endif
  vec4 yq=vec4(0.,sin(iB.x*.5),0.,cos(iB.x*.5)); p=rot(iQ,rot(yq,p)); n=rot(iQ,rot(yq,n));
  vW=iA.xyz+p*iA.w; vN=n; vS=vec2(aP.z,aP.w); vPart=aP.x; vPal=iB.w; vWood=iC.w;
  #ifdef SHADOW
  vS.x=iC.y/8.; vW.xz+=uSunS*max(vW.y-iA.w*.3,0.); vW.y=0.;
  #endif
  gl_Position=uVP*vec4(vW,1.);
}`;
export const FRAME_SHADOW_F = HEAD + /* glsl */`in vec3 vN; in vec2 vS; out vec4 o; void main(){ float a=.50*smoothstep(.0,.8,abs(normalize(vN).y))*clamp(vS.x*1.4,0.,1.); o=vec4(0.,0.,0.,a); }`;
export const METAL_F = HEAD + LIGHT + /* glsl */`
in vec3 vN, vW; in vec2 vS; flat in float vPart, vPal, vWood; in float vAO; out vec4 o; uniform vec3 uPA[8]; uniform vec3 uWD[4], uWL[4];
void main(){ vec3 N=normalize(vN), V=normalize(uCam-vW); if(dot(N,V)<0.) N=-N; vec3 L=keyDir(); vec3 R=reflect(-V,N);
  float sk=smoothstep(-.3,1.,R.y*.7-R.x*.35-R.z*.35); float dif=max(dot(N,L)*.6+.4,0.); vec3 col;
  float part=floor(vPart+.5);
  if(part==1.||part==0.||part==4.||part==2.||part==3.){                       // steel; brass collar on turned parts
    vec3 m=part==0.||part==4.?mix(vec3(.30,.31,.33),vec3(.34,.27,.15),step(.5,vS.x)):vec3(.33,.35,.38); if(part==2.||part==3.) m=vec3(.44,.47,.51);
    col=m*(.16+dif*.34)+m*sk*1.15+vec3(1.)*pow(max(dot(N,normalize(L+V)),0.),60.)*.7; col*=mix(.5,1.,smoothstep(-.9,.4,N.y+.3))*vAO; 
    if(part==0.&&vS.x<-.5) col=uPA[int(vPal+.5)]*(.25+.6*dif);                // cloth rosette under the ferrule
  } else { int w=int(vWood+.5); vec2 cs=vec2(cos(vS.y),sin(vS.y)); float g=vn(cs*5.+vec2(vS.x*9.,vS.x*4.))*.55+vn(cs*17.+vS.x*vec2(26.,19.))*.30+vn(vec2(vS.x*60.,vS.y*2.))*.15; if(w==2){ float nd=fract(vS.x*13.+.1*sin(vS.y)); g=.75*g+.35-.7*smoothstep(.10,.0,abs(nd-.5)); } g=clamp(g*1.25-.12,0.,1.); vec3 wd=mix(uWD[w],uWL[w],g); col=wd*(.22+.78*dif)*(.78+.22*smoothstep(-.6,.5,N.y))+vec3(1.)*pow(max(dot(N,normalize(L+V)),0.),70.)*.34+sk*.05; }
  o=fin(col*keyCol(),1.); }`;

export const BODY_V = HEAD + /* glsl */`
in vec3 position, normal; in vec4 iM0, iM1, iM2, iCol; out vec3 vN, vW, vP; flat out vec4 vC;
void main(){ vec4 p=vec4(position,1.); vW=vec3(dot(iM0,p),dot(iM1,p),dot(iM2,p)); 
  vec3 c0=vec3(iM0.x,iM1.x,iM2.x), c1=vec3(iM0.y,iM1.y,iM2.y), c2=vec3(iM0.z,iM1.z,iM2.z);
  vN=c0*normal.x/dot(c0,c0)+c1*normal.y/dot(c1,c1)+c2*normal.z/dot(c2,c2); vP=position; vC=iCol; gl_Position=uVP*vec4(vW,1.); }`;
export const BODY_F = HEAD + LIGHT + /* glsl */`
in vec3 vN, vW, vP; flat in vec4 vC; out vec4 o;
// kinds: 0 wool, 1 shoe, 2 hair, 3 skin, 4 thinning hair, 5 felt, 6 rubber or metal, 7 child's face, 8 fur, 9 leather
void main(){ vec3 N=normalize(vN), V=normalize(uCam-vW), L=keyDir(); int k=int(floor(vC.a)); float shade=fract(vC.a)*1.02; vec3 b=vC.rgb; float sp=.05, sh=18.; vec3 p=vP;
  vec3 skin=vec3(.62,.40,.29);
  if(k==0){ vec2 q=vW.xz/uU; b*=.86+.24*vn(p.xy*38.+p.z*20.)+.08*(vn(q*.9)-.5); sp=.02; }
  if(k==1){ float t=p.z, s=abs(p.x); float welt=smoothstep(.10,.03,p.y); b=mix(b,b*1.7+.02,welt*.6); if(t>.02&&t<.24&&s<.13){ b*=mix(1.,.45,smoothstep(.35,.6,abs(fract(t*22.)-.5)*2.)*step(s,.10)); b*=1.-.4*smoothstep(.012,.0,abs(s-.115)); } float cap=smoothstep(.012,.0,abs(t-.30-p.x*p.x*-.6)); b*=1.-.5*cap; sp=.42; sh=34.; }
  if(k==2||k==4){ vec2 c=p.xz-vec2(.10,-.30); float a=atan(c.y,c.x), r=length(c); float st=vn(vec2(a*16.+r*5.,r*2.6))*.55+vn(vec2(a*44.+r*9.,r*5.))*.45; b*=.55+.9*st; b*=mix(.55,1.,smoothstep(0.,.16,r)); sp=.12*st; sh=26.;
    float face=smoothstep(.50,.60,p.z+.10*vn(p.xy*9.)-p.y*.32); float bald=k==4?smoothstep(.52,.36,length((p.xz-vec2(0.,-.22))*vec2(1.,.86))+.10*vn(p.xz*11.)):0.; 
    float m=max(face,bald); b=mix(b,skin*(1.+.25*bald),m); sp=mix(sp,.20,bald); }
  if(k==3){ b=skin*b; }
  if(k==5){ b*=.9+.2*vn(p.xz*30.); b*=1.-.55*smoothstep(.02,.0,abs(length(p.xz)-.56))*step(p.y,.3); }
  if(k==7){ // a face turned up to the sky
    b=vec3(.74,.50,.38); float hair=smoothstep(.40,.52,p.y+.06*sin(p.x*14.)+max(0.,-p.z)*1.2); vec2 f=p.xy; 
    float eye=smoothstep(.085,.065,length((vec2(abs(f.x)-.33,f.y-.06))*vec2(1.,.92))); float gl=smoothstep(.034,.02,length(vec2(abs(f.x)-.33+.02*sign(f.x),f.y-.09)));
    float brow=smoothstep(.028,.012,abs(f.y-.25+(abs(f.x)-.33)*(abs(f.x)-.33)*1.6))*step(abs(abs(f.x)-.33),.13); float my=f.y+.44-f.x*f.x*1.0; float mouth=smoothstep(.05,.03,abs(my))*smoothstep(.24,.2,abs(f.x)); 
    float ck=smoothstep(.26,.0,length(vec2(abs(f.x)-.52,f.y+.20))); b=mix(b,vec3(.80,.32,.26),ck*.55); float nose=smoothstep(.10,.03,length(vec2(f.x,f.y+.14)*vec2(1.2,1.))); b*=1.+nose*.22; b*=1.-.25*smoothstep(.05,.0,abs(f.y+.235))*smoothstep(.12,.05,abs(f.x));
    b=mix(b,vec3(.16,.09,.06),brow*.8); b=mix(b,vec3(.05,.035,.03),eye); b=mix(b,vec3(1.),gl); b=mix(b,vec3(.42,.12,.10),mouth); 
    b=mix(b,vC.rgb*(.7+.6*vn(vec2(atan(p.x,p.y+.2)*18.,p.z*4.))),hair); }
  if(k==6){ sp=.35; sh=40.; }
  if(k==8){ b*=.62+.75*vn(vec2(p.x*26.,p.z*9.+p.y*6.)); }
  if(k==9){ b*=.88+.2*vn(p.xz*24.); float s=smoothstep(.02,.0,abs(max(abs(p.x),abs(p.z))-.42)); b*=1.-.4*s; sp=.22; sh=30.; }
  float d=dot(N,L); float dif=max((d+.35)/1.35,0.); vec3 col=b*(ambCol()*(.26+.34*(.5+.5*N.y))+keyCol()*dif*.80);
  col+=vec3(.92,.97,1.)*pow(max(dot(N,normalize(L+V)),0.),sh)*sp*(.5+.5*uWet); col*=mix(1.,.50,shade);
  col*=mix(.55,1.,smoothstep(0.,60.*uU,vW.y)*.6+.4);
  o=fin(col,1.); }`;

export const SHADOW_V = HEAD + /* glsl */`
in vec3 position; in vec4 iS, iT; out vec2 vP; flat out vec4 vT; // iS: x,z,rx,rz | iT: yaw, softness, strength, kind(0 canopy,1 blob)
void main(){ vP=position.xy*1.6; vT=iT; float c=cos(iT.x), s=sin(iT.x); vec2 q=position.xy*1.6*iS.zw; if(iT.w>.5) q=vec2(q.x*c+q.y*s,-q.x*s+q.y*c); gl_Position=uVP*vec4(iS.x+q.x,0.,iS.y+q.y,1.); }`;
export const SHADOW_F = HEAD + /* glsl */`
in vec2 vP; flat in vec4 vT; out vec4 o;
void main(){ float r=length(vP), e=1.; if(vT.w<.5){ float a=atan(vP.y,vP.x)+vT.x; float g=.7853982; float u=(fract(a/g+.5)-.5)*2.; e=cos(g*.5)/cos(u*g*.5)*(1.-.078*(1.-u*u)); }
  float a=1.-smoothstep(e-vT.y,e+vT.y*1.15,r); a*=a*.35+.65; o=vec4(vec3(.018,.030,.050)*a*vT.z,a*vT.z); }`;

// drops fall away from the camera and are stopped by whatever cloth is in the way
const DROP = /* glsl */`
uniform vec4 uCan[48]; uniform int uNCan; uniform vec4 uView; uniform vec4 uDryR; uniform vec2 uWind; uniform float uTop;
vec3 rh(float n,float c){ vec3 q=fract(vec3(n*.1031,c*.1130+n*.017,n*.0973+c*.071)); q+=dot(q,q.yzx+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
// landing point (xz), height it stops at, and which canopy
void land(float id,float cyc,out vec3 p,out float hit){
  vec3 h=rh(id,cyc); p.x=uView.x+h.x*uView.z; float z=h.y*uView.w-uView.y; p.z=uView.y+mod(z,uView.w); p.y=0.; hit=-1.;
  if(p.z>uDryR.x&&p.z<uDryR.y) hit=-2.;
  for(int i=0;i<uNCan;i++){ vec4 c=uCan[i]; vec2 at=p.xz-uWind*(c.y/uTop); vec2 d=at-c.xz; float r=dot(d,d)/(c.w*c.w); if(r<.93&&c.y>p.y){ p=vec3(at.x,c.y-r*c.w*.52+2.,at.y); hit=float(i); } } }
`;
export const RAIN_V = HEAD + DROP + /* glsl */`
in vec3 position; in vec2 aS; out float vA; out float vX;
void main(){ float life=.62+aS.y*.12; float ph=uT/life+aS.x*13.7; float cyc=floor(ph), f=fract(ph); vec3 e; float hit; land(aS.x*997.,cyc,e,hit);
  float y=uTop*(1.-f*1.12); vec3 vel=vec3(uWind.x,-uTop,uWind.y); vec3 gnd=vec3(e.x,0.,e.z); if(hit>=0.) gnd=e+vec3(uWind.x,0.,uWind.y)*(e.y/uTop)*vec3(1,0,1)-vec3(0,e.y,0);
  vec3 head=gnd+vec3(-uWind.x,0.,-uWind.y)*(y/uTop)+vec3(0.,y,0.); vec3 ax=normalize(vel); float len=uTop*.052*(.7+.6*aS.y);
  vec3 cr=cross(ax,uCam-head); vec3 sd=length(cr)>1e-3?normalize(cr):vec3(1,0,0); float near_=(uCam.y-y)/uCam.y;
  vec3 p=head-ax*len*position.y+sd*position.x*(1.-.75*position.y)*(1.25+.5*aS.y)*max(uU,.75);
  vA=(1.-position.y)*smoothstep(uTop,uTop*.75,y)*step(e.y,y)*step(aS.x,uRain)*(hit<-1.5?0.:1.)*(.42+.3*aS.y); vX=position.x; 
  if(vA<=0.&&position.y<.5){ p=vec3(0,-9e5,0); }
  gl_Position=uVP*vec4(p,1.); }`;
export const RAIN_F = HEAD + /* glsl */`in float vA, vX; out vec4 o; void main(){ float a=vA*(1.-abs(vX)*.9); o=vec4(vec3(.90,.945,.975)*a,a); }`;
export const SPLASH_V = HEAD + DROP + /* glsl */`
in vec3 position; in vec2 aS; out vec2 vP; out float vF; flat out float vH, vR, vQ;
void main(){ vQ=aS.y; float life=.62+aS.y*.12; float ph=uT/life+aS.x*13.7-.9; float cyc=floor(ph), f=fract(ph); vec3 e; float hit; land(aS.x*997.,cyc,e,hit);
  vP=position.xy; vF=f; vH=hit; vR=aS.x; float r=(hit>=0.?mix(5.,17.,sqrt(f)):mix(1.5,5.+16.*pow(aS.y,4.),sqrt(f)))*max(uU,.7);
  vec3 p=e+vec3(position.x*r,hit>=0.?3.+16.*f*(1.-f)*uU:0.,position.y*r); if(hit<-1.5||aS.x>uRain) p=vec3(0,-9e5,0); gl_Position=uVP*vec4(p,1.); }`;
export const SPLASH_F = HEAD + /* glsl */`in vec2 vP; in float vF; flat in float vH, vR, vQ; out vec4 o;
void main(){ float r=length(vP); float a; float k=1.-vF; if(vH>=0.){ float an=atan(vP.y,vP.x)+vR*40.; float n=5.; float s=abs(fract(an/6.2832*n)-.5)*2.; a=smoothstep(.42,.08,length(vec2(s*r*2.,(r-.8)*3.2)))*k*.95; }
  else { float w=.10+.10*vF; k=max(0.,1.-vF*1.8); a=smoothstep(w,.0,abs(r-.86))*k*k*(.06+.42*pow(vQ,5.))+smoothstep(.30,.0,r)*smoothstep(.22,.0,vF)*(.2+.6*vQ*vQ); } if(r>1.) a=0.; o=vec4(vec3(.93,.965,.985)*a,a); }`;
// water thrown from a spun canopy, and the rings it makes
export const FLING_V = HEAD + /* glsl */`in vec3 position; in vec4 iP, iV; out vec2 vP; out float vA; // iP: xyz, size | iV: vel, alpha
void main(){ vec3 v=iV.xyz; float sp=length(v); vec3 ax=sp>1.?v/sp:vec3(0,1,0); vec3 to=normalize(uCam-iP.xyz); vec3 sd=normalize(cross(ax,to)+vec3(1e-4)); vec3 fw=normalize(cross(to,sd)); float st=iP.w+min(sp*.012,iP.w*4.);
  vP=position.xy; vA=iV.w; vec3 p=iP.xyz+sd*position.x*iP.w+fw*position.y*st; gl_Position=uVP*vec4(p,1.); }`;
export const FLING_F = HEAD + /* glsl */`in vec2 vP; in float vA; out vec4 o; void main(){ float r=length(vP); float a=smoothstep(1.,.55,r)*vA; float s=smoothstep(.45,.1,length(vP-vec2(-.25,.3))); vec3 c=mix(vec3(.62,.70,.77),vec3(1.),s); o=vec4(c*a,a); }`;
export const RING_V = HEAD + /* glsl */`in vec3 position; in vec4 iP; out vec2 vP; out float vF; // x,z,size,age
void main(){ vP=position.xy; vF=iP.w; float r=iP.z*mix(.25,1.,sqrt(iP.w)); gl_Position=uVP*vec4(iP.x+position.x*r,0.,iP.y+position.y*r,1.); }`;
export const RING_F = HEAD + /* glsl */`in vec2 vP; in float vF; out vec4 o; void main(){ float r=length(vP); float k=1.-vF; float a=(smoothstep(.16,.0,abs(r-.82))*.75+smoothstep(.10,.0,abs(r-.5))*.3)*k*k+smoothstep(.34,.0,r)*smoothstep(.3,.0,vF)*.9; if(r>1.) a=0.; o=vec4(vec3(.95,.975,.99)*a,a); }`;
