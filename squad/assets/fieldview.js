/* 단계 8 마을 화면: 의뢰 게시판 · 연구소 · 새벽 지도. 판정과 저장은 엔진 함수로. */
import { ROAD } from './core.js';
import { BIOMES } from './roster.js';
import { maxCycle } from './store.js';
import { questInfo, notesInfo, QUEST } from './quest.js';
import { choose, labInfo, labOpen, LAB_OPEN } from './lab.js';
import { newsText } from './village.js';
import { DECO_BY_ID, dawnMap } from './deco.js';
import { BIOME, SHEETS } from './pix/art.js';
import { createGround } from './pix/ground.js';
import { frameRaster } from './pix/raster.js';
import { fitView, makeView } from './view.js';

export const boardOpen = (d) => maxCycle(d) >= QUEST.cycle;
export const BOARD_LOCK = '1회차 엔딩 뒤에 열려요';
export const LAB_LOCK = `2회차 ${LAB_OPEN}장을 끝내면 열려요`;
const PAUSE = '비상 — 게시판이 멈췄어요';
const CHAPTER_SIZE = 10;
const LANDMARKS = ['cactus', 'pine', 'rubble', 'shroom', 'vent', 'booth'];
const artCache = new Map();
const ground = createGround();

function el(tag, cls, content = '') {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  node.textContent = content;
  return node;
}

/* 전장 팔레트·지평선·소품을 같은 지역 썸네일로 재사용한다. */
function regionArt(i) {
  if (!artCache.has(i)) {
    const art = el('canvas', 'field-region-art');
    art.width = 96;
    art.height = 46;
    const ctx = art.getContext('2d');
    const pixels = ctx.createImageData(art.width, art.height);
    const view = makeView();
    fitView(view, art.width, art.height, ROAD, 0, { minHz: 0.53 });
    ground.draw(new Uint32Array(pixels.data.buffer), art.width, art.height, view, BIOME[BIOMES[i].id], 0);
    ctx.putImageData(pixels, 0, 0);
    const sheet = SHEETS[LANDMARKS[i]];
    const raster = frameRaster(sheet.frames[0], sheet.pal);
    for (let y = 0; y < raster.h; y++) {
      for (let x = 0; x < raster.w; x++) {
        const color = raster.a[y * raster.w + x];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(64 + x, 38 - raster.h + y, 1, 1);
      }
    }
    artCache.set(i, art);
  }
  const art = artCache.get(i);
  const copy = art.cloneNode();
  copy.setAttribute('aria-hidden', 'true');
  copy.getContext('2d').drawImage(art, 0, 0);
  return copy;
}

function icon(name) {
  const node = el('i', `hud-art hud-${name}`);
  node.setAttribute('aria-hidden', 'true');
  return node;
}

function regionTile(i) {
  const tile = el('span', 'field-region-tile');
  tile.append(regionArt(i), el('b', '', BIOMES[i].name));
  return tile;
}

