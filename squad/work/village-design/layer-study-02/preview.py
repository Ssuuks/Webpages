import io,base64,json
from PIL import Image as I
imgs=[];m=I.new('RGB',(1440,640))
for i in range(1,5):
 a=I.open(f'v2/V{i}.webp');b=io.BytesIO();a.save(b,'WEBP',quality=81);imgs.append('data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode())
 x,y=[(650,1260),(1470,1750),(999,2203),(1940,2203)][i-1];m.paste(a.crop((x-360,y-640,x+360,y+640)).resize((360,640),1),(360*(i-1),0))
m.save('v2/scroll.jpg',quality=94)
open('VD02.html','w').write("""<!doctype html><html lang="ko"><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>고갯마을 · 지형 검토</title><style>*{box-sizing:border-box}body{margin:0;background:#14182a;color:white;font:14px sans-serif}main{position:fixed;inset:0;overflow:hidden;touch-action:none;cursor:grab}img{position:absolute;user-select:none;pointer-events:none}nav{position:fixed;bottom:3%;left:50%;transform:translateX(-50%);display:flex;background:#14182add;padding:5px;border-radius:18px}button{color:white;background:none;border:0;font:bold 15px sans-serif;min-width:42px;height:42px;border-radius:14px}button.on{background:#f8ca82;color:#302133}</style><main id="view"><img id="map" alt="마을"></main><nav id="bar"></nav><script>
let src="""+json.dumps(imgs)+""",x=1480,y=1710,z=1,drag=null,stage=4;
function render(){let s=Math.min(innerWidth/720,innerHeight/1280)*z;s=Math.max(s,innerWidth/2765,innerHeight/2843);let a=innerWidth/s/2,b=innerHeight/s/2;x=Math.max(a,Math.min(2765-a,x));y=Math.max(b,Math.min(2843-b,y));map.style.width=2765*s+'px';map.style.transform='translate('+(a-x)*s+'px,'+(b-y)*s+'px)';return s}
function change(i){stage=i;map.src=src[i-1];[...bar.children].forEach((b,k)=>b.className=k==i-1?'on':'');render()}
for(let i of [1,2,3,4,'−','＋','⌂']){let b=document.createElement('button');bar.append(b);b.textContent=i<=4?'V'+i:i;b.onclick=()=>{if(i<=4)return change(i);if(i=='⌂'){x=1480;y=1710;z=1}else z=Math.max(.2,Math.min(2,z*(i=='＋'?1.3:1/1.3)));render()}}
view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,x,y,render()]};view.onpointermove=e=>{if(!drag)return;x=drag[2]+(drag[0]-e.clientX)/drag[4];y=drag[3]+(drag[1]-e.clientY)/drag[4];render()};view.onlostpointercapture=()=>drag=null;view.onwheel=e=>{z=Math.max(.2,Math.min(2,z*Math.exp(-e.deltaY*.001)));render()};onresize=render;change(4)
</script></html>""")
