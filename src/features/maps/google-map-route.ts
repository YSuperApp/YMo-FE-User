import type { MapRoute, MapRouteStatus } from './map-model.ts';
import type { GoogleCircle, GoogleMap, GoogleMapsLibrary } from './google-maps-loader.web.ts';

/** Dispose on endpoint changes: an older response must never overwrite the current route. */
export function drawGoogleRoute(maps: GoogleMapsLibrary, map: GoogleMap, route: MapRoute,
  onStatus?: (status: MapRouteStatus) => void): () => void {
  let active = true;
  let overlays: GoogleCircle[] = [];
  const fail = () => { clearTimeout(timer); if (active) onStatus?.('error'); active = false; };
  const timer = setTimeout(fail, 20000);
  const endpoint = (value: MapRoute['origin']) => typeof value === 'string' ? value : {lat:value.latitude, lng:value.longitude};
  onStatus?.('loading');
  void (async () => {
    const { Route } = await maps.importLibrary('routes');
    if (!active) return;
    const { routes } = await Route.computeRoutes({ origin:endpoint(route.origin), destination:endpoint(route.destination),
      travelMode:'DRIVING', fields:['path'] });
    if (!active) return;
    const result = routes?.[0];
    const path = result?.path;
    if (!result || !path || path.length < 2 || path.some(p => !Number.isFinite(p.lat) || !Number.isFinite(p.lng))) {
      fail(); return;
    }
    overlays = result.createPolylines({strokeColor:'#0077F5', strokeOpacity:1, strokeWeight:5});
    overlays.forEach(line => line.setMap(map));
    // Text-only addresses have no selected coordinates yet; use the resolved route endpoints.
    for (const [index, value] of [route.origin, route.destination].entries()) {
      if (typeof value !== 'string') continue;
      overlays.push(new maps.Circle({map, center:index === 0 ? path[0] : path[path.length - 1], radius:20,
        strokeColor:'#FFFFFF', strokeWeight:3, fillColor:index === 0 ? '#0077F5' : '#FF9400', fillOpacity:1, clickable:false}));
    }
    map.fitBounds({north:Math.max(...path.map(p => p.lat)), south:Math.min(...path.map(p => p.lat)),
      east:Math.max(...path.map(p => p.lng)), west:Math.min(...path.map(p => p.lng))}, 48);
    clearTimeout(timer); onStatus?.('ready');
  })().catch(() => { overlays.forEach(line => line.setMap(null)); fail(); });
  return () => { active = false; clearTimeout(timer); overlays.forEach(line => line.setMap(null)); };
}
