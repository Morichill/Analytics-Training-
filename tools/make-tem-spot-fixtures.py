"""Extract original 16-bit TitanX CBED patterns and reference spot coordinates.

Use the Al_irradiated.dm4 and Al_irradiated_calibration.h5 files from Zenodo
7041997. Requires NumPy, h5py and ncempy.
"""
import argparse
import gzip
import hashlib
import json
from pathlib import Path

import h5py
import numpy as np
from ncempy.io import dm

GRID = (4, 15, 26, 37)
ORIENTATION_POSITIONS = ((0, 1), (10, 11), (20, 21), (30, 31))
PROFILE = {
    'format': 'analytics-studio-tem-azimuth', 'version': 1, 'width': 512,
    'height': 512, 'ratio': .9692185865898341, 'angle': 2.069333594429242,
}


def verify(file, expected):
    with file.open('rb') as stream:
        if hashlib.file_digest(stream, 'md5').hexdigest() != expected:
            raise ValueError(f'Unexpected source digest: {file}')


def points(table, i, j):
    data = table[i, j]
    return np.stack((data['qy'], data['qx']), axis=1), data['intensity']


def beam_index(positions):
    # The transmitted disk is close to the middle, even when a Bragg disk
    # precedes it in the intensity-sorted list supplied by the authors.
    return np.argmin(np.linalg.norm(positions - 256, axis=1))


def orientation(raw, corrected, pixel_reciprocal):
    directions = []
    for i, j in ORIENTATION_POSITIONS:
        q, _ = points(corrected, i, j)
        uncorrected, _ = points(raw, i, j)
        vectors = (q - q[beam_index(uncorrected)]) * pixel_reciprocal
        radius = np.linalg.norm(vectors, axis=1)
        family = vectors[(radius > 4.4) & (radius < 5.4)]
        vector = family[np.argmin(np.arctan2(family[:, 1], family[:, 0]) ** 2)]
        directions.append(vector / np.linalg.norm(vector))
    u = np.mean(directions, axis=0)
    u /= np.linalg.norm(u)
    return np.stack([u, [-u[1], u[0]]])


def prepare(arg):
    verify(arg.raw, '6af75a89b60a812011870c7f985502fa')
    verify(arg.calibration, '30b921344b22af6315a8ddf667d92a06')
    arg.output.mkdir(parents=True, exist_ok=True)
    records = []
    with h5py.File(arg.calibration) as h5, dm.fileDM(str(arg.raw)) as source:
        tables = h5['4DSTEM_experiment/data/pointlistarrays']
        standard_raw = tables['braggpeaks_cal_shiftcorr/data']
        standard_corrected = tables['braggpeaks_cal_ellipsecorr/data']
        a = np.concatenate([points(standard_raw, i, j)[0] for i in range(30) for j in range(30)])
        b = np.concatenate([points(standard_corrected, i, j)[0] for i in range(30) for j in range(30)])
        transform = np.linalg.lstsq(np.c_[a, np.ones(len(a))], b, rcond=None)[0][:2]
        reference_scale = float(h5['4DSTEM_experiment/metadata/calibration/Q_pixel_size'][()])
        # A determinant-one profile preserves the isotropic part of the original scale.
        reciprocal = reference_scale * np.sqrt(np.linalg.det(transform))
        raw_table = tables['braggpeaks_sim_raw/data']
        ref_table = tables['braggpeaks_sim_ellipsecorr/data']
        basis = orientation(raw_table, ref_table, reference_scale)
        detector = source.getMemmap(0)
        if detector.shape != (1600, 512, 512) or detector.dtype != np.uint16:
            raise ValueError('Unexpected TitanX detector dimensions or sample type')
        frames = detector.reshape(40, 40, 512, 512)
        for i in GRID:
            for j in GRID:
                pixel = frames[i, j]
                positions, strength = points(raw_table, i, j)
                corrected, _ = points(ref_table, i, j)
                center = beam_index(positions)
                plane = (corrected - corrected[center]) * reference_scale @ basis.T / (20 / 4.0495)
                indices = np.rint(plane).astype(int)
                residual = np.linalg.norm(indices - plane, axis=1)
                eligible = ((residual < .085) & (strength >= 2) &
                            (np.linalg.norm(positions - positions[center], axis=1) > 45))
                refs = [{'hkl': [int(2 * h), int(2 * k), 0], 'point': point.round(7).tolist()}
                        for (h, k), point in zip(indices[eligible], positions[eligible])]
                name = f'al-{i:02}-{j:02}'
                raw_bytes = pixel.astype('<u2', copy=False).tobytes()
                (arg.output / (name + '.u16.gz')).write_bytes(gzip.compress(raw_bytes, mtime=0))
                pedestal = float(np.percentile(pixel, 20))
                visible = np.log1p(np.maximum(0, pixel.astype(float) - pedestal))
                low, high = map(float, np.percentile(visible, [5, 99.5]))
                records.append({'file': name, 'row': i, 'column': j,
                                'sha256': hashlib.sha256(raw_bytes).hexdigest(),
                                'center': positions[center].round(7).tolist(), 'refs': refs,
                                'lut': [pedestal, low, high]})
    manifest = {'kv': 300, 'L': 195, 'size': 512, 'diskRadius': 33, 'reciprocal': float(reciprocal),
                'published': reference_scale, 'profile': PROFILE, 'basis': basis.tolist(), 'series': records}
    (arg.output / 'series.json').write_text(json.dumps(manifest, indent=1) + '\n', encoding='utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('raw', type=Path)
    parser.add_argument('calibration', type=Path)
    parser.add_argument('output', type=Path)
    prepare(parser.parse_args())
