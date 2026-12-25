"""Render independent scan partitions from the experimental Al calibration data.

Requires h5py, NumPy, Pillow and SciPy. Pass the directory with the two
Zenodo 7041997 calibration HDF5 files.
"""
import argparse
import hashlib
import json
from pathlib import Path

import h5py
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

SOURCES = {
    'titanx': ('Al_irradiated_calibration.h5', '30b921344b22af6315a8ddf667d92a06'),
    'themis': ('Au_thermal_calibration.h5', '03cbec67550b55aa9bd0871cfdaccee7'),
}


def points(dataset, row, col):
    values = dataset[row, col]
    # The first HDF5 coordinate indexes rows. Use x, y for image coordinates.
    return np.stack((values['qy'], values['qx']), axis=1)


def rasterize(peaks, shape):
    x, y = peaks.T
    ix, iy = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - ix, y - iy
    image = np.zeros(shape)
    for dx, wx in enumerate([1 - fx, fx]):
        for dy, wy in enumerate([1 - fy, fy]):
            inside = ((ix + dx >= 0) & (iy + dy >= 0) &
                      (ix + dx < shape[1]) & (iy + dy < shape[0]))
            np.add.at(image, (iy[inside] + dy, ix[inside] + dx), wx[inside] * wy[inside])
    image = np.sqrt(gaussian_filter(image, sigma=2.8))
    cap = np.quantile(image[image > 0], .99)
    return Image.fromarray(np.uint8(np.clip(image * 255 / cap, 0, 255)))


def extract(file, layout, output):
    with h5py.File(file) as h5:
        data = h5['4DSTEM_experiment/data']
        shape = data['diffractionslices/braggvectormaps_cal/data'].shape[:2]
        shots = data['pointlistarrays/braggpeaks_cal_shiftcorr/data']
        corrected = data['pointlistarrays/braggpeaks_cal_ellipsecorr/data']
        frames = [(i, j, points(shots, i, j), points(corrected, i, j))
                  for i in range(30) for j in range(30)]
        origin = np.median([a[0] for _, _, a, _ in frames if len(a)], axis=0)
        raw_all = np.concatenate([a for _, _, a, _ in frames])
        corrected_all = np.concatenate([b for _, _, _, b in frames])
        fitted = np.linalg.lstsq(np.c_[raw_all, np.ones(len(raw_all))], corrected_all, rcond=None)[0]
        if np.max(np.abs(np.c_[raw_all, np.ones(len(raw_all))] @ fitted - corrected_all)) > 1e-8:
            raise ValueError('Published points do not share an affine transform')
        transform = fitted[:2] / np.sqrt(np.linalg.det(fitted[:2]))
        scales = np.linalg.svd(transform, compute_uv=False)
        ellipticity = 100 * (1 - scales[1] / scales[0])
        result = []
        for split in range(3):
            selected = [(a, b) for i, j, a, b in frames if (i + j) % 3 == split]
            raw = np.concatenate([a for a, _ in selected])
            file = output / f'{layout}-{split + 1}.png'
            rasterize(raw, shape).save(file)
            vector = raw - origin
            at_radius = np.linalg.norm(vector, axis=1)
            measured = vector[(at_radius > 55) & (at_radius < min(shape) / 2 - 12)]
            result.append({
                'file': file.name, 'sha256': hashlib.sha256(file.read_bytes()).hexdigest(),
                'width': shape[1], 'height': shape[0], 'origin': origin.round(7).tolist(),
                'reference': round(ellipticity, 7), 'transform': transform.round(9).tolist(),
                'vectors': measured.round(5).tolist(),
            })
        return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    records = []
    for layout, (name, digest) in SOURCES.items():
        file = args.source / name
        if hashlib.md5(file.read_bytes()).hexdigest() != digest:
            raise ValueError(f'Unexpected source digest for {file}')
        records.extend(extract(file, layout, args.output))
    manifest = args.output / 'series.json'
    manifest.write_text(json.dumps(records, separators=(',', ':')) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
