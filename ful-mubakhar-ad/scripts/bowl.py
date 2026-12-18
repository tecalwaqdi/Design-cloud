# Cuts the sahawiq bowl out of its photo: rim ellipse + bowl body, soft edge, colour lift.
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
im = Image.open('assets/sahawiq_raw.jpg').convert('RGB')
im = ImageEnhance.Color(im).enhance(1.12); im = ImageEnhance.Contrast(im).enhance(1.1)
im = ImageEnhance.Brightness(im).enhance(1.04)
S = 4; W, H = im.size
big = im.resize((W*S, H*S), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=3, percent=70, threshold=2))
m = Image.new('L', big.size, 0); d = ImageDraw.Draw(m)
s = lambda *v: [x*S for x in v]
d.ellipse(s(-2, 78, 526, 470), fill=255)                      # bowl rim seen from above
m = m.filter(ImageFilter.GaussianBlur(S*1.2))
big.putalpha(m)
big = big.crop(big.getbbox())
big = big.resize((big.width//2, big.height//2), Image.LANCZOS)
big.save('assets/sahawiq.png'); print(big.size)
