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
export function createBG3PilotSource({heroWalkSources=null}={}){
  const entries=new Map([['soldier',infantrySource()]]);
  if(heroWalkSources)for(const [name,source] of heroWalkSources)entries.set(name,source);
  const names=()=>[...entries.keys()];
  return {enabled:true,get:n=>entries.get(n)||null,names,boot:names,regionOf:()=>'',load:async names=>names.filter(n=>entries.has(n)),loadEnv:async()=>null,hasEnv:()=>false,loaded:names(),failed:[]};
}
export function createBG3Renderer(canvas,pilot=false,{heroWalkSources=null}={}){
  if(pilot)return createRenderer(canvas,{hdSource:createBG3PilotSource({heroWalkSources}),bg3Pilot:true});
  const renderer=createRenderer(canvas,{hdSource:createBG3CodeSource()});
  // Also turn off the painted P01 far-ground override, which is gated on hdOn.
  renderer.setHD(false);
  return renderer;
}
