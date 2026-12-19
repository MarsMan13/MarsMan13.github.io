window.afterimage ||= {};

// Frutiger Aero — a droplet contains a second, optically incompatible horizon.
window.afterimage.aero = `
vec3 prism(float x) {
  return .56+.44*cos(x+vec3(.2,2.3,4.35));
}
vec2 mirrorUV(vec2 p) { return 1.-abs(mod(p,2.)-1.); }
vec3 sky(vec2 p) { return texture(photo,mirrorUV(p)).rgb; }
vec3 bubble(vec3 under,vec2 p,int kind,float clock) {
  float rr=dot(p,p);
  if(rr>1.02) return under;
  float r=sqrt(rr), z=sqrt(max(0.,1.-rr)), rim=1.-z;
  float a=atan(p.y,p.x+.0001);
  vec2 v=rot(.18*sin(clock+float(kind)))*p;
  vec2 q=v/(.52+z);
  vec3 col;
  if(kind==0){
    vec2 st=vec2(.739,.39)+vec2(.247,.439)*q*(1.-.48*pressure);
    st.x+=.052*sin(clock*.68)+.018*sin(6.*v.y-2.*clock)*v.x;
    col=sky(st);
    col.r=sky(st+.009*rim*v).r;
    col.b=sky(st-.014*rim*v).b;
    col*=1.12;
  } else if(kind==1) {
    // Convex, gel-filled letters with a second displaced image beneath the surface.
    vec2 st=vec2(.26,.65)+vec2(.35,.623)*q;
    vec2 s=v/(.72+.46*z);
    s.y+=.041*cos(s.x*5.+clock*1.7);
    int row=s.y<0. ? 0 : 1;
    vec2 coord=vec2(.5+s.x*.635,.5+(s.y+(row==0 ? .31 : -.31))*1.68);
    float m=typeAt(row,coord);
    float bright=m-typeAt(row,coord-vec2(.005,.021));
    float edge=typeAt(row,coord+vec2(.007,.026));
    float shadow=typeAt(row,coord-vec2(.013,.058));
    col=mix(vec3(.002,.052,.39),vec3(.005,.64,.96),.54+.44*s.y);
    col+=sky(st)*vec3(.13,.31,.37);
    col=mix(col,vec3(.009,.035,.28),shadow*.91);
    col=mix(col,vec3(.58,1.,.025),edge*.97);
    vec3 gel=mix(vec3(.25,.89,1.),vec3(.99,1.,.94),smoothstep(.0,.47,abs(coord.y-.69)*1.86));
    gel+=vec3(.53,.2,.12)*exp(-abs(coord.y-.33)*55.);
    gel=mix(gel,sky(vec2(.735,.4)+q*vec2(.24,.43)),.15+.67*pressure);
    col=mix(col,gel,m);
    col+=max(0.,bright)*vec3(.9,1.,.85);
    float arc=fract(.5-a/TAU+.036*clock);
    float writing=typeAt(3,vec2(fract(arc*3.)*1.07-.035,(r-.857)*19.));
    col=mix(col,vec3(1.),writing*.97);
  } else {
    col=mix(under,sky(vec2(.64,.42)-vec2(.28,.50)*q),.63);
  }
  vec3 n=vec3(p,z);
  vec3 light=normalize(vec3(-.52,-.78,.54));
  float h=max(dot(n,light),.0);
  float flare=max(dot(n,normalize(vec3(.4,.74,.33))),0.);
  float windowLight=exp(-abs(z-.49)*49.)*smoothstep(.2,.94,h);
  vec3 thin=prism(13.*z+2.8*sin(a*3.+clock)+clock);
  col=mix(col,sky(vec2(.44,.61)-p*z*vec2(.64,1.13)),.52*rim);
  col+=pow(h,84.)*1.85+pow(h,15.)*.33+windowLight*1.2;
  col+=pow(flare,64.)*vec3(.8,.94,1.)+thin*rim*rim*1.1;
  col+=vec3(.67,.98,1.)*(smoothstep(.978,.992,r)+.62*exp(-abs(z-.23)*48.));
  return mix(under,col,1.-smoothstep(.996,1.002,r));
}
vec3 scene(vec2 uv) {
  float clock=t*.7+travel*3.;
  float phone=1.-smoothstep(.61,1.32,aspect);
  vec2 scale=vec2(aspect,1.);
  vec2 d=(uv-mouse)*scale;
  vec2 drift=(mouse-.5)*vec2(.18,.105)*energy;
  vec2 p=(uv-.5)*scale;
  p+=d*(.64*energy+.35*pressure)*exp(-dot(d,d)*12.);
  p=rot(pressure*2.9+travel*.69+.038*sin(clock))*p/(1.+.55*pressure);
  float r=length(p), a=atan(p.y,p.x+.0001);
  vec2 globe=rot(.37*sin(clock*.48))*p/(.11+r*r);
  vec3 col=sky(vec2(.25,.45)+globe*vec2(.41,.76));
  float rays=.5+.5*sin(33.*a+4.*r-clock);
  col=col*vec3(.54,.84,1.05)+vec3(.0,.085,.16)*rays;
  float size=min(aspect,1.);
  vec2 first=(p+vec2((.205-.191*phone)*aspect,.154*phone)+drift+.039*vec2(sin(clock),cos(clock*.91)))/(.507*size+.008*phone);
  vec2 fish=(p-vec2((.296-.155*phone)*aspect,.24*phone)+.023*vec2(sin(clock),cos(clock*1.18))-drift)/(.418*size+.041*phone);
  col=bubble(col,fish,0,clock);
  col=bubble(col,first,1,clock);
  col=bubble(col,(p-vec2((.083+.285*phone)*aspect,-.432)+.05*vec2(cos(clock),sin(clock)))/(.22*size),0,clock+2.);
  col=bubble(col,(p-vec2(-.451*aspect,.4)+.04*vec2(sin(clock),cos(clock)))/(.18*size),2,clock);
  col=bubble(col,(p-vec2(.446*aspect,.36)-.035*vec2(sin(clock),cos(clock)))/(.226*size),0,-clock);
  vec2 cell=p*3.6+vec2(.1*sin(clock),clock*.21);
  float seed=hash(floor(cell));
  vec2 orb=(fract(cell)-.5+vec2(.25*sin(seed*38.),.3*cos(seed*92.)))/(.015+.164*seed*seed);
  col=bubble(col,orb,2,clock);
  return col;
}`;

