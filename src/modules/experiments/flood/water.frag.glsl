in vec3 v_position;
in vec4 v_state;
in vec2 v_arrival;
in vec3 v_surface;
in float v_wall;
in float v_damp;
uniform float u_mode;
uniform float u_range;
uniform float u_threshold;
uniform float u_demo;
uniform float u_halfExtent;
uniform float u_centerBed;
uniform vec3 u_eye;

vec4 flowingWater(float footprint){
  vec3 view=normalize(u_eye-v_position);
  vec3 n=normalize(vec3(-v_surface.xy,1.));
  float h=v_state.x;
  float path=h/max(.27,abs(dot(view,n)));
  vec4 water=shadeWater(v_position.xy,view,n,vec3(v_state.yz,0.),h,path,footprint,v_state.w);
  water.a*=smoothstep(.025,.77,v_surface.z);
  return water;
}

void main(){
  float depth=u_mode==2.?v_state.w:v_state.x;
  bool wet=u_mode==3.?v_arrival.y>=.5:depth>=(u_mode==4.?.004:u_threshold);
  vec3 normal=normalize(cross(dFdx(v_position),dFdy(v_position)));
  float footprint=length(fwidth(v_position.xy));
  vec2 edge=abs(v_position.xy);
  float distanceToEdge=u_halfExtent-max(edge.x,edge.y);
  float pixel=max(.001,fwidth(distanceToEdge));
  if(u_mode!=4. && distanceToEdge<1.5*pixel && fract(min(edge.x,edge.y)*40./u_width)<.6){
    out_FragColor=vec4(.78,.91,1.,.74);
    return;
  }
  if(v_wall>.02 && !wet){
    out_FragColor=vec4(vec3(.53,.51,.47)*(.75+.25*abs(normal.z)),1.);
    return;
  }
  float damp=u_mode==4.?v_damp*(1.-smoothstep(.0,.07,depth)):0.;
  if(!wet && u_demo<.5 && damp<.01) discard;
  vec3 ground=vec3(0.);
  if(u_demo>.5){
    float z=(v_position.z-u_centerBed-depth)/u_dx;
    ground=mix(vec3(.21,.31,.21),vec3(.61,.52,.35),smoothstep(-.6,2.8,z));
    float shade=max(0.,dot(normal,localSun()));
    float detail=ripple(v_position.xy*.35).x+.46*ripple(v_position.xy*1.9).x;
    ground*=(.65+.22*detail)*(.52+.55*shade);
  }
  if(u_mode==4.){
    vec4 water=wet?flowingWater(footprint):vec4(0.);
    float stain=.43*damp*u_opacity*(1.-water.a);
    float alpha=water.a+stain;
    vec3 rgb=water.rgb*water.a+vec3(.055,.068,.06)*stain;
    out_FragColor=u_demo>.5?vec4(rgb+ground*(1.-alpha),1.):vec4(rgb/max(.0001,alpha),alpha);
    return;
  }
  if(!wet){
    out_FragColor=vec4(ground,1.);
    return;
  }
  float value=u_mode==3.?v_arrival.x/max(.001,v_arrival.y):(u_mode==1.?length(v_state.yz):depth);
  float ratio=clamp(value/u_range,0.,1.);
  vec3 color=mix(vec3(.25,.92,.91),vec3(.02,.20,.62),ratio);
  if(u_mode==1. || u_mode==3.){
    color=mix(vec3(1.,.34,.12),vec3(1.,.88,.32),min(1.,ratio*2.));
    color=mix(color,vec3(.10,.43,.98),max(0.,ratio*2.-1.));
  }
  float coverage=u_mode==3.?v_arrival.y:smoothstep(.65,2.,depth/u_threshold);
  out_FragColor=vec4(color,u_opacity*mix(.58,1.,coverage));
}
