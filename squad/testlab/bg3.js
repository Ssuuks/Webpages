// BG3-01: isolated developer entry point; reuse the current camera, formation,
 // draw order, animation, procedural atlas and BR projection consumer.
import {createRenderer} from '../assets/render.js';
import {createHDSource} from '../assets/pix/hd.js';
import {matrixHDSource} from '../assets/pix/matrix.js';
import {infantrySource} from './bg3-infantry.js';

// No approved PNG sheet/environment bindings are admitted into the BG3 baseline.
// In BG3-02 this is the seam for independently generated HD3 frames.
export function createBG3CodeSource(){
  return createHDSource({}, {enabled:false});
}
export function createBG3PilotSource(sheets={}){
  const sources={soldier:infantrySource(),...Object.fromEntries(Object.entries(sheets).map(([key,art])=>[key,matrixHDSource(art)]))};
  const names=Object.keys(sources);
  return {enabled:true,get:n=>Object.hasOwn(sources,n)?sources[n]:null,names:()=>[...names],boot:()=>[...names],regionOf:()=>'',load:async requested=>requested.filter(n=>Object.hasOwn(sources,n)),loadEnv:async()=>null,hasEnv:()=>false,loaded:[...names],failed:[]};
}
export function createBG3Renderer(canvas,pilot=false,sheets={}){
  if(pilot)return createRenderer(canvas,{hdSource:createBG3PilotSource(sheets),bg3Pilot:true,bg3CommonEnemies:Object.keys(sheets)});
  const renderer=createRenderer(canvas,{hdSource:createBG3CodeSource()});
  // Also turn off the painted P01 far-ground override, which is gated on hdOn.
  renderer.setHD(false);
  return renderer;
}
