import {fromRows} from '../../assets/pix/raster.js';
import {FACILITY_QUARTET} from './facility-quartet.js';
import {FACILITY_TRIO} from './facility-trio.js';
import {BARRICADE_RASTERS} from './facilities.js';
export const candidateFacilityRasters = (ids=['barricade']) => Object.fromEntries(Object.entries({...BARRICADE_RASTERS,...FACILITY_TRIO,...FACILITY_QUARTET}).filter(([key])=>ids.includes(key.split(':')[0])).map(([key,{rows,palette}]) => [key,fromRows(rows,palette)]));
