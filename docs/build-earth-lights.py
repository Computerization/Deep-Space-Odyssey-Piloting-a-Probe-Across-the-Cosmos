"""Historical 0.118/0.119 builder; for current assets use build-earth-night-detail.py.
Pack the existing water mask and NASA's 2016 Black Marble 0.1-degree grayscale JPEG.
Usage: python docs/build-earth-lights.py BlackMarble_2016_01deg_gray.jpg
No artwork, geolocation or network service is generated/used at runtime.
"""
from pathlib import Path
import hashlib
import sys
from PIL import Image, ImageChops

root = Path(__file__).resolve().parents[1] / 'assets/textures'
source = Path(sys.argv[1])
assert hashlib.sha256(source.read_bytes()).hexdigest() == '4d2158f59123dadf0696a1cf8909c45018a1de8d0daab40da04122a5aa7f27c6'
water = Image.open(root / 'earth-water.png').convert('L')
# Discard the dim JPEG background; keep measured settlement patterns rather
# than treating moonlit ground, boats or offshore platforms as city lights.
lights = Image.open(source).convert('L').point(lambda x: max(0, x - 5) * 255 / 250)
lights = ImageChops.multiply(lights.resize(water.size, Image.Resampling.BILINEAR), ImageChops.invert(water))
# Lossless RGB transport; uploaded as RG8, one sample for both materials.
Image.merge('RGB', (water, lights, Image.new('L', water.size))).save(root / 'earth-water-lights.webp', lossless=True, method=5)
