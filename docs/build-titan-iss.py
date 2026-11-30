"""Prepare the USGS Cassini ISS PIA19658 mosaic; pass its source GeoTIFF.
Central meridian 180 degrees -> 0 degrees; grid is planetocentric, east positive.
NoData holes get a neutral midtone, not invented surface markings.
"""
import hashlib,sys
from pathlib import Path
from PIL import Image,ImageChops
p=Path(sys.argv[1]);assert hashlib.sha256(p.read_bytes()).hexdigest()=='ca0fe5f6f9bdba1b6d03245969a42336a010ddc17d636e5e06fffa939d10ca83'
im=Image.open(p);assert im.size==(4040,2020) and im.tag_v2[34736][1]==180
im=ImageChops.offset(im.point([130]+list(range(1,256))),im.width//2,0).resize((2048,1024),Image.Resampling.LANCZOS)
im.save(Path(__file__).resolve().parents[1]/'assets/textures/titan-iss.webp',quality=88,method=6)
