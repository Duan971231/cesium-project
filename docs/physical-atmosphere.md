# 物理大气与地表透视

在地球工作台打开「工具栏 → 图层 → 大气效果」右侧的参数按钮，开启「物理大气」。默认继续使用 Cesium 大气。关闭「物理大气」即可恢复原来的天空、地表大气和雾渲染设置。大气总开关保留参数，平面模式暂停物理渲染。

## M11 与 M12

参考 [@takram/three-atmosphere 0.19.1](https://github.com/takram-design-engineering/three-geospatial/tree/main/packages/atmosphere) 的大气预计算与空气透视思路，适配项目的 Cesium 1.144 渲染链。模块位于 `src/modules/atmosphere`，由 `useCesiumViewer` 在体积云之前注册。禁用时跳过绘制，首次开启时生成 192 × 80 的 RGB 光学厚度表。

- M11 在地球椭球缩放空间求出视线穿过大气的区间。沿视线取 12 个非均匀区间，查表估计太阳路径消光，包含 Rayleigh、Mie 和臭氧吸收。多重散射见 M18。
- M12 读取场景和地球深度，在不透明表面终止积分。以椭球交点限制轨道视角的大气路径，避免粗网格弦面产生条纹。海平面以下地物、未写入深度的透明材质可能有偏差。大气透视设为 0 可单独保留天空。
- 密度、气溶胶浓度和散射亮度默认均为 100%，地表透视为 70%。调节这些参数无需重算查找表。体积云仍保留自己的光照表和透视。性能成本主要来自全屏积分，尚无多设备帧率基准。

## 回归检查

开发服务下打开 [天空对比](/atmosphere-check.html?mode=sky)、[地表对比](/atmosphere-check.html?mode=ground) 和 [云层叠加](/atmosphere-check.html?mode=clouds)。预览使用纯色地球，四个合成地物约距相机 3、12、35、72 km。检查正午和日落颜色、远景衰减、高空地平线和轨道网纹。工作台另检查卫星影像及 3D → 2D → 3D 切换。升级 Cesium 时重点核对内部地球深度纹理和后处理阶段顺序。

## M13 太阳与镜头光晕

参考 [three-atmosphere 0.19.1 的太阳透射计算](https://unpkg.com/@takram/three-atmosphere@0.19.1/src/getSunLightColor.ts) 和 [three-geospatial-effects 0.6.4 的光晕与鬼影](https://unpkg.com/@takram/three-geospatial-effects@0.6.4/src/shaders/lensFlareFeatures.frag)。本项目沿用 Cesium 1.144.0 的太阳方向和地球光照，物理模式隐藏原生日盘，在天空积分中绘制带透射衰减的日盘。退出物理模式恢复原生太阳和地球光照状态。

镜头光晕默认 0%。开启后在云层合成之后追加可见度和画面合成两个阶段。固定采样日盘内 64 个位置，结合场景深度、地球深度、椭球地平线和云层透明度，距屏幕边缘 9% 内平滑淡出。仅针对太阳，未模拟其他高亮光源、建筑投影或透明玻璃的透射。调整云层质量会重新绑定云纹理。

[太阳遮挡测试](/atmosphere-check.html?mode=sun) 比较光晕关闭和 100% 时的画面。晴空应有明显差异，接近边缘应减弱，完全出屏、建筑、山脊、地平线以下和厚云应接近零。建筑与山脊采用本地合成几何和高度图。

## M14 星空与昼夜

关闭 HYG 星表时复用 [Cesium 1.144 的地球天空盒](https://github.com/CesiumGS/cesium/blob/1.144/packages/engine/Source/Scene/SkyBox.js) 和项目已有六面贴图。星图来源为 NASA/Goddard Space Flight Center Scientific Visualization Studio 的 [The Tycho Catalog Skymap v2.0](https://svs.gsfc.nasa.gov/3572/)。沿用 [Cesium 许可清单](https://github.com/CesiumGS/cesium/blob/1.144/LICENSE.md) 中的署名，使用时遵守 [NASA 媒体指南](https://www.nasa.gov/nasa-brand-center/images-and-media/)，不得暗示 NASA 背书。

星空亮度默认 100%。低空按太阳高度从约 −12° 至 0° 逐渐隐去星空，在 25～100 km 高度逐渐恢复太空背景。大气透射进一步衰减近地平线的星光。该参数作用于天空背景，也会影响同一背景内的月亮。用[昼夜对比](/atmosphere-check.html?mode=night)检查白天、暮光、深夜和大气层外。

## M15 画面调节

散射亮度只控制大气散射。画面曝光和色彩饱和度作用于整个三维画面，默认均为 100%。静态抖动固定在屏幕像素上，默认关闭，最大振幅为半个 8 位色阶。若已开启光晕，调色复用光晕合成阶段。关闭光晕且调色参数为默认值时，跳过整个后期阶段。

查看[调色对比](/atmosphere-check.html?mode=grade)和[叠加后期的云层稳定性测试](/cloud-stability.html?grade)。后者用无风积雨云，分别以 28 和 18 步记录 32 次相邻帧差，可和[原始测试](/cloud-stability.html)对照。

## M16 环境预设

在物理大气面板选择晴朗、多云或阴天。预设一次性更新气溶胶、地表透视和散射亮度。已开启的体积云分别应用少云、多云或阴天参数，已开启的动态水域或三维海浪同步调整反光、强度或目标波高。预设保留时间、风场、图层开关、质量和画面调节，后续仍能单独调整。等待图层加载完成再应用。

例如先开启体积云和动态水域，再选择阴天，检查气溶胶 200%、云覆盖率 88%、水面天空反光 35%。关闭物理大气即可回到原生渲染。要重置已应用的预设，请分别在大气、云和水域面板恢复默认参数。

## M17 多层云影

均衡和高画质档沿太阳方向对主云、层云和卷云求透射率。详见[体积云](./volumetric-clouds.md)和[多层云影对比](/atmosphere-check.html?mode=shadow)。地面云影滑块只控制地物接收的云影，云内光照由日照影响控制。

## M18 多重散射

物理大气模式下，GPU 按相机缓冲宽高的 1/32 生成高度与太阳天顶角的二维表。每格在球面取 16 个方向，每方向积分 12 段，计算入射散射光和单位漫射光的响应。用局地各向同性近似求和高阶散射，地面按反照率 0.15 的漫反射面处理。大气积分对表做双线性插值。局地近似无法还原完整方向分布及地表材质差异。

多重散射默认 100%，调至 0% 跳过多方向积分。打开[散射对比](/atmosphere-check.html?mode=multiple)检查正午、日落、高空和轨道视角。

## M19 独立星表

物理模式默认按需加载 [HYG 4.1 亮星子集](../src/modules/atmosphere/stars/README.md)，来源为 David Nash / Astronexus，数据按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 发布。2,865 颗星一次上传，按赤经、赤纬和 Cesium 的恒星时旋转绘制独立点精灵。按视星等压缩亮度范围，B−V 色指数估算星色。未校正 J2000 到观测历元的岁差、自行和折射，适合实景背景，不用于精密测量。

在[星表对比](/atmosphere-check.html?mode=catalog)检查夜间星点和白天淡出。关闭星表、切出物理模式或加载失败时使用原天空盒。升级 Cesium 需检查环境命令和顶点缓冲接口。
