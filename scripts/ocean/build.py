"""Run from the repository root with the GEBCO 2026 zip as argument."""
import io
import shutil
import sys
import tempfile
import zipfile
from pathlib import Path

import numpy as np
import rasterio
import shapefile
from PIL import Image
from rasterio.enums import Resampling
from rasterio.features import rasterize
from rasterio.transform import from_bounds

root = Path("public/demos/ocean")
src = root / "source"
out = root / "atlas"
out.mkdir(exist_ok=True)


def wind():
    with rasterio.open(src / "gfs_20261208_18.grib2") as ds:
        bands = {ds.tags(i)["GRIB_ELEMENT"]: i for i in ds.indexes
                 if ds.tags(i)["GRIB_SHORT_NAME"] == "10-HTGL"}
        values = ds.read([bands["UGRD"], bands["VGRD"]])
        if values.shape != (2, 721, 1440) or ds.bounds.left != -180.125 or not np.isfinite(values).all():
            raise ValueError("Expected global GFS 0.25 degree winds")
        rgb = np.zeros((721, 1440, 3), dtype=np.uint8)
        rgb[:, :, :2] = np.clip(np.rint(values.transpose(1, 2, 0) * 2 + 128), 0, 255)
        Image.fromarray(rgb).save(out / "wind.png")


def depths(archive):
    # Square-root encoding preserves more precision in shallow water.
    depth = np.zeros((8192, 16384), dtype=np.uint8)
    covered = set()
    with zipfile.ZipFile(archive) as z, tempfile.TemporaryDirectory(dir="node_modules") as tmp:
        for name in z.namelist():
            if not name.lower().endswith(".tif"):
                continue
            print(name, flush=True)
            path = Path(tmp) / "block.tif"
            with z.open(name) as source, path.open("wb") as target:
                shutil.copyfileobj(source, target, 1024 * 1024)
            with rasterio.open(path) as ds:
                x = round((ds.bounds.left + 180) / 90)
                y = round((90 - ds.bounds.top) / 90)
                expected = (90*x-180, -90*y, 90*x-90, 90-90*y)
                if not np.allclose(ds.bounds, expected) or (x,y) in covered:
                    raise ValueError(ds.bounds)
                covered.add((x,y))
                h = ds.read(1, out_shape=(4096,4096), masked=True,
                            resampling=Resampling.average, out_dtype="float32").filled(0)
                depth[y*4096:(y+1)*4096,x*4096:(x+1)*4096] = np.rint(
                    255*np.sqrt(np.clip(-h/11000,0,1)))
        if len(covered) != 8:
            raise ValueError("Incomplete GEBCO coverage")
    return depth


def shorelines():
    shapes = []
    with zipfile.ZipFile(src / "gshhg-shp-2.3.7.zip") as z:
        (out / "GSHHG-LICENSE.txt").write_bytes(z.read("LICENSE.TXT"))
        for level, value in [(1,0),(5,0),(2,255),(3,0),(4,255)]:
            name = f"GSHHS_shp/i/GSHHS_i_L{level}.shp"
            with shapefile.Reader(shp=io.BytesIO(z.read(name))) as reader:
                for shape in reader.iterShapes():
                    shapes.append((shape.bbox,shape.__geo_interface__,value))
    return shapes


def build():
    wind()
    depth = depths(sys.argv[1])
    shapes = shorelines()
    overview = Image.new("RGB",(4096,2048))
    for y in range(16):
        north = 90-y*11.25
        south = north-11.25
        # Preserve lake islands by burning the nested shoreline levels in order.
        mask = rasterize(((g,v) for b,g,v in shapes if b[1]<=north and b[3]>=south),
                         out_shape=(1024,32768),fill=255,dtype="uint8",
                         transform=from_bounds(-180,south,180,north,32768,1024))
        for x in range(32):
            water = Image.fromarray(mask[:,x*1024:(x+1)*1024])
            d = Image.fromarray(depth[y*512:(y+1)*512,x*512:(x+1)*512]).resize((1024,1024))
            tile = Image.merge("RGB",(water,d,Image.new("L",water.size)))
            tile.save(out / f"{x}-{y}.png")
            overview.paste(tile.resize((128,128),Image.Resampling.BOX),(128*x,128*y))
        print("row",y,flush=True)
    overview.save(out / "world.png")


if __name__ == "__main__":
    build()
