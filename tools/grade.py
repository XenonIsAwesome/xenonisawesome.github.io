"""Brighten tools/cutout.png (the photo with its background removed) so it
reads through small bubble windows. Writes assets/portrait.webp (RGBA)."""
import numpy as np
from PIL import Image

N = 1280
im = Image.open("tools/cutout.png").convert("RGBA").resize((N, N), Image.LANCZOS)
a = np.asarray(im, dtype=float) / 255
rgb = np.clip(a[..., :3], 0, 1) ** 0.6                          # lift the dark photo
lum = (rgb @ np.array([0.3, 0.59, 0.11]))[..., None]
rgb = np.clip(lum + (rgb - lum) * 1.3, 0, 1)                     # restore saturation
rgb = np.clip((rgb - 0.35) * 1.2 + 0.35, 0, 1)                   # contrast
rgb = 0.16 + 0.84 * rgb                                          # keep hair and hoodie visible
out = np.dstack([rgb, a[..., 3]])
Image.fromarray((out * 255).astype(np.uint8), "RGBA").save("assets/portrait.webp", quality=90, method=6)
