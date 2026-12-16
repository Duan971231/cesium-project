in vec3 v_box;
uniform highp sampler2D u_field;
uniform highp sampler2D u_voxels;
uniform vec3 u_grid; // base elevation, vertical spacing, layer count
uniform vec3 u_eye;
uniform float u_demo;
uniform float u_hasWall;

// Texture rows pack adjacent layers. Clamp within each layer, including
// normal samples on the outside of the domain.
vec2 bounded(vec2 uv){
  float m=.5/float(textureSize(u_field,0).x);
  return clamp(uv,m,1.-m);
}
vec4 sampleLinear(highp sampler2D atlas,vec2 uv){
#ifdef MANUAL_FILTER
  vec2 q=uv*vec2(textureSize(atlas,0))-.5;
  ivec2 a=ivec2(floor(q)), b=a+ivec2(1);
  ivec2 last=textureSize(atlas,0)-1;
  a=clamp(a,ivec2(0),last);
  b=clamp(b,ivec2(0),last);
  vec2 f=fract(q);
  return mix(mix(texelFetch(atlas,a,0),texelFetch(atlas,ivec2(b.x,a.y),0),f.x),
             mix(texelFetch(atlas,ivec2(a.x,b.y),0),texelFetch(atlas,b,0),f.x),f.y);
#else
  return texture(atlas,uv);
#endif
}

vec4 volume(vec3 p){
  p.xy=bounded(p.xy);
  float z=clamp(p.z-.5,0.,u_grid.z-1.);
  float layer=floor(z);
  vec2 uv=vec2(p.x,(p.y+layer)/u_grid.z);
  return mix(sampleLinear(u_voxels,uv),sampleLinear(u_voxels,uv+vec2(0.,1./u_grid.z)),fract(z));
}
float noise(vec2 p){return ripple(p).x;}
vec4 column(vec2 uv){return sampleLinear(u_field,bounded(uv)*vec2(1.,.5));}
float ground(vec2 uv){return column(uv).w;}
float wallHeight(vec2 uv){
  if(u_hasWall<.5)return 0.;
  int n=textureSize(u_field,0).x;
  return texelFetch(u_field,ivec2(bounded(uv)*float(n))+ivec2(0,n),0).z;
}

// A shallow sheet can be thinner than one voxel. Reconstruct its surface
// from the integrated depth near the bed, retaining the 3D interface elsewhere.
float density(vec3 p,vec4 cell,float fraction){
  float h=cell.x/u_grid.y;
  float above=p.z-(cell.w-u_grid.x)/u_grid.y;
  float film=clamp(.42+h-above,0.,1.)*smoothstep(.002,.02,cell.x);
  return mix(film,fraction,smoothstep(.85,1.65,max(h,above)));
}
float densityAt(vec3 p){return density(p,column(p.xy),volume(p).r);}

