#ifdef CLOUDS
uniform sampler2D u_cloud;
#endif

float visibility(vec2 uv) {
    if (sceneDepth(uv) < 1.0) return 0.0;
#ifdef CLOUDS
    vec2 size = vec2(textureSize(u_cloud,0));
    vec2 p = uv*size-0.5;
    vec2 lo = (floor(p)+0.5)/size;
    vec2 hi = lo+1.0/size;
    vec2 f = fract(p);
    float a = mix(texture(u_cloud,lo).a,texture(u_cloud,vec2(hi.x,lo.y)).a,f.x);
    float b = mix(texture(u_cloud,vec2(lo.x,hi.y)).a,texture(u_cloud,hi).a,f.x);
    return 1.0-clamp(mix(a,b,f.y),0.0,1.0);
#else
    return 1.0;
#endif
}

void main() {
    out_FragColor = vec4(0.0);
    vec4 clip = czm_projection*vec4(czm_sunDirectionEC,0.0);
    if (clip.w <= 0.0) return;
    vec2 center = 0.5+0.5*clip.xy/clip.w;
    vec2 margin = min(center,1.0-center);
    float edge = smoothstep(0.0,0.09,min(margin.x,margin.y));
    if (edge == 0.0) return;

    vec3 origin = czm_viewerPositionWC*0.001*u_scale;
    vec3 sun = normalize(czm_sunDirectionWC*u_scale);
    float r = length(origin);
    float b = dot(origin,sun);
    float horizon = -sqrt(max(0.0,1.0-u_radius*u_radius/(r*r)));
    if (u_globe) edge *= smoothstep(-SUN_RADIUS,SUN_RADIUS,b/r-horizon);
    if (edge == 0.0) return;
    vec3 light = vec3(1.0);
    float top = u_radius+100.0;
    float d = b*b-(r-top)*(r+top);
    if (r < top || (d > 0.0 && b < 0.0)) {
        if (r >= top) {
            r = top;
            b = -sqrt(d);
            horizon = -sqrt(1.0-u_radius*u_radius/(r*r));
        }
        vec3 path = columns(r,b/r,horizon);
        light = exp(-u_density*(vec3(0.0058,0.0135,0.0331)*path.x+
            0.0044*u_haze*path.y+vec3(0.00065,0.00188,0.000085)*path.z));
    }

    // Fixed disc samples, bilinearly filtering the binary coverage, never the raw depth.
    vec2 size = vec2(textureSize(depthTexture,0));
    vec2 radius = 0.5*SUN_RADIUS*vec2(czm_projection[0][0],czm_projection[1][1])/clip.w;
    float sum = 0.0;
    for (int i=0; i<64; ++i) {
        float angle = float(i)*2.399963;
        vec2 offset = sqrt((float(i)+0.5)/64.0)*vec2(cos(angle),sin(angle));
        vec2 p = (center+radius*offset)*size-0.5;
        vec2 lo = (floor(p)+0.5)/size;
        vec2 hi = lo+1.0/size;
        vec2 f = fract(p);
        sum += mix(mix(visibility(lo),visibility(vec2(hi.x,lo.y)),f.x),
                   mix(visibility(vec2(lo.x,hi.y)),visibility(hi),f.x),f.y);
    }
    out_FragColor = vec4(light*(edge*sum/64.0),1.0);
}
