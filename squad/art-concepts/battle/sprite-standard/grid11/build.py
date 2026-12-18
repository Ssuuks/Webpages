from pixels import *
from PIL import ImageDraw
refs=json.load(open('refs.json'))
def scale(img,s):
    return img.resize((img.width*s,img.height*s),0)
def board(w,h):
    return Image.new('RGB',(w*18,h*22),'#9eacb7')
line=board(11,1)
compare=board(21,11)
loops=[board(11,2) for _ in range(8)]
index={}
assert [3+round(18*r) for r in (0,.33,.6,1)]==[3,9,14,21]
assert G['anchor']==[G['axis']*3,G['sole']*3]
for i,h in enumerate(refs):
    p=heroes[h]
    hair=[max(map(len,p['back'].split('/'))),len(p['back'].split('/'))]
    kind='long' if p['long'] else 'short'
    assert all(v<=limit for v,limit in zip(hair,G['hairMax'][kind]))
    assert p['trim'][1]>=G['decorationTop']
    index[h]=dict(hair=kind,backMaskSize=hair,baseBounds=draw(h)[0].getbbox())
    for group,poses in {
       'views':[(v,None,None) for v in ['base','DOWN','UP','LEFT','RIGHT']],
       'walk':[('UP',j,None) for j in range(8)],
       'attack':[('UP',j,j) for j in range(8)]
    }.items():
        sheet=Image.new('RGBA',(72,44))
        frames=[]
        seen={}
        for j,pose in enumerate(poses):
            im,m,e=draw(h,*pose)
            if group=="attack":
                feet=(5,17,13,21)
                assert im.crop(feet).tobytes()==draw(h,"UP",j)[0].crop(feet).tobytes()
            x,y=j%4*18,j//4*22
            assert set(im.getchannel('A').tobytes())=={0,255}
            assert im.getbbox()[3]==21
            if m:assert im.getpixel(tuple(m))[3]
            f=dict(name=pose[0] if group=='views' else group+str(j+1),rect=[3*x,3*y,54,66],muzzle=m,effect=e)
            assert im.tobytes() not in seen,(h,group,j)
            assert f['rect'][0]+54<=216 and f['rect'][1]+66<=132
            seen[im.tobytes()]=j
            frames.append(f)
            sheet.paste(im,(x,y))
            if pose[0]=='base':line.paste(im,(18*i,0),im)
            if group!='views':loops[j].paste(im,(18*i,22*(group=='attack')),im)
            if m or e:im.putpixel(tuple(m or e),(255,50,20,255) if m else (0,255,235,255))
            compare.paste(im,((j+dict(views=0,walk=5,attack=13)[group])*18,i*22),im)
        out=scale(sheet,3)
        assert out.resize(sheet.size,0).tobytes()==sheet.tobytes()
        out.save(h+'-'+group+'.png')
        index[h][group]=dict(file=h+'-'+group+'.png',frames=frames)
json.dump(dict(grid=G,sources=refs,matrices='pixels.py',generator='build.py',heroes=index),open('frames.json','w'),indent=1)
for label,img in [('front',line),('compare',compare)]:
    img.save(label+'.png')
    for size in [42,88]:
        pic=board(img.width//18,img.height//22).resize((img.width//18*round(size*18/22),img.height//22*size))
        if label=='front':
            pen=ImageDraw.Draw(pic)
            for y in (2,3,9,12,14,21):
                v=round(y*size/22)
                pen.line((0,v,pic.width,v),fill='#768d9e')
        for i in range(img.width//18):
            tile=img.crop((18*i,0,18*i+18,img.height)).resize((round(size*18/22),pic.height),0)
            mask=tile.convert('RGBA')
            mask.putdata([(*c,255 if c!=(158,172,183) else 0) for c in (tile.getpixel((x,y)) for y in range(tile.height) for x in range(tile.width))])
            pic.paste(tile,(i*tile.width,0),mask)
        pic.save(label+str(size)+'.png')
for rate in (100,250):
    seq=[scale(im,5) for im in loops]
    seq[0].save('loop'+str(rate)+'.gif',save_all=True,append_images=seq[1:],duration=rate,loop=0)
