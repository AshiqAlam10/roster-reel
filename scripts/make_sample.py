"""Draws public/sample-match.mp4: an animated practice match with no real people in it.
Run: python3 scripts/make_sample.py   (needs cairocffi, ffmpeg)"""
import math, subprocess, cairocffi as cairo
W, H, FPS, DUR = 1280, 720, 30, 38
CAMY, CAMZ, F, HZ = -7.5, 5.2, 900, 100
def P(x, y, z=0):
    d = y - CAMY
    return W/2 + F*(x-4.5)/d, HZ + F*(CAMZ-z)/d, F/d
HOME = {4:(1.6,7.2), 7:(1.4,2.6), 11:(4.5,7.6), 2:(7.4,7.2), 1:(4.5,1.6), 9:(7.4,2.6)}
AWAY = {3:(1.6,10.8), 5:(1.6,15.4), 8:(4.5,10.4), 6:(7.4,10.8), 10:(4.5,16.4), 12:(7.4,15.4)}
# contacts: time, team, jersey, x, y, z. Our athlete is home #7.
R = [
 [(1.5,'h',7,2.0,-0.3,2.6),(2.7,'a',10,4.6,15.8,.8),(3.8,'a',8,4.5,10.2,2.4),(4.7,'a',3,1.5,10.2,3.0),(5.4,'h',1,4.6,2.0,.5),(6.6,'h',11,4.6,7.8,2.4),(7.6,'h',2,7.6,7.9,3.0),(8.2,'x',0,6.8,15.6,.1)],
 [(10.0,'a',12,7.0,18.3,2.6),(11.2,'h',7,1.9,2.4,.8),(12.4,'h',11,4.4,7.8,2.4),(13.5,'h',7,1.3,7.9,3.1),(14.1,'x',0,7.2,14.8,.1)],
 [(16.4,'h',9,7.0,-0.3,2.6),(17.6,'a',5,1.8,15.2,.8),(18.7,'a',8,4.5,10.2,2.4),(19.6,'a',3,1.7,10.0,3.0),(19.75,'h',7,1.7,8.6,2.9),(20.5,'x',0,2.2,12.4,.1)],
 [(23.0,'a',10,4.5,18.3,2.6),(24.2,'h',9,7.0,2.4,.8),(25.3,'h',11,4.6,7.8,2.4),(26.2,'h',4,1.6,7.9,3.0),(26.9,'a',5,2.2,15.0,.5),(28.0,'a',8,4.6,10.2,2.4),(28.9,'a',6,7.4,10.1,3.0),(29.6,'h',7,2.2,3.0,.4),(30.8,'h',11,4.4,7.6,2.4),(31.8,'h',7,1.5,7.9,3.1),(32.4,'x',0,3.0,15.9,.1)],
 [(35.0,'h',7,2.0,-0.3,2.6),(36.3,'x',0,7.6,16.8,.1)],
]
def ball(t):
    for r in R:
        if r[0][0]-1.2 <= t < r[0][0]:
            c=r[0]; u=(t-(c[0]-1.2))/1.2; return c[3],c[4],1.1+(c[5]-1.1)*u+1.6*4*u*(1-u)*.6
        for a,b in zip(r,r[1:]):
            if a[0]<=t<b[0]:
                T=b[0]-a[0]; u=(t-a[0])/T
                return a[3]+(b[3]-a[3])*u, a[4]+(b[4]-a[4])*u, max(.12,a[5]+(b[5]-a[5])*u+4.9*T*T*u*(1-u))
        e=r[-1]
        if e[0]<=t<e[0]+.8:
            u=t-e[0]; return e[3],e[4]+u*3,.12+abs(math.sin(u*8))*.5*(1-u)
    return None
def where(team,n,base,t):
    x,y=base; jump=0; reach=0
    for r in R:
        for c in r:
            if (c[1],c[2])!=(team,n): continue
            dt=t-c[0]; w=math.exp(-(dt/(.75 if dt<0 else .9))**2)
            x+=(c[3]-x)*w; y+=(c[4]-y)*w
            if c[5]>2.5: jump=max(jump,max(0,1-(dt/.33)**2)*.75 if c[4]>0 and c[4]<18 else 0)
            if abs(dt)<.4: reach=1 if c[5]>1.5 else -1
    s=n*1.7; return x+.08*math.sin(t*1.9+s), y+.08*math.cos(t*1.6+s), jump, reach
surf=cairo.ImageSurface(cairo.FORMAT_RGB24,W,H); bg=cairo.ImageSurface(cairo.FORMAT_RGB24,W,H)
def poly(c,pts,rgb):
    for i,p in enumerate(pts): (c.move_to if i==0 else c.line_to)(*P(*p)[:2])
    c.close_path(); c.set_source_rgb(*rgb); c.fill()
