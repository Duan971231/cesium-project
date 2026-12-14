uniform sampler2D depthTexture;
uniform sampler2D u_noiseAtlas;
uniform sampler2D u_globeDepthTexture;
uniform vec3 u_radiiKm;
uniform vec2 u_windRotation;
uniform float u_baseKm;
uniform float u_thicknessKm;
uniform float u_coverage;
uniform float u_stratus;
uniform float u_cirrus;
uniform float u_turbulence;
uniform float u_travelKm;
#ifdef LOCAL_WIND
uniform sampler2D u_windMap;
uniform float u_fieldTravel;
#endif
uniform float u_density;
uniform float u_shapeFrequency;
uniform float u_detailStrength;
uniform float u_brightness;
uniform float u_baseLight;
uniform float u_sunlightInfluence;
uniform float u_sunHighlight;
uniform float u_shadowStrength;
uniform float u_aerialPerspective;
uniform vec4 u_dayColor;
uniform vec4 u_nightColor;
uniform int u_steps;
uniform bool u_detail;
uniform bool u_hasSceneDepth;
uniform bool u_readGlobeDepth;
#ifdef CLOUD_FIELDS
uniform sampler2D u_temporalNoise;
uniform sampler2D u_atmosphere;
uniform sampler2D u_shadowMap;
uniform float u_shafts;
uniform int u_frameOffset;
#endif

in vec2 v_textureCoordinates;

vec3 rotateWithWind(vec3 p) {
    vec2 rotation = u_windRotation;
    return vec3(rotation.x * p.x + rotation.y * p.y, rotation.x * p.y - rotation.y * p.x, p.z);
}

vec3 noiseSlice(vec2 xy, float z) {
    vec2 atlasSize = vec2(textureSize(u_noiseAtlas, 0));
    vec2 tile = vec2(mod(z, 8.0), floor(z / 8.0));
    return texture(u_noiseAtlas, (tile * (atlasSize.x / 8.0) + 1.5 + xy) / atlasSize).rgb;
}

vec3 cloudNoise(vec3 p) {
    float size = float(textureSize(u_noiseAtlas, 0).x) / 8.0 - 2.0;
    vec3 cell = fract(p) * size;
    float slice = floor(cell.z);
    return mix(noiseSlice(cell.xy, slice), noiseSlice(cell.xy, mod(slice + 1.0, size)), fract(cell.z));
}

#ifdef CLOUD_FIELDS
vec3 advectLocal(vec3 p) {
#ifdef LOCAL_WIND
    vec3 up = normalize(p / (u_radiiKm * u_radiiKm));
    float longitude = atan(up.y, up.x);
    vec2 uv = vec2(longitude / czm_twoPi, asin(clamp(up.z, -1.0, 1.0)) / czm_pi) + 0.5;
    vec2 size = vec2(textureSize(u_windMap, 0));
    vec2 sampleUv = (uv * vec2(size.x, size.y - 1.0) + 0.5) / size;
    vec2 flow = (texture(u_windMap, sampleUv).rg * 255.0 - 128.0) * 0.5;
    float seam = clamp(uv.x * size.x - size.x + 1.0, 0.0, 1.0);
    if (seam > 0.0) {
        vec2 first = (texture(u_windMap, vec2(0.5 / size.x, sampleUv.y)).rg * 255.0 - 128.0) * 0.5;
        flow = mix(flow, first, seam);
    }
    vec3 east = vec3(-sin(longitude), cos(longitude), 0.0);
    vec3 velocity = flow.x * east + flow.y * cross(up, east);
    p -= velocity * (u_fieldTravel / 24.0) * smoothstep(0.0, 0.04, length(up.xy));
#endif
    return p;
}

// Sample in wind-relative Earth coordinates to avoid seams at the poles and dateline.
float orbitalBlend(float distanceKm) {
    float pixelKm = 2.0 * distanceKm * abs(czm_inverseProjection[0][0]) / czm_viewport.z;
    return smoothstep(5.0, 48.0, pixelKm);
}

vec2 sampleWeather(vec3 p, float distanceKm) {
    float regional = cloudNoise(p / 5350.0).b;
    float farWeight = orbitalBlend(distanceKm);
    float local = farWeight < 1.0 ? cloudNoise(p.zxy / 417.0).b : 0.5;
    if (farWeight > 0.0) local = mix(local, cloudNoise(p.zxy / 1940.0).b, farWeight);
    float variation = (regional - 0.5) * 0.92 + (local - 0.5) * 0.48;
    float cover = clamp(u_coverage + variation * 4.0 * u_coverage * (1.0 - u_coverage), 0.0, 1.0);
    float tower = smoothstep(0.23, 0.81, local * 0.65 + cover * 0.35);
    return vec2(cover, tower);
}

