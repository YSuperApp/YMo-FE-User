import { ApiError } from './errors.ts';

export async function withDeadline<T>(work: (signal: AbortSignal) => Promise<T>, timeoutMs: number, caller?: AbortSignal): Promise<T> {
  if (caller?.aborted) throw new ApiError('cancelled');
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout>;
  let cancel: () => void;
  const stopped = new Promise<never>((_, reject) => {
    cancel = () => { reject(new ApiError('cancelled')); controller.abort(); };
    timer = setTimeout(() => { reject(new ApiError('timeout')); controller.abort(); }, timeoutMs);
    caller?.addEventListener('abort', cancel, { once: true });
  });
  try { return await Promise.race([work(controller.signal), stopped]); }
  finally { controller.abort(); clearTimeout(timer!); caller?.removeEventListener('abort', cancel!); }
}
export function retryDelay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new ApiError('cancelled')); return; }
    const cancel = () => { clearTimeout(timer); reject(new ApiError('cancelled')); };
    const timer = setTimeout(() => { signal.removeEventListener('abort', cancel); resolve(); }, ms);
    signal.addEventListener('abort', cancel, { once: true });
  });
}
