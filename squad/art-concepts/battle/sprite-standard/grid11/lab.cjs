// Test-only network override. Retain legacy KO, idle and look slots.
const {chromium}=require('playwright')
const fs=require('fs')
const base='http://127.0.0.1:8791'
async function run(){
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
 const page=await browser.newPage({isMobile:true,deviceScaleFactor:1})
 page.on('pageerror',e=>console.error(e.message))
 await page.route('**/bg3-hero-walk.js',async route=>{
   const original=await route.fetch()
   const body=(await original.text()).replace('export function heroWalkSource','function legacy')+ `
   const root='/art-concepts/battle/sprite-standard/grid11/'
   const meta=await (await fetch(root+'frames.json')).json()
   const table={}
   await Promise.all(BG3_HERO_WALK_NAMES.map(async name=>{
     const id=name.slice(5),src=legacy(name)
     const canvas=document.createElement('canvas')
     canvas.width=src.px.w
     canvas.height=src.px.h
     const g=canvas.getContext('2d')
     g.putImageData(new ImageData(src.px.data,canvas.width),0,0)
     for(const group of ['walk','attack']){
       const img=new Image()
       img.src=root+id+'-'+group+'.png'
       await img.decode()
       const poses=group==='walk'?[0,1,2,3,4,5,6,7]:[1,2]
       for(const [j,n] of poses.entries()){
         const to=group==='walk'?j:11+j
         g.clearRect(to*54,0,54,66)
         g.drawImage(img,...meta.heroes[id][group].frames[n].rect,to*54,0,54,66)
       }
     }
     src.px.data=g.getImageData(0,0,canvas.width,66).data
     delete src.aimMuzzles
     table[name]=src
   }))
   export function heroWalkSource(name){return table[name]}
   `
   await route.fulfill({response:original,body})
 })
 await page.addInitScript(()=>{
   window.samples=[]
   const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
   proto.drawImage=function(...a){
     if(a.length===9&&a[7]===18&&a[8]===22&&window.samples.length<200){
       window.samples.push([a[1],a[2],a[5],a[6],this.canvas.width,this.canvas.clientWidth])
     }
     return draw.apply(this,a)
   }
 })
 for(const [width,height] of [[320,568],[360,640],[390,844]]){
   await page.setViewportSize({width,height})
   await page.goto(base+'/testlab/?pilot=1&bg3Heroes=1&hero=nabi&troops=1&hold=0')
   await page.waitForFunction(()=>!document.querySelector('#skill').disabled,null,{timeout:15000})
   for(const count of [1,50]){
     for(const id of Object.keys(JSON.parse(fs.readFileSync('refs.json'))).slice(0,9)){
       await page.evaluate(([id,count])=>{
         document.querySelector('#hero').value=id
         document.querySelector('#troops').value=count
         document.querySelector('#run').click()
         window.samples=[]
       },[id,count])
       await page.waitForTimeout(550)
       const path='/tmp/'+[width,count,id].join('-')
       await page.locator('#cv').screenshot({path:path+'.png'})
       if(id==='nabi'){
         console.log(width,count,await page.locator('#meter').innerText(),await page.evaluate(()=>samples.slice(-2)))
         await page.locator('#charged').check();await page.locator('#run').click();await page.waitForTimeout(380);await page.locator('#skill').evaluate(el=>el.click())
         await page.waitForTimeout(80)
         await page.locator('#cv').screenshot({path:path+'-cast.png'})
       }
     }
   }
 }
 await browser.close()
}
run().catch(e=>{console.error(e);process.exit(1)})
