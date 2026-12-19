// The desktop as a corridor. Window frames recede towards the cursor.
window.afterimage.retro = `
  vec3 gridFloor(vec2 p) {
    float a = max(abs(p.y), .003);
    vec2 tile = vec2(p.x / a, 1.0 / a);
    tile.x *= 1.7;
    tile.y += t * .78 + travel * 7. + pressure * 4.;
    float checker = mod(floor(tile.x)+floor(tile.y),2.);
    vec2 edge = abs(fract(tile) - .5);
    float rail = step(.47,max(edge.x,edge.y));
    vec3 rgb = mix(vec3(.02,.004,.17),vec3(.56,.06,.83),checker*.73);
    rgb = mix(rgb,vec3(.32,.84,1.),rail);
    return mix(vec3(.98,.02,.7),rgb,smoothstep(.028,.2,a));
  }
  vec3 win(vec2 p, float n, vec3 bg) {
    if(max(abs(p.x),abs(p.y))>1.07) return bg;
    if(max(abs(p.x),abs(p.y))>1.) return vec3(.022,.0,.08);
    vec3 lavender=vec3(.79,.76,1.);
    if(max(abs(p.x),abs(p.y))>.946) return min(p.x,p.y)<-.94 ? vec3(1.) : vec3(.25,.09,.53);
    if(p.y<-.68) {
      if(p.x>.66 && min(.92-p.x,.117-abs(p.y+.815))>0.) {
        if(abs(abs(p.y+.815)-abs(p.x-.79))<.021) return vec3(.03,.01,.12);
        return lavender;
      }
      return mix(vec3(.11,.04,.79),vec3(.98,.11,.77),p.x*.5+.5)+
        vec3(typeAt(6,vec2((p.x+.91)*.69,(p.y+.876)*8.)));
    }
    if(max(abs(p.x),abs(p.y))>.89 || p.y<-.61) return lavender;
    vec2 st = vec2(p.x*.285+.683,p.y*.538+.385);
    st.y += .035*sin(t*1.5+n);
    st.x += .032*cos(n+1.3*t);
    return texture(photo,st).rgb;
  }
  float cursor(vec2 p) {
    p=floor(p*18.);
    if(p.x<0.||p.y<0.) return 0.;
    if(p.x<10.&&p.x<=p.y&&p.y<=10.) return 1.;
    if(p.x<=14.-p.y&&p.x<=4.) return 1.;
    return step(9.,p.y)*step(p.y,15.)*step(abs(p.x-.5*p.y+.3),1.6);
  }
  vec3 scene(vec2 uv) {
    vec2 res=vec2(aspect,1.)*max(400.,min(720.,440./aspect));
    vec2 px=floor(uv*res)/res;
    vec2 scale=vec2(aspect,1.);
    vec2 m=(mouse-.5)*scale;
    vec2 p=(px-.5)*scale;
    vec2 aim=m*energy;
    float lens=exp(-dot(p-m,p-m)*13.);
    p-=.33*(m-p)*energy*lens;
    p=rot(.08*sin(t*.55)+travel*.31+pressure*1.9)*p;
    vec2 q=p-aim*.18-vec2(0.,.055*sin(t*.7));
    float fog=length(q);
    vec3 c=texture(photo,fract(vec2(.09,.32)+q*vec2(.37,.76))).rgb*.56;
    vec2 stars=floor(q*125.+.55);
    float star=hash(stars);
    if(star>.989) c+=.5+.5*sin(t*2.3+star*3692.);
    float horizon=abs(q.y)-.23+.075*cos(3.*q.x);
    if(horizon>-.08) c=mix(c,gridFloor(vec2(q.x,q.y-sign(q.y)*.104)),smoothstep(-.08,.055,horizon));
    // A train of file windows, receding on two sides of a corkscrew.
    float clock=fract(.14*t+.28*travel);
    for(int i=9;i>=0;i--) {
      float j=float(i);
      float z=(j-clock)*.5;
      float s=.327*exp2(-z*.94);
      float a=z*.87-.5+.26*cos(t*.56)+pressure*z;
      vec2 k=rot(a)*q/s;
      k.x=abs(k.x);
      k.x-=mix(.96,1.63,smoothstep(.6,1.6,aspect));
      k.y*=1.29;
      c=win(k,j,c);
    }
    // Two lines of rippling pixel type extrude through the window system.
    vec2 v=(p+.07*aim)/vec2(min(aspect,1.85),1.);
    v.y+=.115*v.x+.042*sin(7.*v.x+t*1.27)+.026*sin(t*.6+v.x*17.);
    v.x+=.16*v.y+.052*cos(9.*v.y+t);
    v.y/=mix(.85,1.,smoothstep(.65,1.3,aspect));
    v.y-=.05;
    for(int i=8;i>=0;i--){
      float j=float(i);
      vec2 u=v+vec2(.0035*(j-4.),-.013*j);
      u.x+=u.y>0.?-.036:.036;
      u.x*=1.13+.38*u.y;
      int line=u.y>0.?1:0;
      u.y*=4.55;
      u.y+=line==0?1.035:-.035;
      u.x+=.5;
      float glyph=typeAt(line,u);
      vec3 ink=.53+.47*cos(j*.58+vec3(0.,2.,4.)+.8*t);
      if(i==0) ink=mix(vec3(1.),vec3(.31,1.,.97),smoothstep(.42,.58,u.y));
      if(i==8||i==1) ink=vec3(.05,.0,.27);
      c=mix(c,ink,glyph);
    }
    // The cursor itself replicates on a circular orbit.
    float a=atan(q.y,q.x);
    float sector=TAU/13.;
    float theta=mod(a-t*.16,sector)-sector*.5;
    vec2 ar=vec2(cos(theta),sin(theta))*length(q);
    ar.x-=.365+.037*cos(a*4.+t)+.05*pressure;
    ar=rot(-.86)*ar/.105;
    float border=cursor(ar+.059)+cursor(ar-.059)+cursor(ar+vec2(.059,-.059))+cursor(ar-vec2(.059,-.059));
    if(border>0.) c=vec3(.05,.0,.16);
    if(cursor(ar)>.5) c=vec3(1.,.96,.99);
    return c*(.9+.1*mod(floor(px.y*res.y),2.));
  }
`;

