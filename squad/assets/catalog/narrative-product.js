// C01 product VN pilot: approved C1-P03 EP0. Text/visuals only, no effects.
import {levelAt} from '../c1.js';
export const CITY_ENTRY='narrative-scene:br_p03_city_entry';
const L=levelAt(2,1);
const compare=(kind,op,value)=>({kind:'compare',metric:{kind},op,value});
export const productNarrativeDefinitions=()=>[{
  namespace:'narrative-scene',id:CITY_ENTRY,source:'lore/SCENARIO.md — C1-P03 EP0',
  data:{
    title:'집을 지으러 가자',trigger:'card',priority:0,
    condition:{kind:'all',children:[compare('trigger-cycle','eq',1),compare('trigger-level','eq',L),compare('max-cleared-level','lt',L)]},
    frames:[
      {who:'narr',text:'눈보라 기지에서 돌아온 마을. 국밥집에는 줄, 보건소에는 천막 아래 대기하는 주민들.'},
      {who:'p01Elder',text:'이젠 천막 말고 제대로 된 집을 좀 지어야겠구나.'},
      {who:'narr',text:'기지에서 가져온 지도에 도시의 자재 창고가 표시되어 있다.'},
      {who:'mungchi',text:'좋아! 이번엔 우리 집을 지으러 가는 거야!',visual:{actors:[{who:'mungchi',slot:'center',art:'mungchi'}]}},
    ],
  },
}];
