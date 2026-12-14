uniform sampler2D colorTexture;
uniform float u_gain;
uniform float u_saturation;
uniform float u_dither;
in vec2 v_textureCoordinates;
#ifdef LENS_FLARE
uniform sampler2D u_visibility;
uniform float u_flare;

vec3 flare(vec2 uv) {
    vec3 light = texture(u_visibility,vec2(0.5)).rgb*u_flare;
    if (max(light.r,max(light.g,light.b)) <= 0.0) return vec3(0.0);
    vec4 clip = czm_projection*vec4(czm_sunDirectionEC,0.0);
    vec2 aspect = vec2(czm_viewport.z/czm_viewport.w,1.0);
    vec2 sun = 0.5*clip.xy/clip.w*aspect;
    vec2 p = (uv-0.5)*aspect;
    float d = length(p-sun);
    float glow = 0.36*exp(-18.0*d)+0.09*exp(-5.0*d);
    float ring = 1.0-smoothstep(0.0,0.014,abs(d-0.145));
    float ghost = 1.0-smoothstep(0.0,0.055,length(p+sun*0.48));
    float secondary = 1.0-smoothstep(0.06,0.085,length(p+sun*1.12));
    vec3 lens = vec3(1.0,0.89,0.72)*(glow+0.024*ring)
        + smoothstep(0.0,0.23,length(sun))*(vec3(0.04,0.12,0.13)*ghost
        +vec3(0.052,0.033,0.016)*secondary);
    return light*lens;
}
#endif

void main() {
    vec2 uv = v_textureCoordinates;
    vec4 source = texture(colorTexture,uv);
    vec3 color = source.rgb;
#ifdef LENS_FLARE
    color += flare(uv);
#endif
    if (u_gain != 1.0 || u_saturation != 1.0) {
        vec3 linearColor = pow(max(color,vec3(0.0)),vec3(2.2))*u_gain;
        float luma = dot(linearColor,vec3(0.2126,0.7152,0.0722));
        color = pow(max(mix(vec3(luma),linearColor,u_saturation),vec3(0.0)),vec3(1.0/2.2));
    }
    // A stationary pattern avoids injecting random frame-to-frame flicker.
    float noise = fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));
    out_FragColor = vec4(color+(noise-0.5)*u_dither/255.0,source.a);
}
