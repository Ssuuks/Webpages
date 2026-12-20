const paths = {
  home: 'M2 11 12 3l10 8M5 10v11h5v-7h4v7h5V10',
  team: 'M9 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8M2 21v-2a7 5 0 0 1 14 0v2M16 4q7 4 0 8M18 15q4 1 4 6',
  guard: 'M12 2 3 6v6q1 6 9 10 8-4 9-10V6ZM8 12l3 3 5-6',
  fire: 'M12 2Q16 8 12 12Q18 11 17 6Q25 17 12 22Q0 19 6 9L8 12Q8 6 12 2ZM12 22q-5-2 0-7 5 5 0 7',
  map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17m6-14v17',
  go: 'M4 5l7 7-7 7M13 5l7 7-7 7',
  menu: 'M3 6h18M3 12h18M3 18h18',
  coin: 'M12 2a10 10 0 1 0 .01 0M12 7l4 5-4 5-4-5Z',
  star: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  up: 'M4 12l8-7 8 7M4 19l8-7 8 7',
  x: 'M5 5l14 14M19 5 5 19',
}
Object.assign(paths, {
  gear: 'M4 6h6m4 0h6M4 12h10m4 0h2M4 18h3m4 0h9M10 4v4m4 2v4m-7 2v4',
  radio: 'M8 21l4-12 4 12M7 4q-5 5 0 10M17 4q5 5 0 10M10 18h4',
  log: 'M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h4',
  pause: 'M8 5v14M16 5v14',
  back: 'M15 4l-8 8 8 8',
  parts: 'M5 4h14v16H5zM9 8h6v8H9z',
})
export const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill-rule="evenodd" d="' + paths[k] + '"/></svg>'
export const btn = (key, label, cls = '', on) =>
  '<button type="button" data-do="' +
  key +
  '" class="' +
  cls +
  '" ' +
  (on === undefined ? '' : 'aria-pressed="' + on + '"') +
  '>' +
  label +
  '</button>'
export const ib = (key, k, title) =>
  btn(key, icon(k)).replace('<button', '<button aria-label="' + title + '"')
export const row = (key, title, desc = '', right = '›', prefix = '') =>
  btn(
    key,
    prefix +
      '<span class="gap">' +
      title +
      (desc ? '<small>' + desc + '</small>' : '') +
      '</span><span>' +
      right +
      '</span>',
    'item',
  )
export const primary = (key, label) => btn(key, label, 'primary')
export const tabs = (prefix, labels, at) =>
  '<div class="tabs">' + labels.map((t, i) => btn(prefix + ':' + i, t, '', i === at)).join('') + '</div>'
export const nav = (at) =>
  '<nav aria-label="마을 메뉴">' +
  ['마을', '훈련소', '모닥불']
    .map((t, i) => btn(['home', 'train', 'camp'][i], icon(['home', 'team', 'fire'][i]) + t, '', at === i))
    .join('') +
  '</nav>'
export const heading = (t, back = 'home') =>
  '<div class="rail">' +
  ib(back, 'back', '뒤로') +
  '<h1>' +
  t +
  '</h1>' +
  ib('lab', 'menu', '화면 목록') +
  '</div>'
