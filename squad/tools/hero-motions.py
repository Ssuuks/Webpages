"""영웅 모션의 제작 정본(상반신 #707 무손실 WebP · 모닥불 전신 투명 GIF/WebP)에서 제품용 정지 컷(첫 프레임)과 가벼운 모션(WebP q80)을 만들고 제품에 등록한다.

  python3 squad/tools/hero-motions.py          만들고 등록(manifest · ART-DELIVERY · sw.js)
  python3 squad/tools/hero-motions.py --check  지금 파일이 등록 기록과 같은지만 본다

정지 컷은 모션이 오기 전, 저사양 · 동작 줄이기 · 불러오기 실패 때 쓴다. 원본은 정본으로 남기고 제품에는 싣지 않는다.
모닥불 전신은 지금 VN 전신의 키 비율에 맞춰 크기 · 바닥선을 고친 파생본을 만든다(FIT_*, 12-26 승인). 정본은 그대로 둔다.
sw.js에는 모션마다 내용 해시를 함께 적는다(업데이트 뒤 받아 둔 파일을 이어 쓸지 가린다).
제품에서 쓰는 표정을 늘리려면 USED · CAMP_USED만 고친다. 등록 뒤에는 squad/tools/wiki.mjs로 생성물을 다시 만든다."""
import argparse, hashlib, json, re
from concurrent.futures import ProcessPoolExecutor
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageSequence

ROOT = Path(__file__).resolve().parents[2]
ART = 'squad/art-concepts/br-character/'
HEROES = {'mungchi': 'mungchi', 'moru-sol': 'fox', 'bori': 'bori', 'nabi': 'nabi', 'penguin': 'penguin', 'cat': 'cat',
          'sprite': 'sprite', 'newt': 'newt', 'puppy': 'puppy', 'eutteum': 'eutteum', 'click': 'click'}   # 원화 폴더 → 동료 id
USED = ('base', 'happy', 'sad', 'serious')
CAMP_USED = ('happy', 'sad', 'serious', 'signature')   # base는 campfireMotion
CAMP_APPROVAL = '2026-12-25 KST 사용자: 모닥불 첫 이미지를 모션과 잇고, 전신도 다른 감정으로 바꾸는 방안 검토 지시.'
# 모닥불 전신 맞춤. 키 = VN 전신의 (알파 128 이상 높이 / 캔버스 높이), 모션의 키는 여기에 FIT_SCALE을 곱한다.
VN_HEIGHT = {'mungchi': .966, 'fox': .990, 'bori': .973, 'nabi': .968, 'penguin': .928, 'cat': .956,
             'sprite': .910, 'newt': .978, 'puppy': .990, 'eutteum': .947, 'click': .937}
FIT_SCALE, FLOOR = .93, 630                       # 360×640 캔버스에서 발이 닿는 높이
FIT_SHRINK = {('sprite', 'signature'): .92,       # 허리를 숙인 자세는 선 키보다 낮게
              ('mungchi', 'base'): .975}          # 확성기가 왼쪽 끝에서 잘리지 않게
FIT_STRETCH = {('mungchi', 'base')}               # 다리를 모은 프레임의 발이 떠 있어, 머리는 두고 발까지 늘린다
FIT_ORDER = {('mungchi', 'base'): [*range(16), *range(14, 0, -1)],            # 다리를 벌렸다가 되감으며 모은다
             ('eutteum', 'base'): [*range(30), 18, 17, 16, 15, 14, 13]}       # 닫은 책을 다시 펴며 처음으로
FIT_APPROVAL = '2026-12-26 KST 사용자: VN 키에 맞춘 크기 · 바닥선 · 반복 동작 시안 확인 후 PR 지시.'
sha = lambda b: hashlib.sha256(b).hexdigest()
blob = lambda b: hashlib.sha1(b'blob %d\0' % len(b) + b).hexdigest()
dump = lambda j: json.dumps(j, ensure_ascii=False, indent=2) + '\n'


def frames(data):
    with Image.open(BytesIO(data)) as image:
        shots, times = [], []
        for frame in ImageSequence.Iterator(image):
            frame.load()
            shots.append(frame.convert('RGBA'))
            times.append(frame.info['duration'])
        return shots, times, image.info.get('loop')


def box(image):
    return image.getchannel('A').point(lambda a: 255 if a >= 128 else 0).getbbox()


