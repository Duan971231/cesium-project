const float gridRadius = 6378137.0;
const float gridEccentricitySquared = 0.0066943799901413165;
const float gridLatitudeLimit = 1.4844222297453324;
const float gridSqrt3 = 1.7320508075688772;

// Cesium supplies the surface depth. Keep the displacement relative to a nearby
// cartographic anchor so that global coordinates do not quantize close-up lines.
vec2 gridGlobeOffset(vec3 offset) {
    float sinLon = sin(gridAnchor.x);
    float cosLon = cos(gridAnchor.x);
    float sinLat = sin(gridAnchor.y);
    float cosLat = cos(gridAnchor.y);
    float radial = dot(vec2(cosLon, sinLon), offset.xy);
    float east = dot(vec2(-sinLon, cosLon), offset.xy);
    float horizontal = gridAnchor.w + radial;
    float horizontalLength = length(vec2(horizontal, east));
    float deltaRadius = horizontal >= 0.0
        ? radial + east * east / max(horizontalLength + horizontal, 0.000001)
        : horizontalLength - gridAnchor.w;
    float deltaZ = offset.z / (1.0 - gridEccentricitySquared);
    float deltaLat = atan(cosLat * deltaZ - sinLat * deltaRadius,
        gridAnchor.z + cosLat * deltaRadius + sinLat * deltaZ);

    // Refine geodetic latitude using the ellipsoid normal at the terrain point.
    for (int i = 0; i < 2; ++i) {
        float sinDifference = 2.0 * cos(gridAnchor.y + deltaLat * 0.5) * sin(deltaLat * 0.5);
        float sinPoint = sinLat + sinDifference;
        float pointNormal = inversesqrt(1.0 - gridEccentricitySquared * sinPoint * sinPoint);
        float anchorNormal = gridAnchor.z / gridRadius;
        float normalDifference = gridEccentricitySquared * sinDifference * (sinPoint + sinLat);
        normalDifference *= pointNormal * pointNormal * anchorNormal * anchorNormal
            / (pointNormal + anchorNormal);
        deltaZ = offset.z + gridEccentricitySquared * gridRadius
            * (pointNormal * sinDifference + normalDifference * sinLat);
        deltaLat = atan(cosLat * deltaZ - sinLat * deltaRadius,
            gridAnchor.z + cosLat * deltaRadius + sinLat * deltaZ);
    }
    return vec2(atan(east, horizontal), deltaLat);
}

float gridMercatorOffset(float deltaLat) {
    float sinLat = sin(gridAnchor.y);
    float cosLat = cos(gridAnchor.y);
    float sinDifference = 2.0 * cos(gridAnchor.y + deltaLat * 0.5) * sin(deltaLat * 0.5);
    float ratio = clamp(sinDifference / (cosLat * cosLat - sinLat * sinDifference), -0.99999994, 0.99999994);
    return abs(ratio) < 0.01
        ? ratio * (1.0 + ratio * ratio / 3.0)
        : 0.5 * log((1.0 + ratio) / (1.0 - ratio));
}

vec3 gridHexNormals(vec2 position) {
    float diagonalX = position.x * gridSqrt3 * 0.5;
    return vec3(position.y, diagonalX + position.y * 0.5, diagonalX - position.y * 0.5);
}

float gridHexAlpha(vec2 position, vec3 pixelSize, float side) {
    // Find the closest of two staggered lattices of flat-top hexagon centers.
    vec2 period = vec2(3.0, gridSqrt3);
    vec2 repeat = position / period;
    vec2 a = (fract(repeat + 0.5) - 0.5) * period;
    vec2 b = (fract(repeat) - 0.5) * period;
    vec2 cell = dot(a, a) <= dot(b, b) ? a : b;
    vec3 distance = vec3(gridSqrt3 * 0.5) - abs(gridHexNormals(cell));
    float halfWidth = gridLineWidth * 0.5;
    vec3 coverage = 1.0 - smoothstep(halfWidth - 0.5, halfWidth + 0.5, distance * side / pixelSize);
    coverage *= smoothstep(vec3(2.0), vec3(6.0), gridSqrt3 * side / pixelSize);
    return max(coverage.x, max(coverage.y, coverage.z));
}

