# Turns the 3D renders into prints: thermal camera, riso ink, oil film, newspaper dots.
import numpy as np
from PIL import Image, ImageFilter
rng=np.random.default_rng(4)
def load(n):
    a=np.asarray(Image.open(f'out/{n}.png').convert('RGBA')).astype(float)/255; return a[...,:3],a[...,3]
lum=lambda c:c@np.array([.3,.59,.11])
def save(c,a,n): Image.fromarray((np.dstack([np.clip(c,0,1),np.clip(a,0,1)])*255).astype('uint8'),'RGBA').save(f'out/{n}.png')
def ramp(x,stops):
    p=[s[0] for s in stops];c=np.array([[int(s[1][i:i+2],16)/255 for i in(1,3,5)] for s in stops])
    return np.dstack([np.interp(x,p,c[:,k]) for k in range(3)])
def blur(x,r): return np.asarray(Image.fromarray((np.clip(x,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)/255
HEAT=[(0,'#0a0230'),(.18,'#3a0a8c'),(.36,'#b3127f'),(.55,'#ff3b2a'),(.75,'#ffa800'),(.92,'#fff36b'),(1,'#ffffff')]
def thermal(n,out,gain=1.0,mid=(.55,.55)):
    c,a=load(n);h,w=a.shape;L=lum(c);yy,xx=np.mgrid[0:h,0:w]
    warm=np.exp(-(((xx/w-mid[0])/.36)**2+((yy/h-mid[1])/.42)**2))
    t=.12+.42*warm*blur(a,14)+gain*.62*(.55*blur(L,1.2)+.45*blur(L,9)); t+=rng.normal(0,.016,(h,w)); t+=.012*np.sin(yy*1.6)
    save(ramp(t,HEAT),a,out)
def dots(L,cell,ang):
    h,w=L.shape;yy,xx=np.mgrid[0:h,0:w];c,s=np.cos(ang),np.sin(ang);u=(xx*c+yy*s)/cell*np.pi*2;v=(-xx*s+yy*c)/cell*np.pi*2
    s=(np.cos(u)+np.cos(v))/4+.5; return np.clip((s-(L*1.02-.01))*cell*.55+.5,0,1) # 1 = ink
def riso(n,out,ink,cell=9,ang=.4,lo=.2,hi=.82):
    c,a=load(n);L=np.clip((lum(c)-lo)/(hi-lo),0,1)**.8*.86;k=dots(blur(L,1),cell,ang)*(a>.5);h,w=a.shape
    n1=blur(rng.random((h,w)),1.1);k*=np.where(n1>.43,1,.72);k*=.95;i=np.array([int(ink[j:j+2],16)/255 for j in(1,3,5)]);save(np.ones((h,w,3))*i,k,out)
def oil(n,out):
    c,a=load(n);L=lum(c);h,w=a.shape;yy,xx=np.mgrid[0:h,0:w];sat=c.max(2)-c.min(2);red=(c[...,0]>.45)&(c[...,1]<.25)
    p=(blur(L,5)*2.1+yy/h*1.5+xx/w*.7)*2*np.pi;f=np.dstack([.5+.5*np.cos(p),.5+.5*np.cos(p+2.2),.5+.5*np.cos(p+4.3)])
    M=np.clip(sat*7-.25,0,1)[...,None];M=np.dstack([blur(M[...,0],4)]*3);x=(L[...,None]*1.5)**1.05;q=x*(1-M*.8)+M*.8*x*(.35+1.25*f)
    q=np.where(red[...,None],c,q);q+=rng.normal(0,.014,(h,w,1));save(q,a,out)
def film(n,out,g=.03,k=1.18,keep=True):
    c,a=load(n);h,w=a.shape;L=lum(c);s=np.clip((c.max(2)-c.min(2))*4-.6,0,1)[...,None]
    G=np.clip((L-.5)*k+.53,0,1);G=np.where(G<.5,G*.96+.03,G);b=np.dstack([G*1.0,G*.985,G*.96]);q=b*(1-s)+c*s if keep else b
    q+=rng.normal(0,g,(h,w,1));save(q,a,out)
if __name__=='__main__':
    thermal('cards','uno-p',1.0)
    riso('clayCone','ludo-a','#1f3bd1',9,.26);riso('clayDie','ludo-b','#ff3d2e',9,1.3);riso('clayDie2','ludo-c','#ffb400',8,.8);riso('clayDie','ludo-k','#14122a',9,.78,.02,.42)
    oil('climb','snakes-p')
    for k in ['don','mafia','doctor','detective','singer','witness','bomber','townie','jester','maniac','trio']: film(k,k+'-p')
    c,a=load('trio');k=dots(blur(np.clip((lum(c)-.0)*1.5,0,1)*.9+.04,1),9,.78)*(a>.4);save(np.zeros(c.shape)+.07,k,'trio-n')
