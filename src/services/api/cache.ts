/** Per-client, bounded public GET cache. Store text so callers never share mutable objects. */
export class PublicResponseCache {
  private entries = new Map<string, { text: string; expires: number; created: number }>();
  private capacity: number;
  private now: () => number;
  constructor(capacity = 32, now: () => number = Date.now) { this.capacity = capacity; this.now = now; }
  get(key: string, maxAgeMs = Infinity): string | undefined {
    const entry = this.entries.get(key);
    if (!entry) return;
    if (entry.expires <= this.now() || entry.created + maxAgeMs <= this.now()) { this.entries.delete(key); return; }
    return entry.text;
  }
  set(key: string, text: string, ttlMs: number): void {
    this.entries.delete(key);
    if (this.entries.size >= this.capacity) this.entries.delete(this.entries.keys().next().value!);
    this.entries.set(key, { text, expires: this.now() + ttlMs, created: this.now() });
  }
  clear(): void { this.entries.clear(); }
}
