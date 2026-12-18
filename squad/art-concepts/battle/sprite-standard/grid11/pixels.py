# Masks are rows separated by /. Coordinates are top left, dots leave lower layers intact.
from PIL import Image, ImageColor
import json
G=json.load(open('grid.json'))
heroes={}
def hero(name,colors,fringe,eyes,locks,back,trim,coat,legs,reverse,gear='',long=False):
    pal=dict(zip('hHliedDcCatbB',colors.split(),strict=True))
    pal.update(o='30202b',s='ffdcba',u='e59b7e',w='fff4de',g='ffc456',k='57404a',m='947260',r='a84330',n='733627',v='d68547')
    if name in ('bori','puppy'):long=True
    heroes[name]=locals().copy()

hero('nabi','aaa491 706958 d9d2ba a97838 48332b 853043 501d2b b68056 f0c38b 503a35 493938 51332a a97450',
'..oooo../.olhhHo./olhhHhHo/ohhH..hH/oH....Ho','....../ee..ee/wi..iw',
'oH......ho/hH......hH/h........H',
'...ohlhhH.../..ohhlhhhHo./..hHhhHhhHo./.ohlHhhHhhHo/.hHhHlhHhhHh/.HhhHhhHhHhH/ohHhHhHhhHHo/hHhhHhHhHhHo/HohHhhHhHohH/.oHhHhHhH.Ho/.HohHhHHo.oH/..H.ooHo..H.',
(11,3,'d.d/DdD/d.D'),
'oCddddco/ocDddDco/ocCaacCo/ocagaaCo/.ocaaCo./.oCaaco./oc.aa.co/c......c',
'otttto/otkoto/okbobo/obBobo/.boob./oBobBo/ooo.oo',
'oCddddco/occDDcco/occDccco/oaagaaao/.occcco./.oCccco./oc.aa.co/c......c',
'..oko./..oko./..oko./.okko./..ong./..onk./..ovg./..orn./.ovro./.orno.',True)
hero('cat','64413e 422d34 986455 925326 37212b f7bd57 b97739 e5c1a7 ffeace 46323a 995f50 38232c 825344',
'..oooo../.olhhhHo/olhhhHHo/ohhH..Ho/o......o','......',
'oH......Ho/oh......Ho/oh......Ho/oH......Ho',
'...oooo.../.olhhhhHo./ohhlhhhhHo/ohhHhhHhHo/oh......Ho/oh......Ho/oHHhhHHHHo/.oo....oo.',
(5,5,'.d/d.'),
'oCcaacCo/ocCaacCo/ocCaacCo/ocagaaCo/.oaaaao./oaaaaaao/okaaaako',
'otttto/otkoto/otkoto/otkoto/.toot./oBobBo/ooo.oo',
'oCccccCo/ocCcccCo/ocCcccCo/ocaaaaco/.oaaaao./oaaaaaao/okaaaako',
'...ov.../...ov.../ovvnnvvo/.onnnno./...vr.../...nr.../...no...')
hero('penguin','44394a 292437 74647a 985329 302136 809ddd 43588c 343352 716783 251f35 37303c 8f6247 dfb579',
'..oooo../.olhhhHo/ohhhHhHo/ohHh.Hho/o.....Ho','....../we..ew/.i..i.',
'oH......Ho/oh......Ho/oH......Ho',
'...oooo.../.ohhhhhho./ohhlhhhhHo/ohhhHhhHHo/ohHhhHhhHo/ohhHhhHHHo/.oHHhHHHo./..oooooo..',
(3,2,'....oooo..../..oDddddDo../.oDdddddDDo./.oDDddddDDo./oDo......oDo/odo......odo/oDo......oDo/.o........o.'),
'oCwwwwCo/ocCccCco/ocgcagco/oaaaggao/.ocgcc o./occgccco/oooo oooo'.replace(' ',''),
'otttto/otkoto/otkoto/oBBbBo/.boob./oBobBo/ooo.oo',
'oCwwwwCo/occwwcco/occccmco/oaamm aao/.omccco./omccccco/oooo.ooo'.replace(' ',''))
hero('mungchi','e97c29 97382b ffb944 86401f 381c28 722134 351a31 49213b 923248 361830 f8bf93 622d28 ab5740',
'..oooo../.olhhlho/ohhlhHho/oHH.HhHo/o......o','.e..e./wi..iw/.u..u.',
'oh......ho/.H......H.',
'..oooooo../.ohlhlhhHo/ohlhhhlhHo/ohHhhHHhHo/ohhHHhhHHo/.oHhhHHHo./..oooooo..',
(3,2,'...oodddoo../..odddggddo./.odddggggddo/.ogggggggggo/..oDDDDDDoo.'),
'oggggggo/ocCagcCo/ocagacco/oaggggao/.ocggco./occaacco/oC....Co/g......g',
'otttto/oCCoCo/oggoog/obBobo/.boob./oBoobo/ooo.oo',
'oggggggo/occccaco/occggcco/oaggggao/.occcco./occaacco/oC....Co/g......g',
'ogo/ogo/oBg/goo/.a.')
hero('fox','a94325 692426 e68846 934420 421c20 cd2e26 821e20 f3d3b5 fff6e0 a43123 e99968 542d26 965333',
'..oooo../.olhhlho/olhHhHho/ohH.h.Ho/o......o','....../ei..ie/.u..u.',
'oh......ho/oH......H./.H......h.',
'....olhho.../...ohhlhho../..olhHhhHho./.ohhHhhHhHho/ohHhhlHhhhHo/.HhHhHhHhHo./ohHHhHHHHo../.oo.HooHo...',
(2,4,'...dddddddd/..d........d/.D.........D/dd/d.'),
'oswwwwso/oscwwwso/oscwccso/osssssso/.oddddo./odDaaDdo/oD.aa.Do',
'otttto/otuoto/ostoso/ostoso/.boob./oBobBo/ooo.oo',
'oswsswso/oswwwwso/osccccso/osssssso/.oddddo./odDddDdo/oD.aa.Do',
'.oo./oddo/odDo/oDDO/.ww.'.replace('O','o'),True)
hero('bori','e9505c a32843 ff9490 b13038 642533 e94150 ac3046 f3cca6 fff1d4 ad3a49 ffdabc 873831 e98d56',
'..oooo../.olhhllo/olhlhhho/ohH.hHho/o......o','.e..e./wi..iw/.i..i.',
'oh......ho/oh......ho/.H......H.',
'.oo.oooooo.oo./ohlHhlhhhlHlho/ohhHhhHhhhHhHo/.HhHhhhHhHhhH./ohhHhHHhhHhhho/olHohhhHHhoHho/oho.oooooo.ohH/.Hh.......ohHo/ohH........oh./.o..........o.',
(3,2,'..owwwwwwo../..owwddwwo../.w.owddwo.w./ww..oooo..ww'),
'oCwddwCo/ocCdwCco/occgcdco/occdagco/.oaccco./oCcdcccO/oddddddo'.replace('O','o'),
'oddodd/owwoww/oddodd/ostoso/.toot./oBobBo/ooo.oo',
'oCwwwwCo/occwCaco/occcacco/occaccco/.oaccco./oCccccco/oddddddo',
'.oo./oddo/owwo/oddo/oDDo/.go./.aa.')
hero('sprite','ad4728 6d2825 ef8034 687332 4a271d e8b138 8c491d 687435 9ba345 743b22 f5b587 84502e ba8051',
'..oooo../.olhhHho/olhhHlHo/ohH..hHo/o......o','....../we..ew/wi..iw',
'oh......Ho/oH......ho/oh......H.',
'....ooooo.../..olhhlhhho./.ohhhHhhHhho/ohhHhlhhhhHo/olHhhHHhhHHo/ohhHhHhhHHo./oHhhHhooo.../.ohHho....../oHhHo......./ohHo......../.Ho.........',
(3,3,'..g......g./.gwg....gCg/..g......g./.........../.........../.........../.g/ggg/.g'),
'oCwggwCo/oCcgbcCo/ocCbggco/oabggbao/.oCbtCo./occbbcco/oc.oo.co',
'otttto/oaaoto/otsoso/oBBbBo/.boob./oBobBo/ooo.oo',
'oCCCCCCo/occccCco/oBbbbgco/obggbbco/.oBbbbo./occbgcco/oc.oo.co',long=True)
hero('newt','ae5027 732725 ee8937 7f381d 451926 e09021 944623 dc8620 ffd04a 613823 71462e 654323 b38446',
'..oooo../.olhlhho/ohhlhHho/ohH.h.Ho/o......o','....../ei..ie/......',
'oh......ho/oH......Ho/.h......h.',
'...oooo.../.olhhhhho./ohlhhHhhho/ohHhHhhHho/ohhhHHhhHo/oHhHhhHhHo/.oHhhHHHo./..o....o..',
(3,2,'....oooo..../..oddddddo../..obggbggb../.odbbbbbbdo./oDddddddddDo'),
'oCcsscCo/ocCstCco/otcg gcto/oaagggbo/obBaaaBo/oaa..aao'.replace(' ',''),
'oattao/obtobo/oatota/obaobo/.boob./oBobBo/ooo.oo',
'oCCCCCCo/occcCcco/otcc ccto/oaagggbo/obBaaaBo/oaa..aao'.replace(' ',''),
'.oo../ow.wo/oCwo./.wo../.Co../.wo../.Co../.ko..')
heroes['newt']['pal'].update(s='eaa36e',u='cf7947')
hero('puppy','94503c 5f2c2c d98956 924224 402027 eb5571 a02950 922139 e0b593 672435 a46a57 69322c b87148',
'..oooo../.olhlhho/ohhlhHho/ohH..hHo/o......o','.e..e./wi..iw/......',
'oh......ho/oh......ho/oH......Ho',
'....oooooo..../.oohlhhlhhhoo./ohhHHhhHhhHhho/olhHhhHhhHhlho/ohHhHhhHhhHhHo/.HhhHHhhhHhhH./ohhHooooooHhho/olHo......oHho/.Hho......ohH./.oo........oo.',
(2,2,'.....ooooo..../...oDccccco.../..dodcggccod../.dddggggggddd./..d........d..'),
'oCwddwCo/oCcdgcCo/oCCgcCCo/oCaagaCo/.oCgcCo./oCccccCo/occacc co/oggggggo'.replace(' ',''),
'otttto/otkoto/otkoto/oBtoto/.boob./oBobBo/ooo.oo',
'oCCCCCCo/oCCCCaCo/oCCC aCCo/oCaagaCo/.oCaCCo./oCccccCo/occaccco/oggggggo'.replace(' ',''))
hero('eutteum','9c3954 5f233f ea7890 a95b21 472032 843047 521f37 61233d a34052 38222b f4b384 633832 a36742',
'..oooo../.olhlhho/ohhlHhho/ohH..hHo/o......o','....../ee..ee/.i..i.',
'oh......Ho/.H......h.',
'...oooo.ohoo./..ohlhhHhlhho/.ohhhlhHhhhHo/.ohHhhhhHhhHo/.ohhHHhhHhhH./..oHHhhHohlho/...ooooo.ohHo/........ohH../.........Ho..',
(5,2,'......gg/.....g..g/.......g'),
'oagccgao/oacggcao/osccgcso/oaaagago/.oaccco./oagggcco/oa...gco',
'otttto/otuoto/ostoso/obBobo/.boob./oBoobo/ooo.oo',
'oaggggao/oaccccao/osccgcso/oaaagago/.oaccco./oagggcco/oa...gco',
'.oo./oggo/ovvo/oddo/oDDo/oggo/.ao.',True)
hero('click','e6a591 b46360 ffdbc0 953d28 582032 de3062 892049 38222f f5c49c 281c28 fbb27e 362432 c03559',
'..oooo../.olhlhho/olhhHhlo/ohH.h.Ho/o......o','....../ei..ee/....u.',
'oh......ho/oH......Ho/oh......h.',
'...oooo.../.olhhlhho./olhhHhhHho/ohhHhhhlHo/ohHhhHhhho/oHhHhhhHHo/.ohHhhHho./..oo..oo..',
(4,8,'..d....d../..DgwwgD..'),
'oCaccaco/oCwccwCo/oCsttsCo/odagggdo/.oaacao./oag..gao',
'otttto/ostoso/ostoso/oCwowC/.woow./oBoobo/ooo.oo',
'oCaddaco/oCwddwCo/oCwwwwCo/odagggdo/.oaacao./oag..gao')
heroes['click']['pal'].update(s='faad7d',u='ce7356')

