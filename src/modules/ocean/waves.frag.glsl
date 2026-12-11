in vec2 waveXY;
in vec3 waveNormal;
in vec3 waveEye;
in vec2 waveProfile;
uniform vec3 waveEast;
uniform vec3 waveNorth;
uniform vec3 waveUp;

float foamHash(vec2 p){
    vec3 q=fract(p.xyx*0.1031);
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
float foamNoise(vec2 p){
    vec2 i=floor(p),t=fract(p);
    t=t*t*(3.0-2.0*t);
    return mix(mix(foamHash(i),foamHash(i+vec2(1,0)),t.x),
               mix(foamHash(i+vec2(0,1)),foamHash(i+1.0),t.x),t.y);
}
vec4 shadeWaves(){
    if(textureSize(shoreTexture,0).x<2)discard;
    vec2 uv=maskTransform.xy+waveXY*maskTransform.zw;
    float border=min(min(uv.x,uv.y),min(1.0-uv.x,1.0-uv.y));
    if(border<=0.0 || waveProfile.y<=0.001)discard;
    float distanceM=(dot(texture(shoreTexture,uv).rg,vec2(65280.0,255.0))-32768.0)*texelMetres/16.0;
    if(distanceM<=0.0)discard;
    float coverage=smoothstep(0.0,max(8.0,beachWidth),distanceM)*smoothstep(0.0,0.06,border);
    vec2 p=waveXY+textureOrigin;
    vec2 drift=travel.xy*travel.z;
    vec2 a=texture(rippleTexture,fract((p-drift)/rippleScale)).rg*2.0-1.0;
    vec2 b=texture(rippleTexture,fract((p.yx-drift.yx*0.57)/(rippleScale*0.37))).rg*2.0-1.0;
    vec3 n=normalize(waveNormal+vec3((a+0.55*b)*surface.x*3.1,0.0));
    vec3 eye=normalize(waveEye);
    vec3 sun=transpose(mat3(waveEast,waveNorth,waveUp))*czm_sunDirectionWC;
    vec3 light=normalize(vec3(sun.xy,max(0.22,sun.z)));
    float facing=max(0.0,dot(n,eye));
    float rim=pow(1.0-facing,4.0)*surface.y;
    float glint=pow(max(dot(n,normalize(eye+light)),0.0),surface.z)*surface.w;
    float crest=waveProfile.x;
    vec3 water=waterTint.rgb*(0.54+0.55*max(dot(n,light),0.0)+0.36*crest);
    water+=vec3(0.01,0.23,0.18)*max(crest,0.0);
    float sky=clamp(reflect(-eye,n).z*2.4,0.0,1.0);
    water=mix(water,mix(vec3(0.79,0.88,0.94),vec3(0.20,0.54,0.83),sky),rim);
    water+=vec3(1.0,0.94,0.8)*glint;
    float broken=crest+0.22*a.x+0.16*b.y;
    if(breaking.y>0.0 && broken>breaking.x-0.43){
        vec2 streak=p-drift*1.9+a*0.7;
        vec2 q=vec2(dot(streak,travel.xy),dot(streak,vec2(-travel.y,travel.x)))*vec2(1.6,0.52);
        float noise=0.52*foamNoise(q)+0.31*foamNoise(q*3.3)+0.17*foamNoise(q*10.1);
        broken+=0.74*(noise-0.5);
        float white=smoothstep(breaking.x-0.06,breaking.x+0.18,broken)*breaking.y*smoothstep(0.28,0.67,noise);
        water=mix(water,vec3(0.88,0.97,1.0),white);
    }
    return vec4(clamp(water,0.0,1.0),coverage*waveProfile.y*travel.w);
}
