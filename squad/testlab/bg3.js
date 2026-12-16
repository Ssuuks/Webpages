// BG3-01: isolated developer entry point; reuse the current camera, formation,
 // draw order, animation, procedural atlas and BR projection consumer.
import {createRenderer} from '../assets/render.js';
import {createHDSource} from '../assets/pix/hd.js';
import {infantrySource} from './bg3-infantry.js';

// No approved PNG sheet/environment bindings are admitted into the BG3 baseline.
// In BG3-02 this is the seam for independently generated HD3 frames.
export function createBG3CodeSource(){
  return createHDSource({}, {enabled:false});
}
export function createBG3PilotSource(){
  const src=infantrySource();
  return {enabled:true,get:n=>n==='soldier'?src:null,names:()=>['soldier'],boot:()=>['soldier'],regionOf:()=>'',load:async names=>names.filter(n=>n==='soldier'),loadEnv:async()=>null,hasEnv:()=>false,loaded:['soldier'],failed:[]};
}
export function createBG3Renderer(canvas,pilot=false,decorateSource=source=>source,gateRail){
  if(pilot)return createRenderer(canvas,{hdSource:decorateSource(createBG3PilotSource()),bg3Pilot:true,gateRail});
  const renderer=createRenderer(canvas,{hdSource:createBG3CodeSource()});
  // Also turn off the painted P01 far-ground override, which is gated on hdOn.
  renderer.setHD(false);
  return renderer;
}