def line(c,a,b,w,rgb=(1,1,1)):
    c.move_to(*P(*a)[:2]); c.line_to(*P(*b)[:2]); c.set_line_width(w); c.set_source_rgb(*rgb); c.stroke()
c=cairo.Context(bg)
c.set_source_rgb(.80,.85,.84); c.paint()
c.set_source_rgb(.70,.77,.76)
for i in range(9): c.rectangle(0,60+i*26,W,3); c.fill()
poly(c,[(-14,-3.6),(23,-3.6),(23,27),(-14,27)],(.06,.42,.38))
poly(c,[(0,0),(9,0),(9,18),(0,18)],(.95,.60,.28))
for a,b in [((0,0),(9,0)),((9,0),(9,18)),((9,18),(0,18)),((0,18),(0,0)),((0,6),(9,6)),((0,12),(9,12)),((0,9),(9,9))]: line(c,a,b,4)
def net(c):
    for z in [1.43+.1*i for i in range(11)]: line(c,(-.3,9,z),(9.3,9,z),1,(.2,.25,.25))
    for i in range(48): line(c,(-.3+i*.2,9,1.43),(-.3+i*.2,9,2.43),1,(.2,.25,.25))
    line(c,(-.3,9,2.43),(9.3,9,2.43),5); 
    for x in (-.5,9.5): line(c,(x,9,0),(x,9,2.5),7,(.12,.2,.2))
def player(c,x,y,j,reach,n,kit,ink):
    sx,sy,s=P(x,y,0); 
    c.new_path(); c.save(); c.translate(sx,sy); c.scale(1,.3); c.arc(0,0,.38*s,0,7); c.restore(); c.set_source_rgba(0,.1,.1,.28); c.fill()
    sx,sy,s=P(x,y,j); c.set_line_cap(cairo.LINE_CAP_ROUND); skin=(.62,.44,.33)
    c.set_line_width(.15*s); c.set_source_rgb(*skin)
    for d in (-.13,.13): c.move_to(sx+d*s,sy-.85*s); c.line_to(sx+d*1.5*s,sy-.05*s); c.stroke()
    c.set_line_width(.1*s)
    for d in (-1,1):
        c.move_to(sx+d*.22*s,sy-1.35*s)
        if reach==1: c.line_to(sx+d*.2*s,sy-2.15*s)
        elif reach==-1: c.line_to(sx+d*.05*s,sy-.85*s)
        else: c.line_to(sx+d*.36*s,sy-.9*s)
        c.stroke()
    c.set_source_rgb(.1,.16,.18); c.rectangle(sx-.21*s,sy-.95*s,.42*s,.25*s); c.fill()
    c.set_source_rgb(*kit); c.rectangle(sx-.24*s,sy-1.48*s,.48*s,.6*s); c.fill()
    c.set_source_rgb(*skin); c.new_path(); c.arc(sx,sy-1.68*s,.145*s,0,7); c.fill()
    c.set_source_rgb(.2,.13,.1); c.arc(sx,sy-1.72*s,.15*s,math.pi,0); c.fill()
    c.select_font_face("DejaVu Sans",cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD); c.set_font_size(.34*s)
    e=c.text_extents(str(n)); c.set_source_rgb(*ink); c.move_to(sx-e[2]/2-e[0],sy-1.07*s); c.show_text(str(n))
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr0','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','27','-preset','slow','-g','30','-pix_fmt','yuv420p','-movflags','+faststart','public/sample-match.mp4'],stdin=subprocess.PIPE)
for f in range(FPS*DUR):
    t=f/FPS; c=cairo.Context(surf); c.set_source_surface(bg); c.paint()
    items=[(9,'net',None)]
    for team,sq in (('h',HOME),('a',AWAY)):
        for n,b in sq.items():
            x,y,j,r=where(team,n,b,t); items.append((y,'p',(x,y,j,r,n,(.10,.22,.50) if team=='h' else (.93,.94,.92),(1,1,1) if team=='h' else (.1,.2,.2))))
    b=ball(t)
    if b: items.append((b[1]-.02,'b',b))
    for y,k,v in sorted(items,key=lambda i:-i[0]):
        if k=='net': net(c)
        elif k=='p': player(c,*v)
        else:
            gx,gy,s=P(v[0],v[1],0); c.new_path(); c.save(); c.translate(gx,gy); c.scale(1,.3); c.arc(0,0,.15*s,0,7); c.restore(); c.set_source_rgba(0,.1,.1,.3); c.fill()
            bx,by,s=P(*v); c.new_path(); c.arc(bx,by,max(5,.15*s),0,7); c.set_source_rgb(1,.88,.25); c.fill_preserve(); c.set_line_width(1.5); c.set_source_rgb(.1,.2,.5); c.stroke()
    ff.stdin.write(bytes(surf.get_data()))
ff.stdin.close(); ff.wait()
