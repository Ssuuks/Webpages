"""C02 authoring preview: real product StoryView, no real campaign/save."""
import contextlib
import functools
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


root = Path(__file__).resolve().parents[3]
with ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(QuietHandler, directory=str(root))) as server:
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        base = f'http://127.0.0.1:{server.server_port}/squad/testlab/vn-c02.html'
        with sync_playwright() as pw, contextlib.closing(pw.chromium.launch(
            executable_path=os.getenv('CHROMIUM_EXECUTABLE'), args=['--no-sandbox']
        )) as browser:
            for width, height in [(320, 568), (390, 844)]:
                ctx = browser.new_context(viewport={'width': width, 'height': height},
                                          is_mobile=True, has_touch=True, service_workers='block', reduced_motion='reduce')
                page = ctx.new_page()
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.goto(base, wait_until='domcontentloaded')
                expect(page.locator('#play')).to_be_enabled()
                expect(page.locator('#region option')).to_have_text([
                    'P01 모래 고개', 'P02 눈보라 기지', 'P03 버섯 숲',
                    'P04 용암 협곡', 'P05 무너진 도시', 'P06 놀이공원',
                ])
                page.locator('#region').select_option('C02-P04')
                expect(page.locator('#rewards')).to_contain_text('부식탄')
                expect(page.locator('#rewards')).not_to_contain_text('전격탄')
                for scene, line in [('c02p01_roadblock','우락이가 길을 막아섰다.'), ('c02p02_relay','우락이도 사람이었잖아요. 그럼 빙수도…?'), ('c02p03_approach','3년 전 놀이공원 사고 경위서')]:
                    page.goto(base + '?chapter=c02&scene=' + scene, wait_until='domcontentloaded')
                    expect(page.locator('#storyVN')).to_contain_text(line)
                page.goto(base+'?chapter=c02&scene=lastline', wait_until='domcontentloaded')
                expect(page.locator('#storyVN')).to_be_visible()
                expect(page.locator('#storyVN')).to_contain_text('모닥불 앞에 앉아 있었다')
                for _ in range(24):
                    if page.locator('#storyVN').get_by_text('사진 속 사람은 나였다.', exact=True).is_visible():
                        break
                    page.locator('#storyVN [data-vn="next"]').tap()
                expect(page.locator('#storyVN')).to_contain_text('사진 속 사람은 나였다')
                page.locator('#stop').tap()
                expect(page.locator('#storyVN')).to_be_hidden()
                page.goto(base+'?chapter=c02&scene=parade', wait_until='domcontentloaded')
                for _ in range(60):
                    if page.locator('#storyVN').get_by_text('먼저 나가라는 말', exact=False).first.is_visible():
                        break
                    page.locator('#storyVN [data-vn="next"]').tap()
                expect(page.locator('#storyVN')).to_contain_text('먼저 나가라는 말')
                page.goto(base+'?chapter=c02&scene=ending2', wait_until='domcontentloaded')
                expect(page.locator('#storyVN')).to_contain_text('곰곰이 탈이 수레에서 떨어졌다')
                for text in ['늦었잖아', '출구가 열렸습니다', '41', '이제 너만 오면 돼', '주민 명부']:
                    for _ in range(24):
                        if page.locator('#storyVN').get_by_text(text,exact=False).first.is_visible():
                            break
                        page.locator('#storyVN [data-vn="next"]').tap()
                    expect(page.locator('#storyVN')).to_contain_text(text)
                expect(page.locator('#storyVN')).to_be_visible()
                assert page.evaluate('localStorage.length') == 0
                assert page.evaluate('indexedDB.databases().then(x=>x.length)') == 0
                assert not errors, errors
                ctx.close()
                print(f'PASS: {width}x{height} C02 product VN, no save')
            ctx=browser.new_context(viewport={'width':390,'height':844}, is_mobile=True,
                                    has_touch=True, service_workers='block', reduced_motion='reduce')
            page=ctx.new_page()
            for n,terrain,boss in [
                (1,'sand-pass','desert'),(2,'snow','snow'),(3,'forest','forest'),
                (4,'lava','lava'),(5,'city','city'),(6,'park','last-parade'),
            ]:
                page.goto(base,wait_until='domcontentloaded')
                page.locator('#region').select_option(f'C02-P0{n}')
                field_url=page.locator('#battle-sample').get_attribute('href')
                boss_url=page.locator('#boss-sample').get_attribute('href')
                page.goto(field_url,wait_until='domcontentloaded')
                page.wait_for_function('(key)=>window.__bg3Lab?.()?.info.terrain.active.includes(key)',arg=terrain,timeout=30000)
                if n != 6:
                    assert boss_url
                    page.goto(boss_url+'&speed=4',wait_until='domcontentloaded')
                    page.wait_for_function('(key)=>window.__bg3Lab?.()?.view.boss?.def===key',arg='bboss:'+boss,timeout=30000)
                else:
                    assert boss_url == field_url or 'C02-P06' in boss_url
                page.goto(base,wait_until='domcontentloaded')
                page.locator('#region').select_option(f'C02-P0{n}')
                stages=page.locator('#battle-stage option')
                last=stages.count()
                if n==6:
                    assert not stages.last.evaluate("option => option.disabled")
                stage_id=f'C02-P0{n}:{last}'
                page.locator('#battle-stage').select_option(stage_id)
                play_url=page.locator('#battle-play').get_attribute('href')
                page.goto(play_url+'&hold=1',wait_until='domcontentloaded')
                page.wait_for_function('id=>window.__bg3Lab?.()?.stageId===id',arg=stage_id)
                page.wait_for_function('(key)=>window.__bg3Lab?.()?.info.terrain.active.includes(key)',arg=terrain,timeout=30000)
                expect(page.locator('#status')).to_contain_text(stage_id)
                expect(page.locator('#scenario')).to_have_value('stage')
                page.locator('#step').tap()
                assert page.evaluate('window.__bg3Lab().view.tick') >= 1
                assert page.evaluate('localStorage.length') == 0
                assert page.evaluate('indexedDB.databases().then(x=>x.length)') == 0
                print(f'PASS: C02 P0{n} actual battle renderer {terrain}, boss {boss or "unbound"}')
            ctx.close()

    finally:
        server.shutdown()
