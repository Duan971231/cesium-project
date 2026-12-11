"""Verify generated tiles, orientation, water classes and the GFS texture."""
import gzip
import json
import struct
from pathlib import Path
from PIL import Image

atlas = Path("public/demos/ocean/atlas")


def verify(name, size):
    with Image.open(atlas / name) as image:
        if image.size != size or image.mode != "RGB":
            raise ValueError(name)
        image.verify()


verify("world.png", (4096, 2048))
verify("wind.png", (1440, 721))
for y in range(16):
    for x in range(32):
        verify(f"{x}-{y}.png", (1024, 1024))

for lon, lat, water in [(116.4, 39.9, False), (89, 42.9, False),
                        (123, 30, True), (-150, 0, True),
                        (120.1, 31.2, True), (0, -85, False)]:
    x = int((lon + 180) / 360 * 32768)
    y = int((90 - lat) / 180 * 16384)
    with Image.open(atlas / f"{x // 1024}-{y // 1024}.png") as tile:
        mask, depth, _ = tile.getpixel((x % 1024, y % 1024))
        if bool(mask) != water or (lon == -150 and depth < 100):
            raise ValueError((lon, lat, mask, depth))
print("512 tiles, overview, wind and six geographic samples passed")

coast = atlas.parent / "coast"
keys = json.loads((coast / "index.json").read_text(encoding="utf8"))
if not keys or len(keys) != len(set(keys)):
    raise ValueError("Invalid shoreline index")
for key in keys:
    x, y = map(int, key.split("-"))
    if not (0 <= x < 72 and 0 <= y < 36):
        raise ValueError(key)
    data = gzip.decompress((coast / f"{key}.bin").read_bytes())
    pos = 0
    while pos < len(data):
        count, = struct.unpack_from("<I", data, pos)
        pos += 4
        end = pos + 4*count
        if count < 4 or end > len(data) or data[pos:pos+4] != data[end-4:end]:
            raise ValueError(f"Invalid ring in {key}")
        pos = end
    if not pos:
        raise ValueError(key)
print(f"{len(keys)} shoreline tiles passed gzip, bounds and closed-ring checks")