float cloudMatter(vec3 p, float h, float distanceKm, float segmentKm, vec2 weather, bool fineDetail) {
    float cover = weather.x;
    float tower = weather.y;
    if (cover < 0.04) return 0.0;
    float top = mix(0.38, 1.0, tower);
    float altitude = h / top;
    if (altitude >= 1.0) return 0.0;
    float profile = smoothstep(0.0, 0.1, altitude) *
        (1.0 - smoothstep(mix(0.68, 0.43, tower), 1.0, altitude));
    vec3 coord = p * u_shapeFrequency;
    if (u_turbulence > 0.0 && distanceKm < 145.0) {
        vec3 eddy = cloudNoise(p.yzx / 36.0 + vec3(0.0, u_travelKm * 0.032, 0.0)) - 0.5;
        coord += eddy * u_turbulence * 0.009 * (1.0 - smoothstep(40.0, 145.0, distanceKm));
    }
    // Fade octaves whose cells are smaller than the integration interval.
    float footprint = segmentKm * u_shapeFrequency * 8.0;
    float nearWeight = (1.0 - smoothstep(90.0, 950.0, distanceKm)) *
        (1.0 - smoothstep(0.45, 1.8, footprint * 13.3));
    float farWeight = orbitalBlend(distanceKm);
    float body = farWeight < 1.0 ? cloudNoise(coord).r : 0.5;
    if (farWeight > 0.0) body = mix(body, cloudNoise(coord / 6.7).r, farWeight);
    if (nearWeight > 0.0) {
        vec2 lobes = cloudNoise(coord.yzx * 13.3 + vec3(0.0, 0.0, h * 0.047)).rg;
        body = mix(body, lobes.r, 0.68 * nearWeight);
    }
    float edge = mix(0.93, 0.09, cover) + 0.21 * altitude * altitude - 0.095 * nearWeight;
    float matter = body - edge;
    if (matter <= -0.045) return 0.0;
    if (u_detail && distanceKm < 145.0) {
        // Blend unresolved noise toward its mean to preserve average erosion.
        float billowWeight = 1.0 - smoothstep(0.2, 1.25, footprint * 48.7);
        float wispWeight = 1.0 - smoothstep(0.2, 1.25, footprint * 154.3);
        float billows = 0.48;
        float wisps = 0.48;
        if (fineDetail && billowWeight > 0.0) billows = mix(0.48, cloudNoise(coord.zxy * 48.7).g, billowWeight);
        if (fineDetail && wispWeight > 0.0) wisps = mix(0.48, cloudNoise(coord * 154.3).g, wispWeight);
        float fade = 1.0 - smoothstep(30.0, 145.0, distanceKm);
        float erosion = (0.65 - billows) * 0.29 + (0.58 - wisps) * 0.14;
        matter -= max(-0.022, erosion) * fade * u_detailStrength;
    }
    return smoothstep(0.0, 0.135 + 0.12 * farWeight, matter) * profile;
}

vec2 intersectSphere(vec3 origin, vec3 direction, float radius);

// Integrate to the true cloud top. Limit grazing paths to the local weather cell.
float solarDepth(vec3 p, vec3 sun, vec2 weather, float distanceKm, float segmentKm, int samples) {
    vec3 scale = u_radiiKm.x / u_radiiKm;
    vec3 d = sun * scale;
    float radius = u_radiiKm.x + u_baseKm + u_thicknessKm;
    float exitKm = intersectSphere(p * scale, normalize(d), radius).y / length(d);
    float reach = clamp(exitKm, 0.0, 16.0);
    float previous = 0.0;
    float depth = 0.0;
    for (int j = 1; j <= samples; ++j) {
        float f = float(j) / float(samples);
        float endKm = reach * f * f;
        vec3 q = p + sun * (0.5 * (previous + endKm));
        float h = (length(q * scale) - u_radiiKm.x - u_baseKm) / u_thicknessKm;
        if (h > 1.0 || h < 0.0) break;
        float matter = cloudMatter(advectLocal(q), h, distanceKm, segmentKm, weather, false);
        depth += matter * u_density * 3.0 * (endKm - previous);
        if (depth > 12.0) break;
        previous = endKm;
    }
    return depth;
}

float phaseHG(float mu, float g) {
    float d = max(0.001, 1.0 + g * g - 2.0 * g * mu);
    return (1.0 - g * g) / (d * sqrt(d));
}

