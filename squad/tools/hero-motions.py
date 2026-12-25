"""영웅 모션의 제작 정본(상반신 #707 무손실 WebP · 모닥불 전신 투명 GIF)에서 제품용 정지 컷(첫 프레임)과 가벼운 모션(WebP q80)을 만들고 제품에 등록한다.

  python3 squad/tools/hero-motions.py          만들고 등록(manifest · ART-DELIVERY · sw.js)
  python3 squad/tools/hero-motions.py --check  지금 파일이 등록 기록과 같은지만 본다

정지 컷은 모션이 오기 전, 저사양 · 동작 줄이기 · 불러오기 실패 때 쓴다. 원본은 정본으로 남기고 제품에는 싣지 않는다.
모닥불 전신의 기본(base) 모션만은 12-24에 승인된 q90 파일을 그대로 쓰고 정지 컷만 만든다.
sw.js에는 모션마다 내용 해시를 함께 적는다(업데이트 뒤 받아 둔 파일을 이어 쓸지 가린다).
제품에서 쓰는 표정을 늘리려면 USED · CAMP_USED만 고친다. 등록 뒤에는 squad/tools/wiki.mjs로 생성물을 다시 만든다."""
import hashlib, json, re, sys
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


def derive(path):
    """(정지 컷, 가벼운 모션, 크기, 프레임 시간). 모션은 크기 · 프레임 수 · 시간 · 반복이 원본과 같아야 한다."""
    shots, times, loop = frames((ROOT / path).read_bytes())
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


def main(check):
    rows, jobs, docs = [], [], []   # rows: (id, 모션, 정지 컷)
    for folder, hero in HEROES.items():
        path = ROOT / ART / folder / 'manifest.json'
        doc = json.loads(path.read_text('utf8'))
        pilot = doc['motionPilot']

        def add(entry, source, key, still, light, canon, approval):
            if sha((ROOT / source['path']).read_bytes()) != source['sha256'] or not canon:
                raise SystemExit(f"HOLD: {source['path']} 가 제작 정본과 다르다")
            rows.append((key, light or source['path'], still))
            if check:
                verify(entry, ('productStill', 'productMotion') if light else ('productStill',))
            else:
                jobs.append((entry, source, key, still, light, approval))

        for entry in pilot['bustExpressionMotions']:
            if entry['expression'] in USED:
                source = entry['images'][0]
                add(entry, source, f"product.bust.{hero}.{entry['expression']}", source['path'].replace('-display.webp', '-still.webp'),
                    source['path'].replace('-display.webp', '-product.webp'), entry.get('artCanonStatus') == 'APPROVED_CANONICAL_ART_REFERENCE',
                    '2026-12-25 KST 사용자: 전투 결과·훈련소 편성 교체, 무전탑·방어 화면은 구성 변경까지 지시. 제품용 품질 80 재압축 승인.')
        base = pilot['campfireMotion']
        add(base, base, f'product.campfire.{hero}.base', base['path'].replace('-display.webp', '-still.webp'), '', base['status'] == 'ADOPTED', '')
        for entry in pilot['expressionMotions']:
            if entry['expression'] in CAMP_USED:
                source = next(i for i in entry['images'] if i['path'].endswith('-display.gif'))
                add(entry, source, f"product.campfire.{hero}.{entry['expression']}", source['path'].replace('-display.gif', '-still.webp'),
                    source['path'].replace('-display.gif', '-product.webp'), bool(entry.get('userApproval')), CAMP_APPROVAL)
        if not check:
            pilot['bustExpressionCanon'].update(productApplied=True, productExpressions=list(USED))
            docs.append((path, doc))
    if check:
        print(f'MOTION OK {len(rows)}')
        return
    with ProcessPoolExecutor() as pool:
        made = list(pool.map(derive, [source['path'] for _, source, *_ in jobs]))
    for (entry, source, key, still, light, approval), (still_data, light_data, size, times) in zip(jobs, made):
        (ROOT / still).write_bytes(still_data)
        entry['productStill'] = record(still_data, still, key + '.still', size, {'derivation': '모션 첫 프레임, WebP q90(알파 100). 모션 대기·저사양·동작 줄이기·실패 때 표시.'})
        if not light:
            entry['assetKeys'] = [key + '.motion']
            continue
        (ROOT / light).write_bytes(light_data)
        source.update(referenceOnly=True, productApplied=False, assetKeys=[])
        entry.update(status='ADOPTED', productApplied=True, productApproval=approval)
        entry['productMotion'] = record(light_data, light, key + '.motion', size, {
            'frameCount': len(times), 'durationMs': sum(times), 'loop': 'infinite', 'sourceSha256': source['sha256'],
            'derivation': ('무손실 정본을' if source['path'].endswith('.webp') else '투명 GIF 정본을') + ' WebP q80(알파 100)으로 재압축. 크기·프레임·시간·반복 동일.'})
    for path, doc in docs:
        path.write_text(dump(doc), 'utf8')
    ledger = ROOT / 'squad/art-concepts/ART-DELIVERY.json'
    doc = json.loads(ledger.read_text('utf8'))
    short = lambda p: p.removeprefix('squad/')
    keep = [r for r in doc['runtimeImages'] if not r['id'].startswith(('product.bust.', 'product.campfire.'))]
    for key, motion, still in rows:
        keep += [{'id': key + '.motion', 'source': 'current:' + short(motion)}, {'id': key + '.still', 'source': 'current:' + short(still)}]
    doc['runtimeImages'] = keep
    ledger.write_text(dump(doc), 'utf8')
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
    main('--check' in sys.argv)
