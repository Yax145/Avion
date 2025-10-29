# AirReserve - Proyecto completo (Backend JS + Frontend TS)

## Estructura
- `server/` → Backend Node/Express (JavaScript) en arquitectura MVC
- `web/` → Frontend React + TypeScript con router y formularios por página

## Pasos rápidos
1) Carga tu base de datos PostgreSQL con el script que compartiste.
2) `cd server && cp .env.example .env` y ajusta `DATABASE_URL` y `CORS_ORIGIN`.
3) `npm install && npm run dev` para arrancar el backend en `:4000`.
4) En otra terminal: `cd ../web && npm install && npm run dev` para levantar el frontend en `:5173`.

## Flujo funcional (criterios de evaluación)
- Registro/Login con validaciones (cliente)
- Búsqueda de vuelos por origen/destino/fecha/orden
- Detalle de vuelo + selección de asientos (mapa por colores)
- Creación de reserva (carrito → reserva)
- Agregar extras (endpoint listo; UI básica por ahora)
- Pago simulado → genera ticket y marca la reserva como `pagada`
- Perfil para consultar reservas
