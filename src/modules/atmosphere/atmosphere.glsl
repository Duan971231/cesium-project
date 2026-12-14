uniform sampler2D colorTexture;
uniform float u_sun;
uniform float u_stars;
uniform float u_aerial;
uniform float u_exposure;
uniform float u_multiple;
uniform sampler2D u_diffuse;
in vec2 v_textureCoordinates;

vec3 diffuseLight(float h, float mu) {
    vec2 uv = vec2(0.5+0.5*sign(mu)*sqrt(abs(mu)),sqrt(max(0.0,h*0.01)));
    vec2 size = vec2(textureSize(u_diffuse,0));
    vec2 p = uv*size-0.5;
    vec2 f = fract(p);
    vec2 a = (floor(p)+0.5)/size;
    vec2 b = a+1.0/size;
    vec3 lo = mix(texture(u_diffuse,a).rgb,texture(u_diffuse,vec2(b.x,a.y)).rgb,f.x);
    vec3 hi = mix(texture(u_diffuse,vec2(a.x,b.y)).rgb,texture(u_diffuse,b).rgb,f.x);
    vec3 encoded = mix(lo,hi,f.y);
    return encoded*encoded*0.25;
}

float surfaceDistance(vec2 uv, float eyeZ) {
    float depth = sceneDepth(uv);
    if (depth <= 0.0 || depth >= 1.0) return 1.e8;
    vec4 eye = czm_windowToEyeCoordinates(uv*czm_viewport.zw+czm_viewport.xy, depth);
    return eye.z / (eye.w * eyeZ * 1000.0);
}

void main() {
    vec2 uv = v_textureCoordinates;
    vec4 source = texture(colorTexture, uv);
    out_FragColor = source;
    vec3 eye = normalize((czm_inverseProjection * vec4(uv*2.0-1.0, 1.0, 1.0)).xyz);
    // Angular distance stays well conditioned near the centre of the solar disc.
    float angle = length(eye-czm_sunDirectionEC);
    float aa = max(0.00001, 0.5*fwidth(angle));
    float disc = u_sun*(1.0-smoothstep(SUN_RADIUS-aa,SUN_RADIUS+aa,angle));
    vec3 scaled = (mat3(czm_inverseView) * eye) * u_scale;
    vec3 ray = normalize(scaled);
    vec3 origin = czm_viewerPositionWC * 0.001 * u_scale;
    float altitude = length(origin) - u_radius;
    if (altitude < -0.01) return;
    float b = dot(origin,ray);
    float groundDisc = b*b - altitude*(2.0*u_radius+altitude);
    float airDisc = groundDisc + 100.0*(2.0*u_radius+100.0);
    if (airDisc <= 0.0 || (altitude >= 100.0 && b >= 0.0)) {
        if ((disc > 0.0 || u_stars != 1.0) && sceneDepth(uv) >= 1.0)
            out_FragColor.rgb = mix(source.rgb*u_stars,vec3(1.0),disc);
        return;
    }
    float start = max(0.0, -b-sqrt(airDisc));
    float end = -b+sqrt(airDisc);
    float hit = surfaceDistance(uv,eye.z)*length(scaled);
    // Coarse globe triangles are chords below the ellipsoid, particularly at orbit.
    if (u_globe && b < 0.0 && groundDisc >= 0.0)
        hit = min(hit, max(0.0, -b-sqrt(groundDisc)));
    bool ground = hit < end;
    if (ground && u_aerial <= 0.0) return;
    float span = min(hit,end)-start;
    if (span <= 0.0) return;

    vec3 sun = normalize(czm_sunDirectionWC*u_scale);
    float mu = clamp(dot(ray,sun),-1.0,1.0);
    vec3 betaR = vec3(0.0058,0.0135,0.0331) * u_density;
    vec3 betaM = vec3(0.0044 * u_haze * u_density);
    vec3 betaO = vec3(0.00065,0.00188,0.000085)*u_density;
    float phaseR = 0.0596831*(1.0+mu*mu);
    float g = 0.78;
    float phaseM = 0.0795775*(1.0-g*g)/pow(1.0+g*g-2.0*g*mu,1.5);
    vec3 transmission = vec3(1.0);
    vec3 radiance = vec3(0.0);
    // Concentrate samples at the denser end, or on both sides of a limb.
    float closest = clamp((-b-start)/span,0.0,1.0);
    float last = 0.0;
    for (int i=1; i<=12; ++i) {
        float f = float(i)/12.0;
        float next = span*(f<closest ? f*(2.0-f/max(closest,0.0001)) :
            closest+(f-closest)*(f-closest)/max(1.0-closest,0.0001));
        float ds = next-last;
        vec3 p = origin + ray*(start+0.5*(last+next));
        last = next;
        float r = max(u_radius,length(p));
        float h = r-u_radius;
        float horizon = -sqrt(max(0.0,1.0-u_radius*u_radius/(r*r)));
        float cosine = dot(p,sun)/r;
        vec3 path = columns(r,cosine,horizon);
        vec3 direct = exp(-betaR*path.x-betaM*path.y-betaO*path.z)*smoothstep(horizon-0.004,horizon+0.004,cosine);
        vec3 air = betaR*exp(-h/8.0);
        vec3 mist = betaM*exp(-h/1.2);
        vec3 extinction = air+mist+betaO*max(0.0,1.0-abs(h-25.0)/15.0);
        vec3 tr = exp(-extinction*ds);
        vec3 light = direct*(air*phaseR+mist*phaseM*0.9);
        if (u_multiple > 0.0)
            light += (air+0.9*mist)*diffuseLight(h,cosine)*u_multiple;
        radiance += transmission*(1.0-tr)*light/max(extinction,vec3(1.e-8));
        transmission *= tr;
    }
    vec3 color = 1.0-exp(-radiance*17.0*u_exposure);
    if (ground) {
        vec3 original = pow(max(source.rgb,vec3(0.0)),vec3(2.2));
        vec3 shaded = original*transmission+color;
        float amount = u_aerial*mix(1.0,0.48,smoothstep(20.0,300.0,altitude));
        color = mix(original,shaded,amount);
    } else {
        // Fade the existing celestial background from nautical to civil twilight.
        float daylight = smoothstep(-0.208,0.0,dot(normalize(origin),sun));
        float space = smoothstep(25.0,100.0,altitude);
        float stars = u_stars*mix(1.0-daylight,1.0,space);
        vec3 sky = pow(max(source.rgb*stars,vec3(0.0)),vec3(2.2));
        color += (sky+disc*12.0)*transmission;
    }
    out_FragColor = vec4(pow(max(color,vec3(0.0)),vec3(1.0/2.2)),source.a);
}