vec3 scatterLight(float h, float depth, float phase, float sunlight, vec3 sunColor) {
    // Higher orders lose directionality and attenuate more slowly inside the cloud.
    vec3 transmission = exp(-depth * vec3(1.0, 0.32, 0.09));
    float direct = transmission.x * (0.32 + phase);
    float diffuse = dot(transmission.yz, vec2(0.14, 0.12));
    vec3 ambient = mix(vec3(0.83, 0.89, 0.98), vec3(1.0), h) * (u_baseLight * 0.72 + h * 0.08);
    vec3 lit = ambient + sunColor * (direct + diffuse);
    // Roll off highlights before the low-resolution RGBA buffer clips them.
    lit = min(lit, vec3(0.78)) + 0.25 * (1.0 - exp(-4.0 * max(lit - 0.78, vec3(0.0))));
    return mix(vec3(mix(u_baseLight, 0.96, h)), lit, sunlight);
}
#endif

// Distances are in km. The perpendicular offset stays well conditioned near the limb.
vec2 intersectSphere(vec3 origin, vec3 direction, float radius) {
    vec3 offset = cross(origin, direction);
    float halfSpanSquared = radius * radius - dot(offset, offset);
    if (halfSpanSquared < 0.0) return vec2(1.0, -1.0);
    float center = -dot(origin, direction);
    float halfSpan = sqrt(halfSpanSquared);
    return vec2(center - halfSpan, center + halfSpan);
}

#ifdef CLOUD_FIELDS
float deckOpacity(vec3 origin, vec3 ray, vec3 axis, float surfaceKm, bool high, out float distanceKm);

// Trace from the visible surface through the actual cloud shell, in wind-relative km.
float groundShadow(vec3 surface, float distanceKm) {
    if (u_sunlightInfluence <= 0.0 || !u_readGlobeDepth) return 0.0;
    vec3 sun = rotateWithWind(czm_sunDirectionWC);
    vec3 axis = u_radiiKm.x / u_radiiKm;
    vec3 p = surface * axis;
    float altitude = length(p) - u_radiiKm.x;
    if (altitude < -0.5 || altitude >= max(8.5, u_baseKm + u_thicknessKm + 0.7) + 1.1) return 0.0;
    vec3 d = sun * axis;
    float scale = length(d);
    d /= scale;
    float elevation = dot(normalize(p), d);
    float intensity = u_sunlightInfluence * smoothstep(0.02, 0.24, elevation);
    // Fade out projected details before they become subpixel at orbital distances.
    intensity *= 1.0 - smoothstep(80.0, 420.0, distanceKm);
    if (intensity <= 0.0) return 0.0;

    float base = u_radiiKm.x + u_baseKm;
    float entry = max(0.0, intersectSphere(p, d, base).y / scale);
    float exitKm = intersectSphere(p, d, base + u_thicknessKm).y / scale;
    int samples = u_steps >= 40 ? 8 : 5;
    float stepKm = max(0.0, exitKm - entry) / float(samples);
    float depth = 0.0;
    for (int i = 0; i < samples && stepKm > 0.0; ++i) {
        vec3 q = surface + sun * (entry + (float(i) + 0.5) * stepKm);
        float h = (length(q * axis) - base) / u_thicknessKm;
        q = advectLocal(q);
        depth += cloudMatter(q, h, distanceKm, min(stepKm, 0.5), sampleWeather(q, distanceKm), false)
            * stepKm * u_density * 3.0;
        if (depth > 5.0) break;
    }
    // The same drifting decks occlude both the view ray and the sunlight.
    float transmission = exp(-depth);
    float distanceToDeck;
    if (transmission > 0.005 && u_stratus > 0.0)
        transmission *= 1.0 - deckOpacity(surface, sun, axis, 1.e6, false, distanceToDeck);
    if (transmission > 0.005 && u_cirrus > 0.0)
        transmission *= 1.0 - deckOpacity(surface, sun, axis, 1.e6, true, distanceToDeck);
    return intensity * (1.0 - transmission);
}

vec3 solarTint(float elevation, float altitudeKm) {
    vec2 uv = clamp(vec2((elevation + 0.1) / 1.1, altitudeKm / 24.0), 0.0, 1.0);
    vec3 transmission = texture(u_atmosphere, (uv * vec2(127.0, 63.0) + 0.5) / vec2(128.0, 64.0)).rgb;
    return mix(vec3(1.0), sqrt(transmission), u_aerialPerspective);
}

