# Light-touch balance: exposure, gentle WB, soft shadows/highlights, a little clarity. No cutouts, no recolor.
import sys,numpy as np
from PIL import Image,ImageOps,ImageFilter
SRC='/home/user/rings-photos/rings'
def bal(im):
    a=np.asarray(im,np.float32)/255
    # partial gray-world white balance (30%) so the denim stays blue but sun cast is evened out
    m=a.reshape(-1,3).mean(0);g=m.mean();a*= (1+0.3*(g/m-1))
    L=a@[.299,.587,.114]
    # exposure to target mid luminance
    a*=np.clip(.47/np.median(L),.85,1.25)
    # highlight roll-off above .82, small shadow lift, gentle S-curve for punch
    a=np.where(a>.82,.82+(1-np.exp(-(a-.82)*3.2))/3.2*.95,a)
    a=a+0.05*np.exp(-((a-.12)**2)/.01)
    a=np.clip(a,0,1);a=a+0.10*(a-.5)*(1-abs(2*a-1))*2
    L=a@[.299,.587,.114];a=L[...,None]+(a-L[...,None])*1.06
    out=Image.fromarray((np.clip(a,0,1)*255).astype('uint8'))
    return out.filter(ImageFilter.UnsharpMask(radius=2.2,percent=45,threshold=2))
for i in sys.argv[1:]:
    im=ImageOps.exif_transpose(Image.open(f'{SRC}/IMG_{i}.jpeg')).convert('RGB')
    bal(im).save(f'img/{i}.jpg',quality=93);print(i,flush=True)
