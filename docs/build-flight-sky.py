"""Build the diffuse flight sky from the NASA SVS 4851 equatorial EXR.
Development only: numpy, Pillow and OpenEXR (or --ffmpeg PATH). No SDR print
preview, histogram equalisation, invented clouds or runtime dependency.
"""
import argparse
from pathlib import Path
import subprocess
import numpy as np
from PIL import Image


def read_linear(source, ffmpeg):
    if ffmpeg:
        # gbrpf32le is planar G, B, R; keep the EXR transfer linear.
        raw = subprocess.check_output([str(ffmpeg), '-v', 'error', '-apply_trc', 'linear',
            '-i', str(source), '-frames:v', '1', '-pix_fmt', 'gbrpf32le', '-f', 'rawvideo', 'pipe:1'])
        g, b, r = np.frombuffer(raw, dtype='<f4').reshape(3, 2048, 4096)
        return np.stack((r, g, b), axis=-1)
    import OpenEXR
    with OpenEXR.File(str(source)) as f:
        return f.channels()['RGB'].pixels


def build(source, output, ffmpeg=None):
    rgb = read_linear(source, ffmpeg)
    if rgb.shape != (2048, 4096, 3):
        raise ValueError('Expected the equatorial milkyway_2020_4k.exr.')
    # Integrate four-by-four source pixels in linear light. This is background
    # starlight; the distinct catalogue stars have their own point-spread pass.
    rgb = rgb.reshape(512, 4, 1024, 4, 3).mean((1, 3), dtype=np.float32)
    y = rgb @ np.array([.2126, .7152, .0722], dtype=np.float32)
    # Low-light display approximation, not a calibrated eye or spacecraft
    # camera. Preserve relative faint flux; compress peaks without a grey floor.
    scene = (.88*y[...,None] + .12*rgb) / (1 + y[...,None]/.12)
    encoded = np.where(scene <= .0031308, 12.92*scene, 1.055*scene**(1/2.4)-.055)
    Image.fromarray(np.rint(np.clip(encoded, 0, 1)*255).astype('uint8')).save(output, 'WEBP', lossless=True, method=6)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('source', type=Path); p.add_argument('output', type=Path)
    p.add_argument('--ffmpeg', type=Path)
    args = p.parse_args(); build(args.source, args.output, args.ffmpeg)
