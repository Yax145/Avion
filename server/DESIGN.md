# Air Reserve — Diseño de Datos y API

Este documento resume el modelo de datos (relacional y alternativa NoSQL), sus entidades principales y cómo se mapean a los endpoints del backend.

## Entidades principales (Relacional / PostgreSQL)
- core.users (Usuario)
  - id UUID PK
  - role enum(admin|cliente)
  - email UNIQUE, password_hash
  - first_name, last_name, phone
  - created_at, updated_at
- travel.airlines (Aerolínea)
  - id PK, code UNIQUE, name
- travel.airports (Aeropuerto)
  - id PK, code IATA(3) UNIQUE, city, name
- travel.flights (Vuelo)
  - id PK, airline_id FK->airlines, flight_no
  - origin_airport_id/dest_airport_id FK->airports
  - departure_time, arrival_time, base_fare, status
- travel.flight_seats (Asientos del vuelo)
  - id PK, flight_id FK->flights ON DELETE CASCADE
  - seat_no, class(Premium|Classic|Basic), is_reserved
- travel.reservations (Reserva)
  - id PK, user_id FK->core.users, status(pendiente|pagada)
  - created_at
- travel.reservation_items (Tramos/Asientos reservados)
  - id PK, reservation_id FK->reservations, flight_id FK->flights
  - seat_no, fare, tier
- travel.extras_catalog (Catálogo extras)
  - code PK, name, min_price
- travel.reservation_extras (Extras por reserva)
  - id PK, reservation_id FK->reservations, extra_code FK->extras_catalog
  - quantity, unit_price
- travel.payments (Pago)
  - id PK, user_id FK->core.users, amount, method, status, auth_code, created_at
- travel.tickets (Boleto)
  - id PK, reservation_id FK->reservations, payment_id FK->payments, issued_at, delivery_method

Vistas y funciones de apoyo
- travel.v_flight_info (ficha de vuelo para UI)
- travel.v_seatmap (asientos y estado por vuelo)
- travel.v_reservation_total (items_total, extras_total)
- travel.destinations_for(origin_id) (destinos alcanzables desde un origen)

Claves y relaciones: ver SQL compartido (incluye types, constraints, triggers y seed).

## Alternativa NoSQL (MongoDB) — Diseño de colecciones
- users { _id:ObjectId, role, email, password_hash, first_name, last_name, phone, created_at, updated_at }
- airlines { _id:ObjectId, code, name }
- airports { _id:ObjectId, code, city, name }
- flights { _id:ObjectId, airline_id, flight_no, origin_airport_id, dest_airport_id, departure_time, arrival_time, base_fare, status }
- flight_seats { _id:ObjectId, flight_id, seat_no, class, is_reserved }
  - Alternativa: subdocumento en flights.seats: [ { seat_no, class, is_reserved } ]
- reservations { _id:ObjectId, user_id, status, created_at, items:[ { flight_id, seat_no, fare, tier } ], extras:[ { extra_code, quantity, unit_price } ] }
- payments { _id:ObjectId, user_id, reservation_id, amount, method, status, auth_code, created_at }
- tickets { _id:ObjectId, reservation_id, payment_id, issued_at, delivery_method }

Índices recomendados:
- users.email (único), flights.origin_airport_id+dest_airport_id+departure_time, flight_seats.flight_id+seat_no, reservations.user_id.

## Contratos de API (resumen)
- Auth
  - POST /api/auth/register {email,password,first_name,last_name,phone} -> 201 {user}
  - POST /api/auth/login {email,password} -> {user}
  - POST /api/auth/logout -> {ok:true}
  - GET  /api/auth/me -> {user|null}
- Catálogos y rutas
  - GET /api/flights/airports -> {airports:[...]}
  - GET /api/flights/airlines -> {airlines:[...]}
  - GET /api/flights/destinations?origin_id|origin_code -> {destinations:[...]}
- Vuelos
  - GET /api/flights/search?origin&dest&date&airline&sort=time|price&class=Premium|Classic|Basic&direct
  - GET /api/flights/:id -> ficha + {seats_available, on_time}
  - GET /api/flights/:id/seatmap -> {seats:[{seat_no,class,is_reserved}]}
- Reservas
  - POST /api/reservations {items:[{flight_id,seats:[{seat_no,tier}]}]} -> 201 {reservation_id}
  - GET  /api/reservations/:id -> reserva + items + totals
  - POST /api/reservations/:id/extras {extras:[{extra_code,quantity,unit_price}]} -> 201 {ok:true}
- Pagos
  - POST /api/payments {reservation_id, method} -> 201 {payment_id, amount, auth_code}
- Perfil
  - GET /api/profile -> {user}
  - PUT /api/profile {first_name?,last_name?,phone?} -> {user}

## Flujo integral (registro → consulta → reserva → compra → visualización)
1) Usuario se registra o inicia sesión.
2) Busca vuelos (por horario o por tarifas, con filtros por clase/fecha/aerolínea) y ve disponibilidad por clase.
3) Selecciona vuelo(s) y asientos, crea la reserva (status: pendiente).
4) Agrega extras (opcional) y paga; backend valida propiedad, estado y total, y emite ticket.
5) Usuario puede consultar su reserva y totales; además editar sus datos básicos en Perfil.

## Consideraciones y edge cases
- Concurrencia de asientos: UPDATE con guardas is_reserved=false evita overbooking; transacción por reserva.
- Pagos: transacción que inserta payment + ticket y marca reserva pagada; evita doble pago.
- Seguridad: sesiones en tabla `public.session`, cookie SameSite=Lax; en producción usar cookie Secure y proxy de confianza.
- Escalabilidad: índices en flights/flight_seats; consultas de disponibilidad por subselects para evitar JOINs pesados.
