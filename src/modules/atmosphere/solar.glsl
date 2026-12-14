uniform sampler2D depthTexture;
uniform sampler2D u_globeDepth;
uniform sampler2D u_columns;
uniform bool u_hasGlobeDepth;
uniform bool u_globe;
uniform float u_density;
uniform float u_haze;
uniform vec3 u_scale;
uniform float u_radius;
const float SUN_RADIUS = 0.00465;

vec3 columns(float r, float mu, float horizon) {
    vec2 uv = sqrt(clamp(vec2((mu-horizon)/(1.0-horizon), (r-u_radius)*0.01), 0.0, 1.0));
    vec2 size = vec2(textureSize(u_columns, 0));
    return exp(7.0 * texture(u_columns, (uv*(size-1.0)+0.5)/size).rgb)-1.0;
}

float sceneDepth(vec2 uv) {
    float depth = texture(depthTexture, uv).r;
    if (depth <= 0.0) depth = 1.0;
    if (u_hasGlobeDepth && u_globe) {
        float packedDepth = czm_unpackDepth(texture(u_globeDepth, uv));
        if (packedDepth > 0.0) depth = min(depth, packedDepth);
    }
    return depth;
}
