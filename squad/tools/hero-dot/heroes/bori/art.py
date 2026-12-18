"""Bori (보리) Hero64 battle dot art — hand-placed pixels.

Drawn by hand against the #531 approved SD canon (front-neutral, front-action,
rear-advance 4×2). The rough auto pass (herodot.py rough bori) was used only as a
positional guide; every pixel here is placed explicitly. See
squad/art-concepts/bg3-sd-roster-v2/engine-pilots/hero-dot/bori/README.md for the
manual correction log.

Coordinates: 64×64 master, foot anchor (32,62); rows are y, columns x.
Palette keys (role): o outline, O inner line, J/H/h/g hair dark→light,
k/S/s skin, W/w/v ivory, P/p/q coral, N/n/m shoes, Y/y gold, u/U muzzle, e eye.
"""
from core import Canvas, flip

PALETTE = {'o':'#2c0710','O':'#5c1522','J':'#861a2e','H':'#b8283f','h':'#ee485d','g':'#fc8090',
 'k':'#c46a58','S':'#df9c7e','s':'#f9c8aa','W':'#e3b9a6','w':'#fbe4d4','v':'#fff5ec',
 'P':'#c3354b','p':'#f2586b','q':'#ff96a0','N':'#6e2a1a','n':'#ad4c2c','m':'#dd7a48',
 'Y':'#b8681e','y':'#f2a83c','u':'#4e2032','U':'#86465a','e':'#d42a3e'}


def _centroid(rows, ch='u'):
    pts=[(x,y) for y,r in enumerate(rows) for x,c in enumerate(r) if c==ch]
    return (sum(p[0] for p in pts)/len(pts), sum(p[1] for p in pts)/len(pts))


