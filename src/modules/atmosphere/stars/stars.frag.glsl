in vec3 v_color;
in float v_flux;
void main() {
    vec2 p = gl_PointCoord-0.5;
    float r2 = dot(p,p);
    float profile = exp(-29.0*r2)+0.055*exp(-10.0*r2);
    out_FragColor = vec4(v_color,1.0-exp(-1.5*v_flux*profile));
}
