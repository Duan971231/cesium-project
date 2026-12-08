import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

export class RadarScan {
  private viewer: Cesium.Viewer | null = null
  private primitive: Cesium.Primitive | null = null
  private wireframe: Cesium.PolylineCollection | null = null
  private localMatrix: Cesium.Matrix4 = Cesium.Matrix4.clone(Cesium.Matrix4.IDENTITY)

  private createModelMatrix(center: Cesium.Cartesian3, hpr: Cesium.HeadingPitchRoll) {
    const baseMatrix = Cesium.Transforms.headingPitchRollToFixedFrame(center, hpr)
    return this.composeWithLocalMatrix(baseMatrix)
  }

  private composeWithLocalMatrix(baseMatrix: Cesium.Matrix4) {
    const result = new Cesium.Matrix4()
    Cesium.Matrix4.multiplyTransformation(baseMatrix, this.localMatrix, result)
    return result
  }

  constructor(
    viewer: Cesium.Viewer,
    center: Cesium.Cartesian3,
    heading: number,
    range = 100000,
    horizontalAngle = 90,
    verticalAngle = 30,
    localHeadingOffset = 0,
  ) {
    this.viewer = viewer
    if (!this.viewer) return
    this.localMatrix = Cesium.Matrix4.fromRotationTranslation(
      Cesium.Matrix3.fromHeadingPitchRoll(
        new Cesium.HeadingPitchRoll(Cesium.Math.toRadians(localHeadingOffset), 0, 0),
      ),
      Cesium.Cartesian3.ZERO,
    )

    // 生成局部顶点（默认方向：中心线沿 Y 轴正北）
    const positions: number[] = []
    const indices: number[] = []
    const normals: number[] = []

    const hs = 32
    const vs = 16
    // 固定起始角和结束角（相对于 Y 轴）
    const startAngle = Cesium.Math.toRadians(-horizontalAngle / 2)
    const endAngle = Cesium.Math.toRadians(horizontalAngle / 2)

    const bottomPos: number[] = []
    const bottomNorm: number[] = []
    const topPos: number[] = []
    const topNorm: number[] = []
    const leftPos: number[] = []
    const leftNorm: number[] = []
    const rightPos: number[] = []
    const rightNorm: number[] = []

    // 生成曲面顶点（局部坐标，单位：米）
    for (let i = 0; i <= hs; i++) {
      const theta = startAngle + ((endAngle - startAngle) * i) / hs
      const dirX = Math.sin(theta) // X 轴分量（东）
      const dirY = Math.cos(theta) // Y 轴分量（北）

      for (let j = 0; j <= vs; j++) {
        const phi = Cesium.Math.toRadians((verticalAngle * j) / vs - verticalAngle / 2)
        const cosPhi = Math.cos(phi)
        const x = dirX * range * cosPhi
        const y = dirY * range * cosPhi
        const z = range * Math.sin(phi)

        positions.push(x, y, z)

        const n = Cesium.Cartesian3.normalize(
          new Cesium.Cartesian3(x, y, z * 0.5),
          new Cesium.Cartesian3(),
        )
        normals.push(n.x, n.y, n.z)

        if (j === 0) {
          bottomPos.push(x, y, z)
          bottomNorm.push(n.x, n.y, n.z)
        }
        if (j === vs) {
          topPos.push(x, y, z)
          topNorm.push(n.x, n.y, n.z)
        }
        if (i === 0) {
          leftPos.push(x, y, z)
          leftNorm.push(n.x, n.y, n.z)
        }
        if (i === hs) {
          rightPos.push(x, y, z)
          rightNorm.push(n.x, n.y, n.z)
        }
      }
    }

    // 生成曲面三角形索引
    for (let i = 0; i < hs; i++) {
      for (let j = 0; j < vs; j++) {
        const a = i * (vs + 1) + j
        const b = (i + 1) * (vs + 1) + j
        indices.push(a, b, a + 1)
        indices.push(b, b + 1, a + 1)
      }
    }

    // 中心点
    const centerIdx = positions.length / 3
    positions.push(0, 0, 0.1) // 略微抬高避免深度冲突
    normals.push(0, 0, 1)

    // 底部放射线
    const bottomStart = positions.length / 3
    positions.push(...bottomPos)
    normals.push(...bottomNorm)
    for (let i = 1; i <= hs; i++) {
      indices.push(centerIdx, bottomStart + i - 1, bottomStart + i)
    }

    // 顶部放射线
    const topStart = positions.length / 3
    positions.push(...topPos)
    normals.push(...topNorm)
    for (let i = 0; i < hs; i++) {
      indices.push(centerIdx, topStart + i, topStart + i + 1)
    }

    // 左侧放射线
    const leftStart = positions.length / 3
    positions.push(...leftPos)
    normals.push(...leftNorm)
    for (let i = 0; i < vs; i++) {
      indices.push(centerIdx, leftStart + i, leftStart + i + 1)
    }

    // 右侧放射线
    const rightStart = positions.length / 3
    positions.push(...rightPos)
    normals.push(...rightNorm)
    for (let i = 0; i < vs; i++) {
      indices.push(centerIdx, rightStart + i, rightStart + i + 1)
    }

    const geometry = new Cesium.Geometry({
      attributes: {
        position: new Cesium.GeometryAttribute({
          componentDatatype: Cesium.ComponentDatatype.DOUBLE,
          componentsPerAttribute: 3,
          values: positions,
        }),
        normal: new Cesium.GeometryAttribute({
          componentDatatype: Cesium.ComponentDatatype.FLOAT,
          componentsPerAttribute: 3,
          values: normals,
        }),
        st: undefined,
        bitangent: undefined,
        tangent: undefined,
        color: undefined,
      },
      indices: new Uint32Array(indices), // 使用 Uint32Array 防止索引溢出
      primitiveType: Cesium.PrimitiveType.TRIANGLES,
      boundingSphere: Cesium.BoundingSphere.fromVertices(positions),
    })

    // 构建包含平移和旋转的模型矩阵（将局部 ENU 变换到世界坐标）
    const hpr = new Cesium.HeadingPitchRoll(Cesium.Math.toRadians(heading), 0, 0)
    const modelMatrix = this.createModelMatrix(center, hpr)

    // 创建主 Primitive
    this.primitive = new Cesium.Primitive({
      geometryInstances: new Cesium.GeometryInstance({ geometry }),
      appearance: new Cesium.MaterialAppearance({
        material: Cesium.Material.fromType('Color', {
          color: Cesium.Color.CYAN.withAlpha(0.4),
        }),
        translucent: true,
        closed: false,
      }),
      modelMatrix: modelMatrix,
      asynchronous: false,
    })

    // 创建线框
    this.wireframe = new Cesium.PolylineCollection()
    const wMat = () =>
      Cesium.Material.fromType('Color', { color: Cesium.Color.CYAN.withAlpha(0.9) })
    const cp3 = Cesium.Cartesian3.ZERO
    const toC3 = (arr: number[], i: number) =>
      new Cesium.Cartesian3(arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2])

