import { el } from '../utils/dom';

export function HomeView() {
  function routeCard(origin: string, dest: string, image: string, label?: string) {
    const href = `#/results?origin=${encodeURIComponent(origin)}&dest=${encodeURIComponent(dest)}&sort=price`;
    const card = el('a', { class: 'route-card', href, style: `background-image:url(${image})` }, [
      el('div', { class: 'route-overlay' }, [
        el('div', { class: 'route-line' }, [label || `${origin} → ${dest}`]),
        el('span', { class: 'btn route-btn', style: 'padding:.4rem .6rem; font-size:.9rem;' }, ['Buscar'])
      ])
    ]);
    return card;
  }

  function tourCard(title: string, desc: string, image: string) {
    return el('div', { class: 'card', style: 'padding:0; overflow:hidden;' }, [
      el('div', { style: `height:160px; background:url(${image}) center / cover no-repeat;` }),
      el('div', { style: 'padding:0.75rem 1rem;' }, [
        el('h3', { style: 'margin:.25rem 0;' }, [title]),
        el('p', { style: 'color:#475569; margin:.25rem 0 .5rem;' }, [desc]),
        el('a', { href: '#/search', class: 'btn secondary', style: 'padding:.4rem .6rem; font-size:.9rem;' }, ['Explorar vuelos'])
      ])
    ]);
  }

  return el('div', {}, [
    el('div', { class: 'header-hero' }, [
      el('div', { class: 'container' }, [
        el('h1', {}, ['Explora. Reserva. Vuela ✈️']),
        el('p', {}, ['Consulta horarios, compara tarifas, reserva asientos y compra tus billetes en minutos.']),
        el('a', { href: '#/search', class: 'btn', style: 'margin-top:1rem; display:inline-block' }, ['Buscar vuelos'])
      ])
    ]),
    el('div', { class: 'container', style: 'margin-top:1rem;' }, [
      el('div', { class: 'grid cols-3' }, [
        el('div', { class: 'card' }, [el('h3', {}, ['Horarios']), el('p', {}, ['Encuentra vuelos por fecha y hora de salida.'])]),
        el('div', { class: 'card' }, [el('h3', {}, ['Tarifas']), el('p', {}, ['Ordena resultados por precio para ahorrar.'])]),
        el('div', { class: 'card' }, [el('h3', {}, ['Estado']), el('p', {}, ['Disponibilidad de asientos y estado del vuelo.'])])
      ]),

      // Rutas populares
      el('div', { class: 'popular-section' }, [
        el('h2', { style: 'margin:1rem 0 .5rem;' }, ['Rutas populares']),
        el('div', { class: 'route-grid' }, [
          routeCard('UIO', 'GYE', 'https://images.unsplash.com/photo-1628004566999-83b23fdc411f?ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&q=80&w=1074'),
          routeCard('LIM', 'CUZ', 'https://images.unsplash.com/photo-1658839764853-3669b1d18b16?ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&q=80&w=1170', 'Lima → Cusco'),
          routeCard('BOG', 'CTG', 'https://plus.unsplash.com/premium_photo-1697730266749-185a37612b1e?ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&q=80&w=1170', 'Bogotá → Cartagena'),
          routeCard('SCL', 'PUQ', 'https://images.unsplash.com/photo-1686018647786-e2999a178ccc?ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&q=80&w=1170', 'Santiago → Punta Arenas'),
          routeCard('MEX', 'CUN', 'https://images.unsplash.com/photo-1510097467424-192d713fd8b2?ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&q=80&w=1700', 'CDMX → Cancún'),
          routeCard('MAD', 'BCN', 'https://images.unsplash.com/photo-1583422409516-2895a77efded?ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&q=80&w=1170', 'Madrid → Barcelona')
        ])
      ]),

      // Guías / Puntos turísticos
      el('div', { style: 'margin:1rem 0 2rem;' }, [
        el('h2', { style: 'margin:1rem 0 .5rem;' }, ['Descubre destinos']),
        el('div', { class: 'grid cols-3' }, [
          tourCard('Quito', 'Centro histórico, Mitad del Mundo y teleférico a los Andes.', 'https://cdn.pixabay.com/photo/2019/06/18/22/55/ecuador-4283437_960_720.jpg'),
          tourCard('Cusco', 'Sacsayhuamán, Valle Sagrado y conexión a Machu Picchu.', 'https://cdn.pixabay.com/photo/2017/08/18/15/36/landscape-2655339_960_720.jpg'),
          tourCard('Cartagena', 'Ciudad amurallada, Getsemaní y playas del Caribe.', 'https://cdn.pixabay.com/photo/2020/03/15/12/19/colombia-4933448_960_720.jpg')
        ])
      ]),

      // Confianza / Beneficios
      el('div', { class: 'card', style: 'display:flex; gap:1rem; align-items:center; flex-wrap:wrap;' }, [
        el('div', { class: 'pill' }, ['Mejores precios']),
        el('div', { class: 'pill' }, ['Soporte 24/7']),
        el('div', { class: 'pill' }, ['Pagos seguros']),
        el('div', { class: 'pill' }, ['Cambios flexibles'])
      ])
    ])
  ]);
}
