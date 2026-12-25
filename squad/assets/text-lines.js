/* 줄나눔(UX-13): 짧은 화면 글을 뜻이 끊기는 곳에서만 꺾는다. 낱말 가운데를 막는 것은 CSS(keep-all)가 한다.
   원문의 ' · '는 효과와 효과 사이, 붙은 '·'는 같은 종류를 묶은 말, ', '는 조건 하나에 딸린 효과다. */
const NBSP = '\u00a0', WJ = '\u2060';
const glue = (t) => t.replace(/ /g, NBSP);
/* 받침에 맞는 조사: josa('저격수','이','가') → '저격수가'. ㄹ 받침 뒤의 '으로'는 '로' */
export function josa(word, withFinal, without) {
  const code = String(word).charCodeAt(String(word).length - 1) - 0xac00;
  const final = code >= 0 && code <= 11171 ? code % 28 : 0;
  return word + (final && !(withFinal === '으로' && final === 8) ? withFinal : without);
}
/* 떨어지면 못 읽는 것을 붙인다: 'Lv2 → Lv3' · '피해 +35%' · '공격력 60% 피해' · '주변 1.6m' · '(최대 8마리)' · '적·보스' · '94%가' · 끝의 짧은 낱말.
   ' · '에서 꺾이면 점은 앞줄 끝에 남긴다 */
export function keepTogether(text) {
  return String(text ?? '')
    .replace(/ · /g, `${NBSP}· `)
    .replace(/ → /g, `${NBSP}→${NBSP}`)
    .replace(/ (?=[+\-−×]\d)/g, NBSP)
    .replace(/(공격력|피해|병력의|주변|반경|레벨) (?=\d)/g, `$1${NBSP}`)
    .replace(/% (?=피해|회복|확률)/g, `%${NBSP}`)
    .replace(/\([^()\n]{1,14}\)/g, glue)
    .replace(/([%)’])(?=[가-힣])/g, `$1${WJ}`)
    .replace(/([^\s·])·(?=[^\s·])/g, `$1${WJ}·${WJ}`)
    .replace(/ (?=[^\s\u00a0]{1,3}(?:\n|$))/g, NBSP);
}
/* 출격 카드의 새 소식: 이름('마이너스 게이트')과 '큰 숫자 게이트로' 가운데에서는 꺾지 않는다 */
export function cardNews(text) {
  const [head, list] = String(text ?? '').split(': ');
  return list ? `${head}: ${list.split(', ').map(glue).join(', ')}` : head.replace('큰 숫자 게이트로', glue);
}
/* 효과 하나에 한 줄. 빈 값은 뺀다 */
const split = (text, by) => String(text || '').split(by).map((t) => t.trim()).filter(Boolean);
/** 효과 글을 ' · '와 줄바꿈에서 나눠 한 줄에 하나씩 돌려준다. */
export const effectLines = (...texts) => texts.flatMap((t) => split(t, / · |\n/));
/* 글자 폭 어림(한글 1): 320px 팝업 한 줄이 15쯤이다 */
const LINE = 15;
const widthOf = (t) => [...t].reduce((n, c) => n + (/[가-힣]/.test(c) ? 1 : c === ' ' ? 0.3 : 0.55), 0);
/* 팝업용: 짧은 수치끼리는 한 줄에 모은다('짧은 사거리(24m) · 강한 한 발'). 이름표(:)가 붙은 줄은 늘 따로 */
export function packLines(...texts) {
  return texts.flatMap((t) => split(t, '\n')).flatMap((row) => split(row, ' · ').reduce((out, item) => {
    const last = out.at(-1), joined = last && `${last} · ${item}`;
    if (last && !/:/.test(joined) && widthOf(joined) <= LINE) out[out.length - 1] = joined; else out.push(item);
    return out;
  }, []));
}
/* 줄 묶음을 채운다: 줄마다 블록 하나. 긴 괄호 조건은 다음 줄에서 시작한다 */
export function fillLines(el, lines, tag = 'span') {
  el.replaceChildren(...lines.map((line) => {
    const n = document.createElement(tag);
    n.className = 'line';
    n.textContent = keepTogether(line).replace(/ (?=\([^()]{15,}\)$)/, '\n');
    return n;
  }));
}
/* 두 줄 요약: 강화가 있으면 '바뀌는 수치 / 강화', 없으면 앞의 두 효과. 되풀이되는 '새로:'는 한 번만 */
export function summaryLines(lines) {
  // Keep the complete amount early in the two-line card. Detailed text is
  // generated from the untouched lines, including the recovery conditions.
  lines = lines.map(t => t
    .replace(/좀비·보스에게 잃은 병사의 (\d+(?:\.\d+)?(?:→\d+(?:\.\d+)?)?)%가 돌아와요/g, '좀비·보스 손실 $1% 회복')
    .replace(/돌아오는 속도 /g, '회복 속도 '));
  const at = lines.findIndex((t) => /^(희귀|전설) 강화: /.test(t));
  if (at < 0) return lines.slice(0, 2);
  const stats = lines.slice(0, at).map((t, i) => (i ? t.replace(/^새로: /, '') : t)).join(' · ');
  return [stats, lines[at]].filter(Boolean);
}