    // 顶部弧线
    this.wireframe.add({
      width: 1.5,
      material: wMat(),
      positions: Array.from({ length: hs + 1 }, (_, i) => toC3(topPos, i)),
    })
    // 底部弧线
    this.wireframe.add({
      width: 1.5,
      material: wMat(),
      positions: Array.from({ length: hs + 1 }, (_, i) => toC3(bottomPos, i)),
    })
    // 左侧放射线（中心到左边界各点）
    this.wireframe.add({
      width: 1.5,
      material: wMat(),
      positions: [cp3, ...Array.from({ length: vs + 1 }, (_, j) => toC3(leftPos, j)), cp3],
    })
    // 右侧放射线（中心到右边界各点）
    this.wireframe.add({
      width: 1.5,
      material: wMat(),
      positions: [cp3, ...Array.from({ length: vs + 1 }, (_, j) => toC3(rightPos, j)), cp3],
    })
    // 左侧纵向边界线
    this.wireframe.add({
      width: 1.5,
      material: wMat(),
      positions: Array.from({ length: vs + 1 }, (_, j) => toC3(leftPos, j)),
    })
    // 右侧纵向边界线
    this.wireframe.add({
      width: 1.5,
      material: wMat(),
      positions: Array.from({ length: vs + 1 }, (_, j) => toC3(rightPos, j)),
    })

    this.wireframe.modelMatrix = modelMatrix

    // 添加到场景
    viewer.scene.primitives.add(this.wireframe)
    viewer.scene.primitives.add(this.primitive)
  }

  update(center: Cesium.Cartesian3, hpr: Cesium.HeadingPitchRoll) {
    if (!this.viewer || !this.primitive || !this.wireframe) return
    const modelMatrix = this.createModelMatrix(center, hpr)

    this.primitive.modelMatrix = modelMatrix
    this.wireframe.modelMatrix = modelMatrix
  }

  updateByModelMatrix(modelMatrix: Cesium.Matrix4) {
    if (!this.viewer || !this.primitive || !this.wireframe) return
    const finalMatrix = this.composeWithLocalMatrix(modelMatrix)

    this.primitive.modelMatrix = finalMatrix
    this.wireframe.modelMatrix = finalMatrix
  }

  destroy() {
    if (this.primitive && this.viewer?.scene.primitives.contains(this.primitive)) {
      this.viewer?.scene.primitives.remove(this.primitive)
      this.primitive = null
    }
    if (this.wireframe && this.viewer?.scene.primitives.contains(this.wireframe)) {
      this.viewer?.scene.primitives.remove(this.wireframe)
      this.wireframe = null
    }
    this.viewer = null
  }
}

/** 5-2-10 雷达扫描 · component/Five/Cesium5_2_10RadarScan.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    scope.addEntity({
      position: Cesium.Cartesian3.fromDegrees(120, 30, 100000),
      point: {
        pixelSize: 10,
        color: Cesium.Color.RED,
      },
    })
    const radarScan = new RadarScan(
      viewer,
      Cesium.Cartesian3.fromDegrees(120, 30, 100000),
      90,
      300000,
    )
    scope.own(() => radarScan.destroy())
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(120, 30, 1300000) })
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}