def draw(name,view='base',step=None,act=None):
    p=heroes[name]
    im=Image.new('RGBA',G['cell'])
    def put(x,y,mask):
        for j,row in enumerate(mask.split('/')):
            for i,c in enumerate(row):
                if c!='.':
                    assert 0<=x+i<18 and 0<=y+j<22,(name,x,y,mask)
                    im.putpixel((x+i,y+j),ImageColor.getrgb('#'+p['pal'][c]))
    up=view=='UP'
    side=view in ('LEFT','RIGHT')
    right=view=='RIGHT'
    back=p['back']
    bx=9-max(map(len,back.split('/')))//2
    if not side:
        put(bx,3,back)
    elif p['long']:
        if right:put(2,4,'..ohho/.ohhhH/ohHlHh/ohhHhh/.HhhHH/ohHhhH/ohhHhH/.oHhH./.ohH../..H...')
        else:put(10,4,'ohho../ohhhho/hhhHlH/HhhhHo/ohHhhH/ohHhHo/.ohhHo/..oHhH/...ohH/....H.')
    if side:
        put(6,14,'ottto/ottto/otobt/ob.bo/ob.bo/obbobo/ooo.oo' if right else '.ottto/.ottto/.tobot/.bob.o/.bob.o/obobbo/oo.ooo')
        put(6,9,'oCCCCo/occaCo/ocCcco/ogaaao/ocCcco/oaCCao' if right else 'oCCCCo/oCacco/ocCcco/oaagao/occCco/oaCCao')
        # Near sleeve, belt, hem and leg material, drawn from each profile.
        profile={
          'mungchi':('ggggg/caagc/gacca/cagcc/CaccC/C...C','CC/gg/bb/bb'),
          'fox':('swwws/swccs/sssss/ddaaD/DaaaD','tt/st/st/st'),
          'bori':('wddww/CdccC/Ccgcc/ccdCc/CccCc/ddddd','dd/ww/dd/st'),
          'nabi':('ddddD/Cddac/cCaac/caaac/cCaac/c.a.c/c...c','tt/kt/bb/bb'),
          'penguin':('wwwww/ccCcc/cgacc/aagaa/ccgcc/ccccc','tt/tt/tt/BB'),
          'cat':('CCaac/CCacc/ccacc/agaaa/aaaaa/aaaak/kaaaa','tt/tt/tt/tt'),
          'sprite':('CggwC/CbCcc/cbCcc/agbaa/CbccC/c...c','tt/aa/st/BB'),
          'newt':('CsssC/CcscC/cggcc/Bagab/btaab/aaaaa','at/bt/ta/ba'),
          'puppy':('CddCC/CcgCC/CccCC/CagaC/CcccC/accca/ggggg','tt/tt/tt/bt'),
          'eutteum':('aggga/accga/scccs/aagaa/accgc/aggcc/a...c','tt/tt/st/bb'),
          'click':('CaccC/CwccC/CsttC/daggd/aaaca/agaga','tt/st/st/Cw')
        }
        torso,stocking=profile[name]
        put(8 if right else 7,14,stocking)
        put(6 if right else 7,9,torso)
        if right:
            put(5,3,'.ooooo../ohhlhho./ohhhHlHo/ohHhhHso/ohHhHses/.oHHssis/..oHoss.')
        else:
            put(5,3,'..ooooo./.olhhhho/ohhlhhHo/osHhhHho/sesHhhHo/sissHHo./.ssoHo..')
        if name=='cat':put(10 if right else 5,6,'kkk/kik/kkk')
        if name in ('mungchi','penguin','newt','puppy','bori'):
            put(4,2,'...oooo.../..oddddo../.oddddddo./.oDDDDDggg' if right else '...oooo.../..oddddo../.oddddddo./gggDDDDDo.')
        if name=='penguin':put(7,4,'.oo./.Do./oDdo/oddo/.oo.')
        if (right and name in ('cat','sprite')) or (not right and name in ('nabi','eutteum')):put(8,4,'d.d/.g./d.d')
        if name=='click':put(7,8,'odd/ogD')
        put(8,10,'oCo/oco/oco/.so')
    else:
        if step is None and act is None:put(6,14,p['legs'])
        else:
            # x offset and lift for each foot, contact to passing to extension
            a,b,c,d=[(0,0,0,1),(0,1,0,0),(1,2,0,0),(0,2,0,0),
                     (0,1,0,0),(0,0,0,1),(0,0,-1,2),(0,0,0,2)][step or 0]
            if act is not None:a,b,c,d=(0,0,0,0)
            for k,(x,lift) in enumerate(((6+a,b),(9+c,d))):
                rows=[r[k*3:k*3+3] for r in p['legs'].split('/')]
                if lift:rows=rows[:4-lift]+rows[4:]
                if step in (1,5) and lift:rows[-1]='oBo'
                if step in (3,7) and lift:rows[-2]='obo'
                put(x,14,'/'.join(rows))
        put(5,9,p['reverse' if up else 'coat'])
        put(4,11,'oC/oc/os/.o')
        put(12,11,'co/co/so/o.')
        put(5,3,G['skullRows'])
        if up:
            put(bx,3,back)
        else:
            put(6,6,G['faceRows'])
            put(5,3,p['fringe'])
            put(6,6,p['eyes'].split('/')[0])
            if name=='cat':put(5,6,'.kk..kk./kwikkiwk/.kk..kk.')
            else:put(6,7,'/'.join(p['eyes'].split('/')[1:]))
            put(4,6,p['locks'])
        x,y,mask=p['trim']
        if up and name in ('cat','nabi','sprite','fox'):x=18-x-max(map(len,mask.split('/')))
        put(x,y,mask)
        if name=='mungchi':put(1 if up else 12,9,'ggg../.gggg/..gg.')
    if name=='penguin':put(11 if up else 4,10,'o/o/oko/ogo/omo/ooo')
    if name in ('puppy','bori') and not side:
        put(11 if up else 3,12,'odddo/odwdo/oDDD o/.ooo.'.replace(' ','') if name=='puppy' else 'odddo/owdwo/odwdo/.ooo.')
    if view=='base':return im,None,None
    fire=act in (2,5)
    lift=[0,1,3,1,2,3,1,0][act] if act is not None else 0
    gear=p['gear']
    muzzle=effect=None
    if side:
        horizontal={
          'mungchi':'oggggo/oBggoo/.ao...',
          'nabi':'.....ogkgo....../ovvnnnnnnnnnnngo/ornno...........',
          'bori':'.odddddo./owwwgwwdo/oDDDDDDoo/.ao..Do..',
          'cat':'....ov./ovvrnro/onno.vo/.....no',
          'newt':'.....owwo/okkkkw.../.....owwo',
          'eutteum':'..oooooo./odggggDko/oDvvvvDko/.aDDDDoo.',
        }
        leftMasks={
          'mungchi':'oggggo/oogggB/...oa.',
          'nabi':'......ogkgo...../ognnnnnnnnnnrvvo/...........onnro',
          'bori':'.odddddo./odwwgwwwo/ooDDDDDDo/..D...oa.',
          'cat':'.ov..../ornrvvo/.v.onno/.n.....',
          'newt':'owwo..../...wkkko/owwo....',
          'eutteum':'.oooooo../okDggggdo/okDvvvvDo/.ooDDDDa.',
        }
        if name in horizontal:
            q=(horizontal if right else leftMasks)[name]
            w=max(map(len,q.split('/')))
            put(1 if name=='nabi' else 17-w if right else 1,10,q)
            put(9 if right else 6,11,'CCs/cco')
        if name=='mungchi':put(6 if right else 4,12,'owwo/odwo/.oo.')
        if name=='fox':
            put(11 if right else 2,8,gear)
            put(8 if right else 5,10,gear)
        if name=='penguin':put(10 if right else 5,8,'oko/ogs/.cs')
    elif up:
        if name in ('nabi','mungchi','bori','cat','eutteum'):
            x,y,tip={'nabi':(12,4,3),'mungchi':(13,9,1),'bori':(12,8,1),
                     'cat':(9,7,3),'eutteum':(11,8,1)}[name]
            y-=lift
            put(x,y,gear)
            put(12,11-lift,'sso/Cco/co.')
            if act is not None:
                put(11,12,'oCco/.oco')
                if name!='mungchi':put(5,10,'oCco/.occ/.oCo')
            if fire:muzzle=[x+tip,y]
            if name=='mungchi':put(2,9,'owwo/odwo/oddo/.so.')
        elif name=='fox':
            left=act in (1,2,3)
            put(2,8-(lift if left else 0),gear)
            put(12,8-(0 if left else lift),gear)
            if fire:effect=[3 if left else 13,5]
        elif name=='newt':
            put(11,6-lift if not fire else 8,gear)
            put(12,11-lift if not fire else 12,'sso/Cco/cco')
            if fire:effect=[13,8]
        else:
            if name=='penguin':
                put(3,10-lift,'oko/ogs/.Cc/.oc')
                put(5,12,'m../.mm/..m')
            elif act is not None:
                put(12,10-lift,'oss/.Cc/.oc')
                if name=='click':put(3,10-lift,'sso/cC./co.')
                if name=='puppy':put(13,11-lift,'ogo/odo')
            if fire:effect=[4 if name=='penguin' else 13,7]
    else:
        if name=='fox':
            put(2,11,gear)
            put(12,11,gear)
        elif name=='mungchi':
            put(2,11,gear)
            put(12,10,'...wo/.owwo/odwdo/.owwo/...wo')
        elif name=='penguin':put(7,9,'oko/ogs/..Cc/..oc')
        elif name=='nabi':put(1,11,'.....ogkgo....../ovvnnnnnnnnnnngo/ornso......so...')
        elif name=='bori':put(9,11,'.oddddo./owwgwwdo/oDDDDDoo/.so..Do.')
        elif name=='newt':put(1,7,gear)
        elif name=='cat':put(3,11,'.....vo...../ovvvvrrvvvvo/.onnsrrsnno./.....no.....')
        elif name=='eutteum':put(5,11,'.odddddo./osDgggDso/.oDvvvDo.')
        else:put(11,9,'..so/.sso/.Cc./.co.')
    if act is not None:
        # Shoulder and sleeve follow-through between preparation and release.
        if name=='fox':
            put(4 if act<4 else 12,11,['oc','cs','ss','so'][act%4])
        elif name=='newt':
            put(11,10,['co','os','Cs','oc','so','ss','Cc','cs'][act])
        else:
            put(11,10,['co','oC','ss','Cs','so','os','cs','cc'][act])
    return im,muzzle,effect

