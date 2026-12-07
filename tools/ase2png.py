"""Convert an Aseprite file to a PNG sprite sheet: every frame side by side, visible layers merged
(layer and cel opacity kept, hidden layers skipped). Tilemap layers are drawn from their tileset, and
guide layers named "autotile" are always skipped. No Aseprite needed; uses Pillow.

    python3 tools/ase2png.py art.aseprite assets/img/name.png
    python3 tools/ase2png.py art.aseprite assets/img/name.png --layer-rows
        one row per layer (top of the sheet = bottom layer), every frame across, hidden layers included;
        prints the layer names in row order (for scenes the game draws layer by layer)
    python3 tools/ase2png.py art.aseprite assets/img/name.png --skip "tiles"
        also leaves out the named layer (e.g. a see-through tracing guide left visible); repeatable
"""
import struct, zlib, sys
from PIL import Image
def load(path,only=None,skip=()):
    d=open(path,'rb').read()
    size,magic,nf,W,H,depth=struct.unpack_from('<IHHHHH',d,0)
    assert magic==0xA5E0
    flags=struct.unpack_from('<I',d,14)[0]
    transp=d[28]
    pos=128; layers=[]; palette={}; frames=[]; tilesets={}
    for f in range(nf):
        fsize,fm,old,dur=struct.unpack_from('<IHHH',d,pos)
        nch=struct.unpack_from('<I',d,pos+12)[0] or old
        p=pos+16; cels=[]
        for c in range(nch):
            csz,ct=struct.unpack_from('<IH',d,p); body=p+6
            if ct==0x2004:
                lf,lt,child,_,_,blend,op=struct.unpack_from('<HHHHHHB',d,body)
                nl=struct.unpack_from('<H',d,body+16)[0]
                name=d[body+18:body+18+nl].decode()
                ts=struct.unpack_from('<I',d,body+18+nl)[0] if lt==2 else None
                layers.append(dict(flags=lf,type=lt,child=child,blend=blend,op=op,name=name,tileset=ts))
            elif ct==0x2023:
                tid,tf,nt,tw,th=struct.unpack_from('<IIIHH',d,body)
                q=body+32; nl=struct.unpack_from('<H',d,q)[0]; q+=2+nl
                if tf&1: q+=8
                if tf&2:
                    cl=struct.unpack_from('<I',d,q)[0]
                    tilesets[tid]=(tw,th,Image.frombytes('RGBA',(tw,th*nt),zlib.decompress(d[q+4:q+4+cl])))
            elif ct==0x2019:
                n,a,b=struct.unpack_from('<III',d,body); q=body+20
                for i in range(a,b+1):
                    ef,r,g,bb,al=struct.unpack_from('<HBBBB',d,q); q+=6
                    if ef&1: q+=2+struct.unpack_from('<H',d,q)[0]
                    palette[i]=(r,g,bb,al)
            elif ct==0x2005:
                li,x,y,op,typ=struct.unpack_from('<HhhBH',d,body)
                q=body+16
                if typ==1: cels.append(dict(li=li,link=struct.unpack_from('<H',d,q)[0],op=op))
                elif typ in (0,2):
                    w,h=struct.unpack_from('<HH',d,q); raw=d[q+4:p+csz]
                    if typ==2: raw=zlib.decompress(raw)
                    cels.append(dict(li=li,x=x,y=y,w=w,h=h,raw=raw,op=op))
                elif typ==3:
                    w,h,bpt,idm=struct.unpack_from('<HHHI',d,q)
                    ids=struct.unpack('<%dI'%(w*h),zlib.decompress(d[q+32:p+csz]))
                    cels.append(dict(li=li,x=x,y=y,w=w,h=h,tiles=[i&idm for i in ids],op=op))
            p+=csz
        frames.append((dur,cels)); pos+=fsize
    def toimg(c):
        if 'tiles' in c:
            tw,th,img=tilesets[layers[c['li']]['tileset']]
            im=Image.new('RGBA',(c['w']*tw,c['h']*th))
            for k,t in enumerate(c['tiles']):
                if t: im.alpha_composite(img.crop((0,t*th,tw,t*th+th)),((k%c['w'])*tw,(k//c['w'])*th))
            return im
        w,h,raw=c['w'],c['h'],c['raw']
        if depth==32: return Image.frombytes('RGBA',(w,h),raw)
        if depth==16:
            im=Image.frombytes('LA',(w,h),raw).convert('RGBA'); return im
        im=Image.new('RGBA',(w,h)); px=[]
        for i,v in enumerate(raw): px.append((0,0,0,0) if v==transp else palette.get(v,(0,0,0,0)))
        im.putdata(px); return im
    # visibility includes parents
    def visible(i):
        if only is not None: return i==only
        lvl=layers[i]['child']
        if not layers[i]['flags']&1 or layers[i]['name'].lower()=='autotile' or layers[i]['name'] in skip: return False
        for j in range(i-1,-1,-1):
            if layers[j]['child']<lvl:
                if not layers[j]['flags']&1: return False
                lvl=layers[j]['child']
        return True
    out=[]
    for fi,(dur,cels) in enumerate(frames):
        canvas=Image.new('RGBA',(W,H))
        bylayer={c['li']:c for c in cels}
        for li in range(len(layers)):
            if li not in bylayer or layers[li]['type'] not in (0,2) or not visible(li): continue
            c=bylayer[li]
            if 'link' in c: c=[x for x in frames[c['link']][1] if x['li']==li][0]
            im=toimg(c)
            a=c['op']*layers[li]['op']/255/255 if flags&1 else c['op']/255
            if a<1: im.putalpha(im.getchannel('A').point(lambda v:int(v*a+.5)))
            if layers[li]['blend']!=0: print('warn blend',layers[li]['name'])
            canvas.alpha_composite(im,(c['x'],c['y']))
        out.append((dur,canvas))
    return W,H,layers,out
if __name__=='__main__':
    if '--layer-rows' in sys.argv:
        W,H,layers,_=load(sys.argv[1])
        rows=[i for i,l in enumerate(layers) if l['type'] in (0,2) and l['name'].lower()!='autotile']
        sheets=[load(sys.argv[1],only=i)[3] for i in rows]
        n=len(sheets[0]);sheet=Image.new('RGBA',(W*n,H*len(rows)))
        for r,fr in enumerate(sheets):
            for f,(_,im) in enumerate(fr): sheet.paste(im,(f*W,r*H))
        sheet.save(sys.argv[2]);print(W,H,n,[layers[i]['name'] for i in rows],[d for d,_ in sheets[0]]);sys.exit()
    skip=[sys.argv[i+1] for i,a in enumerate(sys.argv) if a=='--skip']
    W,H,layers,fr=load(sys.argv[1],skip=skip)
    print(W,H,len(fr),[ (l['name'],l['flags']&1,l['op']) for l in layers],[d for d,_ in fr])
    sheet=Image.new('RGBA',(W*len(fr),H))
    for i,(_,im) in enumerate(fr): sheet.paste(im,(i*W,0))
    sheet.save(sys.argv[2])
