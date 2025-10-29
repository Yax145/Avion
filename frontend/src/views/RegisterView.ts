import { el } from '../utils/dom';
import { api } from '../services/api';
import { bus, AUTH_CHANGED } from '../utils/events';
import { notify } from '../utils/toast';

const HERO_IMG = 'https://estaticos-cdn.prensaiberica.es/clip/b8a15147-a1e0-4f3f-b23c-ec1d2eb01dbd_source-aspect-ratio_default_0.jpg';

export function RegisterView() {
  // Hero root to mirror LoginView layout
  const root = el('div', { class: 'login-hero' });
  const wrap = el('div', { class: 'login-panel card', style: 'max-width:520px; margin:0 auto;' });
  const art = el('div', { class: 'login-art', role: 'img', 'aria-label': 'Fondo azul' });

  const title = el('h2', { class: 'section-title', style: 'margin-top:.25rem;' }, ['Crear cuenta']);
  const subtitle = el('div', { class: 'subtle', style: 'margin-top:-.25rem;' }, ['Regístrate para reservar y gestionar tus vuelos.']);

  const errBox = el('div', { class: 'card login-error', style: 'display:none;' });

  const fields = {
    first_name: el('input', { class: 'input', placeholder: 'Nombres' }) as HTMLInputElement,
    last_name: el('input', { class: 'input', placeholder: 'Apellidos' }) as HTMLInputElement,
    phone: el('input', { class: 'input', placeholder: 'Teléfono' }) as HTMLInputElement,
    email: el('input', { class: 'input', placeholder: 'tu@correo.com', autocomplete: 'email' }) as HTMLInputElement,
    password: el('input', { class: 'input', type: 'password', placeholder: 'Mínimo 8 caracteres', autocomplete: 'new-password' }) as HTMLInputElement
  };

  const btn = el('button', { class: 'btn login-btn', style: 'margin-top:.5rem; width:100%;' }, ['Crear cuenta']);
  function showErr(m: string) { errBox.textContent = m; (errBox as HTMLElement).style.display = ''; }

  wrap.append(
    art,
    title,
    subtitle,
    errBox,
    el('div', { class: 'grid cols-2' }, [
      el('div', {}, [el('label', { class: 'label' }, ['Nombres']), fields.first_name]),
      el('div', {}, [el('label', { class: 'label' }, ['Apellidos']), fields.last_name])
    ]),
    el('label', { class: 'label' }, ['Teléfono']), fields.phone,
    el('label', { class: 'label' }, ['Email']), fields.email,
    el('label', { class: 'label' }, ['Contraseña']), fields.password,
    el('div', { class: 'help' }, ['La contraseña debe tener al menos 8 caracteres.']),
    btn
  );

  // Fondo por CSS variable (igual que LoginView)
  (root as HTMLElement).style.setProperty('--login-hero-img', `url("${HERO_IMG}")`);
  (art as HTMLElement).style.setProperty('--login-art-img', `url("${HERO_IMG}")`);

  btn.addEventListener('click', async () => {
    try {
      (errBox as HTMLElement).style.display = 'none';
      if (!/.+@.+\..+/.test(fields.email.value)) throw new Error('Ingresa un email válido');
      if (fields.password.value.length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres');
      await api.register({
        first_name: fields.first_name.value,
        last_name: fields.last_name.value,
        phone: fields.phone.value,
        email: fields.email.value,
        password: fields.password.value
      } as any);
      bus.emit(AUTH_CHANGED);
      notify.success('Cuenta creada con éxito');
      location.hash = '/';
    } catch (e: any) { showErr(e.message); }
  });

  root.append(wrap);
  return root;
}
