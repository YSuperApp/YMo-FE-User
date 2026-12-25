import type { MapPoint } from '../maps/map-model.ts';
import { isMapPoint } from '../maps/map-model.ts';
import { withDeadline } from '../../services/api/deadline.ts';
import { ApiError } from '../../services/api/errors.ts';
import { decodeReverse } from './places-model.ts';

export function createWebReverseGeocoder(send: typeof fetch = globalThis.fetch) {
  return async (point: MapPoint, caller?: AbortSignal) => {
    if (!isMapPoint(point)) throw new ApiError('configuration');
    return withDeadline(async signal => {
      const response = await send('/api/ymo/reverse-geocode',{
        method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
        body:JSON.stringify({latitude:point.latitude,longitude:point.longitude}),signal,
        credentials:'same-origin',redirect:'error',cache:'no-store',
      });
      if(!response.ok)throw new ApiError('http',response.status);
      return decodeReverse(await response.json());
    },10000,caller);
  };
}
