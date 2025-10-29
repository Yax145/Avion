# Air Reserve – Frontend (TypeScript MVC, sin React)

Estructura (MVC):
- src/views: Vistas/plantillas y lógica de UI
- src/controllers: (no requerido por ahora; la lógica básica va en las vistas)
- src/models: Estado de sesión/carrito
- src/services: Cliente API
- src/utils: Router hash, helpers DOM y bus de eventos

## Requisitos
- Node.js 18+
- Backend escuchando en http://localhost:4000

## Ejecutar
```powershell
npm install
npm run dev
```
Abrir http://localhost:5174

Proxy `/api` → backend. Si usas otro puerto, ajusta `vite.config.ts` y agrega el puerto a `CORS_ORIGIN` del backend (separados por coma):
```
CORS_ORIGIN=http://localhost:5173,http://localhost:5174
```

## Flujo cubierto
- Registro e inicio de sesión (sesión con cookies)
- Búsqueda (horarios y tarifas, filtros por fecha/aerolínea/clase)
- Detalle de vuelo con mapa de asientos y selección
- Carrito → creación de reserva
- Checkout → pago
- Perfil → ver datos y consultar una reserva