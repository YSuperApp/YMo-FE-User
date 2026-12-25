// @ts-check
// This server-only module is plain CommonJS so Vercel's emitted API function
// can load it without a TypeScript loader or any source-tree TS imports.
/** @typedef {import('../src/features/maps/map-model.ts').MapPoint} MapPoint */
/** @typedef {import('../src/features/places/places-model.ts').PlaceLocation} PlaceLocation */
/** @typedef {import('node:http').IncomingMessage} IncomingMessage */
/** @typedef {import('node:http').ServerResponse} ServerResponse */
/** @typedef {{env?:Record<string,string|undefined>,fetch?:typeof fetch,now?:()=>number}} Options */
const ReverseGeocodePath = '/api/ymo/reverse-geocode';
const MaxBodyBytes = 1024;

/** Validate untrusted coordinates at the server boundary.
 * @param {unknown} value
 * @returns {value is MapPoint}
 */
function isMapPoint(value) {
  if (!value || typeof value !== 'object') return false;
  const p = /** @type {Partial<MapPoint>} */ (value);
  return typeof p.latitude === 'number' && Number.isFinite(p.latitude) && Math.abs(p.latitude) <= 90 &&
    typeof p.longitude === 'number' && Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180;
}

/** Convert v4 provider shape to the existing YMo reverse-lookup contract.
 * The formatted address is a reference label only. Never move the confirmed pin.
 * @param {unknown} value
 * @param {MapPoint} point
 * @returns {PlaceLocation | null}
 */
function decodeGeocodingV4(value, point) {
  if (!isMapPoint(point)) throw new Error('INVALID_LOCATION');
  if (!value || typeof value !== 'object') throw new Error('INVALID_GEOCODING_RESULT');
  const results = (/** @type {{results?:unknown}} */ (value)).results;
  // Google returns an empty object when there are zero results.
  if (results === undefined) return null;
  if (!Array.isArray(results) || results.length > 100) throw new Error('INVALID_GEOCODING_RESULT');
  for (const result of results) {
    if (!result || typeof result !== 'object') continue;
    const {placeId,formattedAddress} = /** @type {{placeId?:unknown;formattedAddress?:unknown}} */ (result);
    if (typeof placeId !== 'string' || !placeId.trim() || placeId.length > 512 ||
        typeof formattedAddress !== 'string' || !formattedAddress.trim() || formattedAddress.length > 1000) continue;
    return {placeId,address:formattedAddress.trim(),latitude:point.latitude,longitude:point.longitude};
  }
  return null;
}

/** Only a same-origin browser POST with a small exact coordinate body.
 * No cross-origin access, no arbitrary provider URL, no automatic retries.
 * This is not authentication; use a protected DEV preview, not public production.
 * @param {IncomingMessage} req
 */
function allowedOrigin(req) {
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (typeof origin !== 'string' || !host) return false;
  if (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin') return false;
  try {
    const url = new URL(origin);
    return url.origin === origin && url.host === host && (url.protocol === 'https:' ||
      (url.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(url.hostname)));
  } catch {return false;}
}
/** @param {IncomingMessage} req
 * @returns {Promise<MapPoint>}
 */
async function readPoint(req) {
  const provided = (/** @type {IncomingMessage & {body?:unknown}} */ (req)).body;
  /** @type {unknown} */
  let value;
  const length = req.headers['content-length'];
  if (length && (!/^\d+$/.test(length) || Number(length) > MaxBodyBytes)) throw new Error('INVALID_INPUT');
  if (provided !== undefined) {
    const body = typeof provided === 'string' ? provided : Buffer.isBuffer(provided) ? provided.toString('utf8') : JSON.stringify(provided);
    if (!body || Buffer.byteLength(body) > MaxBodyBytes) throw new Error('INVALID_INPUT');
    value = JSON.parse(body);
  } else {
    /** @type {Buffer[]} */
    const chunks=[]; let bytes=0;
    for await (const chunk of req) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      bytes += buffer.length;
      if (bytes > MaxBodyBytes) throw new Error('INVALID_INPUT');
      chunks.push(buffer);
    }
    value=JSON.parse(Buffer.concat(chunks).toString('utf8'));
  }
  if (!isMapPoint(value) || Object.keys(value).length !== 2 || !Object.hasOwn(value,'latitude') || !Object.hasOwn(value,'longitude')) throw new Error('INVALID_INPUT');
  return {latitude:value.latitude,longitude:value.longitude};
}
/** @param {ServerResponse} res
 * @param {number} status
 * @param {unknown} data
 */
function respond(res, status, data) {
  res.statusCode=status;
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.end(JSON.stringify(data));
}

/** Vercel-only Web DEV adapter. Provider-enforced Demo quota remains the real
 * account-wide cap; local instance cap is a best-effort extra guard.
 * @param {Options} options
 * @returns {(req: IncomingMessage, res: ServerResponse) => Promise<void>}
 */
function createReverseGeocodingHandler(options = {}) {
  const env=options.env ?? process.env;
  const now=options.now ?? Date.now;
  const send=options.fetch ?? globalThis.fetch;
  let day='',calls=0;
  return async (req,res) => {
    if(req.method!=='POST') {res.setHeader('Allow','POST');return respond(res,405,{code:'METHOD_NOT_ALLOWED'});}
    if(!allowedOrigin(req)) return respond(res,403,{code:'ORIGIN_NOT_ALLOWED'});
    if(req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/json') return respond(res,415,{code:'UNSUPPORTED_MEDIA_TYPE'});
    const key=env.GOOGLE_GEOCODING_API_KEY?.trim();
    // Deliberate opt-in: no default provider key and no paid-key fallback.
    if(env.VERCEL_ENV!=='preview' || env.GOOGLE_GEOCODING_PROVIDER!=='demo-v4' || !key) return respond(res,503,{code:'GEOCODING_UNAVAILABLE'});
    /** @type {MapPoint} */
    let point;
    try {point=await readPoint(req);} catch {return respond(res,400,{code:'INVALID_LOCATION'});}
    const currentDay=new Date(now()).toISOString().slice(0,10);
    if(day!==currentDay){day=currentDay;calls=0;}
    if(calls>=100)return respond(res,429,{code:'GEOCODING_LIMITED'});
    calls++;
    const url=new URL('https://geocode.googleapis.com/v4/geocode/location');
    url.searchParams.set('location.latitude',String(point.latitude));
    url.searchParams.set('location.longitude',String(point.longitude));
    url.searchParams.set('languageCode','vi');
    url.searchParams.set('regionCode','VN');
    try {
      const response=await send(url,{method:'GET',headers:{'X-Goog-Api-Key':key,'X-Goog-FieldMask':'results.placeId,results.formattedAddress',Accept:'application/json'},
        signal:AbortSignal.timeout(8000),redirect:'error',cache:'no-store'});
      if(response.status===429)return respond(res,429,{code:'GEOCODING_LIMITED'});
      if(!response.ok)return respond(res,503,{code:'GEOCODING_UNAVAILABLE'});
      const location=decodeGeocodingV4(await response.json(),point);
      return respond(res,200,{location});
    } catch {return respond(res,503,{code:'GEOCODING_UNAVAILABLE'});}
  };
}

module.exports = {createReverseGeocodingHandler, ReverseGeocodePath, decodeGeocodingV4};
