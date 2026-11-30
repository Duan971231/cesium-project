import { createGuid, PostProcessStage, type Scene } from 'cesium'

import { animateScene } from '@/modules/map/animateScene'

export type WeatherEffect = 'rain' | 'snow' | 'fog'

// Rain and layered snow follow the reference project's weathEffect.ts shader.
const shader = `
  uniform sampler2D colorTexture;
  uniform sampler2D depthTexture;
  uniform float time;
  uniform float strength;
  uniform int effect;
  in vec2 v_textureCoordinates;

  float snow(vec2 uv, float scale) {
    float weight = 1.0 - smoothstep(0.0, 1.0, -uv.y * (scale / 10.0));
    uv += time / scale;
    uv.y += time * 2.0 / scale;
    uv.x += sin(uv.y + time * 0.5) / scale;
    uv *= scale;
    vec2 cell = floor(uv);
    vec2 offset = fract(uv);
    vec2 seed = (cell + scale) * mat2(7.0, 3.0, 6.0, 5.0);
    vec2 point = 0.5 + 0.35 * sin(11.0 * fract(sin(seed) * 5.0));
    return smoothstep(0.0, max(0.0001, length(point - offset)), sin(offset.x + offset.y) * 0.01) * weight;
  }

  void main() {
    vec4 base = texture(colorTexture, v_textureCoordinates);
    vec2 viewport = czm_viewport.zw;
    vec2 uv = (gl_FragCoord.xy * 2.0 - viewport) / min(viewport.x, viewport.y);
    vec3 color = vec3(1.0);
    float amount = 0.0;
    if (effect == 0) {
      float s = sin(-0.4);
      float c = cos(-0.4);
      uv = mat2(c, -s, s, c) * uv;
      uv *= length(uv + vec2(0.0, 4.9)) * 0.3 + 1.0;
      float seed = fract(sin(floor(uv.x * 100.0) * 133.3) * 13.13);
      float velocity = 1.0 - sin(seed * 2.0);
      float streak = clamp(abs(sin(20.0 * time * velocity + uv.y * (5.0 / (2.0 + velocity)))) - 0.95, 0.0, 1.0);
      color = vec3(0.6, 0.7, 0.8) * velocity * streak * 20.0;
      amount = length(color) * 0.5;
    } else if (effect == 1) {
      amount = 0.5 * (snow(uv, 10.0) + snow(uv, 8.0) + snow(uv, 6.0) + snow(uv, 5.0));
    } else {
      float depth = czm_readDepth(depthTexture, v_textureCoordinates);
      vec4 eye = czm_windowToEyeCoordinates(gl_FragCoord.xy, depth);
      float distanceMeters = length(eye.xyz / max(abs(eye.w), 0.000001));
      color = vec3(0.8);
      amount = depth >= 1.0 ? 0.30 : 0.72 * (1.0 - exp(-distanceMeters * 0.00045));
    }
    out_FragColor = vec4(mix(base.rgb, color, clamp(amount * strength, 0.0, 1.0)), base.a);
  }
`

export function createWeatherEffect(scene: Scene, kind: WeatherEffect, strength = 0.65) {
  const effects = { rain: 0, snow: 1, fog: 2 } as const
  let activeKind = kind
  let intensity = Math.max(0, Math.min(1, strength))
  let time = 0
  let destroyed = false
  let visible = true
  const stage = scene.postProcessStages.add(
    new PostProcessStage({
      name: `weather-${createGuid()}`,
      fragmentShader: shader,
      uniforms: {
        time: () => time,
        strength: () => intensity,
        effect: () => effects[activeKind],
      },
    }),
  )
  const animate = animateScene(scene, (delta) => (time += delta))
  function update() {
    animate(visible && activeKind !== 'fog' && intensity > 0)
    scene.requestRender()
  }
  update()
  return {
    setKind(value: WeatherEffect) {
      if (destroyed || scene.isDestroyed()) return
      activeKind = value
      update()
    },
    setStrength(value: number) {
      if (destroyed || scene.isDestroyed() || !Number.isFinite(value)) return
      intensity = Math.max(0, Math.min(1, value))
      update()
    },
    setVisible(enabled: boolean) {
      if (destroyed || scene.isDestroyed()) return
      visible = enabled
      stage.enabled = enabled
      update()
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      animate(false)
      if (scene.isDestroyed()) return
      scene.postProcessStages.remove(stage)
      scene.requestRender()
    },
  }
}
