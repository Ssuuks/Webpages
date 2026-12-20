import {PRODUCT_IMAGE_ROLES} from '../../assets/product-image-art.generated.js';

const byVar=new Map(Object.entries(PRODUCT_IMAGE_ROLES).map(([id,path])=>
  ['--product-'+id.slice(8).replaceAll('.','-'),path]));

// Standalone review HTML has no external stylesheet or image requests.
export async function inlineProductImageCss(css,uri){
  for(const match of new Set(css.match(/var\(--product-[\w-]+\)/g)??[])){
    const key=match.slice(4,-1),path=byVar.get(key);
    if(!path)throw Error('Unknown standalone review image '+key);
    css=css.replaceAll(match,`url("${await uri(path)}")`);
  }
  return css;
}