# ---------------------------------------------------------------- DOWN (front)
def _down(blink=False):
    c=Canvas()
    # --- twin tails (left, mirrored) : backing then lumps
    for y in range(12,31): c.m(y,17,'JJJJJJJJ')
    lump=['  hgh  ',' hhhggh','hhhhhgH','hhhhhHH','HhhOHHJ',' OOOOJ ']
    def L(x,y,pat=lump):
        for i,r in enumerate(pat): c.m(y+i,x,r)
    L(15,9); L(13,14); L(13,19)
    L(14,24,[' hg ','hhhg','hhhH','HhOJ',' OO '])
    L(15,28,[' hg','hHJ',' J '])
    # --- head hair
    c.m(11,21,'hgh')
    c.m(12,20,'hhhhh'+'HHHHHHHH')
    c.m(13,20,'hhhh'+'H'*9)
    c.m(14,20,'hhghhhggghhhh')
    c.m(15,20,'hHhhhhhhhhhhh')
    c.m(16,20,'hHhhhhhHhhhhh')
    c.m(17,20,'hHhhhhHhhhhHh')
    c.m(18,20,'JHhHhHhhhhHhh')
    c.m(19,20,'JHhHhShhShhhh')
    c.m(20,20,'JHhhHSsSssShs')
    c.m(21,20,'JHhhHssooosss')
    c.m(22,20,'JHhhHssoevsss')
    c.m(23,20,'JHhhHssoeesss')
    c.m(24,20,'JHhHJsqssssss')
    c.m(25,20,'JHhHJSsssssOk')
    c.m(26,20,'JHHJoSssssssO')
    c.m(27,20,'JJJJJoSssssss')
    c.m(28,20,'JJJJJJooSSSSS')
    # fix mouth centre (mirror duplicates k/O): mouth = O k O over . O .
    c.p(25,31,'OkO'); c.p(26,31,'sOs')
    # --- cap
    c.p(3,28,'ooooooooo')
    c.p(4,26,'oowvvvvvvvwoo')
    c.p(5,24,'oowwwwwwwwwwwwwoo')
    c.p(6,23,'ow'+'p'*15+'wo')
    c.p(7,22,'owwpwwwwwpwpwwwwwpwwo')
    c.p(8,22,'owwpwwwwpppppwwwwpwwo')
    c.p(9,22,'oWwpwwwwwpppwwwwwpwWo')
    c.p(10,23,'oWpwwwwwwpwwwwwwpWo')
    c.p(11,24,'oWWWWWWWWWWWWWWWo')
    c.p(12,25,'o'*15)
    # bows
    for i,r in enumerate([' ooo ','owvwo','owwWo','oWwWo','owWwo',' ooo ']):
        c.m(13+i,20,r)
    # --- body (dress)
    c.m(29,22,'Wwwwww'+'Ovwqp')
    c.m(30,22,'Wwwwwww'+'Owpp')
    c.m(31,22,'Wwwwwwww'+'OwP')
    c.m(32,22,'Wwwwwwwww'+'Ow')
    for y in range(33,39): c.m(y,22,'Wwwwwwwwwww')
    for y in range(31,44): c.p(y,42,'W'); c.p(y,41,'W' if y>36 else 'w')
    for y in range(39,42): c.m(y,21,'Wwwwwwwwwwww')
    for y in range(42,44): c.m(y,20,'WwwwwwWwwwwww')
    c.m(44,20,'WWWWWWWWWWWWW')
    c.m(45,20,'PppppppPppppp')
    c.m(46,21,'PPPPPPPPPPPP')
    # buttons + pocket
    c.p(38,29,'p'); c.p(41,29,'p')
    c.p(39,35,'OOOO'); c.p(40,35,'Owww'); c.p(41,35,'OWWW'); 
    # --- legs
    c.p(47,25,'SSSS'); c.p(47,36,'SSSS')
    for y,(l,r) in enumerate([('sssss','sssss'),('wwwww','wwwww'),('ppppP','ppppP'),('wwwwW','wwwwW'),('ppppP','ppppP'),('wwwwW','wwwwW'),('wwwwW','wwwwW'),('wwwwW','wwwwW')]):
        c.p(48+y,24,l); c.p(48+y,36,r)
    for y,r in enumerate([' nnnnn ','nmmnnnN','nnnnnnN','NnnnnNN',' NNNNN ']):
        c.p(56+y,22,r); c.p(56+y,36,r)
    # --- left arm (screen left = her right) reaching to gun
    for y,x,st in [(28,22,' oooo'),(29,21,'owvwwo'),(30,21,'owwwWo'),(31,21,'oWWWWo'),(32,22,'oppppo'),(33,23,'oPsssoo'),(34,24,'oSsssso'),(35,26,'oSSSSo'),(36,27,'oooo')]: c.p(y,x,st)
    # strap (from her left shoulder, behind gun, down to bag)
    for i,(x,y) in enumerate([(33,36),(32,37),(31,38),(30,39),(29,40)]): c.p(y,x,'PP')
    # --- bag (with own outline)
    bag=[' oooooo ','oppppppo','opqpppPo','ppwpwpPo','pwwwwwPo','ppwwwpPo','PppwpPPo','oPPPPPPo',' oooooo ']
    for i,r in enumerate(bag): c.p(37+i,19,r)
    # --- gun
    G=[(23,36,'oooooooo'),(24,35,'oqqppppPPo'),(25,34,'oqpppppppPPo'),(26,34,'opppppppPPPPo'),
       (27,33,'oOOOOOOOOOOOOOOOo'),(28,33,'oppwwwwwwwwwwwwwo'),
       (29,33,'opPwwwww'+'oooooo'+'wwo'),(30,33,'oyPwwwww'+'oUUUUo'+'ywo'),(31,33,'oYPwwwww'+'oUuuUo'+'Ywo'),
       (32,33,'opPWwwww'+'oUuuUo'+'wWo'),(33,33,'opPWWWWW'+'oUUUUo'+'WWo'),(34,33,'oPPPPPPP'+'oooooo'+'PPo'),
       (35,33,'ooPPPPPPPPPPPPPPo'),(36,36,'oPPo'),(37,36,'oPpo'),(38,36,'oooo'),(36,42,'owwWo'),(37,42,'owWWo'),(38,42,'ooooo')]
    for y,x,s in G: c.p(y+1,x+1,s)
    # hands
    for y,x,s in [(34,31,'oos'),(35,30,'ossso'),(36,30,'osssSo'),(37,30,'oSsSSo'),(38,31,'oooo'),
                  (37,39,'osso'),(38,38,'ossSo'),(39,38,'oSSSo'),(40,39,'ooo')]: c.p(y,x,s)
    if blink:  # closed eyes for the runtime blink slot (derived from DOWN)
        for y in (21,22): c.m(y,27,'sss')
        c.m(23,27,'ooo')
    c.outline()
    return c.rows()


