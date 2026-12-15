"""Extract UI sprites from magenta-backed generated sheets. Requires Pillow, numpy, scipy."""
from pathlib import Path
import hashlib
import json
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[3]
UI = ROOT / 'assets/ui'
MANIFEST = UI / 'manifest.json'
BATCHES = {
    '03': ('site-icons-v01.png', 3, 3, [
        ('icon.site.headquarters','icons','지휘본부'),
        ('icon.site.village','icons','마을'),
        ('icon.site.training','icons','훈련'),
        ('icon.site.maintenance','icons','정비'),
        ('icon.bond.relationship','icons','인연'),
        ('icon.site.infirmary','icons','의무실'),
        ('icon.site.warehouse','icons','창고'),
        ('icon.site.shop','icons','상점'),
        ('icon.record.memorial','icons','추모')]),
    '04': ('functional-icons-v01.png', 3, 3, [
        ('icon.story.archive','icons','지난 이야기'),
        ('icon.story.dialogue','icons','대화'),
        ('icon.camp.interaction','icons','모닥불 아이콘 대안'),
        ('icon.roster.group','icons','동료 목록 아이콘 대안'),
        ('icon.growth.progress','icons','성장'),
        ('icon.settings.gear','icons','설정 아이콘 대안'),
        ('icon.stage.route','icons','출격 지도 아이콘 대안'),
        ('icon.objective.flag','icons','목표 깃발 아이콘 대안'),
        ('icon.control.refresh','icons','새로 고침')]),
    '05': ('reward-objects-v01.png', 3, 2, [
        ('reward.supply.closed','rewards','보급 상자 닫힘'),
        ('reward.supply.open','rewards','보급 상자 열림'),
        ('reward.coin.pouch','rewards','코인 주머니'),
        ('reward.coin.stack','rewards','코인 묶음'),
        ('reward.document.sealed','rewards','문서 장식'),
        ('reward.material.crystal','rewards','재료 장식')]),
    '06': ('blank-plaques-v01.png', 2, 3, [
        ('button.sortie.blank','buttons','출격 버튼 글자 없는 대안'),
        ('result.victory.blank','results','승리 제목 배너'),
        ('result.defeat.blank','results','패배 제목 배너'),
        ('plate.facility.name','ornaments','시설 명판'),
        ('plate.chapter.title','ornaments','장 제목 명판'),
        ('plate.section.divider','ornaments','절 구분 장식')])
}
BATCHES.update({
    '07': ('status-icons-v01.png', 3, 3, [
        ('icon.status.locked','icons','잠금'),
        ('icon.status.unlocked','icons','해금'),
        ('icon.status.complete','icons','완료'),
        ('icon.status.warning','icons','주의'),
        ('icon.status.info','icons','정보'),
        ('icon.status.waiting','icons','대기'),
        ('icon.status.star','icons','별 표시'),
        ('icon.status.stars','icons','별 묶음 표시'),
        ('icon.status.bookmark','icons','책갈피')]),
    '08': ('tab-rows-v01.png', 2, 3, [
        ('tab.selected','navigation','선택 탭'),
        ('tab.normal','navigation','일반 탭'),
        ('tab.disabled','navigation','비활성 탭'),
        ('row.selected','panels','선택 목록 행'),
        ('row.normal','panels','일반 목록 행'),
        ('row.locked','panels','잠긴 목록 행')]),
    '09': ('left-menu-rail-v01.png', 1, 1, [
        ('navigation.left.rail','navigation','왼쪽 메뉴 바탕, 아이콘 별도 배치')]),
    '10': ('progress-toast-v01.png', 2, 3, [
        ('hud.progress.track','hud','진행 표시 바탕'),
        ('hud.progress.cyan','hud','청록 진행 표시'),
        ('hud.progress.gold','hud','금색 진행 표시'),
        ('hud.resource.capsule','hud','자원 수치 바탕'),
        ('panel.toast.navy','panels','알림 패널'),
        ('panel.toast.ivory','panels','밝은 알림 패널')])
})
BATCHES.update({
    '11': ('wallet-icons-v01.png', 3, 2, [
        ('icon.wallet.coins','icons','코인'),
        ('icon.wallet.parts','icons','부품'),
        ('icon.wallet.signal','icons','신호 재화'),
        ('icon.wallet.relic-ticket','icons','유물 티켓'),
        ('icon.wallet.blueprint','icons','설계도'),
        ('icon.wallet.supply','icons','보급품')]),
    '12': ('stage-medals-v01.png', 3, 2, [
        ('stage.medal.locked','cards','잠긴 판 표시'),
        ('stage.medal.available','cards','진입 가능한 판 표시'),
        ('stage.medal.cleared','cards','완료한 판 표시'),
        ('stage.medal.star-one','cards','별 1개 표시'),
        ('stage.medal.star-two','cards','별 2개 표시'),
        ('stage.medal.star-three','cards','별 3개 표시')]),
    '13': ('portrait-frames-v01.png', 3, 2, [
        ('portrait.frame.normal','cards','동료 초상 테두리'),
        ('portrait.frame.selected','cards','선택 동료 초상 테두리'),
        ('portrait.frame.locked','cards','잠긴 동료 초상 테두리'),
        ('portrait.frame.name','cards','이름 영역이 있는 초상 테두리'),
        None,
        ('portrait.frame.thumbnail','cards','작은 초상 테두리')])
})
ALTERNATES = {
    'icon.camp.interaction':'icon.menu.campfire',
    'icon.roster.group':'icon.menu.roster',
    'icon.settings.gear':'icon.menu.settings',
    'icon.stage.route':'icon.menu.map',
    'icon.objective.flag':'icon.menu.flag',
    'button.sortie.blank':'button.sortie.hero',
    'result.victory.blank':'result.victory.banner',
    'result.defeat.blank':'result.defeat.banner',
}
CATALOG_REFS = {
    'icon.wallet.coins':'currency:coins',
    'icon.wallet.parts':'currency:parts',
    'icon.wallet.signal':'currency:pick-signal',
    'icon.wallet.relic-ticket':'currency:relic-ticket',
    'icon.site.infirmary':'bfacility:infirmary'
}
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def produce(batch):
    name, cols, rows, entries = BATCHES[batch]
    source_rel = f'squad/art-concepts/remaster/batches/UX-A-{batch}/sources/{name}'
    source = ROOT / source_rel.removeprefix('squad/')
    rgb = np.asarray(Image.open(source).convert('RGB')).astype(np.int16)
    h, w = rgb.shape[:2]
    manifest = json.loads(MANIFEST.read_text())
    known = {a['id'] for a in manifest['assets']}
    if any(e is not None and e[0] in known for e in entries):
        raise ValueError('Batch IDs already registered')
    for index, entry in enumerate(entries):
        if entry is None:
            continue
        ident, category, usage = entry
        row, col = divmod(index, cols)
        x0, x1 = round(col*w/cols), round((col+1)*w/cols)
        y0, y1 = round(row*h/rows), round((row+1)*h/rows)
        tile = rgb[y0:y1,x0:x1]
        r,g,b = tile.transpose(2,0,1)
        foreground = ~((r>125)&(b>125)&(g<0.75*np.minimum(r,b)))
        labels, n = ndimage.label(foreground)
        sizes = np.bincount(labels.ravel()); sizes[0] = 0
        largest = int(sizes.max())
        if largest < 1000:
            raise ValueError(f'No substantial sprite: {ident}')
        keep = sizes >= max(80, int(largest*0.012))
        keep[0] = False
        mask = keep[labels] if batch=='13' else ndimage.binary_fill_holes(keep[labels])
        ys,xs = np.where(mask)
        left,top,right,bottom = max(0,int(xs.min())-2),max(0,int(ys.min())-2),min(x1-x0,int(xs.max())+3),min(y1-y0,int(ys.max())+3)
        tile = tile[top:bottom,left:right].astype(np.uint8)
        alpha = (mask[top:bottom,left:right]*255).astype(np.uint8)
        rgba = np.dstack((tile,alpha)); rgba[alpha==0,:3] = 0
        im = Image.fromarray(rgba)
        filename = ident.replace('.','-') + '-v01.png'
        rel = f'{category}/{filename}'
        out = UI / rel
        out.parent.mkdir(parents=True,exist_ok=True)
        im.save(out, optimize=True)
        iw,ih = im.size
        display = [40,40] if category=='icons' else ([72,72] if category=='rewards' else [min(280,iw),round(ih*min(280,iw)/iw)])
        item = dict(id=ident,path=rel,category=category,usage=usage,
            source=dict(path=source_rel,version='v01',sha256=digest(source),
                crop=[x0+left,y0+top,iw,ih],method='magenta key, connected components, crop'),
            width=iw,height=ih,aspectRatio=iw/ih,sha256=digest(out),transparent=True,
            alpha=dict(transparentPixels=int(np.sum(alpha==0)),partialPixels=0),
            recommendedDisplay=display,renderMode='icon' if category in ('icons','rewards') else 'fixed-ratio',
            contentSafeArea=None,states={},status=dict(production='complete',review='candidate',userAccepted=False,productLinked=False))
        if (batch=='06' and ident!='plate.section.divider') or batch=='08' or ident in ('hud.resource.capsule','panel.toast.navy','panel.toast.ivory'):
            item['contentSafeArea']=[round(iw*.28),round(ih*.34),round(iw*.44),round(ih*.32)]
        if ident in ALTERNATES:
            item['alternateOf']=ALTERNATES[ident]
        if batch == '12':
            item['recommendedDisplay'] = [64,64]
            item['renderMode'] = 'icon'
        if batch == '13':
            item['recommendedDisplay'] = [96,round(96/item['aspectRatio'])]
            item['renderMode'] = 'fixed-ratio'
        if batch == '11' and ident in CATALOG_REFS:
            item['catalogRefs'] = [CATALOG_REFS[ident]]
        if ident == 'navigation.left.rail':
            item['recommendedDisplay'] = [54,270]
        manifest['assets'].append(item)
    MANIFEST.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
    print(f'UX-A-{batch}: {sum(e is not None for e in entries)} sprites')

if __name__ == '__main__':
    produce(sys.argv[1])
