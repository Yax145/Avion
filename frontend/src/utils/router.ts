export type RouteHandler = (params: Record<string, string>, query: URLSearchParams) => Promise<void> | void;

function parseHash() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [path, q] = h.split('?');
  const query = new URLSearchParams(q || '');
  const parts = path.split('/').filter(Boolean);
  return { path: '/' + parts.join('/'), parts, query };
}

export class Router {
  private routes: { pattern: RegExp; keys: string[]; handler: RouteHandler }[] = [];
  on(pattern: string, handler: RouteHandler) {
    const keys: string[] = [];
    const re = new RegExp('^' + pattern.replace(/:[^/]+/g, (m) => { keys.push(m.slice(1)); return '([^/]+)'; }) + '$');
    this.routes.push({ pattern: re, keys, handler });
  }
  navigate(path: string) { location.hash = path; }
  start() { window.addEventListener('hashchange', () => this.match()); this.match(); }
  private match() {
    const { path, query } = parseHash();
    for (const r of this.routes) {
      const m = path.match(r.pattern);
      if (m) { const params: Record<string, string> = {}; r.keys.forEach((k, i) => params[k] = decodeURIComponent(m[i + 1])); r.handler(params, query); return; }
    }
    // default
    const home = this.routes.find(r => String(r.pattern) === String(/^\/$/));
    home?.handler({}, new URLSearchParams());
  }
}
