import { el, qs } from '../utils/dom';
import { api } from '../services/api';
import { cart } from '../models/cart';
import { bus, AUTH_CHANGED } from '../utils/events';

export class Layout {
  root: HTMLElement;
  content: HTMLElement;
  me: any = null;
  constructor() {
    this.root = el('div', { class: 'app-root' });
    this.root.append(
      this.nav(),
      this.content = el('div', { class: 'container' }),
      this.footer()
    );
    bus.on(AUTH_CHANGED, async () => { try { this.me = await api.me(); this.updateNav(); } catch { this.me = null; this.updateNav(); } });
  }
  async init() { try { this.me = await api.me(); } catch { this.me = null; } this.updateNav(); }
  mount() { const app = qs('#app'); app.innerHTML = ''; app.append(this.root); this.updateNav(); }
  setContent(node: HTMLElement) { this.content.innerHTML = ''; this.content.append(node); }
  private nav() {
    const n = el('div', { class: 'nav' }, [
      el('a', { href: '#/' }, [el('strong', {}, ['AirReserve'])]),
      // give the search link an id so we can hide it for admins
      el('a', { href: '#/search', id: 'nav-search' }, ['Buscar vuelos']),
      el('div', { style: 'margin-left:auto; display:flex; gap:.5rem;' }, [
        el('a', { href: '#/login', id: 'nav-login' }, ['Ingresar']),
        // admin dashboard link (hidden by default)
        el('a', { href: '#/admin', id: 'nav-admin', style: 'display:none' }, ['Dashboard']),
        el('a', { href: '#/profile', id: 'nav-profile', style: 'display:none' }, ['Mi cuenta']),
        el('button', { class: 'btn secondary', id: 'nav-logout', style: 'display:none' }, ['Salir'])
      ])
    ]);
    n.addEventListener('click', async (e) => {
      const t = e.target as HTMLElement;
      if (t && t.id === 'nav-logout') {
        e.preventDefault();
        try {
          await api.logout();
        } catch { /* ignore */ }
        // clear any client-side stored cart/session data to prevent cross-user leakage
        try { cart.clear(); } catch {}
        try { localStorage.removeItem('airreserve_cart'); } catch {}
        try { sessionStorage.clear(); } catch {}
        bus.emit(AUTH_CHANGED);
        // Replace history entry so Back won't return to authenticated state
        location.replace('#/login');
      }
    });
    return n;
  }
  private updateNav() {
    // Fetch fresh /me to determine role (keeps UI in sync even if session changed elsewhere)
    api.me().then((res) => {
      this.me = res;
      const logged = !!this.me?.user;
      const role = this.me?.user?.role || null;
      const show = (id: string, on: boolean) => { const x = (this.root as HTMLElement).querySelector('#' + id) as HTMLElement | null; if (x) x.style.display = on ? '' : 'none'; };
      show('nav-login', !logged);
      show('nav-profile', logged && role !== 'admin');
      show('nav-logout', logged);
      show('nav-admin', logged && role === 'admin');
      show('nav-search', !(logged && role === 'admin'));
    }).catch(() => {
      this.me = null;
      const show = (id: string, on: boolean) => { const x = (this.root as HTMLElement).querySelector('#' + id) as HTMLElement | null; if (x) x.style.display = on ? '' : 'none'; };
      show('nav-login', true);
      show('nav-profile', false);
      show('nav-logout', false);
      show('nav-admin', false);
      show('nav-search', true);
    });
  }
  private footer() {
    return el('div', { class: 'footer' }, [
      el('div', { class: 'container' }, ['© 2025 AirReserve — Proyecto de vuelos.'])
    ]);
  }
}
