import {fromRows} from '../../assets/pix/raster.js';
import {BARRICADE_RASTERS} from './facilities.js';
export const candidateFacilityRasters = () => Object.fromEntries(Object.entries(BARRICADE_RASTERS).map(([key,{rows,palette}]) => [key,fromRows(rows,palette)]));
