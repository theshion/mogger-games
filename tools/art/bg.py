# Backgrounds made from noise: liquid chrome, heat flow, roller ink, scales, photocopy.
import numpy as np
from PIL import Image, ImageFilter
from proc import ramp
import sys
def field(h,w,s,seed):
    r=np.random.default_rng(seed);f=np.fft.rfft2(r.normal(size=(h,w)));fy=np.fft.fftfreq(h)[:,None]*s;fx=np.fft.rfftfreq(w)[None]*s
    x=np.fft.irfft2(f*np.exp(-(fx**2+fy**2)*12),(h,w));x-=x.mean();return x/x.std()
def warp(a,dx,dy):
    h,w=a.shape;yy,xx=np.mgrid[0:h,0:w].astype(float);x=np.clip(xx+dx,0,w-1.001);y=np.clip(yy+dy,0,h-1.001);x0=x.astype(int);y0=y.astype(int);u=x-x0;v=y-y0
    return (a[y0,x0]*(1-u)+a[y0,x0+1]*u)*(1-v)+(a[y0+1,x0]*(1-u)+a[y0+1,x0+1]*u)*v
def chrome(h,w,bias,seed,s=300,t=0.):
    f=field(h,w,s,seed)*.8+field(h,w,s*.45,seed+1)*.22+bias;d=np.clip(f-t,0,None);z=np.sqrt(d)*s*.34;gy,gx=np.gradient(z);n=np.sqrt(gx**2+gy**2+1);nx,ny,nz=-gx/n,-gy/n,1/n
    # what a mirror sees: bright sky, dark horizon, a floor, two lamps
    v=ny*1.0+.18*np.sin(nx*3+1);e=np.interp(v,[-1,-.62,-.34,-.2,-.04,.02,.12,.3,.52,.7,1],[1,.42,.12,.95,1,.02,.03,.55,.16,.03,.7]);e+=.5*np.exp(-((nx+.55)/.09)**2)+.35*np.exp(-((nx-.62)/.06)**2);e*=.35+.65*nz**.25 if False else 1
    a=np.clip((f-t)*60,0,1);return np.clip(e,0,1),a
def grain(c,g,seed=9): return c+np.random.default_rng(seed).normal(0,g,c.shape[:2])[...,None]
def out(c,n,q=80): Image.fromarray((np.clip(c,0,1)*255).astype('uint8')).save(f'out/{n}.webp',quality=q,method=6)
H,W=1560,780;yy,xx=np.mgrid[0:H,0:W].astype(float);X=xx/W*2-1;Y=yy/H*2-1
def home():
    b=2.6*(np.abs(X)**2.6*.9+np.abs(Y)**5*1.1)-2.75+.5*X*Y;e,a=chrome(H,W,b,21,330)
    base=.045+.05*np.exp(-((X/.8)**2+((Y+.15)/.7)**2));c=np.dstack([base]*3)*np.array([1,1.0,1.08]);m=(e*.8)[...,None]*np.array([.96,.98,1.04]);c=c*(1-a[...,None])+m*a[...,None];out(grain(c,.018),'bg-home')
def uno():
    a=field(H,W,300,4);b=field(H,W,300,5);f=field(H,W,240,6);f=warp(f,a*150,b*150);f=warp(f,b*60,a*60);t=.13+.17*f-.12*(np.abs(X)<2)*(1-np.abs(Y))**1.0;t=np.clip(t,0.02,.5);c=ramp(t,[(0,'#080120'),(.14,'#160547'),(.26,'#3a0a7c'),(.36,'#8d1077'),(.46,'#e8372f'),(.5,'#ff8a1a')]);out(grain(c,.028),'bg-uno')