// Integrate only the lower atmosphere, excluding the camera's path through space.
vec3 aerialColor(vec3 color, vec3 position, vec3 ray, float distanceKm, float sunHeight, float mu) {
    vec3 normal = normalize(position / (u_radiiKm * u_radiiKm));
    float climb = max(0.0, -dot(normal, ray));
    float path = min(distanceKm, 8.0 / max(0.025, climb));
    float haze = u_aerialPerspective * (1.0 - exp(-0.012 * path));
    float sunset = 1.0 - smoothstep(0.0, 0.32, abs(sunHeight));
    float glow = sunset * pow(max(0.0, mu), 3.0) * u_sunlightInfluence;
    vec3 sky = mix(vec3(0.67, 0.80, 0.94), vec3(1.0, 0.72, 0.51), glow);
    sky = mix(u_nightColor.rgb * 0.62, sky, mix(1.0, smoothstep(-0.12, 0.16, sunHeight), u_sunlightInfluence));
    return mix(color, sky, haze);
}
#endif

float sceneDistance(vec2 uv, vec3 rayEC) {
    if (!u_hasSceneDepth) return 1.0e8;
    float depth = texture(depthTexture, uv).r;
    if (u_readGlobeDepth) {
        float globeDepth = czm_unpackDepth(texture(u_globeDepthTexture, uv));
        if (globeDepth > 0.0) depth = min(depth, globeDepth);
    }
    if (depth <= 0.0 || depth >= 1.0) return 1.0e8;
    vec2 windowPosition = uv * czm_viewport.zw + czm_viewport.xy;
    vec4 eyePosition = czm_windowToEyeCoordinates(windowPosition, depth);
    return (eyePosition.z / eyePosition.w) / (rayEC.z * 1000.0);
}

