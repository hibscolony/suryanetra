"""Generate independent Pillow inputs and reference pixels for the browser test."""
import base64
import io
import json
from pathlib import Path
import sys

import numpy as np
from PIL import Image, ImageOps, __version__ as pillow_version


def encode(data):
    return base64.b64encode(data).decode("ascii")


rng = np.random.default_rng(83)
cases = []
for w, h in [(160, 96), (32, 24), (511, 317), (320, 117), (320, 119), (19, 75)]:
    image = Image.fromarray(rng.integers(0, 256, (h, w, 3), dtype=np.uint8))
    stream = io.BytesIO()
    image.save(stream, format="PNG")
    resized = ImageOps.contain(image.convert("L"), (160, 96), Image.Resampling.BILINEAR)
    aligned = Image.new("L", (160, 96), int(np.asarray(resized).mean()))
    aligned.paste(resized, ((160 - resized.width) // 2, (96 - resized.height) // 2))
    cases.append({"shape": [w, h], "png": encode(stream.getvalue()), "pixels": encode(aligned.tobytes())})

root = Path(__file__).resolve().parents[1]
metadata = json.loads((root / "public/model/model_info.json").read_text())
thermal = {}
for label in metadata["classes"]:
    image_path = root / "public/media" / (label + ".jpg")
    thermal[label] = encode(image_path.read_bytes())
with np.load(root / "research" / "test_vector.npz") as archive:
    reference = {k: encode(archive[k].astype("<f4").tobytes()) for k in archive.files}
Path(sys.argv[1]).write_text(json.dumps({"pillow": pillow_version, "cases": cases, "thermal": thermal,
    "preprocessing": metadata["preprocessing"], **reference}), encoding="utf8")