def ink(h,w,seed):
    p=field(h,w,260,seed)*.5+field(h,w,30,seed+1)*.45+field(h,w,6,seed+2)*.55;st=np.repeat(np.random.default_rng(seed).normal(size=(1,w)),h,0);st=np.asarray(Image.fromarray(((st-st.min())/np.ptp(st)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(3))).astype(float)/255-.5
    return p*.6+st*2.2
def ludo():
    k=ink(H,W,31);paper=np.array([.925,.89,.81]);blue=np.array([.105,.165,.60]);m=np.clip((k+1.95)*1.6,0,1)[...,None];tone=(1+.05*field(H,W,120,3))[...,None];c=paper*(1-m)+blue*tone*m;out(grain(c,.022),'bg-ludo')
def snakes():
    S=92;u=(xx/S+yy/S/1.25);v=(xx/S-yy/S/1.25);fu=u-np.floor(u)-.5;fv=v-np.floor(v)-.5;r=np.maximum(np.abs(fu),np.abs(fv));hh=np.sqrt(np.clip(.25-r**2*1.02,0,None));gy,gx=np.gradient(hh*S*.7);n=np.sqrt(gx**2+gy**2+1);l=(-gx*.35-gy*-.0-gy*.75+.5)/n/1.1;l=np.clip(l,0,1)
    p=(yy/H*1.3+xx/W*.6+.16*field(H,W,420,8))*2*np.pi;tint=np.dstack([.5+.5*np.cos(p+.4),.5+.5*np.cos(p+2.0),.5+.5*np.cos(p+3.9)]);f=(.28+.72*np.clip(np.abs(Y)*1.0+.12*field(H,W,500,2),0,1))[...,None];c=.03+l[...,None]*.34*f*(.55+.65*tint);out(grain(c,.016),'bg-snakes')
def mafia():
    k=ink(H,W,51);base=.052+.02*k;sc=.012*((yy%4)<2);sp=np.exp(-((X/.9)**2+((Y+.62)/.45)**2))*.1;c=np.dstack([base-sc+sp]*3);ln=field(H,W,3,77)>3.4;c+=ln[...,None]*.2;out(grain(c,.026),'bg-mafia')
def day():
    k=ink(H,W,61);c=np.array([.90,.88,.83])*(1-.05*np.clip(k,-2,2)*.7)[...,None];fold=np.exp(-((yy-H*.5)/3)**2)*.16+np.exp(-((xx-W*.5)/2.4)**2)*.10;c-=fold[...,None];out(grain(c,.03),'bg-day')
def air(h=H,w=W,name='bg-air',S0=26):
    # a loudspeaker grille in dark green metal, one light far away behind it
    y,x=np.mgrid[0:h,0:w].astype(float);u=x/S0;v=y/(S0*.866);row=np.floor(v);fx=(u+.5*(row%2))%1-.5;fy=v-row-.5;r=np.hypot(fx,fy*.866);hole=np.clip((.30-r)*S0*.9+.5,0,1);lip=np.clip((r-.27)*9,0,1)*np.clip((.41-r)*9,0,1)*np.clip(.5-fy*2.1-fx*.7,0,1)
    nx=x/w*2-1;ny=y/h*2-1;g=np.exp(-((nx+.0)**2/.55+(ny+.62)**2/.32));k=field(h,w,220,5);base=np.array([.020,.047,.042])*(1+.16*k)[...,None]+np.array([.018,.075,.062])*g[...,None]
    deep=np.array([.004,.010,.009])+np.array([.02,.20,.155])*(g**1.8*np.clip(.55+.3*k,0,1))[...,None];c=base*(1-hole[...,None])+deep*hole[...,None]+lip[...,None]*(np.array([.045,.12,.10])*(.35+g)[...,None])
    c*=(1-.38*np.clip(ny,0,1)**1.2)[...,None];out(grain(c,.014),name)
def airw(): air(720,1280,'air-w',30)
def misc():
    h,w=720,1280;Y2,X2=np.mgrid[0:h,0:w].astype(float);x=X2/w*2-1;y=Y2/h*2-1;b=2.6*(np.abs(x)**7*1.1+np.abs(y)**3.4*.95)-2.55+.9*x*y;e,a=chrome(h,w,b,35,250);Image.fromarray((np.dstack([e*245,e*250,np.clip(e*1.03,0,1)*255,a*255])).astype('uint8'),'RGBA').save('out/edge.png')
    a=field(h,w,300,4);bb=field(h,w,300,5);f=warp(field(h,w,220,16),a*140,bb*140);t=np.clip(.16+.16*f+.1*x,0,.52);Image.fromarray((np.clip(grain(ramp(t,[(0,'#080120'),(.14,'#160547'),(.26,'#3a0a7c'),(.36,'#8d1077'),(.46,'#e8372f'),(.55,'#ffa01a')]),.02),0,1)*255).astype('uint8')).save('out/flow.png')
    k=ink(h,w,31);edge=np.clip((np.abs(X2/560.-.5)*2-.55)*2.4,0,1);m=np.clip((k+2.5-edge*2.6)*1.6,0,1);Image.fromarray(np.dstack([np.full((h,w,3),255.),m*255]).astype('uint8'),'RGBA').save('out/roller.png')
if __name__=="__main__": globals()[sys.argv[1]]()
