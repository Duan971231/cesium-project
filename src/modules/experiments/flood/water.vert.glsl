in vec2 a_cell;
uniform highp sampler2D u_field;
uniform highp sampler2D u_previous;
uniform float u_blend;
uniform float u_mode;
uniform float u_lift;
uniform float u_phase;
uniform float u_wave;
uniform float u_inlet;
uniform float u_radius;
uniform float u_hasWall;
uniform float u_width;
uniform float u_vertexSpacing;
out vec3 v_position;
out vec4 v_state;
out vec2 v_arrival;
out vec3 v_surface;
out float v_wall;
out float v_damp;

// Peak, arrival, wall height (or residual dampness for point sources), foam.
vec4 sampleCell(ivec2 cell, int n, int offset) {
  ivec2 uv=clamp(cell,ivec2(0),ivec2(n-1))+ivec2(0,offset);
  vec4 current=texelFetch(u_field,uv,0);
  if(u_mode!=4. || u_blend>=1.) return current;
  vec4 prior=texelFetch(u_previous,uv,0);
  vec4 result=mix(prior,current,u_blend);
  // Interpolate discharge at advancing/receding fronts, not dry velocities.
  if(offset==0 && result.x>1.e-5)
    result.yz=mix(prior.x*prior.yz,current.x*current.yz,u_blend)/result.x;
  return result;
}

vec3 weights(float x) {
  return vec3(.5*(.5-x)*(.5-x),.75-x*x,.5*(.5+x)*(.5+x));
}

void main() {
  int n=textureSize(u_field,0).x;
  float dx=u_width/float(n);
  vec2 xy=(a_cell-.5*float(n-1))*dx;
  float bed=0.;
  v_state=vec4(0.);
  v_arrival=vec2(0.);
  v_surface=vec3(0.);
  v_wall=0.;
  v_damp=0.;
  float z;
  if(u_mode==4.) {
    // Quadratic B-spline. Only wet cells contribute to the free surface:
    // a dry bank must not pull the water up to the top of a hillside.
    ivec2 centre=ivec2(floor(a_cell+.5));
    vec2 f=a_cell-vec2(centre);
    vec3 wx=weights(f.x), wy=weights(f.y);
    vec3 gx=vec3(f.x-.5,-2.*f.x,f.x+.5);
    vec3 gy=vec3(f.y-.5,-2.*f.y,f.y+.5);
    vec3 wet=vec3(0.), elevation=vec3(0.);
    vec4 direct=vec4(0.);
    float linearBed=0.;
    for(int j=0;j<3;j++) {
      for(int i=0;i<3;i++) {
        vec4 cell=sampleCell(centre+ivec2(i-1,j-1),n,0);
        vec3 w=vec3(wx[i]*wy[j],gx[i]*wy[j],wx[i]*gy[j]);
        vec2 history=sampleCell(centre+ivec2(i-1,j-1),n,n).zw;
        float rise=history.x*u_hasWall;
        vec2 tent=max(vec2(0.),1.-abs(f-vec2(i-1,j-1)));
        float linear=tent.x*tent.y;
        linearBed+=linear*(cell.w+rise);
        direct+=linear*vec4(cell.x,cell.x*cell.yz,history.y);
        v_damp+=linear*history.x*(1.-u_hasWall);
        v_wall+=rise*w.x;
        bed+=(cell.w+rise)*w.x;
        w*=smoothstep(.003,.025,cell.x);
        wet+=w;
        elevation+=w*(cell.w+cell.x);
        v_state+=w.x*vec4(cell.xyz,history.y);
      }
    }
    float denom=max(.0001,wet.x);
    float level=elevation.x/denom;
    vec2 slope=(elevation.yz-level*wet.yz)/(denom*dx);
    v_state/=denom;
    // Retain the sharper piecewise-linear reconstruction in rapid reaches.
    // Keep the shoreline below adjacent dry ridges, even on steep banks.
    float fr=length(v_state.yz)/sqrt(9.81*max(.02,v_state.x));
    float sharp=.78*smoothstep(.48,1.4,fr);
    float coverage=smoothstep(.14,.82,wet.x);
    bed=mix(bed,linearBed,max(sharp,1.-coverage));
    float available=max(0.,level-bed);
    float h=mix(min(available,1.25*v_state.x),direct.x,sharp)*coverage;
    h=min(h,available+direct.x*.32);
    v_state.yz=mix(v_state.yz,direct.yz/max(.001,direct.x),sharp);
    v_state.w=mix(v_state.w,direct.w,sharp);
    v_surface=vec3(slope,coverage);
    v_state.x=h;
    vec2 flow=v_state.yz;
    float speed=length(flow);
    float waveLength=max(5.,2.5*u_vertexSpacing);
    float wave=0.;
    for(int i=0;i<2;i++) {
      float t=fract(.18*u_phase+.5*float(i));
      vec2 p=(xy-flow*t/.18)*6.283185/waveLength;
      wave+=(sin(p.x+.72*p.y)+.5*sin(1.45*p.y-.68*p.x))*(1.-abs(2.*t-1.));
    }
    float inlet=u_inlet*(1.-smoothstep(.15,1.35,length(xy)/u_radius));
    wave+=inlet*sin(length(xy)*3.2-u_phase*6.);
    float amplitude=min(h*.12,.003+.018*speed+.045*inlet);
    z=bed+h+max(coverage,.55*v_damp)*u_lift+coverage*u_wave*amplitude*wave;
  } else {
    // Keep analysis fields at their original sample values.
    ivec2 base=ivec2(floor(a_cell));
    vec2 f=fract(a_cell);
    for(int j=0;j<2;j++){
      for(int i=0;i<2;i++){
        float w=(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y);
        ivec2 k=base+ivec2(i,j);
        vec4 cell=sampleCell(k,n,0);
        vec3 history=sampleCell(k,n,n).xyz;
        v_wall+=history.z*w*u_hasWall;
        bed+=w*(cell.w+history.z*u_hasWall);
        v_state+=w*vec4(cell.xyz,history.x);
        v_arrival+=w*vec2(max(0.,history.y),step(0.,history.y));
      }
    }
    z=bed+u_lift+(u_mode==2.?v_state.w:(u_mode==3.?0.:v_state.x));
  }
  v_position=vec3(xy,z);
  gl_Position=czm_modelViewProjection*vec4(v_position,1.);
}