void marchCloud(vec3 origin, vec3 ray, vec3 scaledOrigin, vec3 scaledRay, vec2 span,
                int steps, float jitter, inout vec4 cloud, inout float distanceSum) {
    float spanLength = span.y - span.x;
    if (spanLength <= 0.0) return;

    vec3 midpoint = origin + ray * mix(span.x, span.y, 0.5);
    vec3 normal = normalize(midpoint / (u_radiiKm * u_radiiKm));
    vec3 sunDirection = rotateWithWind(czm_sunDirectionWC);
    float sunHeight = dot(normal, sunDirection);
    float day = smoothstep(-0.12, 0.32, sunHeight);
    float sunFade = mix(1.0, day, u_sunlightInfluence);
    vec3 tint = mix(u_nightColor.rgb, u_dayColor.rgb, sunFade) * u_brightness;
#ifdef CLOUD_FIELDS
    float sunlight = u_sunlightInfluence * smoothstep(-0.045, 0.12, sunHeight);
    vec3 sunColor = solarTint(sunHeight, u_baseKm + 0.5 * u_thicknessKm);
    if (u_cirrus > 0.0 && sunlight > 0.0 && sunHeight > 0.0) {
        float distanceToDeck;
        float cover = deckOpacity(midpoint, sunDirection, u_radiiKm.x / u_radiiKm,
                                  1.e6, true, distanceToDeck);
        sunColor *= 1.0 - cover * smoothstep(0.0,0.12,sunHeight);
    }
    float mu = clamp(dot(ray, sunDirection), -1.0, 1.0);
    float phase = u_sunHighlight * (0.24 * phaseHG(mu, 0.72) + 0.16 * phaseHG(mu, -0.25));
    int lightSteps = u_steps >= 40 ? 6 : (u_steps >= 26 ? 4 : 3);
    if (span.x > 145.0) lightSteps = 3;
    float depth = 0.0;
    float nextLightKm = -1.0;
    // Spend the extra samples only where the fine erosion field is visible.
    float nearSpan = 1.0 - smoothstep(25.0, 145.0, span.x);
    int count = steps + int(float(steps) * nearSpan + 0.5);
    float bias = 0.9 * smoothstep(10.0, 95.0, spanLength) * (1.0 - smoothstep(0.0, 75.0, span.x));
#else
    float forwardLight = pow(max(dot(ray, sunDirection), 0.0), 8.0) * day * u_sunlightInfluence * u_sunHighlight;
    int count = steps;
    float weather = cloudNoise(midpoint / 5100.0 + vec3(0.34, 0.73, 0.46)).r;
    float threshold = mix(0.99, 0.19, u_coverage) + (0.50 - weather) * 0.65;
    if (threshold >= 1.0) return;

    float detailAmplitude = 0.24 * u_detailStrength;
    float detailCutoff = -0.03 * max(1.0, u_detailStrength);
    float stepSize = max(spanLength / float(steps), u_thicknessKm * 0.075);
#endif
    float t = 0.0;
    float transmittance = 1.0 - cloud.a;
    float startAlpha = cloud.a;
    float weightedDistance = 0.0;
    vec3 radiance = vec3(0.0);
    for (int i = 0; i < count; ++i) {
        if (t >= spanLength || transmittance < 0.015) break;
#ifdef CLOUD_FIELDS
        // Concentrate samples near the eye on grazing rays through long cloud spans.
        float fraction = float(i + 1) / float(count);
        float segment = spanLength * mix(fraction, fraction * fraction, bias) - t;
        // Stratify along each ray without locking every step to the same screen pattern.
        float offset = fract(jitter + float(i) * 0.618033989);
#else
        float segment = min(stepSize, spanLength - t);
        float offset = jitter;
#endif
        float distanceKm = span.x + t + offset * segment;
        vec3 position = origin + ray * distanceKm;
        float height = length(scaledOrigin + scaledRay * distanceKm) - u_radiiKm.x;
        float h = clamp((height - u_baseKm) / u_thicknessKm, 0.0, 1.0);
#ifdef CLOUD_FIELDS
        vec3 localPosition = advectLocal(position);
        vec2 weather = sampleWeather(localPosition, distanceKm);
        float density = cloudMatter(localPosition, h, distanceKm, segment, weather, true) * u_density;
        t += segment;
#else
        vec2 shape = cloudNoise(position * u_shapeFrequency).rg;
        float edge = threshold + 0.13 * h * h - 0.045;
        float matter = shape.r - edge;
        if (matter < -0.08 && stepSize < 1.2) {
            t += 2.0 * stepSize;
            continue;
        }
        t += segment;
        if (matter <= detailCutoff) continue;

        // Only sample the small-scale erosion where the coarse field can contain cloud.
        float detailFade = 1.0 - smoothstep(30.0, 145.0, distanceKm);
        if (u_detail && detailFade > 0.0) {
            matter += (cloudNoise(position / 11.0).g - 0.55) * detailAmplitude * detailFade;
        }
        float profile = smoothstep(0.0, 0.15, h) * (1.0 - smoothstep(0.57, 1.0, h));
        float density = smoothstep(0.0, 0.22, matter) * profile * u_density;
#endif
        if (density < 0.003) continue;

        float alpha = 1.0 - exp(-density * segment * 3.0);
#ifdef CLOUD_FIELDS
        if (sunlight > 0.0 && distanceKm >= nextLightKm) {
            depth = solarDepth(position, sunDirection, weather, distanceKm, segment, lightSteps);
            nextLightKm = distanceKm + min(0.18, u_thicknessKm * 0.06);
        }
        vec3 light = scatterLight(h, depth, phase, sunlight, sunColor);
#else
        float light = clamp(mix(u_baseLight, 0.90, h) + 0.20 * shape.g + forwardLight, 0.0, 1.0);
#endif
        float weight = transmittance * alpha;
        weightedDistance += distanceKm * weight;
        radiance += min(tint * light, vec3(1.0)) * weight;
        transmittance *= 1.0 - alpha;
    }
    cloud.a = 1.0 - transmittance;
#ifdef CLOUD_FIELDS
    float opacity = cloud.a - startAlpha;
    distanceSum += weightedDistance;
    if (opacity > 0.0001 && u_aerialPerspective > 0.0) {
        float distanceKm = weightedDistance / opacity;
        radiance = opacity * aerialColor(radiance / opacity, origin + ray * distanceKm, ray,
                                        distanceKm, sunHeight, mu);
    }
#endif
    cloud.rgb += radiance;
}