export function createFieldView({ data, save, open, startQuest, startExpedition, sfx, toast }) {
  const $ = (id) => document.getElementById(id);
  const boardRegions = $('fieldQuestRegions');
  const boardList = $('fieldQuestList');
  const labRows = $('fieldLabRows');
  let region = 0;

  const tabs = BIOMES.map((_, i) => {
    const button = el('button', 'field-region-button');
    button.type = 'button';
    button.addEventListener('click', () => {
      sfx.click();
      region = i;
      renderBoard();
    });
    boardRegions.append(button);
    return button;
  });

  function renderBoard() {
    const d = data();
    const { n, of, list } = notesInfo(d);
    const max = d.cyc?.[QUEST.cycle]?.maxL || 1;
    const start = region * CHAPTER_SIZE;
    const chapter = list.slice(start, start + CHAPTER_SIZE);
    $('fieldQuestCount').textContent = `현장 노트 ${n} / ${of}`;
    $('fieldQuestProgress').max = of;
    $('fieldQuestProgress').value = n;
    $('fieldQuestAlert').hidden = !questInfo(d, QUEST.cycle, 1).shut;
    const lab = $('fieldQuestLab');
    lab.disabled = !labOpen(d);
    lab.textContent = lab.disabled ? `연구소 · ${LAB_LOCK}` : '연구소 열기';
    tabs.forEach((tab, i) => {
      const levels = list.slice(i * CHAPTER_SIZE, (i + 1) * CHAPTER_SIZE);
      const count = levels.filter(({ done }) => done).length;
      tab.setAttribute('aria-pressed', String(i === region));
      tab.replaceChildren(regionTile(i), el('small', '', `${count}/${levels.length}`));
    });
    $('fieldQuestChapter').textContent = BIOMES[region].name;
    boardList.replaceChildren();
    for (const { L } of chapter) {
      const info = questInfo(d, QUEST.cycle, L);
      const locked = L > max && !info.done;
      const button = el('button', 'field-quest');
      button.type = 'button';
      button.disabled = L > max || info.shut;
      const top = el('span', 'field-row-head');
      top.append(el('b', '', `레벨 ${L}`), el('span', 'field-state', locked ? '잠김' : info.done ? '✓ 완료' : info.shut ? '중지' : '미완료'));
      button.dataset.questLevel = String(L);
      button.dataset.state = locked ? 'locked' : info.done ? 'done' : info.shut ? 'paused' : 'available';
      button.append(top, el('span', 'field-effect', locked ? '이 레벨을 열면 의뢰가 보여요.' : `${info.name} · ${info.text}`));
      button.addEventListener('click', () => { sfx.click(); startQuest(L, QUEST.cycle); });
      const item = el('li');
      item.append(button);
      boardList.append(item);
    }
  }

  function renderLab(focusId) {
    const { notes, rows } = labInfo(data());
    $('fieldLabNotes').textContent = `현장 노트 ${notes}개`;
    labRows.replaceChildren();
    let focus;
    for (const row of rows) {
      const item = el('li', 'field-research');
      item.dataset.state = row.can ? (row.pick ? 'done' : 'available') : 'locked';
      const top = el('div', 'field-row-head');
      const title = el('h3', '', `${row.n + 1}단계`);
      title.id = `fieldResearch-${row.n}`;
      top.append(regionArt(row.n), title, el('span', 'field-state', `노트 ${row.need}개${row.can ? '' : ' · 잠김'}`));
      const choices = el('div', 'field-choices');
      choices.setAttribute('role', 'group');
      choices.setAttribute('aria-labelledby', title.id);
      for (const option of [row.a, row.b]) {
        const picked = row.pick === option.id;
        const button = el('button', 'field-choice');
        button.type = 'button';
        button.disabled = !row.can;
        button.setAttribute('aria-pressed', String(picked));
        button.append(el('b', '', option.name), el('span', 'field-effect', option.text));
        if (picked) button.append(el('small', 'field-state', '✓ 선택됨'));
        button.addEventListener('click', () => {
          const result = choose(data(), row.n, option.id);
          if (!result?.ok) {
            sfx.deny();
            if (result) toast(result);
            return;
          }
          save();
          sfx.click();
          renderLab(option.id);
        });
        choices.append(button);
        if (option.id === focusId) focus = button;
      }
      item.append(top, choices);
      labRows.append(item);
    }
    focus?.focus({ preventScroll: true });
  }

  function renderDawn() {
    const map = dawnMap(data());
    $('fieldDawnBest').textContent = Math.max(0, map.best | 0).toLocaleString('ko');
    $('fieldDawnKings').textContent = Math.max(0, map.kings | 0).toLocaleString('ko');
    $('fieldDawnLands').replaceChildren(...map.lands.map((land, i) => {
      const item = el('li', 'field-land');
      item.dataset.state = land.loops ? 'done' : 'locked';
      item.append(regionTile(i), el('span', 'field-state', land.loops ? `✓ 새벽 ${land.loops}바퀴 · 기념비 ${land.mon}단계` : '아직 새벽이 오지 않았어요'));
      if (land.loops) {
        const deco = DECO_BY_ID[land.sp];
        item.append(el('small', 'field-land-deco', `특산 꾸미기 · ${deco ? deco.name : '새벽의 기념품'}`));
      }
      return item;
    }));
  }

  $('fieldQuestLab').addEventListener('click', () => openLab('quests'));
  $('fieldDawnStart').addEventListener('click', startExpedition);
  function openLab(back = 'title') {
    if (!labOpen(data())) return;
    sfx.click();
    $('fieldLabBack').dataset.back = back;
    renderLab();
    open('lab', 'scrLab');
    $('fieldLabBody').scrollTop = 0;
  }

  return {
    openBoard(reset = true) {
      if (!boardOpen(data())) return;
      sfx.click();
      if (reset) {
        const max = data().cyc?.[QUEST.cycle]?.maxL || 1;
        region = Math.min(BIOMES.length - 1, Math.floor((max - 1) / CHAPTER_SIZE));
      }
      renderBoard();
      open('quests', 'scrQuests');
      if (reset) $('fieldQuestBody').scrollTop = 0;
    },
    focusQuest(L) {
      if (!boardOpen(data()) || !Number.isInteger(L) || L < 1 || L > BIOMES.length * CHAPTER_SIZE) return false;
      region = Math.floor((L - 1) / CHAPTER_SIZE);
      renderBoard();
      const target = boardList.querySelector(`[data-quest-level="${L}"]`);
      if (!target) return false;
      open('quests', 'scrQuests');
      target.classList.add('br-route-focus');
      target.scrollIntoView({block:'nearest'});
      return !$('scrQuests').hidden && target.isConnected;
    },
    openLab,
    openDawn() {
      sfx.click();
      renderDawn();
      open('dawn', 'scrDawn');
      $('fieldDawnBody').scrollTop = 0;
    },
    renderCard(d, cycle, L) {
      const card = $('cardQuest');
      const info = questInfo(d, cycle, L);
      card.hidden = !info.on;
      if (!info.on) return false;
      const status = info.done ? '✓ 완료' : '선택 목표';
      card.replaceChildren(icon('map'), el('b', '', `의뢰 — ${info.name} · ${status}`), el('span', '', info.text));
      if (info.shut) card.append(el('span', 'field-card-pause', PAUSE));
      return true;
    },
    renderResult(news, kind) {
      const result = $('resFieldNews');
      const lines = news.filter(({ k }) => k === kind).map(newsText).filter(Boolean);
      result.hidden = !lines.length;
      result.replaceChildren(...lines.map((line) => el('p', '', line)));
    },
  };
}
