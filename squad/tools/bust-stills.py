"""상반신 모션(#707 제작 정본)의 첫 프레임을 제품용 정지 컷으로 뽑고, 쓰는 표정을 제품에 등록한다.

  python3 squad/tools/bust-stills.py          만들고 등록(manifest · ART-DELIVERY · sw.js)
  python3 squad/tools/bust-stills.py --check  지금 파일이 등록 기록과 같은지만 본다

정지 컷은 모션이 오기 전, 저사양 · 동작 줄이기 · 불러오기 실패 때 쓴다. 모션 원본은 바꾸지 않는다.
제품에서 쓰는 표정을 늘리려면 USED만 고친다. 등록 뒤에는 squad/tools/wiki.mjs로 생성물을 다시 만든다."""
import hashlib, json, re, sys
from io import BytesIO
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ART = 'squad/art-concepts/br-character/'
HEROES = {'mungchi': 'mungchi', 'moru-sol': 'fox', 'bori': 'bori', 'nabi': 'nabi', 'penguin': 'penguin', 'cat': 'cat',
          'sprite': 'sprite', 'newt': 'newt', 'puppy': 'puppy', 'eutteum': 'eutteum', 'click': 'click'}   # 원화 폴더 → 동료 id
USED = ('base', 'happy', 'sad', 'serious')
sha = lambda b: hashlib.sha256(b).hexdigest()
blob = lambda b: hashlib.sha1(b'blob %d\0' % len(b) + b).hexdigest()
dump = lambda j: json.dumps(j, ensure_ascii=False, indent=2) + '\n'


def main(check):
    rows = []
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
            rows.append((key, motion['path'], still))
            if check:
                if sha((ROOT / still).read_bytes()) != entry['productStill']['sha256']:
                    raise SystemExit(f'정지 컷이 기록과 다르다: {still}')
                continue
            out = BytesIO()
            with Image.open(BytesIO(source)) as image:
                size = list(image.size)
                image.convert('RGBA').save(out, 'WEBP', quality=90, alpha_quality=100, method=6)
            data = out.getvalue()
            (ROOT / still).write_bytes(data)
            motion.update(referenceOnly=False, productApplied=True, assetKeys=[key + '.motion'])
            entry['status'] = 'ADOPTED'
            entry['productApplied'] = True
            entry['productApproval'] = '2026-12-25 KST 사용자: 전투 결과·훈련소 편성 교체, 무전탑·방어 화면은 구성 변경까지 지시.'
            entry['productStill'] = {'path': still, 'format': 'WEBP', 'bytes': len(data), 'sha256': sha(data), 'gitBlobSha': blob(data),
                                     'dimensions': size, 'alpha': True, 'assetKeys': [key + '.still'],
                                     'derivation': '모션 첫 프레임, WebP q90(알파 100). 모션 대기·저사양·동작 줄이기·실패 때 표시.'}
        if not check:
            canon = doc['motionPilot']['bustExpressionCanon']
            canon['productApplied'] = True
            canon['productExpressions'] = list(USED)
            path.write_text(dump(doc), 'utf8')
    if check:
        print(f'BUST OK {len(rows)}')
        return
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
    print(f'등록 {len(rows)}종, 정지 컷 {sum((ROOT / s).stat().st_size for *_, s in rows)} bytes')


main('--check' in sys.argv)
