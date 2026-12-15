# GLSL 与后处理

高级篇 · CesiumJS 1.144.0

GLSL 是运行在 GPU 上的着色语言。顶点阶段确定位置，片元阶段计算候选颜色。后处理则对已经画好的画面再次采样，适合整屏调色。

## 给整个场景去色

```js
const pass = viewer.scene.postProcessStages.add(
  new Cesium.PostProcessStage({
    fragmentShader: `
    uniform sampler2D colorTexture;
    in vec2 v_textureCoordinates;
    void main() {
      vec4 c = texture(colorTexture, v_textureCoordinates);
      float y = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      out_FragColor = vec4(vec3(y), c.a);
    }
  `,
  }),
)
```

## 逐行理解

colorTexture 是上一阶段的颜色图。v_textureCoordinates 给出当前像素对应的纹理位置。texture 读取 RGBA，dot 求加权亮度，最后让三个颜色通道相等并保留透明度。这里是简化的视觉实验。

加一句 `pass.enabled = false` 比较原图。只想改变一栋楼时应查 CustomShader。删除后处理阶段用 `viewer.scene.postProcessStages.remove(pass)`。如编译失败，先检查着色器版本、变量名和错误行。

---

官方 API · [PostProcessStage](https://cesium.com/learn/cesiumjs/ref-doc/PostProcessStage.html) · [CustomShader](https://cesium.com/learn/cesiumjs/ref-doc/CustomShader.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)