// Holographic diffraction — interleaved sheets behind and in front of the bust.
window.afterimage.holo = `
vec3 foil(float f) {
  return .54+.46*cos(f+vec3(.1,2.16,4.4));
}
vec3 spectre(vec2 p,float k) {
  vec2 st=p*vec2(.562,.999)+.5;
  if(abs(st.y-.5)>.5 || abs(st.x-.5)>.44) return vec3(0.);
  float j=.003+.005*k+.018*pressure;
  vec3 ghost=texture(photo,st).rgb;
  ghost.r=texture(photo,st+vec2(j,0.)).r;
  ghost.b=texture(photo,st-vec2(j,.003)).b;
  return ghost*(1.-smoothstep(.40,.5,abs(st.y-.5)));
}
vec3 veil(vec2 p, float phase,float bend) {
  float d=p.y+.25*sin(3.7*p.x+phase)+bend*p.x;
  float spread=.027+.24*(.5+.48*cos(4.5*p.x-phase));
  float u=d/spread;
  if(abs(u)>1.12) return vec3(0.);
  float f=(u+.045*sin(u*6.+phase))*60.;
  float thread=pow(.5+.5*cos(f),10.);
  float sheen=pow(1.-abs(sin(4.*p.x+u*.53+phase)),3.);
  return foil(phase+u*2.+p.x*6.)*(.06+.3*thread+sheen*(.31+thread))*(1.-smoothstep(.79,1.09,abs(u)));
}
vec3 ribbon(vec3 bg,vec2 p,float phase,float back) {
  float u=p.x;
  float w=3.52*u+phase;
  float height=.165+.20*(.5+.5*cos(w+.84));
  float mid=.21*sin(w)+.036*sin(w*2.);
  float v=(p.y-mid)/height;
  if(abs(v)>.64) return bg;
  float x=u*.63 + .075*sin(w)+.048*v*cos(w)+phase*.13+.46;
  vec2 st=vec2(fract(x)*1.055-.0275,.5+v);
  float m=typeAt(2,st);
  float right=typeAt(2,st+vec2(.004,.012));
  float left=typeAt(2,st-vec2(.004,.009));
  float luxe=3.3*sin(2.*w+v*2.1)+v*2.+phase;
  vec3 tint=foil(luxe);
  float shine=pow(.5+.5*sin(luxe*1.68),5.);
  vec3 bevel=vec3(.43,.38,.59)+tint*.77+shine*.43;
  float stripe=smoothstep(.0,.2,.61-abs(v));
  vec3 col=bg*(1.-stripe*.63);
  col+=stripe*tint*(.11+.06*sin(244.*v)+shine*.32);
  col+=tint*exp(-abs(abs(v)-.538)*346.)*.96;
  col+=vec3(.87,.19,.46)*right+vec3(.18,.88,1.)*left;
  col=mix(col,bevel,m);
  col+=typeAt(7,vec2(fract(x*2.),(v-.542)*18.))*vec3(.84,.9,1.);
  return mix(col,bg,back*.22);
}
vec3 scene(vec2 uv) {
  vec2 sc=vec2(aspect,1.);
  vec2 p=(uv-.5)*sc;
  float phase=.54*t+travel*3.4;
  vec2 d=(uv-mouse)*sc;
  p=rot(pressure*1.43+travel*.46)*p;
  p+=d*exp(-dot(d,d)*11.)*energy*.6;
  vec2 drift=(mouse-.5)*energy;
  float phone=1.-smoothstep(.56,1.42,aspect);
  p/=mix(1.,.75,phone);
  vec2 head=p+drift*vec2(.3,.15)+.05*vec2(sin(phase),cos(phase*.7))-vec2(.28*phone,.045);
  head.x+=.02*sin(13.*p.y+phase*1.5)+(.034+.11*pressure)*sin(33.*p.y+phase)*smoothstep(.08,.42,abs(p.y));
  vec3 col=vec3(.012,.002,.06);
  for(int i=1;i<=3;i++){
    float k=float(i);
    vec2 q=head;
    q.x=abs(q.x)-k*(.39+.07*cos(phase*.84)+pressure*.28);
    q.y+=.03*sin(k+phase)+k*.04;
    col+=spectre(q*(1.+.145*k),k)*foil(k*2.+phase)*(.59/k);
  }
  col+=veil(p,phase,.23)+veil(p,-phase+3.12,-.33);
  col=ribbon(col,rot(.51)*p*1.05,phase+.9,1.);
  vec3 mask=spectre(head*.85,0.);
  float level=max(max(mask.r,mask.g),mask.b);
  col*=1.-smoothstep(.1,.55,level)*.87;
  col+=mask*(.70+.46*foil(phase+head.y*11.));
  col+=veil(p+vec2(.0,.38),phase*1.3,-.17)*.86;
  col+=veil(p+vec2(.0,-.38),phase*1.45,.12)*.86;
  vec2 sheet=rot(-.065-.81*phone+.28*sin(.8*phase))*p;
  col=ribbon(col,sheet*vec2(1.+.46*phone,1.)-vec2(.0,.071),phase,0.);
  return col;
}`;