#ifdef CLOUD_FIELDS
// Integrate the two thinner decks separately so empty gaps do not consume primary steps.
float deckOpacity(vec3 origin, vec3 ray, vec3 axis, float surfaceKm, bool high, out float distanceKm) {
    distanceKm = 0.0;
    float amount = high ? u_cirrus : u_stratus;
    if (amount <= 0.0) return 0.0;
    float base = high ? max(8.5, u_baseKm + u_thicknessKm + 0.7) : u_baseKm * 0.4;
    float thickness = high ? 1.1 : min(0.64, u_baseKm * 0.45);
    float radius = u_radiiKm.x + base;
    vec3 scaled = ray * axis;
    float scale = length(scaled);
    vec2 outer = intersectSphere(origin * axis, scaled / scale, radius + thickness) / scale;
    vec2 inner = intersectSphere(origin * axis, scaled / scale, radius) / scale;
    float start = max(0.0, outer.x);
    float stop = min(surfaceKm, outer.y);
    if (inner.y > start && inner.y > inner.x) {
        if (inner.x > start) stop = min(stop, inner.x);
        else start = inner.y;
    }
    if (stop <= start) return 0.0;
    float lengthKm = min(stop - start, 24.0);
    float density = 0.0;
    distanceKm = start + 0.5 * lengthKm;
    vec3 normal = normalize(origin + distanceKm * ray);
    vec3 drift = vec3(-normal.y, normal.x, 0.0) * u_travelKm * (high ? -0.55 : 0.35);
    for (int i = 0; i < 5; i++) {
        vec3 p = origin + ray * (start + (float(i) + 0.5) * lengthKm * 0.2);
        float h = clamp((length(p * axis) - radius) / thickness, 0.0, 1.0);
        p = advectLocal(p);
        vec3 q = (p + drift) / (high ? 230.0 : 105.0);
        if (high) q.z *= 4.0;
        float weather = cloudNoise((p + drift) / 870.0).b;
        float body = mix(cloudNoise(q).r, weather, 0.35);
        density += smoothstep(0.63 - 0.32 * amount, 0.86 - 0.32 * amount, body) * h * (1.0 - h);
    }
    float alpha = 1.0 - exp(-density * lengthKm * amount * (high ? 0.74 : 2.4));
    return alpha * smoothstep(0.0, 0.35, u_coverage) * (1.0 - smoothstep(500.0, 2400.0, distanceKm));
}

void deck(vec3 origin, vec3 ray, vec3 axis, float surfaceKm, bool high,
          inout vec4 cloud, inout float distanceSum) {
    float distanceKm;
    float alpha = deckOpacity(origin, ray, axis, surfaceKm, high, distanceKm);
    if (alpha <= 0.0) return;
    vec3 normal = normalize(origin + distanceKm * ray);
    float base = high ? max(8.5, u_baseKm + u_thicknessKm + 0.7) : u_baseKm * 0.4;
    float sun = dot(normal, rotateWithWind(czm_sunDirectionWC));
    vec3 tint = mix(u_nightColor.rgb, u_dayColor.rgb, mix(1.0, smoothstep(-0.1, 0.24, sun), u_sunlightInfluence));
    tint *= mix(vec3(1.0), solarTint(sun, base), u_sunlightInfluence * smoothstep(-0.04, 0.09, sun));
    vec3 color = min(vec3(1.0), tint * u_brightness * (high ? 1.0 : 0.76));
    if (!high && sun > 0.02) {
        // Start just above the low deck so it cannot occlude itself twice.
        vec3 p = origin + ray * distanceKm;
        vec3 top = p * ((u_radiiKm.x + base + min(0.64, u_baseKm * 0.45) + 0.01) / length(p * axis));
        color *= 1.0 - 0.45 * groundShadow(top, distanceKm);
    }
    if (distanceKm * cloud.a < distanceSum) {
        cloud *= 1.0 - alpha;
        distanceSum *= 1.0 - alpha;
    } else alpha *= 1.0 - cloud.a;
    cloud += vec4(color, 1.0) * alpha;
    distanceSum += alpha * distanceKm;
}
#endif

#ifdef CLOUD_FIELDS
// A common tangent frame for the two shadow cascades, including polar views.
mat3 tangentBasis(vec3 origin) {
    vec3 up = normalize(origin / u_radiiKm);
    vec3 east = abs(up.z) < 0.99999 ? normalize(vec3(-up.y, up.x, 0.0)) : vec3(1.0, 0.0, 0.0);
    return mat3(east, normalize(cross(up, east)), up);
}