# ---------------------------------------------------------- LEFT / RIGHT (side)
def _side(near_bag=True):
    c=Canvas(); P=c.p
    # back hair mass + tails (lumps)
    for y in range(13,33): P(y,18,'J'*13)
    lump=['  hgh  ',' hhhggh','hhhhhgH','hhhhhHH','HhhOHHJ',' OOOOJ ']
    def L(x,y,pat=lump):
        for i,r in enumerate(pat): P(y+i,x,r)
    L(15,11); L(13,16); L(14,21); L(14,26,[' hg ','hhhg','hhhH','HhOJ',' OO '])  # far/back tail
    # head
    for y,x,s in [(11,21,'hhh'),(11,38,'hh'),(12,20,'hhhh'+'H'*14+'hhh'),(13,19,'hhhhhhhhhhgghhhhhhhhhh'),
                  (14,19,'hhhhhhhhhgggghhhhhhhhh'),(15,19,'hhhhhhhhhhhhhhhhhhhHhh'),(16,19,'Hhhhhhhhhhhhhhhhhhhhhh'),
                  (17,19,'HhhhhhhhhhhhhhhhhhHhhH'),(18,19,'HHhhhhhhhhhhhhhhHhhhhh'),
                  (19,19,'HHhhhhhhhhhhh'+'Hh'+'SSShShh'),(20,19,'HHhhhhhhhhhhh'+'Hh'+'sssSsss'),
                  (21,19,'JHhhhhhhhhhhh'+'Hh'+'ssoooss'),(22,19,'JHhhhhhhhhhhh'+'Hh'+'ssoevss'),
                  (23,19,'JHHhhhhhhhhhh'+'Hh'+'ssoeess'),(24,19,'JJHhhhhhhhhhH'+'Hh'+'Ssqssss'),
                  (25,19,'JJHHhhhhhhhhH'+'HJ'+'SsssskO'),(26,19,'JJJHHhhhhhhHH'+'JJ'+'SSssssO'),
                  (27,19,'JJJJHHHHHHHHJ'+'JJ'+'oSSSSs'),(28,19,'JJJJJJJJJJJJJ'+'JJ'+'ooSS')]: P(y,x,s)
    P(23,41,'s')  # nose
    # near tail over head side (with curls)
    L(23,15,['  hgh ',' hhhgh','hhhhhH','HhhhHH','HhOOHJ',' OOOJ ']); L(22,20,[' hgh ','hhhgh','hhhhH','HhOHJ',' OOJ ']);
    L(22,25,[' hg ','hhhH','HhHJ',' OJ ']); L(23,29,['hg','HJ'])
    # bow (near)
    for i,r in enumerate([' ooo ','owvwo','owwWo','oWwWo',' ooo ']): P(13+i,27,r)
    # cap (profile)
    for y,x,s in [(4,26,'wwvvvvvww'),(5,25,'wwwwvvvwwwww'),(6,24,'wwwwwwwwwwwwww'),(7,24,'ppppppppppppppp'),
                  (8,24,'wwwwwwwwwwwpwpw'),(9,24,'Wwwwwwwwwwwpppw'),(10,24,'WWWWWWWWWWWWpWW'),(11,24,'ooooooooooooooo')]: P(y,x,s)
    # body
    for y in range(29,40): P(y,28,'Wwwwwwwwww')
    for y in range(40,43): P(y,26,'WWwwwwwwwwwwW')
    for y in range(43,45): P(y,25,'WWwwwwwWwwwwwW')
    P(45,25,'PppppppPppppPP'); P(46,26,'PPPPPPPPPPPP')
    P(29,35,'qp'); P(30,36,'p')  # collar tie seen from side
    # legs (static ready stance) back leg x27..30, front leg x34..37
    P(47,28,'SSS'); P(47,34,'SSS')
    for i,(l) in enumerate(['ssss','wwww','pppp','wwww','pppp','wwww','Wwww','Wwww']):
        P(48+i,27,'W'+l[1:] if False else l); P(48+i,34,l)
    for i,r in enumerate([' nnnn ','nnnnnnm','Nnnnnnn','NNnnnnn',' NNNNN']):
        P(56+i,26,r); P(56+i,33,r)
    # near bag + strap
    if near_bag:
        for (x,y) in [(36,30),(35,31),(35,32),(34,33),(34,34),(33,35),(33,36),(32,37)]: P(y,x,'P')
        bag=[' oooooo ','oppppppo','opqpppPo','ppwpwpPo','pwwwwwPo','ppwwwpPo','PppwpPPo','oPPPPPPo',' oooooo ']
        for i,r in enumerate(bag): P(37+i,26,r)
    # gun (pointing right)
    G=[(27,40,'ooooooo'),(28,39,'oqqpppPo'),(29,39,'oqppppPPo'),(30,37,'oOOOOOOOOOOOo'),(31,37,'owwvwwwwwwwwo'),
       (32,37,'oywwwwwwwwywo'),(33,37,'owwwwwwwwwwWo'),(34,37,'opppppppppppo'),(35,37,'oPPPPPPPPPPPo'),(36,37,'ooooooooooooo'),
       (30,49,'ooo'),(31,49,'oUUo'),(32,49,'oUuo'),(33,49,'oUuo'),(34,49,'oUUo'),(35,49,'ooo'),
       (37,39,'oPPo'),(38,39,'oPpo'),(39,39,'oooo'),(37,45,'owwo'),(38,45,'oWWo'),(39,45,'oooo')]
    for y,x,s in G: P(y,x,s)
    return c
