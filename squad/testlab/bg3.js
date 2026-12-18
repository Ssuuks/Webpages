// BG3-01: isolated developer entry point; reuse the current camera, formation,
 // draw order, animation, procedural atlas and BR projection consumer.
import {createRenderer} from '../assets/render.js';
import {createHDSource} from '../assets/pix/hd.js';
import {createBG3MatrixSource} from '../assets/pix/bg3-source.js';
import {shotgunPilotSheets} from './bg3-infantry.js';
export {needsShotgunSource} from './bg3-infantry.js';
import {createVfxBinding,projectileLook,spriteMuzzleOffset} from '../assets/pix/bg3-vfx-binding.js';
import {draw,gunMuzzle} from '../assets/pix/bg3-vfx.js';

// No approved PNG sheet/environment bindings are admitted into the BG3 baseline.
// In BG3-02 this is the seam for independently generated HD3 frames.
export function createBG3CodeSource(){
  return createHDSource({}, {enabled:false});
}
export function createBG3PilotSource({heroWalkSources=null,...extra} = {}){
  return createBG3MatrixSource({...extra,...Object.fromEntries(heroWalkSources??[])});
}
export function createBG3Renderer(canvas,pilot=false,{sheets={},previewBoss={},previewFoeKeys=[],decorateSource=source=>source,gateRail,weapon='rifle',mungchiHero64=false}={}){
  if(pilot){
    const vfx=new URLSearchParams(globalThis.location?.search??'').get('bg3Vfx')!=='0';
    const source=createBG3PilotSource({...sheets,...shotgunPilotSheets(weapon,vfx)});
    return createRenderer(canvas,{hdSource:decorateSource(source),bg3Pilot:true,mungchiHero64,bg3Vfx:vfx?{createVfxBinding,projectileLook,spriteMuzzleOffset,draw,gunMuzzle}:null,gateRail,previewBoss,bg3CommonEnemies:previewFoeKeys});
  }
  const renderer=createRenderer(canvas,{hdSource:createBG3CodeSource()});
  // Also turn off the painted P01 far-ground override, which is gated on hdOn.
  renderer.setHD(false);
  return renderer;
}
