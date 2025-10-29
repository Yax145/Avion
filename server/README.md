# Air Reserve - Server (Node.js / Express)

## Requisitos
- Node.js 18+
- PostgreSQL con tu script cargado (schemas `core` y `travel` y tabla `public.session`)

## Configuración
1. Copia `.env.example` a `.env` y ajusta `DATABASE_URL` y `CORS_ORIGIN`.
2. Instala dependencias:
   ```bash
   npm install
   ```
3. Ejecuta en modo desarrollo:
   ```bash
   npm run dev
   ```

## Arquitectura (MVC)
- `src/config`: conexión BD, sesión
- `src/models`: consultas SQL organizadas por entidad
- `src/controllers`: lógica de negocio por recurso
- `src/routes`: definición de endpoints
- `src/middleware`: middlewares de autenticación
- `src/server.js`: arranque del servidor y montaje de rutas

## CORS
Puedes definir múltiples orígenes separados por coma en `CORS_ORIGIN`, por ejemplo:
`CORS_ORIGIN=http://localhost:5173,http://localhost:5174`

## Endpoints principales
- Auth: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- Vuelos: `GET /api/flights/search`, `GET /api/flights/:id`, `GET /api/flights/:id/seatmap`
- Catálogos: `GET /api/flights/airports`, `GET /api/flights/airlines`, `GET /api/flights/destinations?origin_id=...|origin_code=...`
- Reservas: `POST /api/reservations`, `GET /api/reservations/:id`, `POST /api/reservations/:id/extras`
- Pagos: `POST /api/payments` (mock gateway)
- Perfil: `GET /api/profile` (mis datos), `PUT /api/profile` (actualizar)

> Login admin sembrado (según tu DB): `admin@aircrm.local` / `Admin123!`

### Búsqueda de vuelos (horarios, tarifas, preferencias)
`GET /api/flights/search`
Parámetros opcionales:
- `origin` y `dest`: códigos IATA (3 letras) del aeropuerto, p.ej. `UIO`, `GYE`.
- `date`: fecha en ISO (YYYY-MM-DD).
- `airline`: código de aerolínea (2-3 letras), p.ej. `AV`, `LA`.
- `sort`: `time` (por horario) o `price` (por tarifa).
- `class`: `Premium|Classic|Basic` filtra solo vuelos con disponibilidad en esa clase.
- `direct`: booleano (placeholder para futuros tramos múltiples).

La respuesta incluye contadores de asientos disponibles por clase: `seats_available`, `avail_premium`, `avail_classic`, `avail_basic`.

### Información de vuelo
`GET /api/flights/:id` devuelve la ficha del vuelo con campos de disponibilidad y un flag `on_time` calculado (para vuelos del mismo día, en horario). `GET /api/flights/:id/seatmap` devuelve el mapa de asientos `seat_no/class/is_reserved`.

### Catálogos y rutas dependientes
- `GET /api/flights/airports` — lista de aeropuertos.
- `GET /api/flights/airlines` — lista de aerolíneas.
- `GET /api/flights/destinations?origin_id=...|origin_code=UIO` — destinos alcanzables desde un origen (usa `travel.destinations_for`).

### Pagos
`POST /api/payments` valida propiedad de la reserva, estado `pendiente` y total > 0, y en una transacción inserta pago + ticket y marca la reserva como `confirmada`.