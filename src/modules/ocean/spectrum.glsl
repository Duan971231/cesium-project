// Shared by the displaced mesh and the distant sea. All phases are tied to
// geographic metres and simulation time, including when playback is paused.
struct OceanBand {
    float phase;
    float weight;
    float envelope;
    vec2 waveVector;
    vec2 envelopeGradient;
};

OceanBand oceanBand(vec2 q, float time, float bearingAngle, float lengthM, float j, float variation) {
    float spread = sin(j*4.27)*0.86 + variation*0.38*sin(j*2.73);
    vec2 forward = vec2(sin(bearingAngle+spread),cos(bearingAngle+spread));
    vec2 side = vec2(-forward.y,forward.x);
    float wavelength = lengthM*pow(0.69,j)*(1.0+variation*0.19*sin(j*3.67));
    float k = czm_twoPi/wavelength;
    float omega = sqrt(9.81*k);
    OceanBand band;
    band.weight = pow(mix(0.62,0.76,variation),j);
    band.phase = k*dot(forward,q)-omega*time+j*2.13;
    band.waveVector = forward*k;
    band.envelope = 1.0;
    band.envelopeGradient = vec2(0.0);
    if(variation<=0.0)return band;

    // Cross the main swell with slower travelling groups. Different group
    // lengths and speeds break long crest lines without frame-to-frame jitter.
    vec2 a = k*(0.13*forward+0.32*side);
    vec2 b = k*(0.27*forward-0.19*side);
    vec2 c = k*(0.09*forward+0.11*side);
    float p = dot(a,q)-0.073*omega*time+1.91*j;
    float r = dot(b,q)-0.16*omega*time+3.17*j+1.4;
    float t = dot(c,q)-0.048*omega*time-2.36*j;
    band.phase += variation*(1.38*sin(p)+0.87*sin(r)+0.67*sin(t));
    band.waveVector += variation*(1.38*cos(p)*a+0.87*cos(r)*b+0.67*cos(t)*c);
    band.envelope += variation*(0.31*sin(t)+0.22*cos(r)-0.13*sin(p));
    band.envelopeGradient = variation*(0.31*cos(t)*c-0.22*sin(r)*b-0.13*cos(p)*a);
    return band;
}
