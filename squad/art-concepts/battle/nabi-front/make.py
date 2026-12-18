from PIL import Image
import numpy as np
from scipy.ndimage import label
im=Image.open('../../bg3-sd-roster-v2/heroes/nabi/basic-v05-headfit.png').convert('RGBA')
a=np.array(im)
labs,_=label((a[:,:,:3].min(2)<218)&(a[:,:,3]>128))
im.putalpha(Image.fromarray((labs==np.bincount(labs.ravel())[1:].argmax()+1).astype('uint8')*255))
print(im.getbbox())
im=im.crop(im.getbbox())
s=im.resize((round(im.width*33/im.height),33),Image.Resampling.BOX)
from PIL import ImageColor
# Material masks on the cropped SD sample. Lowercase retains sampled luminance.
rows = [
'......Ohhhh......',
'.....Ohhhhhh.P...',
'....OhhhhhhhPP...',
'....OhhhhhhpPP...',
'...OhhhhhhhPPO...',
'...Ohhhfhfhhp....',
'...Ohhfffffhho...',
'....hhfffffhhO...',
'...hhhWfffWhhh...',
'..OhhhwwwwwO hhO..',
'..hhhOwwwwwOhhh..',
'..hhhCwwwwwhChh..',
'.hhhOccowwwhchhO.',
'OhhhcccoowOcchhh.',
'.hhOccctwwOccchhO',
'.hhOccctttOccchhO',
'OhhOCcctttOccChhh',
'OhhOrRctttocRrOhO',
'.hhOtcbBBBbctOhh.',
'.hhOtcutttuctOhh.',
'.OhOtcctotOccthO.',
'.O.OFcctotOccFO..',
'...OccctotOccO...',
'...OccttotOttO...',
'..OccOttotOtccO..',
'..OcCottotOtCcO..',
'..O.cOttotOtO.O..',
'....COtt.ttOC....',
'.....bbb.bbb.....',
'.....bBb.bBb.....',
'.....bbb.bbb.....',
'....Obbb.bbbO....',
'....OOOO.OOOO....']
# Shadow, midtone and light per material, matched to the V23 reference.
tones = dict(h=('746e5e','a29e87','d6cbb2'),c=('905632','c38755','e4ae75'),
             t=('342729','483837','644e42'),w=('52182b','802537','a53e4c'),
             b=('54372b','815239','b87b4a'),f=('ebad8c','ffdbb9','ffe4c6'),
             p=('8c2839','c34a50','ee7974'))
pal = dict(o='422f2b',O='332529',W='481628',P='9e2d40',C='ebba85',R='ffe1c3',r='daab89',
           F='efad89',B='ad8057',u='664532',H='e5d6bc',D='524b41',I='875437',
           E='301f20',S='ffe0c6',L='f37172',A='ba3b4b',G='d59457',K='633d2c')
def rgb(hexcode):
    return ImageColor.getrgb('#'+hexcode)
out=Image.new('RGBA',(17,33))
for y,row in enumerate(rows):
    row=row.replace(' ','')
    assert len(row)==17,(y,row,len(row))
    for x,key in enumerate(row):
        if key=='.': continue
        lum=np.mean(s.getpixel((x,y))[:3])
        dark,light={'h':(122,171),'c':(113,164),'t':(54,82),'b':(72,111),
                    'w':(63,92),'p':(105,155),'f':(153,200)}.get(key,(0,0))
        color=tones[key][int(lum>=dark)+int(lum>=light)] if key in tones else pal[key]
        out.putpixel((x,y),rgb(color))

def touch(x,y,pattern):
    for i,key in enumerate(pattern):
        if key!='.':out.putpixel((x+i,y),rgb(pal[key]))
touch(6,0,'DDDD')
touch(5,2,'HH.D')
touch(11,2,'A.L')
touch(11,3,'LPA')
touch(11,4,'.OL')
touch(6,5,'S.D.S')
touch(5,6,'EEESEEE')
touch(5,7,'SISSSIS')
touch(7,8,'SSS')
touch(6,9,'W...W')
touch(6,11,'W..W')
touch(8,12,'W')
touch(7,18,'GBG')
touch(4,20,'O')
touch(12,20,'O')
touch(3,23,'GK')
touch(12,23,'KG')
touch(3,25,'G')
touch(13,25,'G')
touch(4,26,'K')
touch(12,26,'K')
# Second pass at 1:1: split the lash line, open the cheeks and separate locks.
touch(5,6,'EES.SEE')
touch(5,7,'SISSSIS')
touch(6,8,'SSSSS')
touch(11,3,'LPA')
touch(13,2,'L')
touch(4,3,'H')
touch(3,8,'H')
touch(2,10,'H.D')
touch(1,12,'H.D')
touch(1,14,'D')
touch(12,9,'H')
touch(13,12,'H')
touch(15,14,'H')
touch(14,17,'D')
touch(6,10,'A')
touch(7,12,'W')
touch(5,13,'C')
touch(4,16,'G')
touch(5,21,'G')
touch(11,21,'G')
touch(3,24,'G')
touch(13,24,'G')
cell=Image.new('RGBA',(42,42))
cell.paste(out,(12,6))
cell.save('nabi.png')

import subprocess
from io import BytesIO
def run(*args):
    return subprocess.check_output(args,cwd='../../..')
raw=run('node','--input-type=module','-e',"""
import {infantrySource} from './testlab/bg3-infantry.js'
process.stdout.write(infantrySource().px.data)
""")
soldier=Image.frombytes('RGBA',(336,42),raw).crop((0,0,42,42))
old=Image.open(BytesIO(run('git','show','8451b716298404f409c453a182704570a4e5a734:squad/art-concepts/battle/sprite-standard/grid11/nabi-views.png'))).crop((0,0,54,66))
board=Image.new('RGB',(144,42),'#83798a')
for i,img in enumerate([soldier,old,cell]):
    cut=img.crop(img.getbbox())
    print(img.size,cut.size)
    assert cut.height == (33,54,33)[i]
    tile=cut.resize((round(33*cut.width/cut.height),33),0)
    board.paste(tile,(24+48*i-tile.width//2,6),tile)
board.save('compare.png')
board.resize((576,168),0).save('compare4.png')
