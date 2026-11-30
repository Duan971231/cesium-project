import {
  BoxGeometry,
  BoxOutlineGeometry,
  CallbackProperty,
  Cartesian2,
  Cartesian3,
  Color,
  ColorGeometryInstanceAttribute,
  ConeEmitter,
  EllipseGeometry,
  EllipsoidSurfaceAppearance,
  GeometryInstance,
  GroundPrimitive,
  HeightReference,
  ImageMaterialProperty,
  Material,
  Math as CesiumMath,
  Matrix4,
  ParticleSystem,
  PerInstanceColorAppearance,
  PolygonGeometry,
  PolygonHierarchy,
  Primitive,
  type Scene,
  Transforms,
  UrlTemplateImageryProvider,
  type Viewer,
} from 'cesium'

import { attachAnimatedMaterial } from '@/modules/effects/attachAnimatedMaterial'
import { addImageryOverlay } from '@/modules/map/addImageryOverlay'
import { animateScene } from '@/modules/map/animateScene'
import { attachPrimitive } from '@/modules/map/attachPrimitive'

import { referenceAsset } from './sampleLocation'

export function addReferenceSatellite(scene: Scene) {
  return addImageryOverlay(
    scene,
    new UrlTemplateImageryProvider({
      url: 'https://webst01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
      minimumLevel: 1,
      maximumLevel: 18,
    }),
  )
}

// Cesium5_2_7Radar.vue rotates a texture inside a 300 m circle.
export function createReferenceSweep(viewer: Viewer, center: Cartesian3) {
  const scene = viewer.scene
  let time = 0
  let speed = 240
  const entity = viewer.entities.add({
    position: center,
    ellipse: {
      semiMajorAxis: 300,
      semiMinorAxis: 300,
      height: 0,
      heightReference: HeightReference.CLAMP_TO_GROUND,
      material: new ImageMaterialProperty({
        image: referenceAsset('images/color.png'),
        color: new Color(1, 0, 0, 0.7),
        transparent: true,
      }),
      outline: true,
      outlineWidth: 2,
      outlineColor: Color.YELLOW,
      stRotation: new CallbackProperty(() => CesiumMath.toRadians(time % 360), false),
    },
  })
  const animate = animateScene(scene, (delta) => (time += delta * speed))
  animate(true)
  return {
    setSpeed(value: number) {
      speed = value * 240
      animate(speed !== 0)
    },
    destroy() {
      animate(false)
      if (viewer.isDestroyed()) return
      viewer.entities.remove(entity)
      scene.requestRender()
    },
  }
}

// Cesium2_4_2BoxGeometry.vue places a solid stack and an outline stack side by side.
export function createReferenceBoxes(scene: Scene, outline = false) {
  const dimensions = new Cartesian3(18_000, 18_000, 18_000)
  const levels = [
    { height: 1000, alpha: 1 },
    { height: 25_000, alpha: 0.5 },
    { height: 50_000, alpha: 0.1 },
  ]
  const instances = levels.map(
    ({ height, alpha }) =>
      new GeometryInstance({
        geometry: outline
          ? BoxOutlineGeometry.fromDimensions({ dimensions })
          : BoxGeometry.fromDimensions({
              dimensions,
              vertexFormat: PerInstanceColorAppearance.VERTEX_FORMAT,
            }),
        modelMatrix: Transforms.eastNorthUpToFixedFrame(
          Cartesian3.fromDegrees(outline ? 118 : 119, 37, height),
        ),
        attributes: {
          color: ColorGeometryInstanceAttribute.fromColor(Color.RED.withAlpha(alpha)),
        },
      }),
  )

  return attachPrimitive(
    scene,
    new Primitive({
      geometryInstances: instances,
      appearance: new PerInstanceColorAppearance(
        outline
          ? {
              flat: true,
              translucent: true,
              renderState: { lineWidth: Math.min(4, scene.maximumAliasedLineWidth) },
            }
          : { translucent: true, closed: true },
      ),
    }),
  )
}

// Cesium6_1_6RunPolyline.vue constructs textured strips at a fixed altitude.
export function createReferenceFlowingStrip(
  scene: Scene,
  coordinates: number[],
  image: string,
  speed: number,
) {
  const material = new Material({
    translucent: true,
    fabric: {
      uniforms: { color: Color.WHITE, image, time: 0 },
      source: `czm_material czm_getMaterial(czm_materialInput materialInput) {
        czm_material material = czm_getDefaultMaterial(materialInput);
        vec2 st = materialInput.st;
        vec4 imageColor = texture(image, vec2(fract(st.s - time), st.t));
        material.alpha = imageColor.a * color.a;
        material.diffuse = 0.5 * (imageColor.rgb + color.rgb);
        return material;
      }`,
    },
  })
  const geometry = new PolygonGeometry({
    polygonHierarchy: new PolygonHierarchy(Cartesian3.fromDegreesArrayHeights(coordinates)),
    vertexFormat: EllipsoidSurfaceAppearance.VERTEX_FORMAT,
    perPositionHeight: true,
  })
  return attachAnimatedMaterial(
    scene,
    new Primitive({
      geometryInstances: new GeometryInstance({ geometry }),
      appearance: new EllipsoidSurfaceAppearance({ material, aboveGround: true, flat: true }),
    }),
    material,
    speed,
  )
}

