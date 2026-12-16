// Shared by the free-surface mesh and the VOF ray marcher.
// Flow, depth and horizontal positions are all in metres and seconds.
uniform float u_phase;
uniform float u_wave;
uniform float u_foam;
uniform float u_opacity;
uniform float u_mud;
uniform float u_dx;
uniform float u_inlet;
uniform float u_radius;
uniform float u_width;

vec3 localSun(){
  return normalize(transpose(mat3(czm_model))*czm_sunDirectionWC);
}

float hash21(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}

// Smooth noise and its spatial derivatives for the small wave normals.
vec3 ripple(vec2 p){
  vec2 i=floor(p), f=fract(p);
  vec2 d=6.*f*(1.-f);
  f=f*f*(3.-2.*f);
  float a=hash21(i), b=hash21(i+vec2(1,0));
  float c=hash21(i+vec2(0,1)), e=hash21(i+1.);
  return vec3(mix(mix(a,b,f.x),mix(c,e,f.x),f.y),
              d*vec2(mix(b-a,e-c,f.y),mix(c-a,e-b,f.x)));
}

vec4 shadeWater(vec2 xy,vec3 view,vec3 surface,vec3 velocity,float depth,float path,float footprint,float carried){
  float speed=length(velocity);
  float fr=speed/sqrt(9.81*max(.025,depth));
  float rapid=smoothstep(.35,1.45,fr)*smoothstep(.25,1.6,speed);
  vec2 flow=velocity.xy;
  vec2 along=flow/max(.15,length(flow));
  float dist=length(xy);
  float source=u_inlet*(1.-smoothstep(.22,1.35,dist/u_radius));
  // Short overlapping advection cycles limit stretching at velocity jumps.
  vec2 slopes=vec2(0.);
  float streak=0., flecks=0.;
  // A spatially varying UV scale would stretch the pattern proportionally
  // to distance from the origin. Only advect within each short cycle.
  float scale=1.65;
  float fine=1.-smoothstep(.025,.17,footprint/scale);
  float medium=1.-smoothstep(.12,.6,footprint/scale);
  for(int k=0;k<2;k++){
    float t=fract(.85*u_phase+.5*float(k));
    float blend=1.-abs(2.*t-1.);
    vec2 p=(xy-(t-.5)*flow/.85)/scale;
    vec3 a=ripple(p+vec2(.04,-.03)*u_phase);
    vec3 b=ripple(mat2(2.4,1.8,-1.8,2.4)*p+vec2(.18,.27)*u_phase);
    vec3 c=ripple(8.3*p+.45*a.yz+vec2(-.33,.16)*u_phase);
    slopes+=blend*(a.yz+.62*medium*mat2(.8,-.6,.6,.8)*b.yz+.38*fine*c.yz);
    vec2 q=p*2.5+.2*a.yz;
    vec2 s=along*(.22+.34*rapid);
    float trace=.4*ripple(q).x+.24*(ripple(q-s).x+ripple(q+s).x)
                +.06*(ripple(q-2.*s).x+ripple(q+2.*s).x);
    streak+=blend*trace;
    flecks+=blend*mix(b.x,c.x,.72*fine);
  }
  float impact=clamp(.74*source+.29*abs(velocity.z)+rapid*smoothstep(.018,.28,1.-surface.z),0.,1.);
  vec3 n=normalize(surface+vec3(slopes,0.)*u_wave*(.045+.065*rapid+.08*impact));
  vec3 reflected=reflect(-view,n);
  float facing=clamp(abs(dot(n,view)),0.,1.);
  float fresnel=.072+.82*pow(1.-facing,3.5);
  vec3 sky=mix(vec3(.72,.84,.89),vec3(.18,.43,.66),smoothstep(.0,.90,reflected.z));
  vec3 sun=localSun();
  float daylight=smoothstep(-.15,.36,sun.z);
  sky*=mix(vec3(.56,.62,.71),vec3(1.),daylight);
  float glint=pow(max(0.,dot(reflected,sun)),mix(115.,42.,rapid))*daylight;
  // Stronger attenuation with optical path, including grazing views.
  float absorption=1.-exp(-max(path,depth)*(.94+1.5*u_mud));
  vec3 shallow=mix(vec3(.15,.53,.55),vec3(.60,.47,.30),u_mud);
  vec3 deep=mix(vec3(.012,.145,.215),vec3(.29,.195,.10),u_mud);
  vec3 body=mix(shallow,deep,absorption)*(.59+.12*daylight+.35*max(0.,dot(n,sun)));
  vec3 color=mix(body,sky,fresnel)+vec3(.86,.79,.65)*glint*.68;
  color+=vec3(.16,.21,.24)*clamp(dot(n.xy,vec2(.66,-.45)),-.35,.35);
  float filaments=smoothstep(.52,.83,.7*streak+.3*flecks);
  float foam=filaments*(.28*rapid+.65*impact+.96*carried)
             +(.58*impact+.3*carried)*smoothstep(.5,.85,flecks);
  float bubbles=clamp(u_foam*foam,0.,.92);
  color=mix(color,vec3(.86,.95,.96),bubbles);
  float alpha=mix(.34,.99,max(absorption,fresnel));
  alpha=mix(alpha,1.,max(bubbles,glint));
  // The computational outlet is not a physical vertical cut in the water.
  float edge=.5*u_width-max(abs(xy.x),abs(xy.y));
  float shore=ripple(xy/scale+.14*u_phase).x;
  float taper=smoothstep(.5,2.8,edge/u_dx+.48*(shore-.5));
  float bank=smoothstep(.005,.085,depth*(.68+.64*shore));
  return vec4(color,u_opacity*alpha*bank*taper);
}
