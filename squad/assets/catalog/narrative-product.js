// Approved C1 world-entry lines only. Text/visuals, never effects or unlocks.
export const CITY_ENTRY='narrative-scene:br_p03_city_entry';
export const FOREST_ENTRY='narrative-scene:br_p04_forest_entry';
export const VOLCANO_ENTRY='narrative-scene:br_p05_volcano_entry';
const compare=(kind,op,value)=>({kind:'compare',metric:{kind},op,value});
const entry=(id,world,L,title,frames)=>({
  namespace:'narrative-scene',id,source:`lore/SCENARIO.md — C1-${world} EP0`,
  data:{title,trigger:'card',priority:0,
    condition:{kind:'all',children:[compare('trigger-cycle','eq',1),compare('trigger-level','eq',L),compare('max-cleared-level','eq',L-1)]},
    frames}
});
export const productNarrativeDefinitions=({city,forest,volcano})=>[
  entry(CITY_ENTRY,'P03',city,'집을 지으러 가자',[
    {who:'narr',text:'눈보라 기지에서 돌아온 마을. 국밥집에는 줄, 보건소에는 천막 아래 대기하는 주민들.'},
    {who:'p01Elder',text:'이젠 천막 말고 제대로 된 집을 좀 지어야겠구나.'},
    {who:'narr',text:'기지에서 가져온 지도에 도시의 자재 창고가 표시되어 있다.'},
    {who:'mungchi',text:'좋아! 이번엔 우리 집을 지으러 가는 거야!',expression:'happy',visual:{actors:[{who:'mungchi',slot:'center',art:'mungchi'}]}},
  ]),
  entry(FOREST_ENTRY,'P04',forest,'숲으로',[
    {who:'narr',text:'도시를 벗어나 푸른 숲. 모루가 기지개를 켠다.'},
    {who:'fox',text:'아, 이제 좀 살 것 같네. 도시에서는 먼지만 먹었잖아요.'},
    {who:'bori',text:'와! 저런 식물은 처음 봐요!',expression:'happy'},
    {who:'fox',text:'보리 씨! 먹을 수 있는 것부터 찾자고 했죠?'},
    {who:'mungchi',text:'어? 저기 엄청 큰 버섯 있다!'},
    {who:'narr',text:'커다란 버섯이 몸을 일으킨다.'},
    {who:'mungchi',text:'……저건 먹으면 안 되겠다. 전원 전투 준비!',expression:'serious'},
  ]),
  entry(VOLCANO_ENTRY,'P05',volcano,'불이 모자란 마을',[
    {who:'narr',text:'저녁, 모루가 가게 앞의 희미한 전등을 쳐다본다. 무전탑 시험 중이던 방울이 뛰어온다.'},
    {who:'penguin',text:'언니! 혹시 여기 불도 꺼졌어요?'},
    {who:'fox',text:'응. 손님 얼굴도 안 보여서 국밥을 옆 사람한테 줄 뻔했어.'},
    {who:'penguin',text:'아…… 무전탑을 켜니까 또 그러네요.'},
    {who:'cat',text:'주민은 늘었고 전기는 그대로입니다. 어느 쪽을 꺼도 다른 곳이 모자랍니다.'},
    {who:'narr',text:'이슬이 손가락으로 산 너머를 가리킨다.'},
    {who:'sprite',text:'저쪽에는 밤에도 불 켜진 집이 있어! 커다란 기계도 맨날 돌아가고.'},
    {who:'mungchi',text:'좋아! 발전소부터 찾아보자. 이슬아, 길 좀 부탁해!'},
  ]),
];