def _right():
    c=_side(True); P=c.p
    # near arm: sleeve, cuff, forearm, hand on grip
    for y,x,s in [(29,29,' ooo'),(30,28,'owvwo'),(31,28,'owwWo'),(32,28,'oWWWo'),(33,29,'oppo'),(34,30,'osss'),(35,31,'oSsssso'),(36,33,'oSSSo'),
                  (36,38,'oso'),(37,37,'ossSo'),(38,37,'oSSSo'),(39,38,'ooo')]: P(y,x,s)
    P(37,46,'Ss')  # far hand fingertips on foregrip
    c.outline(); return c.rows()
def _left():
    c=_side(False)
    rows=flip(c.rows()); c.g=[list(r) for r in rows]; P=c.p
    # strap on near (left) shoulder running down across body toward far hip
    for (x,y) in [(30,29),(30,30),(31,31),(31,32),(32,33),(33,34),(34,35),(35,36),(36,37),(37,38),(38,39)]: P(y,x,'P')
    # bag edge peeking behind far hip
    for y,x,s in [(39,38,'oPo'),(40,38,'oPPo'),(41,38,'oPPo'),(42,39,'oo')]: P(y,x,s)
    # near arm (her left) reaching to foregrip; far hand on rear grip mostly hidden
    for y,x,s in [(29,32,'ooo'),(30,31,'owvwo'),(31,31,'oWwwo'),(32,31,'oWWWo'),(33,32,'oppo'),(34,30,'ssso'),(35,24,'oSsssssSo'),
                  (36,17,'oossSo'),(37,17,'oSsSSo'),(38,18,'oSSo'),(39,18,'ooo')]: P(y,x,s)
    P(37,25,'sS')
    c.outline(); return c.rows()


