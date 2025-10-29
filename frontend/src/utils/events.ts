type Handler = (...args: any[]) => void;
class EventBus {
  private map = new Map<string, Set<Handler>>();
  on(evt: string, h: Handler) { if (!this.map.has(evt)) this.map.set(evt, new Set()); this.map.get(evt)!.add(h); return () => this.off(evt, h); }
  off(evt: string, h: Handler) { this.map.get(evt)?.delete(h); }
  emit(evt: string, ...args: any[]) { this.map.get(evt)?.forEach(h => h(...args)); }
}

export const bus = new EventBus();
export const AUTH_CHANGED = 'auth-changed';
