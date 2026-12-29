# Portrait-mode look: the ring stays sharp, the real background behind it is blurred (no cutout, no replacement).
import sys,numpy as np
from PIL import Image,ImageFilter
MK='/tmp/claude-0/s/990661973793/scratchpad/rp/mask'
def wblur(a,w,r):  # mask-weighted blur so ring colours do not bleed into the background
    num=np.dstack([np.asarray(Image.fromarray((a[...,c]*w*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)),np.float32) for c in range(3)])
    den=np.asarray(Image.fromarray((w*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)),np.float32)[...,None]
    return num/np.maximum(den,1)
for i in sys.argv[1:]:
    im=Image.open(f'img/{i}.jpg');a=np.asarray(im,np.float32)/255
    m=Image.open(f'{MK}/{i}_m.png').convert('L').resize(im.size)
    m=m.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(6))
    s=np.asarray(m,np.float32)/255;s=np.clip((s-.25)/.5,0,1)
    w=1-np.asarray(m.filter(ImageFilter.MaxFilter(31)),np.float32)/255;w=np.clip(w,0,1)+1e-3
    near,far=wblur(a,w,14),wblur(a,w,34)
    h=a.shape[0];g=np.clip((np.arange(h)/h-.15)/.7,0,1)[:,None,None]  # top = far, bottom = near
    bg=far*(1-g)+near*g
    L=bg@[.299,.587,.114];bg=(L[...,None]+(bg-L[...,None])*.85)*.86   # background a touch darker and calmer
    fill=wblur(a,w,60);Lf=fill@[.299,.587,.114];fill=(Lf[...,None]+(fill-Lf[...,None])*.85)*.86
    Image.fromarray((np.clip(fill,0,1)*255).astype('uint8')).save(f'img/b_{i}.jpg',quality=90)
    out=a*s[...,None]+bg*(1-s[...,None])
    Image.fromarray((np.clip(out,0,1)*255).astype('uint8')).save(f'img/p_{i}.jpg',quality=93);print(i,flush=True)
