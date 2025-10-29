import  './styles.css'
import { Router } from './utils/router'
import { Layout } from './views/Layout'
import { HomeView } from './views/HomeView'
import { LoginView } from './views/LoginView'
import { RegisterView } from './views/RegisterView'
import { SearchView } from './views/SearchView'
import { ResultsView } from './views/ResultsView'
import { FlightView } from './views/FlightView'
import { ExtrasView } from './views/ExtrasView'
import { CartView } from './views/CartView'
import { PaymentView } from './views/PaymentView'
import { ConfirmationView } from './views/ConfirmationView'
import { ProfileView } from './views/ProfileView'
import { AdminDashboardView } from './views/AdminDashboardView'

const layout = new Layout();
await layout.init();
layout.mount();

const router = new Router();
function show(nodeOrPromise: any) {
  Promise.resolve(nodeOrPromise).then((node: HTMLElement) => layout.setContent(node));
}

// helper to require authentication before showing a route
async function requireAuth(handler: (p: any, q: any) => any, params: any, query: any) {
  try {
    const me = await (await import('./services/api')).api.me();
    if (!me?.user) {
      // not authenticated -> redirect to login (replace so back won't restore protected page)
      location.replace('#/login');
      return;
    }
    return handler(params, query);
  } catch (e) {
    location.replace('#/login');
  }
}

router.on('/', () => show(HomeView()));
router.on('/login', () => show(LoginView()));
router.on('/register', () => show(RegisterView()));
router.on('/search', () => show(SearchView()));
router.on('/results', (_p, q) => show(ResultsView(q)));
router.on('/flight/:id', (p) => show(FlightView(p)));
router.on('/flight/:id/extras', (p, q) => show(ExtrasView(p, q)));
router.on('/cart', (p, q) => requireAuth(() => show(CartView()), p, q));
router.on('/payment', (p, q) => requireAuth(() => show(PaymentView()), p, q));
router.on('/confirmation', (p, q) => requireAuth(() => show(ConfirmationView()), p, q));
router.on('/profile', (p, q) => requireAuth(() => show(ProfileView()), p, q));
router.on('/admin', (p, q) => requireAuth(() => show(AdminDashboardView()), p, q));

router.start();