#ifdef SHADOW_PASS
void main() {
    vec3 origin = czm_viewerPositionWC * 0.001;
    mat3 basis = tangentBasis(origin);
    vec3 anchor = basis[2] * u_radiiKm;
    out_FragColor = vec4(0.0);
    if (length(origin - anchor) > 420.0 || max(u_shadowStrength, u_shafts) <= 0.0) return;
    vec3 offset = basis * vec3(v_textureCoordinates * 2.0 - 1.0, 0.0);
    vec3 nearPoint = normalize((anchor + offset * 18.0) / u_radiiKm) * u_radiiKm;
    vec3 farPoint = normalize((anchor + offset * 160.0) / u_radiiKm) * u_radiiKm;
    out_FragColor = vec4(groundShadow(rotateWithWind(nearPoint), length(nearPoint - origin)),
                         groundShadow(rotateWithWind(farPoint), length(farPoint - origin)), 0.0, 1.0);
}
#else
vec2 filteredShadow(vec2 uv) {
    vec2 size = vec2(textureSize(u_shadowMap, 0));
    vec2 pixel = uv * size - 0.5;
    vec2 f = fract(pixel);
    vec2 c = (floor(pixel) + 0.5) / size;
    vec2 d = 1.0 / size;
    return mix(mix(texture(u_shadowMap, c).rg, texture(u_shadowMap, c + vec2(d.x, 0)).rg, f.x),
               mix(texture(u_shadowMap, c + vec2(0, d.y)).rg, texture(u_shadowMap, c + d).rg, f.x), f.y);
}

float shadowAt(vec3 point, mat3 basis) {
    vec3 sun = czm_sunDirectionWC;
    float height = (length(point / u_radiiKm) - 1.0) * u_radiiKm.x;
    // Intersect the receiver's light ray with the ellipsoid behind it.
    vec3 axis = u_radiiKm.x / u_radiiKm;
    vec3 scaled = sun * axis;
    float elevation = dot(normalize(point * axis), normalize(scaled));
    float b = (u_radiiKm.x + height) * elevation;
    float c = max(height, 0.0) * (2.0 * u_radiiKm.x + height);
    float travel = c / max(0.001, b + sqrt(max(0.0, b*b-c)));
    vec3 ground = point - sun * (travel / length(scaled));
    vec3 delta = ground - basis[2] * u_radiiKm;
    vec2 xy = vec2(dot(delta, basis[0]), dot(delta, basis[1]));
    float radius = max(abs(xy.x), abs(xy.y));
    if (radius >= 160.0) return 0.0;
    float farShadow = filteredShadow(0.5 + xy / 320.0).g;
    if (radius >= 18.0) return farShadow * (1.0 - smoothstep(130.0, 160.0, radius));
    return mix(filteredShadow(0.5 + xy / 36.0).r, farShadow, smoothstep(12.0, 18.0, radius));
}

void shafts(vec3 origin, vec3 ray, mat3 basis, float surfaceKm, inout vec4 cloud, inout float distanceSum) {
    float elevation = dot(basis[2], czm_sunDirectionWC);
    float altitude = length(origin - basis[2] * u_radiiKm);
    if (u_shafts <= 0.0 || u_sunlightInfluence <= 0.0 || elevation < 0.025 || altitude >= u_baseKm) return;
    float reach = min(min(surfaceKm, 26.0), (u_baseKm - altitude) / max(0.01, dot(ray, basis[2])));
    float mu = max(0.0, dot(ray, czm_sunDirectionWC));
    float amount = u_shafts * smoothstep(0.025, 0.16, elevation) * u_sunlightInfluence * pow(mu, 4.0);
    if (amount < 0.001 || reach <= 0.0) return;
    float lit = 0.0;
    for (int i = 0; i < 10; ++i) {
        vec3 p = origin + ray * reach * ((float(i) + 0.5) * 0.1);
        lit += 1.0 - shadowAt(p, basis);
    }
    float opacity = amount * (1.0 - exp(-0.045 * reach)) * lit * 0.1;
    cloud = mix(cloud, vec4(solarTint(elevation, altitude), 1.0), opacity);
    distanceSum = mix(distanceSum, 0.5 * reach, opacity);
}
#endif
#endif

