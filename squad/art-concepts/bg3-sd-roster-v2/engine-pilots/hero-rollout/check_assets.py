import json,hashlib
from pathlib import Path
from PIL import Image
root=Path(__file__).parent
for d in sorted(root.iterdir()):
 if not d.is_dir() or not all((d/f).exists() for f in ('stage1-source.png','stage2-source.png','hd3-4.png','hd3-8.png','hd3-4.json','hd3-8.json')):continue
 side=[]
 for n,src in [(4,'stage1-source.png'),(8,'stage2-source.png')]:
  m=json.loads((d/f'hd3-{n}.json').read_text())
  im=Image.open(d/f'hd3-{n}.png').convert('RGBA')
  h,w=m['height'],m['width']
  assert im.size==(n*w,h) and m['scale']==3 and len(m['frames'])==n and len({tuple(f) for f in m['frames']})==n
  assert set(im.getchannel('A').getdata())=={0,255}
  for idx in range(n):
   tile=im.crop((w*idx,0,w*(idx+1),h));x,y,X,Y=tile.getbbox()
   assert x>0 and y>0 and X<w and Y<h
  if n==8:assert [w,h,m['anchor']]==[54,66,[27,63]]
  side.append({'frames':n,'tile':[w,h],'anchor':m['anchor'],'sourceOriginalSha256':hashlib.sha256((d/src).read_bytes()).hexdigest(),'matrixSha256':hashlib.sha256((d/f'hd3-{n}.json').read_bytes()).hexdigest()})
 print(json.dumps({'hero':d.name,'assets':side},ensure_ascii=False))
