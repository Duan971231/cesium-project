in vec4 a_star;
out vec3 v_color;
out float v_flux;
void main() {
    float ra = radians(15.0*a_star.x);
    float dec = radians(a_star.y);
    vec3 direction = vec3(cos(dec)*vec2(cos(ra),sin(ra)),sin(dec));
    vec3 eye = czm_viewRotation*(czm_temeToPseudoFixed*direction);
    gl_Position = czm_projection*vec4(eye,0.0);
    gl_Position.z = 0.0;
    // Compress the large photometric range for an 8-bit display.
    v_flux = exp2(-0.46*(a_star.z-2.0));
    gl_PointSize = clamp((3.0+1.6*sqrt(v_flux))*czm_pixelRatio,3.0,12.0);
    float bv = a_star.w;
    vec3 cool = mix(vec3(0.60,0.76,1.0),vec3(1.0),smoothstep(-0.3,0.45,bv));
    v_color = mix(cool,vec3(1.0,0.53,0.24),smoothstep(0.45,1.8,bv));
}