// Cesium6_1_5CircleWove.vue uses four yellow waves on a 1 km ellipse.
export function createReferenceRipple(scene: Scene) {
  const material = new Material({
    translucent: true,
    fabric: {
      uniforms: { color: Color.fromCssColorString('#FFCB33'), time: 0, count: 4, gradient: 1 },
      source: `czm_material czm_getMaterial(czm_materialInput materialInput) {
        czm_material material = czm_getDefaultMaterial(materialInput);
        material.diffuse = 1.5 * color.rgb;
        float distanceFromCenter = distance(materialInput.st, vec2(0.5));
        if (distanceFromCenter > 0.5) discard;
        float interval = 0.5 / count;
        float phase = fract(time) / count;
        float alpha = 0.0;
        for (int i = 0; i <= 9; i++) {
          if (float(i) <= count) {
            float offset = interval * float(i) - distanceFromCenter + phase;
            if (offset > 0.0 && offset < 2.0 * interval) {
              alpha = max(alpha, 1.0 - abs(1.0 - offset / interval));
            }
          }
        }
        material.alpha = pow(alpha, gradient) * color.a;
        return material;
      }`,
    },
  })
  return attachAnimatedMaterial(
    scene,
    new Primitive({
      geometryInstances: new GeometryInstance({
        geometry: new EllipseGeometry({
          center: Cartesian3.fromDegrees(116.36485552299206, 39.99754814959118),
          semiMajorAxis: 1000,
          semiMinorAxis: 1000,
          height: 10,
          vertexFormat: EllipsoidSurfaceAppearance.VERTEX_FORMAT,
        }),
      }),
      appearance: new EllipsoidSurfaceAppearance({ material, flat: true, aboveGround: true }),
    }),
    material,
    1 / 3,
  )
}

// Cesium4_1_6WaterMaterail.vue, with the original Water fabric and normal map.
export function createReferenceWater(scene: Scene) {
  const material = new Material({
    fabric: {
      type: 'Water',
      uniforms: {
        baseWaterColor: new Color(0.2, 0.3, 0.6, 1),
        normalMap: referenceAsset('waterNormals.jpg'),
        frequency: 1000,
        animationSpeed: 0.01,
        amplitude: 10,
        blendColor: new Color(0, 0.1, 0.2, 0.5),
        specularIntensity: 0.5,
      },
    },
  })
  const handle = attachPrimitive(
    scene,
    new GroundPrimitive({
      allowPicking: false,
      geometryInstances: new GeometryInstance({
        geometry: new PolygonGeometry({
          polygonHierarchy: new PolygonHierarchy(
            Cartesian3.fromDegreesArray([90, 30, 91, 30, 91, 29, 90, 29]),
          ),
          vertexFormat: EllipsoidSurfaceAppearance.VERTEX_FORMAT,
        }),
      }),
      appearance: new EllipsoidSurfaceAppearance({ material }),
    }),
  )
  const animate = animateScene(scene, () => {})
  animate(true)
  return {
    setSpeed(value: number) {
      material.uniforms['animationSpeed'] = value * 0.01
      animate(value !== 0)
      if (!scene.isDestroyed()) scene.requestRender()
    },
    destroy() {
      animate(false)
      handle.destroy()
      if (!material.isDestroyed()) material.destroy()
    },
  }
}

// FireEffect.ts uses a textured ConeEmitter, not point sprites.
export function createReferenceFire(viewer: Viewer) {
  const { scene, clock } = viewer
  const previousAnimation = clock.shouldAnimate
  const particleSystem = new ParticleSystem({
    image: referenceAsset('images/fire.png'),
    startColor: Color.WHITE,
    endColor: new Color(0.5, 0, 0, 0),
    startScale: 0,
    endScale: 10,
    minimumParticleLife: 1,
    maximumParticleLife: 6,
    minimumSpeed: 1,
    maximumSpeed: 4,
    imageSize: new Cartesian2(25, 25),
    emissionRate: 5,
    lifetime: 16,
    loop: true,
    sizeInMeters: true,
    emitter: new ConeEmitter(CesiumMath.toRadians(45)),
    modelMatrix: Transforms.eastNorthUpToFixedFrame(Cartesian3.fromDegrees(-117.16, 32.71)),
    emitterModelMatrix: Matrix4.fromTranslation(new Cartesian3(-4, 0, 1.4)),
  })
  const handle = attachPrimitive(scene, particleSystem)
  clock.shouldAnimate = true
  const animate = animateScene(scene, () => {})
  animate(true)
  return {
    destroy() {
      animate(false)
      handle.destroy()
      if (!viewer.isDestroyed()) clock.shouldAnimate = previousAnimation
    },
  }
}
