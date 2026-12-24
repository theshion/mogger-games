# Last step: avatars, tokens, items, backgrounds and covers into img/, from there to public/img.
import numpy as np, sys
from PIL import Image, ImageFilter
import proc
from proc import *
def hexc(s): return np.array([int(s[i:i+2],16)/255 for i in(1,3,5)])
def heads():
    grd=np.random.default_rng(2).normal(0,.03,(600,600,1))
    def comp(n,bg,bg2,name):
        c,a=load(n);yy,xx=np.mgrid[0:600,0:600];t=np.clip(np.hypot(xx-300,yy-240)/430,0,1)[...,None];b=hexc(bg)*(1-t)+hexc(bg2)*t+grd
        q=c*a[...,None]+b*(1-a[...,None]);im=Image.fromarray((np.clip(q,0,1)*255).astype('uint8')).crop((60,40,540,520)).resize((200,200),Image.LANCZOS);im.save(f'img/bot-{name}.jpg',quality=88)
    for i,h in enumerate(['h1','h2','h3','h4','h5']): thermal(h,f'{h}-t',.92,(.5,.42)); film(h,f'{h}-f',.03,1.25)
    riso('h3','h3-b','#1f3bd1',11,.3);riso('h4','h4-r','#ff3d2e',11,1.1);riso('h3','h3-k','#14122a',11,.8);riso('h4','h4-k','#14122a',11,.5);oil('h1','h1-o');oil('h5','h5-o');oil('h2','h2-o')
    L=[('h1','#55575e','#0b0b0d','chip'),('h3-t','#1a0650','#080120','nova'),('h4-r','#ece3cf','#dcd2ba','rusty'),('h2-f','#c8c4ba','#6d6a64','echo'),('h5-o','#d4d8df','#878c97','ziggy'),
       ('h3-b','#ece3cf','#dcd2ba','luna'),('h2-f','#ff3d1f','#8c0d10','turbo'),('h4-t','#3a0a6c','#0a0230','vega'),('h1-o','#17181d','#050506','orbit'),('h3-k','#ffb400','#f09a00','bolt'),
       ('h4-f','#1f3bd1','#0d1a78','dash'),('h5-t','#5a0f7c','#0a0230','pixel'),('h4-k','#ff5a36','#ee4020','sparky'),('h3-f','#101114','#030304','cosmo'),('h2-o','#e7e3d9','#b5b0a4','gizmo')]
    for a in L: comp(*a)
def tokens():
    c,a=load('tk');c=np.pad(c,((30,30),(30,30),(0,0)));a=np.pad(a,30);L=blur(lum(c),1.5);h,w=a.shape
    for i,(d,m,l) in enumerate([('#a3130f','#ff3d2e','#ff8a72'),('#00594a','#00a77f','#6fdcb8'),('#c77700','#ffb400','#ffe08a'),('#0f1f8f','#2447e8','#7d98ff'),('#4c1686','#8f45d6','#c79bf2'),('#c23a76','#ff86b8','#ffc4dc'),('#0b6d93','#35b9e6','#a4e2f7'),('#4a2a10','#8a5a34','#c39a74'),('#b34700','#ff7a14','#ffbd85'),('#5f820a','#a2cf1d','#dcf08f'),('#45061d','#8c1540','#cf6088'),('#525969','#9097a8','#d3d7e0')]):
        q=np.where(L[...,None]<.3,hexc(d),np.where(L[...,None]<.86,hexc(m),hexc(l)));k=dots(np.clip((L-.05)/.5,0,1),16,.6)[...,None]*(L[...,None]<.42);q=q*(1-k*.75)+hexc(d)*k*.75
        A=Image.fromarray((a*255).astype('uint8')).filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.GaussianBlur(1));o=np.asarray(A).astype(float)/255;ink=hexc('#14122a');r=q*a[...,None]+ink*(1-a[...,None])
        P=np.asarray(A.filter(ImageFilter.MaxFilter(21)).filter(ImageFilter.GaussianBlur(1))).astype(float)/255;r=r*o[...,None]+hexc('#f7f1e2')*(1-o[...,None]);im=Image.fromarray((np.dstack([np.clip(r,0,1),P])*255).astype('uint8'),'RGBA');im=im.crop(im.getbbox());im.thumbnail((200,200),Image.LANCZOS);im.save(f'img/pawn{i}.webp',quality=90)
def cut(n,out,size,**k):
    im=Image.open(f'out/{n}.png').convert('RGBA');im=im.crop(im.getbbox());im.thumbnail(size,Image.LANCZOS);im.save(f'img/{out}.webp',quality=86,method=6)
def items():
    for a,b in [('coin','item-coin'),('papers','item-papers'),('vest','item-vest'),('star','item-lead')]: film(a,a+'-f',.012,1.05);cut(a+'-f',b,(300,300))
    for k in ['don','mafia','doctor','detective','singer','witness','bomber','townie','jester','maniac']: cut(k+'-p','role-'+k,(420,440))
    for a,b in [('crewman','crew'),('nobody','echo'),('eyemic','mic')]: cut(a,'air-'+b,(300,440))
    cut('drip','home-art',(420,420));oil('skin','skin-o')
def bgs():
    f=Image.open('out/frame.png').convert('RGBA');b=Image.open('out/bg-home.webp').convert('RGB')
    r=np.random.default_rng(1);yy,xx=np.mgrid[0:1560,0:780];base=.04+.055*np.exp(-(((xx-390)/330)**2+((yy-560)/520)**2));c=np.dstack([base]*3)*[1,1,1.06]+r.normal(0,.014,(1560,780,1));b=Image.fromarray((np.clip(c,0,1)*255).astype('uint8'))
    f=f.point(lambda v:v);b.paste(f,(0,0),f);b=Image.blend(b,Image.fromarray((np.clip(c,0,1)*255).astype('uint8')),.28);b.save('img/bg-home.webp',quality=80,method=6)
    c,a=load('skin-o');Y=np.abs(yy/780-1);v=(.16+.62*np.clip(Y,0,1)**1.4)[...,None];q=.02+c*v+r.normal(0,.012,(1560,780,1));Image.fromarray((np.clip(q*.5+.012,0,1)*255).astype('uint8')).save('img/bg-snakes.webp',quality=74,method=6)
    for n in ['air','uno','ludo','mafia','day']: Image.open(f'out/bg-{n}.webp').save(f'img/bg-{n}.webp',quality=66,method=6)
def covers():
    J=dict(quality=88,optimize=True,progressive=True)
    o=lambda n:Image.open(f'out/P-{n}.png').convert('RGB')
    for n in ['home','air','uno','ludo','snakes','mafia','store']: o(n).save(f'img/{n}.jpg',**J)
    o('day').save('img/mafia-day.jpg',**J);o('night').save('img/mafia-night.jpg',**J)
    for n,x in [('uno',500),('ludo',480),('snakes',600),('mafia',560)]:
        o(n).crop((x,30,x+660,690)).resize((320,320),Image.LANCZOS).save(f'img/{n}-t.jpg',**J);o('tile-'+n).save(f'img/tile-{n}.jpg',**J)
    o('air').crop((600,40,1240,680)).resize((320,320),Image.LANCZOS).save('img/air-t.jpg',**J);o('tile-air').save('img/tile-air.jpg',**J)
    o('tile-store').save('img/tile-store.jpg',**J)
    import glob
    for p in glob.glob('out/P-role-*.png'): Image.open(p).convert('RGB').save('img/'+p.split('P-')[1].replace('.png','.jpg'),**J)
globals()[sys.argv[1]]()