// A bilateral chrome crest, sampled as a reflection rather than a flat backdrop.
window.afterimage.y2k = `
  vec3 alloy(float x) {
    float v=.5+.5*sin(3.14159*x);
    vec3 color=mix(vec3(.01,.016,.067),vec3(.19,.31,.65),smoothstep(.0,.5,v));
    color=mix(color,vec3(.99,1.,1.),smoothstep(.43,.95,v));
    return color+vec3(.6)*pow(max(0.,1.-abs(v-.49)*12.),3.);
  }
  vec3 scene(vec2 uv) {
    vec2 p=(uv-.5)*vec2(aspect,1.);
    vec2 m=(mouse-.5)*vec2(aspect,1.);
    p-=m*.076*energy;
    vec2 d=p-m;
    p+=d*(.5*energy+pressure)*exp(-9.*dot(d,d));
    p=rot(.036*sin(.7*t)+pressure*1.64+travel*1.08)*p;
    vec2 v=p/vec2(min(1.74,aspect),1.);
    float radius=length(p);
    float angle=atan(p.y,p.x);
    float gear=angle+.06*sin(t*.58)+.3*pressure;
    // Lobes fold around the vertical vanishing axis like polished steel blades.
    vec2 q=vec2(abs(p.x),p.y);
    float theta=atan(q.y,q.x);
    vec2 st=vec2(.35+q.x*.78,.77+q.y*.88-.33*q.x);
    st+=vec2(.18,.12)*sin(theta*3.+t*.35+radius*3.3);
    vec3 chrome=texture(photo,fract(st)).rgb;
    float ridge=cos(theta*12.+radius*8.+.55*sin(.6*t));
    float spikes=pow(.5+.5*ridge,3.);
    float mask=.155+.46*spikes+.061*cos(5.*theta+t*.4)-radius*(.78+q.y*.27);
    vec3 cobalt=vec3(.035,.065,.91);
    vec3 c=mix(vec3(.86,.93,1.),vec3(.99),uv.y);
    float sun=cos(gear*44.+.4*sin(gear*37.));
    c-=vec3(.3,.19,.01)*step(.96,sun);
    c=mix(c,chrome,.38*(1.-smoothstep(.05,.9,radius)));
    float blades=sin(theta*9.+radius*9.)*.25+.43-chrome.b*.36;
    if (mask>-.01 || blades>radius*.79) {
      c=chrome*(.85+.26*ridge)+alloy(33.*mask+4.*radius)*.14;
      if(mask<.018) c=alloy(25.*mask+ridge+t*.7);
      if(q.y>.13 && blades>.12) c=c.bgr*vec3(.65,.85,1.2);
    }
    // Concentric navigation dials with teeth, speed warnings, and a pulsing central iris.
    float dial=length(v*vec2(.98,1.09));
    float ticks=step(.69,cos((angle+.089*t)*120.));
    float track=step(abs(dial-.453),.0016)+step(abs(dial-.439),.007)*ticks;
    c=mix(c,cobalt,clamp(track,0.,1.));
    float txt=typeAt(7,vec2(fract((angle/TAU+.023*t)*3.),(dial-.393)*38.));
    c=mix(c,vec3(.01,.02,.17),txt);
    vec2 ring=rot(-.29-.15*sin(.63*t))*p;
    float orbit=length(ring*vec2(.82,3.6));
    if(abs(orbit-.428)<.012) c=alloy(67.*orbit+gear);
    if(radius<.18) {
      c=alloy(radius*35.+.6*cos(17.*angle)+.7*t);
      if(radius<.15) c=vec3(.01,.08,.32)+cobalt*(.4+.5*sin(angle*19.+radius*18.-t*.9));
    }
    // Two giant swept-back sheets of type, distorted like an anamorphic racing decal.
    vec2 u=v;
    u.y+=.235*u.x+.031*sin(8.*u.x+.5*t);
    u.x+=.48*u.y;
    u.x+=.06*sin(u.y*13.+t*.6);
    u.y*=1.-.55*abs(u.x);
    float shift=.025*cos(.8*t)+.084;
    u.x+=u.y<0.?shift:-shift;
    int row=u.y<0.?0:1;
    u.y*=mix(3.55,4.7,smoothstep(.48,1.8,aspect));
    u.y+=row==0?1.005:-.005;
    u.x=u.x*1.13+.50;
    float f=typeAt(row,u);
    float extr=typeAt(row,u-vec2(.007,.061));
    float rim=typeAt(row,u+vec2(.002,.02));
    c=mix(c,vec3(.02,.05,.24),max(extr,rim));
    float shade=u.y+.103*sin(4.8*u.x+1.2*t)+.09*energy*m.y;
    vec3 foil=alloy(shade*1.72+.14);
    foil=mix(foil,cobalt,.42*smoothstep(.5,.55,shade));
    foil+=.53*pow(max(0.,cos(15.*u.x-1.5*t+shade)),26.);
    c=mix(c,foil,f);
    // Pinpoint flares and flying radial streaks.
    float lane=hash(vec2(floor(angle*135.),1.));
    float rush=fract(3.*log(radius+.01)-(1.+2.*pressure)*t+lane*5.);
    c+=.36*step(lane,.27)*smoothstep(.6,1.,rush)*smoothstep(.2,.47,radius);
    vec2 star=vec2(abs(v.x)-.29,v.y-.24*sin(.83*t));
    c+=.95*exp(-1300.*abs(star.x*star.y)-12.*length(star));
    return c;
  }
`;