# ------------------------------------------------------------ UP / rear advance
def _rear(legs=('T','T'), dy=0, armdy=2, tail=0, tdy=None, recoil=0, hem=0):
    if tdy is None: tdy=dy
    c=Canvas()
    P=lambda y,x,s: c.p(y+dy,x,s)
    M=lambda y,x,s: c.m(y+dy,x,s)
    # twin tails backing + lumps
    for y in range(14,33): M(y,19,'JJJJJJ')
    lump=['  hgh  ',' hhhggh','hhhhhgH','hhhhhHH','HhhOHHJ',' OOOOJ ']
    def L(x,y,pat=lump,mirror=True,sh=0,lag=False):
        for i,r in enumerate(pat):
            yy=y+i+(tdy if lag else dy)
            if mirror: c.m(yy,x+sh,r)
            else: c.p(yy,x+sh,r)
    L(16,12); L(14,17,sh=-tail,lag=True); L(14,22,sh=-tail,lag=True)
    L(15,27,[' hg ','hhhg','hhhH','HhOJ',' OO '],sh=-tail,lag=True)
    # head (back)
    M(12,21,'hh'); M(13,20,'hhhh')
    rows={14:'hhHHHHHHHH',15:'hhhhhghhhh',16:'hhhhggghhh',17:'hhhhhgHhhh',18:'hhhhhhHhhh',19:'HhhhhhHhhh',
          20:'HhhhhhHHHH',21:'HhhhhhHhhh',22:'HHhhhhHhhh',23:'HHhhhhHhhh',24:'HHhhhhhhhh',25:'JHhhhhhhhh',
          26:'JHHhhhhhhh',27:'JJHHhhhhhh',28:'JJHHHhhhhh',29:'JJJHHHHHhH',30:' JJJHHHHHH',31:'  JJJJJJJJ'}
    for y,s in rows.items(): M(y,23,s)
    # cap
    for y,x,s in [(3,28,'ooooo'),(4,27,'wwwvvp'),(5,25,'wwwwwpvp'),(6,24,'wwwwpwwvp'),(7,23,'wwwpwwwwvp'),
                  (8,22,'wwpwwwwwwwp'),(9,22,'wpwwwwwwwwp'),(10,22,'wwwwwwwwwwp'),(11,22,'ppppppppppp'),
                  (12,23,'WWWWWWWWWW'),(13,24,'ooooooooo')]: M(y,x,s)
    # bows
    for i,r in enumerate([' ooo ','owvwo','owwWo','oWwWo','owWwo',' ooo ']): M(13+i,20,r)
    # body back
    M(32,25,'Wwwwwwww')
    for y in range(33,38): M(y,25,'Wwwwwwww')
    for y in range(38,41): M(y,24,'Wwwwwwwww')
    for y in range(41,43): M(y,23,'WwwwWwwwww')
    for y in range(43,45): M(y,22,'WWwwwWwwwww')
    M(45,22,'PpppppPppppp'); M(46,22,'PPPPPPPPPPP')
    if hem<0: P(45,21,'P'); P(46,22,'P')
    if hem>0: P(45,43,'P'); P(46,42,'P')
    for y in range(32,45): P(y,32,'W')  # back seam shade
    # strap & bag (her right hip = screen right)
    for i,(x,y) in enumerate([(27,32),(28,33),(29,34),(29,35),(30,36),(31,37),(32,38),(33,39)]): P(y,x,'PP')
    bag=[' oooooo ','oppppppo','opqpppPo','ppwpwpPo','pwwwwwPo','ppwwwpPo','PppwpPPo','oPPPPPPo',' oooooo ']
    for i,r in enumerate(bag): P(39+i,32,r)
    for y,x,st in [(31,23,' oo'),(32,22,'owvwo'),(33,22,'owwWo'),(34,22,'oWWo'),(35,23,'oo')]: P(y,x,st)
    # raised right arm + gun
    A=[(29,35,'oooo'),(30,34,'owvwo'),(31,34,'owwwWo'),(32,34,'oWWWWo'),(33,35,'oooo'),
       (30,38,'oo'),(31,38,'pwpo'),(32,38,'pwpso'),(33,38,'oooo')]
    for y,x,s in A: P(y+armdy,x,s)
    G=[(19,45,'ooooo'),(20,44,'owwvwwo'),(21,44,'owwPwwo'),(22,44,'owwPwwo'),(23,44,'owwOwwo'),(24,44,'owwwwWo'),
       (25,44,'oywwwyo'),(26,44,'oWwwwWo'),(27,44,'oOOOOOo'),(28,44,'oppppPo'),(29,44,'oqpppPo'),(30,44,'oppppPo'),(31,44,'oPPPPPo'),(32,45,'ooooo')]
    for y,x,s in G: P(y+armdy+recoil,x,s)
    for y,x,s in [(29,42,'oos'),(30,41,'osss'),(31,41,'osSSo'),(32,41,'oSSo'),(33,42,'oo')]: P(y+armdy+recoil,x,s)
    # legs + shoes (rear view). poses: T planted, B back/down toward camera, F forward/up, M mid-raise, K kick (sole up)
    def leg(side,pose):
        x=25 if side=='L' else 33   # shoe left edge for T
        sk=['SSS ','ssss']
        sock=['wwww','pppp','wwww','pppp','wwww','wwww','Wwww']
        if side=='R': sock=[r[::-1] for r in sock]; sk=[' SSS','ssss']
        lx=x+1
        if pose in 'TB':
            n=7 if pose=='T' else 8
            for i,r in enumerate(sk+sock[:n]): c.p(47+i,lx,r)
            y0=47+2+n
            shoe=['nnnnnn','nnnnnn','Nnnnnn','NNnnnN','NNNNNN'] if pose=='T' else [' nnnnn ','nnnnnnn','nnnnnnn','NnnnnnN',' NNNNN ']
            if side=='R': shoe=[r[::-1] for r in shoe]
            for i,r in enumerate(shoe): c.p(y0+i,x if pose=='T' else x-1+(1 if side=='R' else 0),r)
        elif pose in 'FM':
            n=3 if pose=='F' else 5
            for i,r in enumerate(sk+sock[:n]): c.p(47+i,lx,r)
            y0=47+2+n
            shoe=[' nnnn','nnnnnn','NnnnnN',' NNNN '] if pose=='F' else ['nnnnnn','nnnnnn','NnnnnN','NNNNNN']
            for i,r in enumerate(shoe): c.p(y0+i,x,r)
        elif pose=='K':
            # push-off: heel lifted, sole toward camera, toe still on the ground
            for i,r in enumerate(sk+sock[:7]): c.p(47+i,lx,r)
            sole=[' nnnn ','nNNNNn','nNmmNn','nNNNNn',' nnnn ']
            for i,r in enumerate(sole): c.p(56+i,x,r)
    leg('L',legs[0]); leg('R',legs[1])
    c.outline()
    return c.rows()

