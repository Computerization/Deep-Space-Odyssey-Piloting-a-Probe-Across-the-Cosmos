"""Build bounded Earth night LODs from the eight NASA Black Marble 2016 gray JPEGs.
Usage: python docs/build-earth-night-detail.py DIRECTORY_WITH_JPEGS
No generated lights or sharpening. Each local pack is 8x8 standalone WebPs,
preceded by 65 little-endian absolute byte offsets. No runtime service needed.
"""
from pathlib import Path
from io import BytesIO
import hashlib, struct, sys
from PIL import Image, ImageChops, ImageFilter

SOURCE = Path(sys.argv[1]); ROOT = Path(__file__).resolve().parents[1] / 'assets/textures'
OUT = ROOT / 'night-detail'; OUT.mkdir(exist_ok=True)
HASH = {
 'A1':'4e5a1135eb97ffa17067128f278d329ccf8d8819f469c9c4a40ffda7b77c809b','A2':'13e06e1c9244e3d81c08b7d37cc447edaf77ceaecd5a007c2a208469ff788fbc',
 'B1':'19a3e114e0a3970577813ff54e81e60fe5f32b6c38148468625a8a02f594a33c','B2':'036ba07752c03f2a52f6038af863dd8d6c2e19f7b31ddae064f833d2ca823c8f',
 'C1':'95c448f32e5c42bd4017d1c0394a56a93b77abb449cc1666573495df00f89a58','C2':'949c72ba9bd7b32e05f5009b9769e2aecf906742146498c1c4d3a27b05aa5c2c',
 'D1':'46f7261c8f70f6efea9505b86605ff3e0dee514a00f95f96339da04c2bb58662','D2':'fa13ddb4d30e4e0c9a4d1b2842fb67a96cc4abfe6837c4dfff2369b0fa2364c7'}
water = Image.open(ROOT/'earth-water.png').convert('L'); assert water.size == (4096,2048)
# Allow the observed shore one coarse mask texel of uncertainty; suppress open ocean.
land = ImageChops.invert(water).filter(ImageFilter.MaxFilter(3)); overview=Image.new('L',water.size)
lut=[round(max(0,v-6)*255/249) for v in range(256)]
for name,digest in HASH.items():
    src=SOURCE/f'BlackMarble_2016_{name}_gray.jpg'; assert hashlib.sha256(src.read_bytes()).hexdigest()==digest
    # Only lift Pillow's guard on the trusted, hash-checked source tile.
    Image.MAX_IMAGE_PIXELS=21600**2
    with Image.open(src) as im, (OUT/f'{name}.bin').open('wb') as pack:
        assert im.mode=='L' and im.size==(21600,21600); pack.write(bytes(65*4)); offsets=[]
        for y in range(8):
            for x in range(8):
                tx=(ord(name[0])-65)*8+x; ty=(int(name[1])-1)*8+y
                tile=im.crop((x*2700,y*2700,(x+1)*2700,(y+1)*2700)).point(lut).resize((1800,1800),Image.Resampling.BOX)
                box=(tx*128,ty*128,(tx+1)*128,(ty+1)*128)
                tile=ImageChops.multiply(tile,land.resize(tile.size,Image.Resampling.BILINEAR,box=box))
                overview.paste(tile.resize((128,128),Image.Resampling.BOX),box)
                image=BytesIO();tile.save(image,format='WEBP',quality=88,method=3); offsets.append(pack.tell());pack.write(image.getbuffer())
        offsets.append(pack.tell());pack.seek(0);pack.write(struct.pack('<65I',*offsets)); print(name,offsets[-1],flush=True)
Image.merge('RGB',(water,overview,Image.new('L',water.size))).save(ROOT/'earth-water-lights.webp',lossless=True,method=5)
