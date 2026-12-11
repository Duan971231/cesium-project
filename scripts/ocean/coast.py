"""Build 5 degree GSHHG full-resolution shoreline tiles. Run at repository root."""
import gzip
import json
import struct
import zipfile
from collections import defaultdict
from pathlib import Path

import numpy as np
import shapely as geo

ROOT = Path("public/demos/ocean")
OUT = ROOT / "coast"
tiles = defaultdict(bytearray)


def split(poly, x0, y0, x1, y1):
    if poly.is_empty:
        return
    if x1-x0 == y1-y0 == 1:
        origin = np.array([x0*5-180, y0*5-90])
        for ring in geo.get_rings(geo.get_parts(poly)):
            points = np.rint((geo.get_coordinates(ring)-origin)*13107).clip(0,65535).astype("<u2")
            tiles[f"{x0}-{y0}"] += struct.pack("<I",len(points)) + points.tobytes()
        return
    # Bisect large continents before clipping individual cells.
    if x1-x0 >= y1-y0:
        m = (x0+x1)//2
        halves = [(x0,y0,m,y1),(m,y0,x1,y1)]
    else:
        m = (y0+y1)//2
        halves = [(x0,y0,x1,m),(x0,m,x1,y1)]
    for a,b,c,d in halves:
        split(geo.clip_by_rect(poly,a*5-180,b*5-90,c*5-180,d*5-90),a,b,c,d)


def read_layer(data):
    # Polygon SHP records. Keep the coordinates in NumPy even for continental rings.
    pos = 100
    while pos < len(data):
        size = struct.unpack_from(">I",data,pos+4)[0]*2
        pos += 8
        kind,west,south,east,north,parts,count = struct.unpack_from("<i4d2i",data,pos)
        if kind != 5 or not parts or size != 44+4*parts+16*count:
            raise ValueError("Unexpected GSHHG polygon record")
        starts = np.frombuffer(data,"<i4",parts,pos+44)
        xy = np.frombuffer(data,"<f8",count*2,pos+44+4*parts).reshape(-1,2)
        rings = np.split(xy,starts[1:])
        bounds = (int((west+180)//5),int((south+90)//5),
                  min(72,int((east+180)//5)+1),min(36,int((north+90)//5)+1))
        split(geo.Polygon(rings[0],rings[1:]),*bounds)
        pos += size


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    with zipfile.ZipFile(ROOT/"source/gshhg-shp-2.3.7.zip") as z:
        # Even-odd fill alternates land, lakes, islands and ponds. L5 is the ice front.
        for level in [1,5,2,3,4]:
            print("GSHHG level",level,flush=True)
            read_layer(z.read(f"GSHHS_shp/f/GSHHS_f_L{level}.shp"))
    for key,data in tiles.items():
        (OUT/f"{key}.bin").write_bytes(gzip.compress(data,compresslevel=5,mtime=0))
    (OUT/"index.json").write_text(json.dumps(sorted(tiles)),encoding="utf8")
    print(len(tiles),"coast tiles")
