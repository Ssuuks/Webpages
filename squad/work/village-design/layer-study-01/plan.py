from PIL import Image,ImageDraw,ImageFont
i=Image.new('RGB',(1800,2520),'#314663');d=ImageDraw.Draw(i);f=ImageFont.truetype('DejaVuSans.ttf',32)
def label(x,y,s):d.text((x,y),s,font=f,anchor='mm')
label(900,300,'FAR    /    1800 × 720')
d.rectangle((0,720,1800,2520),'#254c42')
d.polygon([(140,770),(1660,770),(1740,1780),(1550,2070),(1100,2130),(1100,2520),(700,2520),(700,2130),(220,2070),(60,1780)],'#887b59')
for x,y in [(0,720),(800,720),(0,1520),(800,1520)]:d.rectangle((x,y,x+999,y+999),outline='#badad1',width=4)
for n,(w,t,b) in enumerate([(505,1090,1730),(660,960,1870),(760,870,1980),(830,790,2100)],1):
 d.rounded_rectangle((900-w,t,900+w,b),70,outline='#ffd184',width=6);label(900+w-60,b-45,'V'+str(n))
d.line((900,1200,900,2520),'#c8ad83',186);d.line((200,1520,1600,1520),'#c8ad83',155);d.ellipse((610,1360,1190,1680),'#d9bc90')
for x,y,s,w in [(900,1260,'HQ',470),(900,1520,'FIRE',110),(900,2100,'GATE',350)]+[(x,y,'HOME',285) for x in (280,580,1220,1520) for y in (1070,1860)]+[(395,1390,'SHOP',360),(1405,1390,'GARAGE',360)]:
 d.rectangle((x-w//2,y-100,x+w//2,y),'#343d56');label(x,y-50,s)
d.rectangle((1030,1480,1047,1520),'#a94235');i.save('vd/plan.png')
