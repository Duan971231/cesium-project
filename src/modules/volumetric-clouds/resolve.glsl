uniform sampler2D u_volume;
uniform sampler2D u_history;
uniform mat4 u_previousClip;
uniform float u_historyWeight;
uniform float u_referenceKm;
in vec2 v_textureCoordinates;

vec4 readSample(ivec2 coord, out float distanceKm) {
    vec4 raw = texelFetch(u_volume, coord, 0);
#ifdef CLOUD_DISTANCE
    distanceKm = raw.b;
    return vec4(floor(raw.r / 256.0), mod(raw.r, 256.0), raw.g, raw.a * 255.0) / 255.0;
#else
    distanceKm = u_referenceKm;
    return raw;
#endif
}

void main() {
    ivec2 size = textureSize(u_volume, 0);
    ivec2 pixel = ivec2(gl_FragCoord.xy);
    float distanceKm;
    vec4 current = readSample(pixel, distanceKm);
    out_FragColor = current;
    if (u_historyWeight <= 0.0) return;

    // Empty samples at a stochastic edge borrow a nearby depth, never an old colour alone.
    vec4 sum = vec4(0.0);
    vec4 squares = vec4(0.0);
    float nearest = 1.0e8;
    for (int y = -1; y <= 1; ++y) {
        for (int x = -1; x <= 1; ++x) {
            float depth;
            vec4 c = readSample(clamp(pixel + ivec2(x, y), ivec2(0), size - 1), depth);
            if (c.a > 0.001 && depth > 0.0) nearest = min(nearest, depth);
            sum += c;
            squares += c * c;
        }
    }
    if (sum.a <= 0.001) return;
    if (distanceKm <= 0.0 || current.a <= 0.001) distanceKm = min(nearest, 1.0e7);
    vec2 uv = v_textureCoordinates;
    vec3 eye = normalize((czm_inverseProjection * vec4(uv * 2.0 - 1.0, 1.0, 1.0)).xyz);
    vec3 ray = mat3(czm_inverseView) * eye;
    vec4 clip = u_previousClip * vec4(ray * (distanceKm * 1000.0), 1.0);
    if (clip.w <= 0.0) return;
    vec2 prev = clip.xy / clip.w * 0.5 + 0.5;
    if (any(lessThan(prev, vec2(0))) || any(greaterThan(prev, vec2(1)))) return;
    float motion = length((prev - uv) * vec2(size));
    float confidence = 1.0 - smoothstep(0.3, 10.0, motion);
    vec4 mean = sum / 9.0;
    vec4 sigma = sqrt(max(squares / 9.0 - mean * mean, vec4(0.0)));
    vec4 extent = sigma * mix(1.15, 2.5, confidence) + vec4(0.012);
    vec4 history = clamp(texture(u_history, prev), mean - extent, mean + extent);
    vec4 resolved = mix(current, history, confidence * u_historyWeight);
    out_FragColor = vec4(min(resolved.rgb, vec3(resolved.a)), resolved.a);
}