def fit(shots, key):
    """모닥불 전신의 크기와 바닥선을 맞춘다. 캔버스는 그대로다."""
    boxes = [box(shot) for shot in shots]
    scale = VN_HEIGHT[key[0]] * FIT_SCALE * 640 / (boxes[0][3] - boxes[0][1])
    if abs(scale - 1) < .02:
        scale = 1.0
    left, right = min(b[0] for b in boxes), max(b[2] for b in boxes)
    scale = min(scale, 360 / (right - left + 1)) * FIT_SHRINK.get(key, 1)
    foot = sorted(b[3] for b in boxes)[len(boxes) // 2]
    made = []
    for shot, b in zip(shots, boxes):
        own = scale
        if key in FIT_STRETCH:
            top, bottom = b[1] * scale + FLOOR - foot * scale, b[3] * scale + FLOOR - foot * scale
            if bottom < FLOOR:
                own = scale * (FLOOR - top) / (bottom - top)
            y = round(top - b[1] * own)
        else:
            y = round(FLOOR - foot * scale)
        x = min(max(round(180 - 180 * own), -int(left * own)), 360 - int(right * own + .999))
        sized = shot.convert('RGBa').resize((round(360 * own), round(640 * own)), Image.LANCZOS).convert('RGBA')
        canvas = Image.new('RGBA', (360, 640))
        canvas.paste(sized, (x, y))
        made.append(canvas)
    return made


def derive(path, key=None):
    """(정지 컷, 가벼운 모션, 크기, 프레임 시간). 크기 · 반복은 원본과 같다. 프레임 순서는 FIT_ORDER에 적은 것만 다르다."""
    shots, times, loop = frames((ROOT / path).read_bytes())
    if key:
        shots = fit(shots, key)
        order = FIT_ORDER.get(key, range(len(shots)))
        shots, times = [shots[i] for i in order], [times[i] for i in order]
    still, motion = BytesIO(), BytesIO()
    shots[0].save(still, 'WEBP', quality=90, alpha_quality=100, method=6)
    shots[0].save(motion, 'WEBP', save_all=True, append_images=shots[1:], duration=times, loop=loop, quality=80, alpha_quality=100, method=4)
    again, again_times, again_loop = frames(motion.getvalue())
    if (len(again), again_times, again_loop, again[0].size) != (len(shots), times, loop, shots[0].size):
        raise SystemExit(f'HOLD: {path} 재압축에서 프레임이나 시간이 달라졌다')
    return still.getvalue(), motion.getvalue(), list(shots[0].size), times


def record(data, path, key, size, more):
    return {'path': path, 'format': 'WEBP', 'bytes': len(data), 'sha256': sha(data), 'gitBlobSha': blob(data),
            'dimensions': size, 'alpha': True, 'assetKeys': [key], **more}


def verify(entry, kinds):
    for kind in kinds:
        if sha((ROOT / entry[kind]['path']).read_bytes()) != entry[kind]['sha256']:
            raise SystemExit(f"제품 파일이 기록과 다르다: {entry[kind]['path']}")


def main(check, only=None):
    rows, jobs, docs = [], [], []   # rows: (id, 모션, 정지 컷)
    for folder, hero in HEROES.items():
        path = ROOT / ART / folder / 'manifest.json'
        doc = json.loads(path.read_text('utf8'))
        pilot = doc['motionPilot']
        start = len(jobs)

        def add(entry, source, key, still, light, canon, approval):
            if sha((ROOT / source['path']).read_bytes()) != source['sha256'] or not canon:
                raise SystemExit(f"HOLD: {source['path']} 가 제작 정본과 다르다")
            rows.append((key, light, still))
            if check or (only and not key.startswith(only + ".")):
                verify(entry, ('productStill', 'productMotion'))
            else:
                jobs.append((entry, source, key, still, light, approval))

        for entry in pilot['bustExpressionMotions']:
            if entry['expression'] in USED:
                source = entry['images'][0]
                add(entry, source, f"product.bust.{hero}.{entry['expression']}", source['path'].replace('-display.webp', '-still.webp'),
                    source['path'].replace('-display.webp', '-product.webp'), entry.get('artCanonStatus') == 'APPROVED_CANONICAL_ART_REFERENCE',
                    '2026-12-25 KST 사용자: 전투 결과·훈련소 편성 교체, 무전탑·방어 화면은 구성 변경까지 지시. 제품용 품질 80 재압축 승인.')
        canon = pilot.get('fullbodyExpressionCanon', {})
        if canon.get('productApplied'):
            for mood in ('base', *CAMP_USED):
                entry = canon['expressions'][mood]
                source = entry['optimizedReference']
                stem = source['path'].removesuffix('-canon.webp')
                add(entry, source, f'product.campfire.{hero}.{mood}', stem + '-still.webp', stem + '-product.webp',
                    entry['status'] == 'APPROVED_CANONICAL_ART_REFERENCE', canon['approval'])
        else:
            base = pilot['campfireMotion']
            add(base, base, f'product.campfire.{hero}.base', base['path'].replace('-display.webp', '-still.webp'),
                base['path'].replace('-display.webp', '-product.webp'), base['status'] == 'ADOPTED', FIT_APPROVAL)
            for entry in pilot['expressionMotions']:
                if entry['expression'] in CAMP_USED:
                    source = next(i for i in entry['images'] if i['path'].endswith(('-display.gif', '-display.webp')))
                    stem = source['path'].rsplit('-display.',1)[0]
                    add(entry, source, f"product.campfire.{hero}.{entry['expression']}", stem + '-still.webp',
                        stem + '-product.webp', bool(entry.get('userApproval')), f'{CAMP_APPROVAL} {FIT_APPROVAL}')
        if len(jobs) > start:
            pilot['bustExpressionCanon'].update(productApplied=True, productExpressions=list(USED))
            docs.append((path, doc))
    if check:
        print(f'MOTION OK {len(rows)}')
        return
    if only and not jobs:
        raise SystemExit(f'등록 키 없음: {only}')
    with ProcessPoolExecutor(max_workers=min(4, len(jobs))) as pool:
        keys = [tuple(key.split('.')[2:4]) if key.startswith('product.campfire.') else None for _, _, key, *_ in jobs]
        made = list(pool.map(derive, [source['path'] for _, source, *_ in jobs], keys))
    for (entry, source, key, still, light, approval), (still_data, light_data, size, times) in zip(jobs, made):
        (ROOT / still).write_bytes(still_data)
        entry['productStill'] = record(still_data, still, key + '.still', size, {'derivation': '모션 첫 프레임, WebP q90(알파 100). 모션 대기·저사양·동작 줄이기·실패 때 표시.'})
        (ROOT / light).write_bytes(light_data)
        if source is entry:           # 모닥불 기본: 승인 파일 자체가 정본이고 제품에는 파생본을 싣는다
            entry['assetKeys'] = []
        else:
            source.update(referenceOnly=True, productApplied=False, assetKeys=[])
        if 'optimizedReference' not in entry:
            entry['status'] = 'ADOPTED'
        entry.update(productApplied=True, productApproval=approval)
        entry['productMotion'] = record(light_data, light, key + '.motion', size, {
            'frameCount': len(times), 'durationMs': sum(times), 'loop': 'infinite', 'sourceSha256': source['sha256'],
            'derivation': ('모닥불 전신을 VN 키 비율 · 바닥선에 맞춰 WebP q80(알파 100)으로 만듦. 캔버스·반복 동일, 프레임 순서는 hero-motions.py의 FIT_ORDER.'
                           if key.startswith('product.campfire.') else
                           '무손실 정본을 WebP q80(알파 100)으로 재압축. 크기·프레임·시간·반복 동일.')})
    for path, doc in docs:
        path.write_text(dump(doc), 'utf8')
    ledger = ROOT / 'squad/art-concepts/ART-DELIVERY.json'
    doc = json.loads(ledger.read_text('utf8'))
    short = lambda p: p.removeprefix('squad/')
    # Keep stable IDs in place so replacing one portrait does not reorder the ledger.
    images = {r['id']: r for r in doc['runtimeImages']}
    active = set()
    for key, motion, still in rows:
        for suffix, path in (('.motion', motion), ('.still', still)):
            active.add(key + suffix)
            images[key + suffix] = {'id': key + suffix, 'source': 'current:' + short(path)}
    doc['runtimeImages'] = [row for key, row in images.items()
                            if key in active or not key.startswith(('product.bust.', 'product.campfire.'))]
    pending = ledger.with_suffix('.json.tmp')
    pending.write_text(dump(doc), 'utf8')
    pending.replace(ledger)
    sw = ROOT / 'squad/sw.js'
    text = sw.read_text('utf8')
    motions = ''.join(f"  ['./{short(m)}', '{sha((ROOT / m).read_bytes())[:16]}'],\n" for _, m, _ in rows)
    stills = ''.join(f"  './{short(s)}',\n" for *_, s in rows)
    for pattern, lines in ((r'(const HERO_MOTIONS = new Map\(\[\n)[\s\S]*?(\]\.map)', motions),
                           (r'(// 영웅 정지 컷 시작\n)[\s\S]*?(  // 영웅 정지 컷 끝)', stills)):
        text, n = re.subn(pattern, lambda m: m[1] + lines + m[2], text)
        if n != 1:
            raise SystemExit('sw.js에서 영웅 모션 목록 자리를 찾지 못했다')
    sw.write_text(text, 'utf8')
    for part in ('bust', 'campfire'):
        size = lambda i: sum((ROOT / r[i]).stat().st_size for r in rows if r[0].startswith(f'product.{part}.'))
        print(f'{part}: 정지 컷 {size(2)} bytes, 모션 {size(1)} bytes')
    print(f'등록 {len(rows)}종')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--only', help='등록 키 접두사만 다시 만든다. 예: product.campfire.sprite')
    args = parser.parse_args()
    main(args.check, args.only)
