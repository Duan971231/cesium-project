import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 4-2-1 视频纹理 · component/Four/Cesium4_2_1Video.vue */
export default async function start(
  viewer: Cesium.Viewer,
  signal?: AbortSignal,
  source = import.meta.env.BASE_URL + 'demos/video.mp4',
) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()
    const video = document.createElement('video')
    video.crossOrigin = 'anonymous'
    video.muted = true
    video.loop = true
    video.playsInline = true
    scope.own(() => {
      video.pause()
      video.removeAttribute('src')
      video.load()
    })
    video.src = source
    await video.play()
    scope.check()
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(113.5, 35.5, 700000),
      orientation: { heading: 0, pitch: Cesium.Math.toRadians(-70), roll: 0 },
    })
    scope.addEntity({
      polygon: {
        hierarchy: Cesium.Cartesian3.fromDegreesArray([
          115.0, 35.0, 115.0, 36.0, 114.0, 36.0, 114.0, 35.0,
        ]),
        material: new Cesium.ImageMaterialProperty({
          image: video,
        }),
        //   stRotation: Math.PI / 2,
      },
    })

    const lt = [
      116.0, 35.0, 0, 116.0, 35, 100000, 115.0, 35.0, 100000, 115.0, 35.0, 0, 116.0, 35.0, 0,
    ]

    scope.addEntity({
      polygon: {
        hierarchy: Cesium.Cartesian3.fromDegreesArrayHeights(lt),
        material: new Cesium.ImageMaterialProperty({
          image: video,
        }),
        perPositionHeight: true,
      },
    })

    // primitive 创建
    const polygon = new Cesium.GeometryInstance({
      geometry: new Cesium.PolygonGeometry({
        polygonHierarchy: new Cesium.PolygonHierarchy(
          Cesium.Cartesian3.fromDegreesArray([112.0, 35.0, 112.0, 36.0, 111.0, 36.0, 111.0, 35.0]),
        ),
      }),
    })

    // 3. create extruded polygon
    const extrudedPolygon = new Cesium.GeometryInstance({
      geometry: new Cesium.PolygonGeometry({
        polygonHierarchy: new Cesium.PolygonHierarchy(
          Cesium.Cartesian3.fromDegreesArrayHeights([
            113.0, 35.0, 0, 113.0, 35.05, 100000, 112.0, 35.05, 100000, 112.0, 35.0, 0, 113.0, 35.0,
            0,
          ]),
        ),
        //   extrudedHeight: 1000,
        //   extrudedHeight: undefined,
        perPositionHeight: true,
        //   vertexFormat: Cesium.VertexFormat.ALL, // 必须包含纹理坐标
        //   //   stRotation: Math.PI / 2,
        //   // height: 0,
      }),
    })

    // 创建视频纹理
    scope.primitives().add(
      new Cesium.Primitive({
        geometryInstances: [polygon],
        appearance: new Cesium.MaterialAppearance({
          flat: true,
          material: Cesium.Material.fromType(Cesium.Material.ImageType, {
            image: video,
            transparent: true,
          }),
          translucent: true,
        }),
      }),
    )
    scope.primitives().add(
      new Cesium.Primitive({
        geometryInstances: [extrudedPolygon],
        appearance: new Cesium.MaterialAppearance({
          flat: true,
          material: Cesium.Material.fromType(Cesium.Material.ImageType, {
            image: video,
            repeat: new Cesium.Cartesian2(1.0, 1.0),
            transparent: true,
          }),
          translucent: true,
        }),
      }),
    )

    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

// 原 Vue 脚本对照，保留原注释和独立 Viewer 的初始化参数。
// import * as Cesium from 'cesium';
// import { onBeforeUnmount, onMounted, onUnmounted } from 'vue';
//
// import { dCesiumMap } from '@/views/Cesium/map/CesiumMap';
//
// let dMap: dCesiumMap | undefined;
// onMounted(() => {
//   dMap = new dCesiumMap('custom1-1-1Container', {
//     initImageryLayer: true,
//   });
//   if (!dMap.viewer) return;
//   const viewer: Cesium.Viewer = dMap.viewer;
//   console.log('viewer', viewer);
//
//   const videoElement: any = document.getElementById('video_dom');
//   console.log('videoElement', videoElement);
//   videoElement.play();
//
//   const video = document.createElement('video');
//   video.src = '/video.mp4';
//   video.autoplay = true;
//   video.loop = true;
//   video.muted = true;
//
//   viewer.entities.add({
//     polygon: {
//       hierarchy: Cesium.Cartesian3.fromDegreesArray([115.0, 35.0, 115.0, 36.0, 114.0, 36.0, 114.0, 35.0]),
//       material: new Cesium.ImageMaterialProperty({
//         image: video,
//       }),
//       //   stRotation: Math.PI / 2,
//     },
//   });
//
//   const lt = [116.0, 35.0, 0, 116.0, 35, 100000, 115.0, 35.0, 100000, 115.0, 35.0, 0, 116.0, 35.0, 0];
//
//   viewer.entities.add({
//     polygon: {
//       hierarchy: Cesium.Cartesian3.fromDegreesArrayHeights(lt),
//       material: new Cesium.ImageMaterialProperty({
//         image: video,
//       }),
//       perPositionHeight: true,
//       extrudedHeight: undefined,
//     },
//   });
//
//   // primitive 创建
//   const polygon = new Cesium.GeometryInstance({
//     geometry: new Cesium.PolygonGeometry({
//       polygonHierarchy: new Cesium.PolygonHierarchy(
//         Cesium.Cartesian3.fromDegreesArray([112.0, 35.0, 112.0, 36.0, 111.0, 36.0, 111.0, 35.0])
//       ),
//     }),
//   });
//
//   // 3. create extruded polygon
//   const extrudedPolygon = new Cesium.GeometryInstance({
//     geometry: new Cesium.PolygonGeometry({
//       polygonHierarchy: new Cesium.PolygonHierarchy(
//         Cesium.Cartesian3.fromDegreesArrayHeights([
//           113.0, 35.0, 0, 113.0, 35.05, 100000, 112.0, 35.05, 100000, 112.0, 35.0, 0, 113.0, 35.0, 0,
//         ])
//       ),
//       //   extrudedHeight: 1000,
//       //   extrudedHeight: undefined,
//       perPositionHeight: true,
//       //   vertexFormat: Cesium.VertexFormat.ALL, // 必须包含纹理坐标
//       //   //   stRotation: Math.PI / 2,
//       //   // height: 0,
//     }),
//   });
//
//   // 创建视频纹理
//   viewer.scene.primitives.add(
//     new Cesium.Primitive({
//       geometryInstances: [polygon],
//       appearance: new Cesium.MaterialAppearance({
//         flat: true,
//         material: Cesium.Material.fromType(Cesium.Material.ImageType, {
//           image: video,
//           transparent: true,
//         }),
//         translucent: true,
//       }),
//     })
//   );
//   viewer.scene.primitives.add(
//     new Cesium.Primitive({
//       geometryInstances: [extrudedPolygon],
//       appearance: new Cesium.MaterialAppearance({
//         flat: true,
//         material: Cesium.Material.fromType(Cesium.Material.ImageType, {
//           image: video,
//           repeat: new Cesium.Cartesian2(1.0, 1.0),
//           transparent: true,
//         }),
//         translucent: true,
//       }),
//     })
//   );
//
//   video.play();
// });
//
// onUnmounted(() => {
//   dMap = undefined;
// });
//
// onBeforeUnmount(() => {
//   if (dMap) {
//     dMap.destroy();
//     dMap = undefined;
//   }
// });
