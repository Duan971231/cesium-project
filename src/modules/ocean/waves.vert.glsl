in vec3 position3DHigh;
in vec3 position3DLow;
in vec2 st;
in float batchId;

uniform vec3 waveEast;
uniform vec3 waveNorth;
uniform vec3 waveUp;
uniform vec4 waveShape; // amplitude, wavelength, steepness, component count
uniform vec4 waveMotion; // bearing, seconds, grid radius, cells per side
uniform vec2 phaseOrigin;
uniform float waveVariation;
out vec2 waveXY;
out vec3 waveNormal;
out vec3 waveEye;
out vec2 waveProfile;

void main(){
    vec4 p = czm_computePosition();
    vec2 xy = st * waveMotion.z;
    vec2 q = xy + phaseOrigin;
    vec3 displacement = vec3(0.0);
    vec2 gradient = vec2(0.0);
    float crest = 0.0;
    float energy = 0.0;
    float sum = 0.0;
    float radius = max(abs(st.x),abs(st.y));
    float spacing = waveMotion.z*2.0/waveMotion.w*(0.42+1.74*radius*radius);
    for(int i=0;i<6;i++){
        float j=float(i);
        if(j>=waveShape.w)break;
        OceanBand band=oceanBand(q,waveMotion.y,waveMotion.x,waveShape.y,j,waveVariation);
        float k=length(band.waveVector);
        vec2 dir=band.waveVector/max(k,0.00001);
        float wavelength=czm_twoPi/max(k,0.00001);
        float weight=band.weight;
        float resolved=smoothstep(3.0,7.0,wavelength/spacing);
        float a=weight*resolved*band.envelope;
        float s=sin(band.phase),c=cos(band.phase);
        displacement.z+=a*s;
        // Bound horizontal compression so steep short waves cannot fold the grid.
        displacement.xy+=dir*c*a*waveShape.z*min(1.0,0.95/max(k*waveShape.x,0.001));
        gradient+=band.waveVector*a*c+weight*resolved*band.envelopeGradient*s;
        crest+=a*s;
        energy+=weight*resolved;
        sum+=weight;
    }
    float amplitude=waveShape.x/sum;
    displacement*=amplitude;
    waveXY=xy+displacement.xy;
    waveProfile=vec2(crest/sum,smoothstep(0.0,0.68,energy/sum)*(1.0-smoothstep(0.55,0.99,radius)));
    // Compress only unusually deep troughs into the clearance above the globe.
    // Apply the same derivative to shading to avoid a hard lighting seam.
    float trough=max(0.0,-displacement.z-waveShape.x);
    float compression=0.20/(0.20+trough);
    displacement.z+=trough*(1.0-compression);
    waveNormal=vec3(-gradient*amplitude*compression*compression,1.0);
    displacement.z+=waveShape.x+0.25;
    mat3 basis=mat3(waveEast,waveNorth,waveUp);
    if(czm_sceneMode==czm_sceneModeColumbusView){
        basis=mat3(vec3(0,1,0),vec3(0,0,1),vec3(1,0,0));
        displacement.x/=max(0.05,length(waveUp.xy));
    }
    mat3 eyeBasis=czm_viewRotation*basis;
    vec3 eyePosition=(czm_modelViewRelativeToEye*p).xyz+eyeBasis*displacement;
    waveEye=-transpose(eyeBasis)*eyePosition;
    gl_Position=czm_projection*vec4(eyePosition,1.0);
}