float gridLayerAlpha(vec2 position, vec3 pixelSize, vec2 lonLat, vec4 layer, vec4 bounds, float wrapOffset) {
    bool west = lonLat.x >= bounds.x;
    bool east = lonLat.x <= bounds.z;
    bool inLongitude = bounds.x <= bounds.z ? west && east : west || east;
    if (layer.y == 0.0 || !inLongitude || lonLat.y < bounds.y || lonLat.y > bounds.w) {
        return 0.0;
    }

    vec2 local = (position + layer.zw - vec2(wrapOffset, 0.0)) / layer.x;
    if (gridHexagonal) return gridHexAlpha(local, pixelSize, layer.x) * layer.y;

    vec2 distance = abs(fract(local + 0.5) - 0.5) * layer.x;
    vec2 distancePx = distance / pixelSize.xy;
    float halfWidth = gridLineWidth * 0.5;
    vec2 coverage = 1.0 - smoothstep(halfWidth - 0.5, halfWidth + 0.5, distancePx);
    // Fade each axis independently when the projected cell is only a few pixels wide.
    coverage *= smoothstep(vec2(2.0), vec2(6.0), layer.x / pixelSize.xy);
    return max(coverage.x, coverage.y) * layer.y;
}

czm_material czm_getMaterial(czm_materialInput materialInput) {
    czm_material material = czm_getDefaultMaterial(materialInput);
    material.diffuse = gridColor.rgb;
    material.alpha = 0.0;

    #ifdef GRID_PLANAR_2D
        // Geometry supplies eye coordinates in both wrapped 2D viewports.
        vec3 offset = czm_inverseViewRotation * -materialInput.positionToEyeEC;
        float depth = 1.0;
    #else
        vec2 screen = (gl_FragCoord.xy - czm_viewport.xy) / czm_viewport.zw;
        vec2 depthSize = vec2(textureSize(czm_globeDepthTexture, 0));
        float depth = czm_unpackDepth(texture(czm_globeDepthTexture, gl_FragCoord.xy / depthSize));
        vec4 eye = czm_screenToEyeCoordinates(screen, depth);
        vec3 offset = czm_inverseViewRotation * (eye.xyz / eye.w);
    #endif
    vec2 delta;
    if (czm_sceneMode == czm_sceneMode3D) {
        delta = gridGlobeOffset(gridCameraOffset + offset);
    } else {
        // Cesium's GeographicProjection uses (height, east, north) in scene coordinates.
        vec2 planeDelta = offset.yz + (czm_viewerPositionWC.yz - gridPlaneAnchor);
        delta = planeDelta / gridRadius;
    }

    vec2 lonLat = gridAnchor.xy + delta;
    float deltaLat = clamp(delta.y, -gridLatitudeLimit - gridAnchor.y, gridLatitudeLimit - gridAnchor.y);
    // Use equal angular scales for hexagons on Cesium's geographic map plane.
    float gridY = gridGeographic ? deltaLat : gridMercatorOffset(deltaLat);
    vec2 position = gridRadius * vec2(delta.x, gridY);
    vec2 dx = dFdx(position);
    vec2 dy = dFdy(position);
    vec3 pixelSize = gridHexagonal
        ? abs(gridHexNormals(dx)) + abs(gridHexNormals(dy))
        : vec3(abs(dx) + abs(dy), 1.0);
    pixelSize = max(pixelSize, vec3(0.00001));
    if (depth <= 0.0 || abs(lonLat.y) > gridLatitudeLimit) return material;

    // Wrap the phase after measuring derivatives so the antimeridian does not blur.
    float wraps = floor((lonLat.x + czm_pi) / czm_twoPi);
    lonLat.x -= wraps * czm_twoPi;

    for (int i = 0; i < 4; ++i) {
        material.alpha = max(material.alpha, gridLayerAlpha(position, pixelSize, lonLat, gridLayersA[i], gridBoundsA[i], gridWrapA[i] * wraps));
        material.alpha = max(material.alpha, gridLayerAlpha(position, pixelSize, lonLat, gridLayersB[i], gridBoundsB[i], gridWrapB[i] * wraps));
    }
    return material;
}
