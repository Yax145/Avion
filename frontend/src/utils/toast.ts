import { el, qs } from './dom';

type ToastType = 'success' | 'error' | 'info';

let container: HTMLElement | null = null;
function ensureContainer() {
  if (!container) {
    container = el('div', { id: 'toast-container' });
    document.body.append(container);
  }
}

export function toast(message: string, type: ToastType = 'info', duration = 3000) {
  ensureContainer();
  const t = el('div', { class: `toast ${type}` }, [message]);
  container!.append(t);
  setTimeout(() => { t.classList.add('hide'); setTimeout(() => t.remove(), 300); }, duration);
}

export const notify = {
  success: (m: string, d?: number) => toast(m, 'success', d),
  error: (m: string, d?: number) => toast(m, 'error', d),
  info: (m: string, d?: number) => toast(m, 'info', d)
}
