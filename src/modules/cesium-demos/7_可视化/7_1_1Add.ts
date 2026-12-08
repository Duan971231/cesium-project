import * as Cesium from 'cesium'

import {
  type Coordinate2D,
  intersectConvexPolygon,
} from '@/modules/analysis/intersectConvexPolygon'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 7-1-1 叠加分析 · component/Seven/Cesium7_1_1add.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    viewer.scene.globe.depthTestAgainstTerrain = true

    const arr1: Coordinate2D[] = [
      [117.182288, 31.854164],
      [117.210254, 31.878324],
      [117.238229, 31.855796],
      [117.242307, 31.826109],
      [117.177277, 31.821475],
      [117.182288, 31.854164],
    ]

    const arr2: Coordinate2D[] = [
      [117.267046, 31.842971],
      [117.20963, 31.840323],
      [117.230646, 31.787122],
      [117.28833, 31.799624],
      [117.267046, 31.842971],
    ]

    const redPolygon = scope.addEntity({
      polygon: {
        hierarchy: Cesium.Cartesian3.fromDegreesArray(arr1.flat()),
        material: Cesium.Color.RED.withAlpha(0.5),
      },
    })

    scope.addEntity({
      polygon: {
        hierarchy: Cesium.Cartesian3.fromDegreesArray(arr2.flat()),
        material: Cesium.Color.GREEN.withAlpha(0.5),
      },
    })

    viewer.zoomTo(redPolygon)

    // 原示例使用 turf.intersect 和 turf.area。这里的两个环均为凸多边形。
    const ring = intersectConvexPolygon(arr1, arr2)
    if (!ring.length) throw new Error('多边形没有相交区域')
    scope.addEntity({
      polygon: {
        hierarchy: Cesium.Cartesian3.fromDegreesArray(ring.flat()),
        material: Cesium.Color.BLUE,
        height: 1,
      },
    })
    const rad = Cesium.Math.toRadians
    const area =
      (Math.abs(
        ring.reduce((sum, [lon, lat], i) => {
          const [nextLon, nextLat] = ring[(i + 1) % ring.length]!
          return sum + rad(nextLon - lon) * (Math.sin(rad(lat)) + Math.sin(rad(nextLat)))
        }, 0),
      ) *
        6371008.8 ** 2) /
      2

    scope.addEntity({
      position: Cesium.Cartesian3.fromDegrees(117.225959, 31.835235, 0),
      label: {
        font: '18px',
        outlineColor: Cesium.Color.WHITE,
        text: '相交部分\n' + area + 'M²',
        verticalOrigin: Cesium.VerticalOrigin.TOP,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        outlineWidth: 2,
      },
    })

    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

// 原 Vue 使用 @turf/turf，以下保留原相交、加载与面积计算写法供对照。
// const poly1 = turf.polygon([arr1]);
//   const poly2 = turf.polygon([arr2]);
//
//   const intersection = turf.intersect(turf.featureCollection([poly1, poly2]));
//
//   const promise = Cesium.GeoJsonDataSource.load(intersection, {
//     clampToGround: true,
//     fill: Cesium.Color.BLUE,
//   });
//   promise.then(function (dataSource) {
//     viewer.dataSources.add(dataSource);
//   });
//
//   const area = turf.area(intersection as any);
//   console.log('area', area);
