"""Crossmatch the offline XHIP/D3 plate with CDS I/239/hip_main (Vmag < 6.8).
Usage: python docs/build-star-depth.py hip.tsv. Keep only positive parallaxes
with fractional uncertainty <20% and an unambiguous match within 15 arcsec.
"""
import json, math, sys
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parents[1];path=root/'assets/stars-compact.json';data=json.loads(path.read_text());rows=[]
for line in Path(sys.argv[1]).read_text().splitlines():
 try: ra,dec,plx,err,mag=map(float,line.split('\t'))
 except ValueError: continue
 rows.append((ra,dec,plx,err,mag))
a=np.array(rows);ra,dec=np.deg2rad(a[:,:2]).T;directions=np.array([np.cos(dec)*np.cos(ra),np.sin(dec),np.cos(dec)*np.sin(ra)]).T
count=0
for star in data['stars']:
 del star[4:];ra,dec=np.deg2rad(star[:2]);dist=np.sum((directions-[math.cos(dec)*math.cos(ra),math.sin(dec),math.cos(dec)*math.sin(ra)])**2,axis=1);matches=np.where(dist<math.radians(15/3600)**2)[0]
 if len(matches)!=1:continue
 _,_,plx,err,mag=a[matches[0]]
 if plx>0 and 0<err<.2*plx and abs(star[2]-mag)<.6:star.append(plx);count+=1
assert count>1000;path.write_text(json.dumps(data,separators=(',',':'))+'\n');print('parallaxes',count)