#ifndef SHADOW_PASS
void main() {
    out_FragColor = vec4(0.0);
    if (u_coverage <= 0.0) return;

    vec2 uv = v_textureCoordinates;
    vec3 rayEC = normalize((czm_inverseProjection * vec4(uv * 2.0 - 1.0, 1.0, 1.0)).xyz);
    vec3 ray = mat3(czm_inverseView) * rayEC;
    vec3 origin = czm_viewerPositionWC * 0.001;
    vec3 axisScale = u_radiiKm.x / u_radiiKm;
    vec3 scaledOrigin = origin * axisScale;
    vec3 scaledRay = ray * axisScale;
    float scale = length(scaledRay);
    vec3 direction = scaledRay / scale;
    float surfaceKm = sceneDistance(uv, rayEC);
    // Fall back to the near ellipsoid hit when the globe depth is cleared or unavailable.
    if (u_readGlobeDepth && length(scaledOrigin) >= u_radiiKm.x - 0.02) {
        vec2 ground = intersectSphere(scaledOrigin, direction, u_radiiKm.x) / scale;
        if (ground.x >= 0.0 && ground.y > ground.x) {
            surfaceKm = min(surfaceKm, ground.x);
#ifdef CLOUD_FIELDS
            // At orbit a depth texel may be kilometres off this reduced-resolution ray.
            // Snap subpixel discrepancies to the analytic surface, keeping nearer geometry.
            float pixelKm = ground.x * abs(czm_inverseProjection[0][0]) / float(textureSize(depthTexture, 0).x);
            float gap = ground.x - surfaceKm;
            float snap = smoothstep(0.5, 4.0, pixelKm) * (1.0 - smoothstep(2.0, 4.0, gap / max(pixelKm, 0.001)));
            surfaceKm = mix(surfaceKm, ground.x, snap);
#endif
        }
    }
#ifdef CLOUD_FIELDS
    // A shadow only attenuates the background. Keep it even for rays below the clouds.
    float shadow = 0.0;
    mat3 basis = tangentBasis(origin);
    if (u_shadowStrength > 0.0 && surfaceKm > 0.0 && surfaceKm < 420.0) {
        vec3 point = origin + ray * surfaceKm;
        float height = (length(point / u_radiiKm) - 1.0) * u_radiiKm.x;
        float lowestBase = u_baseKm * (u_stratus > 0.0 ? 0.4 : 1.0);
        shadow = u_shadowStrength * (height >= lowestBase ? groundShadow(rotateWithWind(point), surfaceKm) : shadowAt(point, basis));
    }
#endif
    float outerRadius = u_radiiKm.x + u_baseKm + u_thicknessKm;
    vec2 outer = intersectSphere(scaledOrigin, direction, outerRadius) / scale;
    float start = max(0.0, outer.x);

    vec2 inner = intersectSphere(scaledOrigin, direction, u_radiiKm.x + u_baseKm) / scale;
    bool hitsInner = inner.y > max(start, inner.x);
    float stop = min(outer.y, surfaceKm);

    vec2 first = vec2(start, hitsInner ? min(stop, inner.x) : stop);
    vec2 second = vec2(max(start, inner.y), stop);
    bool hasFirst = first.y > first.x;
    bool hasSecond = hitsInner && second.y > second.x;
    int firstSteps = u_steps;
    if (hasFirst && hasSecond) {
        float ratio = (first.y - first.x) / ((first.y - first.x) + (second.y - second.x));
        firstSteps = int(clamp(float(u_steps) * ratio, 4.0, float(u_steps - 4)));
    }

#ifdef CLOUD_FIELDS
    ivec2 noisePixel = ivec2(gl_FragCoord.xy) % 16;
    noisePixel.y += 16 * u_frameOffset;
    float jitter = texelFetch(u_temporalNoise, noisePixel, 0).r;
#else
    float jitter = 0.32 + 0.36 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
#endif
    vec3 advectedOrigin = rotateWithWind(origin);
    vec3 advectedRay = rotateWithWind(ray);
    vec4 cloud = vec4(0.0);
    float distanceSum = 0.0;
    if (hasFirst) {
        marchCloud(advectedOrigin, advectedRay, scaledOrigin, scaledRay, first, firstSteps, jitter, cloud, distanceSum);
    }
    if (hasSecond && cloud.a < 0.985) {
        int remainingSteps = hasFirst ? u_steps - firstSteps : u_steps;
        marchCloud(advectedOrigin, advectedRay, scaledOrigin, scaledRay, second, remainingSteps, jitter, cloud, distanceSum);
    }
#ifdef CLOUD_FIELDS
    deck(advectedOrigin, advectedRay, axisScale, surfaceKm, false, cloud, distanceSum);
    deck(advectedOrigin, advectedRay, axisScale, surfaceKm, true, cloud, distanceSum);
    shafts(origin, ray, basis, surfaceKm, cloud, distanceSum);
    float visibleShadow = (1.0 - cloud.a) * shadow;
    cloud.a += visibleShadow;
#ifdef CLOUD_DISTANCE
    // RGBA32F holds quantized R/G in one channel, leaving room for distance in km.
    float distanceKm = (distanceSum + visibleShadow * surfaceKm) / max(0.001, cloud.a);
    vec3 bytes = floor(clamp(cloud.rgb, 0.0, 1.0) * 255.0 + 0.5);
    cloud = vec4(bytes.r * 256.0 + bytes.g, bytes.b, distanceKm, cloud.a);
#endif
#endif
    out_FragColor = cloud;
}
#endif
