import { el, qs } from '../utils/dom';
import { api } from '../services/api';
import { bus, AUTH_CHANGED } from '../utils/events';
import { notify } from '../utils/toast';

const HERO_IMG = 'https://estaticos-cdn.prensaiberica.es/clip/b8a15147-a1e0-4f3f-b23c-ec1d2eb01dbd_source-aspect-ratio_default_0.jpg';

export function LoginView() {
  // Contenedor héroe con fondo (imagen grande)
  const root = el('div', { class: 'login-hero' });

  // Panel (tu card) con la mini imagen y el formulario
  const wrap = el('div', { class: 'login-panel card', style: 'max-width:520px; margin:0 auto;' });

  // Mini imagen dentro de la card
  const art = el('div', { class: 'login-art', role: 'img', 'aria-label': 'Fondo azul' });

  const title = el('h2', { class: 'section-title', style: 'margin-top:.25rem;' }, ['Bienvenido de nuevo']);
  const subtitle = el('div', { class: 'subtle', style: 'margin-top:-.25rem;' }, ['Inicia sesión para gestionar tus reservas.']);

  const errBox = el('div', { class: 'card login-error', style: 'display:none;' });

  const email = el('input', {
    class: 'input',
    placeholder: 'Ingresar usuario',
    autocomplete: 'email'
  });

  const pass = el('input', {
    class: 'input',
    type: 'password',
    placeholder: 'Ingresar contraseña',
    autocomplete: 'current-password'
  });

  const btn = el('button', { class: 'btn login-btn', style: 'margin-top:.5rem; width:100%;' }, ['Entrar']);

  function showErr(m: string) { errBox.textContent = m; (errBox as HTMLElement).style.display = ''; }

  // Ensamblado (mismo orden de labels/inputs)
  wrap.append(
    art,
    title,
    subtitle,
    errBox,
    el('label', { class: 'label' }, ['Email']),
    email,
    el('label', { class: 'label' }, ['Contraseña']),
    pass,
    el('div', { class: 'help login-help' }, [
      '¿No tienes cuenta? ',
      el('a', { href: '#/register' }, ['Regístrate'])
    ]),
    btn
  );

  // Fondo por CSS variable (para poder reutilizar en :before)
  (root as HTMLElement).style.setProperty('--login-hero-img', `url("${HERO_IMG}")`);
  (art as HTMLElement).style.setProperty('--login-art-img', `url("${HERO_IMG}")`);

  // LÓGICA: sin cambios
  btn.addEventListener('click', async () => {
    try {
      (errBox as HTMLElement).style.display = 'none';
      // client-side validation to avoid raw server validation JSON
      const emailVal = (email as HTMLInputElement).value.trim();
      const passVal = (pass as HTMLInputElement).value;
      if (!emailVal) { showErr('Por favor ingresa tu email.'); return; }
      // simple email pattern
      const emailRe = /^\S+@\S+\.\S+$/;
      if (!emailRe.test(emailVal)) { showErr('Por favor ingresa un email válido.'); return; }
      if (!passVal || passVal.length < 4) { showErr('Por favor ingresa tu contraseña (mínimo 4 caracteres).'); return; }
      // Use the login response which should include the user object with role
      const loginResp = await api.login({
        email: (email as HTMLInputElement).value,
        password: (pass as HTMLInputElement).value
      });
      bus.emit(AUTH_CHANGED);
      notify.success('Sesión iniciada');

      // determine role from response (fallback to /me)
      let role = loginResp?.user?.role as string | undefined;
      if (!role) {
        try {
          const me = await api.me();
          role = me?.user?.role;
        } catch {
          role = undefined;
        }
      }

      // Immediately update navbar elements so admin sees only dashboard
      const setVisible = (id: string, on: boolean) => { const x = document.querySelector('#' + id) as HTMLElement | null; if (x) x.style.display = on ? '' : 'none'; };
      const logged = !!loginResp?.user;
      setVisible('nav-login', !logged);
      setVisible('nav-profile', logged && role !== 'admin');
      setVisible('nav-logout', logged);
      setVisible('nav-admin', logged && role === 'admin');
      setVisible('nav-search', !(logged && role === 'admin'));

      // redirect appropriately
      if (role === 'admin') {
        // replace so Back won't return to the login page
        location.replace('#/admin');
      } else {
        location.replace('#/');
      }
    } catch (e: any) {
      // Try to present a friendly error. The server may return validation errors as JSON in the message.
      try {
        const msg = e?.message || JSON.stringify(e);
        // if message looks like JSON array/object, try to parse and extract human messages
        if (typeof msg === 'string' && (msg.trim().startsWith('{') || msg.trim().startsWith('['))) {
          const parsed = JSON.parse(msg);
          // common shapes: { errors: [...] } or [{...}]
          if (Array.isArray(parsed)) {
            showErr(parsed.map((p: any) => p.msg || p.message || JSON.stringify(p)).join('\n'));
          } else if (parsed && parsed.errors) {
            const lines = (Array.isArray(parsed.errors) ? parsed.errors : [parsed.errors]).map((it: any) => it.msg || it.message || JSON.stringify(it));
            showErr(lines.join('\n'));
          } else if (parsed && parsed.message) {
            showErr(String(parsed.message));
          } else {
            showErr(String(parsed));
          }
        } else {
          showErr(msg);
        }
      } catch (_err) {
        showErr(e?.message || 'Error al iniciar sesión');
      }
    }
  });

  root.append(wrap);
  return root;
}