void main(){
  // Rasterize only the exit faces. Works for an observer inside the water too.
  if(gl_FrontFacing)discard;
  vec3 ray=normalize(v_box-u_eye);
  float pixelAngle=length(fwidth(ray));
  float n=float(textureSize(u_field,0).x);
  float dx=u_width/n;
  vec3 unit=vec3(u_width,u_width,u_grid.y);
  vec3 origin=vec3(-.5*u_width,-.5*u_width,u_grid.x);
  vec3 farPoint=origin+vec3(u_width,u_width,u_grid.y*u_grid.z);
  vec3 invDir=mix(vec3(-1.),vec3(1.),step(vec3(0.),ray))/max(abs(ray),vec3(.000001));
  vec3 slab=min((origin-u_eye)*invDir,(farPoint-u_eye)*invDir);
  float start=max(0.,max(slab.x,max(slab.y,slab.z)));
  float end=length(v_box-u_eye);
  float stepSize=.46/max(max(abs(ray.x),abs(ray.y))/dx,abs(ray.z)/u_grid.y);
  vec2 margin=vec2(.5/n);
  float waterPath=0., first=-1., previous=start, lastDensity=0.;
  vec3 pos=vec3(0.),current=vec3(0.);
  bool solid=false,wall=false;
  vec3 hit=v_box;
  for(int i=0;i<160;i++){
    float distanceAlong=min(end,start+float(i)*stepSize);
    vec3 world=u_eye+ray*distanceAlong;
    vec3 p=(world-origin)/unit;
    vec4 cell=column(p.xy);
    // cell.w is already the ENU elevation, in the same frame as world.z.
    if(world.z<=cell.w+wallHeight(p.xy)){
      float lo=previous,hi=distanceAlong;
      for(int j=0;j<6;j++){
        float mid=.5*(lo+hi);
        vec3 q=u_eye+ray*mid;
        vec2 uv=q.xy/u_width+.5;
        if(q.z<=ground(uv)+wallHeight(uv))hi=mid;
        else lo=mid;
      }
      hit=u_eye+ray*hi;
      wall=wallHeight(hit.xy/u_width+.5)>.01;
      solid=true;
      distanceAlong=hi;
      p=(hit-origin)/unit;
      cell=column(p.xy);
    }
    // A dry column has no occupied voxels at any elevation.
    float d=cell.x>0.?density(p,cell,volume(p).r):0.;
    if(first<0. && d>=.42 && !wall){
      // Resolve the interface inside the step. Using the first sample as
      // the hit point quantizes normals and wave UVs into camera-centred bands.
      float lo=previous,hi=distanceAlong,a=lastDensity,b=d;
      for(int j=0;j<4;j++){
        float mid=.5*(lo+hi);
        float value=densityAt((u_eye+ray*mid-origin)/unit);
        if(value<.42){lo=mid;a=value;}
        else{hi=mid;b=value;}
      }
      first=mix(lo,hi,clamp((.42-a)/max(.00001,b-a),0.,1.));
      pos=(u_eye+ray*first-origin)/unit;
      vec4 flow=volume(pos);
      current=mix(vec3(column(pos.xy).yz,0.),flow.gba,smoothstep(.08,.48,flow.r));
    }
    if(first>=0.)waterPath+=(distanceAlong-max(previous,first))*
      .5*(smoothstep(.1,.5,lastDensity)+smoothstep(.1,.5,d));
    if(solid || distanceAlong>=end || waterPath>7.)break;
    previous=distanceAlong;
    lastDensity=d;
  }
  if(!solid && first<0. && v_box.z<=u_grid.x+.001)solid=true;
  if(first<0. && !wall && (u_demo<.5 || !solid))discard;
  vec3 sun=normalize(vec3(-.36,.46,.81));
  vec2 xy=clamp(hit.xy/u_width+.5,margin*3.,1.-margin*3.);
  vec2 offset=vec2(1./n,0.);
  vec3 landNormal=normalize(vec3(ground(xy-offset)-ground(xy+offset),ground(xy-offset.yx)-ground(xy+offset.yx),2.*dx));
  float detail=noise(hit.xy*1.8)+.5*noise(hit.xy*.4);
  vec3 land=mix(vec3(.19,.28,.18),vec3(.47,.43,.29),smoothstep(.02,.13,(hit.z-u_grid.x)/u_width));
  land*=.49+.41*max(0.,dot(sun,landNormal))+.20*detail;
  if(wall){
    float seam=smoothstep(.02,.07,abs(fract((hit.x+hit.y)/(dx*2.))-.5));
    land=vec3(.52,.50,.45)*(.74+.16*seam+.12*detail);
  }
  if(first<0.){out_FragColor=vec4(land,1.);return;}
  vec3 ex=vec3(.46/n,0.,0.),ey=ex.yxz,ez=vec3(0.,0.,.46);
  vec3 grad=vec3(densityAt(pos-ex)-densityAt(pos+ex),densityAt(pos-ey)-densityAt(pos+ey),
                (densityAt(pos-ez)-densityAt(pos+ez))*dx/u_grid.y);
  vec3 point=u_eye+ray*first;
  vec3 base=length(grad)>.001?normalize(grad):vec3(0.,0.,1.);
  float depth=column(pos.xy).x;
  float foam=sampleLinear(u_field,bounded(pos.xy)*vec2(1.,.5)+vec2(0.,.5)).w;
  vec4 layer=shadeWater(point.xy,-ray,base,current,depth,waterPath,first*pixelAngle,foam);
  vec3 water=layer.rgb;
  float alpha=layer.a*smoothstep(0.,.065,waterPath);
  if(first==0.){
    float transmit=exp(-waterPath*.53);
    water=mix(vec3(.02,.11,.14),water,transmit*.78);
    alpha=u_opacity*(1.-.36*transmit);
  }
  out_FragColor=(solid && (wall||u_demo>.5))?vec4(mix(land,water,alpha),1.):vec4(water,alpha);
}