REAR_POSES=[ # rear advance, source frame order 1..8 (#531 rearFrames)
 # rear advance 8F in manifest playbackOrder 1..8
 dict(legs=('B','F'),dy=1,tdy=0,recoil=1,hem=-1),
 dict(legs=('K','M'),dy=0,tdy=1,recoil=0,hem=-1),
 dict(legs=('T','T'),dy=0,tdy=0,recoil=0,hem=-1),
 dict(legs=('M','B'),dy=1,tdy=0,recoil=0,hem=1),
 dict(legs=('F','B'),dy=1,tdy=1,recoil=1,hem=1),
 dict(legs=('M','K'),dy=0,tdy=1,recoil=0,hem=1),
 dict(legs=('T','T'),dy=0,tdy=0,recoil=0,hem=1),
 dict(legs=('B','M'),dy=1,tdy=0,recoil=0,hem=-1),
]


def _rear_muzzle(dy=0, armdy=2, recoil=0, **_):
    # gun points up-screen (away from camera): muzzle = top interior centre of the gun
    return (47, 20+armdy+recoil+dy)


def views():
    """Static directional poses + derived runtime poses."""
    down=_down()
    up=_rear(); up_alt=_rear(hem=1)
    right=_right(); left=_left()
    return {
        'down': {'rows':down,'muzzle':_centroid(down)},
        'down_blink': {'rows':_down(blink=True),'muzzle':_centroid(down)},
        'up': {'rows':up,'muzzle':_rear_muzzle()},
        'up_alt': {'rows':up_alt,'muzzle':_rear_muzzle()},
        'right': {'rows':right,'muzzle':_centroid(right)},
        'left': {'rows':left,'muzzle':_centroid(left)},
    }


def rear():
    """Rear advance attack frames in source frame order 1..8."""
    return [{'rows':_rear(**f),'muzzle':_rear_muzzle(**f),'pose':f} for f in REAR_POSES]
