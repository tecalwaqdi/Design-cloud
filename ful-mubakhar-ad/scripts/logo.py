# Cuts the logo scan into: emblem (circle mark) and wordmark (text lines), white -> transparent.
# The CamScanner watermark at the bottom of the scan is left out of both crops.
import numpy as np
from PIL import Image
im = np.asarray(Image.open('assets/logo_raw.jpg').convert('RGB')).astype(float) / 255
a = 1 - im.min(axis=2)                       # white -> 0, ink -> 1
a = np.clip((a - 0.06) / 0.80, 0, 1)         # kill paper noise, solidify strokes
safe = np.maximum(a, 1e-3)[..., None]
rgb = np.clip((im - (1 - safe)) / safe, 0, 1) # un-blend from white
out = np.dstack([rgb, a])
img = Image.fromarray((out * 255).astype(np.uint8), 'RGBA')
def crop(box, name):
    c = img.crop(box); c = c.crop(c.getbbox()); c.save(f'assets/{name}.png'); print(name, c.size)
crop((300, 80, 980, 730), 'logo_emblem')
crop((150, 735, 1130, 915), 'logo_wordmark')
crop((150, 80, 1130, 915), 'logo_full')
