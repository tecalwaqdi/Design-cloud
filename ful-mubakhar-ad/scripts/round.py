# Square crop -> round PNG for the small inset plate.
import sys
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
src, dst, cx, cy, r = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:6])
im = Image.open(src).convert('RGB')
im = ImageEnhance.Color(im).enhance(1.15); im = ImageEnhance.Contrast(im).enhance(1.08)
im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
c = im.crop((cx-r, cy-r, cx+r, cy+r)); s = 4
m = Image.new('L', (2*r*s, 2*r*s), 0); ImageDraw.Draw(m).ellipse((0,0,2*r*s-1,2*r*s-1), fill=255)
c.putalpha(m.resize(c.size, Image.LANCZOS)); c.save(dst)
