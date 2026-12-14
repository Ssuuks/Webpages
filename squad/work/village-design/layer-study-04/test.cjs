const fs=require('fs'),vm=require('vm'),assert=require('assert');
for(let [clientWidth,innerHeight] of [[360,640],[390,844],[412,915],[360,800]]){
let c={innerHeight,view:{clientWidth,setPointerCapture(){}},map:{style:{}},document:{createElement:()=>({})},bar:{children:[],append(b){this.children.push(b)}}}
vm.runInNewContext(fs.readFileSync('../VD04.html','utf8').split('<script>')[1].split('</script>')[0],c);
for(let [i,b] of c.bar.children.slice(0,4).entries()){
 b.onclick();let pos=[];for(let d of [-9999,9999]){c.view.onpointerdown({clientX:0,clientY:0});c.view.onpointermove({clientX:d,clientY:d});pos.push(vm.runInNewContext('[x,y,render()]',c))}
 let [[x,y,s],[l,t]]=pos;assert((x==l)==(i<2));assert((y==t)==(i==0));if(i==1){assert(l-clientWidth/s/2<235&&x+clientWidth/s/2>1005&&y+innerHeight/s/2>2580);console.log(clientWidth,innerHeight,l-clientWidth/s/2,x+clientWidth/s/2)}
}}
