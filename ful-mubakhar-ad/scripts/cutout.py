# Crops each plate photo to an elliptical cut-out (transparent PNG) and lifts colour a little.
import sys
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
def cut(src, dst, box, scale=2):
    im = Image.open(src).convert('RGB')
    im = ImageEnhance.Color(im).enhance(1.18)
    im = ImageEnhance.Contrast(im).enhance(1.08)
    im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
    x0,y0,x1,y1 = box
    # pad canvas so ellipse may exceed the photo edge
    pad = 200
    big = Image.new('RGB', (im.width+2*pad, im.height+2*pad), (235,238,240))
    big.paste(im, (pad,pad))
    c = big.crop((x0+pad,y0+pad,x1+pad,y1+pad))
    w,h = c.size
    m = Image.new('L', (w*scale,h*scale), 0)
    ImageDraw.Draw(m).ellipse((0,0,w*scale-1,h*scale-1), fill=255)
    m = m.resize((w,h), Image.LANCZOS)
    c.putalpha(m)
    c.save(dst)
cut(sys.argv[1], sys.argv[2], tuple(map(int, sys.argv[3].split(','))))
