import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createRequestHandler } from 'expo-server/adapter/vercel';
import { createReverseGeocodingHandler, ReverseGeocodePath } from '../server/reverse-geocoding-v4.cjs';

const render = createRequestHandler({
  build: path.join(process.cwd(), 'dist/server'),
});
const reverse = createReverseGeocodingHandler();

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const route = new URL(req.url ?? '/', 'http://localhost').pathname;
  if (route === ReverseGeocodePath) return reverse(req,res);
  return render(req,res);
}
