"""Display-only comparison. The transparent sheets never include the flash."""
from PIL import ImageDraw,ImageFont
from pixels import Image,draw
sizes=(42,50,58,66)
font=ImageFont.truetype('DejaVuSans-Bold.ttf',13)
seq=[]
for j in range(8):
    board=Image.new('RGB',(360,234),'#19202e')
    pen=ImageDraw.Draw(board)
    pen.rectangle((0,32,359,109),fill='#aab6bf')
    pen.rectangle((0,110,359,233),fill='#554054')
    for y in range(-40,150,40):
        v=110+y+j*5
        if v>=110:pen.line((0,v,359,v),fill='#60495b')
    for i,h in enumerate(sizes):
        x=i*90+45
        pen.text((x,16),f'{h} px',font=font,fill='#ffd178' if h==58 else '#f0f3ff',anchor='mm')
        for y,pose in [(103,('base',None,None)),(220,('UP',j,j))]:
            im,m,_=draw('nabi',*pose)
            w=round(18*h/22)
            left=x-w//2
            top=y-round(h*21/22)
            px=im.resize((w,h),0)
            if y==220:
                pen.ellipse((x-w//4,y-4,x+w//4,y+2),fill='#382838')
            board.paste(px,(left,top),px)
            if m:
                u=left+round((m[0]+.5)*w/18)
                v=top+round(m[1]*h/22)
                pen.polygon([(u,v-15),(u+2,v-7),(u+6,v-8),(u+2,v-3),(u,v),(u-2,v-3),(u-6,v-8),(u-2,v-7)],fill='#ffad39')
                pen.line((u,v-9,u,v-2),fill='#fff9cc',width=2)
    seq.append(board)
seq[2].save('sizes.png')
seq[0].save('sizes.gif',save_all=True,append_images=seq[1:],duration=100,loop=0)
