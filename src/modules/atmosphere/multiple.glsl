uniform float u_multiple;
in vec2 v_textureCoordinates;

// Local, isotropic closure. Integrate incoming single-scattered sunlight and
// the response to unit diffuse radiance over the same set of directions.
void main() {
    out_FragColor = vec4(0.0);
    if (u_multiple <= 0.0) return;
    float x = 2.0*v_textureCoordinates.x-1.0;
    float mu = x*abs(x);
    float h = 100.0*v_textureCoordinates.y*v_textureCoordinates.y;
    float r = u_radius+h;
    vec3 sun = vec3(sqrt(max(0.0,1.0-mu*mu)),0.0,mu);
    vec3 betaR = vec3(0.0058,0.0135,0.0331)*u_density;
    vec3 betaM = vec3(0.0044*u_haze*u_density);
    vec3 betaO = vec3(0.00065,0.00188,0.000085)*u_density;
    vec3 incoming = vec3(0.0);
    vec3 response = vec3(0.0);
    const int count = 16;
    for (int i=0; i<count; ++i) {
        float z = (float(i)+0.5)*(2.0/float(count))-1.0;
        float phi = float(i)*2.39996323;
        vec3 dir = vec3(sqrt(1.0-z*z)*vec2(cos(phi),sin(phi)),z);
        float b = r*z;
        float disc = b*b-h*(2.0*u_radius+h);
        bool ground = b < 0.0 && disc >= 0.0;
        float span = ground ? -b-sqrt(max(0.0,disc))
                            : -b+sqrt(max(0.0,disc+100.0*(2.0*u_radius+100.0)));
        vec3 weight = vec3(1.0);
        float last = 0.0;
        for (int j=1; j<=12; ++j) {
            float f = float(j)/12.0;
            float t = span*(ground ? f*(2.0-f) : f*f);
            vec3 p = vec3(0.0,0.0,r)+dir*(0.5*(last+t));
            float radius = max(u_radius,length(p));
            float height = radius-u_radius;
            float horizon = -sqrt(max(0.0,1.0-u_radius*u_radius/(radius*radius)));
            float cosine = dot(p,sun)/radius;
            vec3 path = columns(radius,cosine,horizon);
            vec3 direct = exp(-betaR*path.x-betaM*path.y-betaO*path.z)
                        * smoothstep(horizon-0.004,horizon+0.004,cosine);
            vec3 air = betaR*exp(-height/8.0);
            vec3 mist = betaM*exp(-height/1.2);
            vec3 ext = air+mist+betaO*max(0.0,1.0-abs(height-25.0)/15.0);
            vec3 tr = exp(-ext*(t-last));
            vec3 scattered = weight*(1.0-tr)*(air+0.9*mist)/max(ext,vec3(1.e-8));
            incoming += scattered*direct*0.07957747;
            response += scattered;
            weight *= tr;
            last = t;
        }
        if (ground) {
            vec3 normal = normalize(vec3(0.0,0.0,r)+dir*span);
            float cosine = max(0.0,dot(normal,sun));
            vec3 path = columns(u_radius,cosine,0.0);
            vec3 direct = exp(-betaR*path.x-betaM*path.y-betaO*path.z);
            incoming += weight*direct*(0.15*cosine/3.14159265);
            response += weight*0.15;
        }
    }
    // Sum the geometric series and preserve dim twilight values in an RGBA8 target.
    vec3 diffuse = incoming/max(vec3(0.01),float(count)-response);
    out_FragColor = vec4(sqrt(clamp(diffuse*4.0,0.0,1.0)),1.0);
}
