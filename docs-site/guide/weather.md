# NetCDF 与 GRIB

数据篇

气象文件里的数值需要同时绑定地点、时刻、垂直层和单位。单独拿到一组温度数组，无法确定它描述地面还是高空。

## NetCDF 变量怎么读

NetCDF 用维度、变量和属性组织多维数组。以下是为阅读简化的结构示意。

```text
dimensions: time=2, latitude=3, longitude=4
variables:
  temperature(time, latitude, longitude)
    units = "K"
    _FillValue = -9999
  latitude(latitude) = 31, 30, 29
  longitude(longitude) = 119, 120, 121, 122
```

温度有 24 个值。取第一个时刻、北纬 30°、东经 121°，从零开始的下标为 [0,1,2]。纬度递减，第一行在北边。排除缺失值后，若已解码的数值为 300 K，则摄氏温度约为 26.85°C。检查读取库是否已应用 scale_factor 和 add_offset，避免重复转换。

## GRIB 与 GRIB2

GRIB 常将预报场编码为一系列消息。GRIB1 和 GRIB2 使用不同版本的编码规则。读取 GRIB2 要核对参数类别与编号、网格、层次、起报时间和预报时效。00 UTC 起报、时效 6 小时的数据对应 06 UTC。累计降水还要确认累计区间。

## 风场练习

先选择同一时刻、同一高度和同一网格的东西与南北风分量。若 U 为 3 米每秒，V 为 4 米每秒，风速大小为 5 米每秒。箭头通常表示吹向，气象风向常表示来向，标图前应写清图例。跨 0° 经线时要统一 0 到 360 与 −180 到 180 两种编号。

参考 [Unidata NetCDF](https://www.unidata.ucar.edu/software/netcdf/)、[WMO GRIB2 编码表](https://ci.codes.wmo.int/grib2)、[GDAL NetCDF](https://gdal.org/en/stable/drivers/raster/netcdf.html) 和 [GDAL GRIB](https://gdal.org/en/stable/drivers/raster/grib.html)。
