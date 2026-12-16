// BG3-01: isolated developer entry point; reuse the current camera, formation,
 // draw order, animation, procedural atlas and BR projection consumer.
import {createRenderer} from '../assets/render.js';
import {createHDSource} from '../assets/pix/hd.js';

// No approved PNG sheet/environment bindings are admitted into the BG3 baseline.
// In BG3-02 this is the seam for independently generated HD3 frames.
export function createBG3CodeSource(){
  return createHDSource({}, {enabled:false});
}
export function createBG3Renderer(canvas){
  const renderer=createRenderer(canvas,{hdSource:createBG3CodeSource()});
  // Also turn off the painted P01 far-ground override, which is gated on hdOn.
  renderer.setHD(false);
  return renderer;
}
