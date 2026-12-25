"""상반신 모션(#707 제작 정본, 무손실)에서 제품용 정지 컷(첫 프레임)과 가벼운 모션(WebP q80)을 만들고, 쓰는 표정을 제품에 등록한다.

  python3 squad/tools/bust-stills.py          만들고 등록(manifest · ART-DELIVERY · sw.js)
  python3 squad/tools/bust-stills.py --check  지금 파일이 등록 기록과 같은지만 본다

정지 컷은 모션이 오기 전, 저사양 · 동작 줄이기 · 불러오기 실패 때 쓴다. 무손실 원본은 정본으로 남기고 제품에는 싣지 않는다.
제품에서 쓰는 표정을 늘리려면 USED만 고친다. 등록 뒤에는 squad/tools/wiki.mjs로 생성물을 다시 만든다."""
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


def main(check):
    rows, jobs, docs = [], [], []
    for folder, hero in HEROES.items():
        path = ROOT / ART / folder / 'manifest.json'
        doc = json.loads(path.read_text('utf8'))
        for entry in doc['motionPilot']['bustExpressionMotions']:
            if entry['expression'] not in USED:
                continue
            motion = entry['images'][0]
            source = (ROOT / motion['path']).read_bytes()
            if sha(source) != motion['sha256'] or entry.get('artCanonStatus') != 'APPROVED_CANONICAL_ART_REFERENCE':
                raise SystemExit(f"HOLD: {motion['path']} 가 제작 정본과 다르다")
            key = f"product.bust.{hero}.{entry['expression']}"
            still = motion['path'].replace('-display.webp', '-still.webp')
            light = motion['path'].replace('-display.webp', '-product.webp')
            rows.append((key, light, still))
            if check:
                for kind in ('productStill', 'productMotion'):
                    if sha((ROOT / entry[kind]['path']).read_bytes()) != entry[kind]['sha256']:
                        raise SystemExit(f"제품 파일이 기록과 다르다: {entry[kind]['path']}")
                continue
            jobs.append((entry, motion, key, still, light))
        if not check:
            canon = doc['motionPilot']['bustExpressionCanon']
            canon['productApplied'] = True
            canon['productExpressions'] = list(USED)
            docs.append((path, doc))
    if check:
        print(f'BUST OK {len(rows)}')
        return
    with ProcessPoolExecutor() as pool:
        made = list(pool.map(derive, [motion['path'] for _, motion, *_ in jobs]))
    for (entry, motion, key, still, light), (still_data, light_data, size, times) in zip(jobs, made):
        motion.update(referenceOnly=True, productApplied=False, assetKeys=[])
        entry['status'] = 'ADOPTED'
        entry['productApplied'] = True
        entry['productApproval'] = '2026-12-25 KST 사용자: 전투 결과·훈련소 편성 교체, 무전탑·방어 화면은 구성 변경까지 지시. 제품용 품질 80 재압축 승인.'
        for kind, file, data, more in (
                ('productStill', still, still_data, {'derivation': '모션 첫 프레임, WebP q90(알파 100). 모션 대기·저사양·동작 줄이기·실패 때 표시.'}),
                ('productMotion', light, light_data, {'frameCount': len(times), 'durationMs': sum(times), 'loop': 'infinite',
                                                      'sourceSha256': motion['sha256'], 'derivation': '무손실 정본을 WebP q80(알파 100)으로 재압축. 크기·프레임·시간·반복 동일.'})):
            (ROOT / file).write_bytes(data)
            entry[kind] = {'path': file, 'format': 'WEBP', 'bytes': len(data), 'sha256': sha(data), 'gitBlobSha': blob(data),
                           'dimensions': size, 'alpha': True, 'assetKeys': [f"{key}.{'still' if kind == 'productStill' else 'motion'}"], **more}
    for path, doc in docs:
        path.write_text(dump(doc), 'utf8')
    ledger = ROOT / 'squad/art-concepts/ART-DELIVERY.json'
    doc = json.loads(ledger.read_text('utf8'))
    keep = [r for r in doc['runtimeImages'] if not r['id'].startswith('product.bust.')]
    short = lambda p: p.removeprefix('squad/')
    for key, motion, still in rows:
        keep += [{'id': key + '.motion', 'source': 'current:' + short(motion)}, {'id': key + '.still', 'source': 'current:' + short(still)}]
    doc['runtimeImages'] = keep
    ledger.write_text(dump(doc), 'utf8')
    sw = ROOT / 'squad/sw.js'
    text = sw.read_text('utf8')
    entry = lambda paths: ''.join(f"  './{short(p)}',\n" for p in paths)
    for pattern, paths in ((r'(const BUST_ART = new Set\(\[\n)[\s\S]*?(\]\.map)', [m for _, m, _ in rows]),
                           (r'(// 상반신 정지 컷 시작\n)[\s\S]*?(  // 상반신 정지 컷 끝)', [s for *_, s in rows])):
        text, n = re.subn(pattern, lambda m: m[1] + entry(paths) + m[2], text)
        if n != 1:
            raise SystemExit('sw.js에서 상반신 목록 자리를 찾지 못했다')
    sw.write_text(text, 'utf8')
    size = lambda i: sum((ROOT / r[i]).stat().st_size for r in rows)
    print(f'등록 {len(rows)}종, 정지 컷 {size(2)} bytes, 모션 {size(1)} bytes')


if __name__ == '__main__':
    main('--check' in sys.argv)
