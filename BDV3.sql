--
-- PostgreSQL database dump
--

\restrict bbHsn5gteFkNpgYxtKXvVynjPkDS6dQu0c8eHSfbZl9dTLMGHhNUVAhRqzWVsag

-- Dumped from database version 18.0
-- Dumped by pg_dump version 18.0

-- Started on 2025-10-25 15:01:53

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 7 (class 2615 OID 17547)
-- Name: core; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA core;


ALTER SCHEMA core OWNER TO postgres;

--
-- TOC entry 8 (class 2615 OID 17548)
-- Name: travel; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA travel;


ALTER SCHEMA travel OWNER TO postgres;

--
-- TOC entry 2 (class 3079 OID 17509)
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- TOC entry 935 (class 1247 OID 17550)
-- Name: client_tipo; Type: TYPE; Schema: core; Owner: postgres
--

CREATE TYPE core.client_tipo AS ENUM (
    'Empresa',
    'Particular'
);


ALTER TYPE core.client_tipo OWNER TO postgres;

--
-- TOC entry 938 (class 1247 OID 17556)
-- Name: user_role; Type: TYPE; Schema: core; Owner: postgres
--

CREATE TYPE core.user_role AS ENUM (
    'admin',
    'cliente'
);


ALTER TYPE core.user_role OWNER TO postgres;

--
-- TOC entry 950 (class 1247 OID 17590)
-- Name: flight_status; Type: TYPE; Schema: travel; Owner: postgres
--

CREATE TYPE travel.flight_status AS ENUM (
    'Programado',
    'EnHora',
    'Retrasado',
    'Cancelado'
);


ALTER TYPE travel.flight_status OWNER TO postgres;

--
-- TOC entry 944 (class 1247 OID 17570)
-- Name: payment_status; Type: TYPE; Schema: travel; Owner: postgres
--

CREATE TYPE travel.payment_status AS ENUM (
    'autorizado',
    'capturado',
    'fallido',
    'reembolsado'
);


ALTER TYPE travel.payment_status OWNER TO postgres;

--
-- TOC entry 947 (class 1247 OID 17580)
-- Name: refund_status; Type: TYPE; Schema: travel; Owner: postgres
--

CREATE TYPE travel.refund_status AS ENUM (
    'pendiente',
    'aprobado',
    'rechazado',
    'pagado'
);


ALTER TYPE travel.refund_status OWNER TO postgres;

--
-- TOC entry 941 (class 1247 OID 17562)
-- Name: reservation_status; Type: TYPE; Schema: travel; Owner: postgres
--

CREATE TYPE travel.reservation_status AS ENUM (
    'pendiente',
    'confirmada',
    'cancelada'
);


ALTER TYPE travel.reservation_status OWNER TO postgres;

--
-- TOC entry 300 (class 1255 OID 17599)
-- Name: hash_password(text); Type: FUNCTION; Schema: core; Owner: postgres
--

CREATE FUNCTION core.hash_password(p_plain text) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    AS $$
BEGIN
  RETURN crypt(p_plain, gen_salt('bf', 10));
END; $$;


ALTER FUNCTION core.hash_password(p_plain text) OWNER TO postgres;

--
-- TOC entry 301 (class 1255 OID 17600)
-- Name: set_updated_at(); Type: FUNCTION; Schema: core; Owner: postgres
--

CREATE FUNCTION core.set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END; $$;


ALTER FUNCTION core.set_updated_at() OWNER TO postgres;

--
-- TOC entry 302 (class 1255 OID 17601)
-- Name: destinations_for(integer); Type: FUNCTION; Schema: travel; Owner: postgres
--

CREATE FUNCTION travel.destinations_for(p_origin integer) RETURNS TABLE(id integer, code character, city text, name text)
    LANGUAGE plpgsql STABLE
    AS $$
BEGIN
  RETURN QUERY
  SELECT a2.id, a2.code, a2.city, a2.name
  FROM travel.airports a1
  JOIN travel.route_defs r ON r.origin_code = a1.code
  JOIN travel.airports a2 ON a2.code = r.dest_code
  WHERE a1.id = p_origin
  ORDER BY a2.city, a2.code;
END; $$;


ALTER FUNCTION travel.destinations_for(p_origin integer) OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 229 (class 1259 OID 17689)
-- Name: audit_logs; Type: TABLE; Schema: core; Owner: postgres
--

CREATE TABLE core.audit_logs (
    id bigint NOT NULL,
    actor_user_id uuid,
    action text NOT NULL,
    client_id bigint,
    old_data jsonb,
    new_data jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE core.audit_logs OWNER TO postgres;

--
-- TOC entry 228 (class 1259 OID 17688)
-- Name: audit_logs_id_seq; Type: SEQUENCE; Schema: core; Owner: postgres
--

CREATE SEQUENCE core.audit_logs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE core.audit_logs_id_seq OWNER TO postgres;

--
-- TOC entry 5333 (class 0 OID 0)
-- Dependencies: 228
-- Name: audit_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: core; Owner: postgres
--

ALTER SEQUENCE core.audit_logs_id_seq OWNED BY core.audit_logs.id;


--
-- TOC entry 227 (class 1259 OID 17652)
-- Name: clients; Type: TABLE; Schema: core; Owner: postgres
--

CREATE TABLE core.clients (
    id bigint NOT NULL,
    user_id uuid,
    nombre text NOT NULL,
    apellidos text NOT NULL,
    telefono text NOT NULL,
    email text NOT NULL,
    localidad text NOT NULL,
    consumo_acumulado numeric(12,2) DEFAULT 0 NOT NULL,
    visitas integer DEFAULT 0 NOT NULL,
    tipo core.client_tipo NOT NULL,
    company_id bigint,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_clients_email_fmt CHECK (((email !~ '[[:space:]]'::text) AND (POSITION(('@'::text) IN (email)) > 1) AND (POSITION(('.'::text) IN (split_part(email, '@'::text, 2))) > 1)))
);


ALTER TABLE core.clients OWNER TO postgres;

--
-- TOC entry 226 (class 1259 OID 17651)
-- Name: clients_id_seq; Type: SEQUENCE; Schema: core; Owner: postgres
--

CREATE SEQUENCE core.clients_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE core.clients_id_seq OWNER TO postgres;

--
-- TOC entry 5334 (class 0 OID 0)
-- Dependencies: 226
-- Name: clients_id_seq; Type: SEQUENCE OWNED BY; Schema: core; Owner: postgres
--

ALTER SEQUENCE core.clients_id_seq OWNED BY core.clients.id;


--
-- TOC entry 225 (class 1259 OID 17637)
-- Name: companies; Type: TABLE; Schema: core; Owner: postgres
--

CREATE TABLE core.companies (
    id bigint NOT NULL,
    name text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE core.companies OWNER TO postgres;

--
-- TOC entry 224 (class 1259 OID 17636)
-- Name: companies_id_seq; Type: SEQUENCE; Schema: core; Owner: postgres
--

CREATE SEQUENCE core.companies_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE core.companies_id_seq OWNER TO postgres;

--
-- TOC entry 5335 (class 0 OID 0)
-- Dependencies: 224
-- Name: companies_id_seq; Type: SEQUENCE OWNED BY; Schema: core; Owner: postgres
--

ALTER SEQUENCE core.companies_id_seq OWNED BY core.companies.id;


--
-- TOC entry 223 (class 1259 OID 17613)
-- Name: users; Type: TABLE; Schema: core; Owner: postgres
--

CREATE TABLE core.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    role core.user_role NOT NULL,
    email text NOT NULL,
    password_hash text NOT NULL,
    first_name text NOT NULL,
    last_name text NOT NULL,
    phone text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_users_email_fmt CHECK (((email !~ '[[:space:]]'::text) AND (POSITION(('@'::text) IN (email)) > 1) AND (POSITION(('.'::text) IN (split_part(email, '@'::text, 2))) > 1)))
);


ALTER TABLE core.users OWNER TO postgres;

--
-- TOC entry 262 (class 1259 OID 18105)
-- Name: v_clientes_tabla; Type: VIEW; Schema: core; Owner: postgres
--

CREATE VIEW core.v_clientes_tabla AS
 SELECT c.id AS "Id",
    c.nombre AS "Nombre",
    c.apellidos AS "Apellidos",
    c.telefono AS "Teléfono",
    c.email AS "Email",
    c.localidad AS "Localidad",
    (to_char(c.consumo_acumulado, 'FM999,999,990.00'::text) || ' €'::text) AS "Consumo acumulado",
    (NULLIF(c.visitas, 0))::text AS "Visitas",
    c.tipo AS "Tipo",
    COALESCE(comp.name, '-'::text) AS "Compañía"
   FROM (core.clients c
     LEFT JOIN core.companies comp ON ((comp.id = c.company_id)))
  ORDER BY c.id;


ALTER VIEW core.v_clientes_tabla OWNER TO postgres;

--
-- TOC entry 222 (class 1259 OID 17602)
-- Name: session; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.session (
    sid character varying NOT NULL,
    sess json NOT NULL,
    expire timestamp(6) without time zone NOT NULL
);


ALTER TABLE public.session OWNER TO postgres;

--
-- TOC entry 233 (class 1259 OID 17719)
-- Name: airlines; Type: TABLE; Schema: travel; Owner: postgres
--

CREATE TABLE travel.airlines (
    id integer NOT NULL,
    code text NOT NULL,
    name text NOT NULL
);


ALTER TABLE travel.airlines OWNER TO postgres;

--
-- TOC entry 232 (class 1259 OID 17718)
-- Name: airlines_id_seq; Type: SEQUENCE; Schema: travel; Owner: postgres
--

CREATE SEQUENCE travel.airlines_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE travel.airlines_id_seq OWNER TO postgres;

--
-- TOC entry 5336 (class 0 OID 0)
-- Dependencies: 232
-- Name: airlines_id_seq; Type: SEQUENCE OWNED BY; Schema: travel; Owner: postgres
--

ALTER SEQUENCE travel.airlines_id_seq OWNED BY travel.airlines.id;


--
-- TOC entry 235 (class 1259 OID 17733)
-- Name: airports; Type: TABLE; Schema: travel; Owner: postgres
--

CREATE TABLE travel.airports (
    id integer NOT NULL,
    code character(3) NOT NULL,
    city text NOT NULL,
    name text NOT NULL
);


ALTER TABLE travel.airports OWNER TO postgres;

--
-- TOC entry 234 (class 1259 OID 17732)
-- Name: airports_id_seq; Type: SEQUENCE; Schema: travel; Owner: postgres
--

CREATE SEQUENCE travel.airports_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE travel.airports_id_seq OWNER TO postgres;

--
-- TOC entry 5337 (class 0 OID 0)
-- Dependencies: 234
-- Name: airports_id_seq; Type: SEQUENCE OWNED BY; Schema: travel; Owner: postgres
--

ALTER SEQUENCE travel.airports_id_seq OWNED BY travel.airports.id;


--
-- TOC entry 230 (class 1259 OID 17703)
-- Name: currencies; Type: TABLE; Schema: travel; Owner: postgres
--

CREATE TABLE travel.currencies (
    code character(3) NOT NULL
);


ALTER TABLE travel.currencies OWNER TO postgres;

--
-- TOC entry 249 (class 1259 OID 17924)
-- Name: extras_catalog; Type: TABLE; Schema: travel; Owner: postgres
--

CREATE TABLE travel.extras_catalog (
    code text NOT NULL,
    name text NOT NULL,
    min_price numeric(10,2) NOT NULL
);


ALTER TABLE travel.extras_catalog OWNER TO postgres;

--
-- TOC entry 231 (class 1259 OID 17709)
-- Name: fare_classes; Type: TABLE; Schema: travel; Owner: postgres
--

CREATE TABLE travel.fare_classes (
    code text NOT NULL,
    name text NOT NULL
);


ALTER TABLE travel.fare_classes OWNER TO postgres;

--
-- TOC entry 240 (class 1259 OID 17797)
-- Name: flight_seats; Type: TABLE; Schema: travel; Owner: postgres
--

CREATE TABLE travel.flight_seats (
    id integer NOT NULL,
    flight_id integer NOT NULL,
    seat_no text NOT NULL,
    class text DEFAULT 'Classic'::text NOT NULL,
    is_reserved boolean DEFAULT false NOT NULL
);


ALTER TABLE travel.flight_seats OWNER TO postgres;

--
-- TOC entry 239 (class 1259 OID 17796)
-- Name: flight_seats_id_seq; Type: SEQUENCE; Schema: travel; Owner: postgres
--

CREATE SEQUENCE travel.flight_seats_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE travel.flight_seats_id_seq OWNER TO postgres;

--
-- TOC entry 5338 (class 0 OID 0)
-- Dependencies: 239
-- Name: flight_seats_id_seq; Type: SEQUENCE OWNED BY; Schema: travel; Owner: postgres
--

ALTER SEQUENCE travel.flight_seats_id_seq OWNED BY travel.flight_seats.id;


--
-- TOC entry 238 (class 1259 OID 17755)
-- Name: flights; Type: TABLE; Schema: travel; Owner: postgres
--

CREATE TABLE travel.flights (
    id integer NOT NULL,
    airline_id integer NOT NULL,
    flight_no text NOT NULL,
    origin_airport_id integer NOT NULL,
    dest_airport_id integer NOT NULL,
    departure_time timestamp with time zone NOT NULL,
    arrival_time timestamp with time zone NOT NULL,
    base_fare numeric(10,2) NOT NULL,
    base_fare_currency character(3) DEFAULT 'EUR'::bpchar NOT NULL,
    status travel.flight_status DEFAULT 'Programado'::travel.flight_status NOT NULL,
    CONSTRAINT chk_flights_times CHECK ((arrival_time > departure_time))
);


ALTER TABLE travel.flights OWNER TO postgres;

--
-- TOC entry 237 (class 1259 OID 17754)
-- Name: flights_id_seq; Type: SEQUENCE; Schema: travel; Owner: postgres
--

CREATE SEQUENCE travel.flights_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE travel.flights_id_seq OWNER TO postgres;

--
-- TOC entry 5339 (class 0 OID 0)
-- Dependencies: 237
-- Name: flights_id_seq; Type: SEQUENCE OWNED BY; Schema: travel; Owner: postgres
--

ALTER SEQUENCE travel.flights_id_seq OWNED BY travel.flights.id;


--
-- TOC entry 244 (class 1259 OID 17849)
-- Name: passengers; Type: TABLE; Schema: travel; Owner: postgres
--

CREATE TABLE travel.passengers (
    id bigint NOT NULL,
    user_id uuid,
    first_name text NOT NULL,
    last_name text NOT NULL,
    dob date,
    document_type text,
    document_number text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE travel.passengers OWNER TO postgres;

--
-- TOC entry 243 (class 1259 OID 17848)
-- Name: passengers_id_seq; Type: SEQUENCE; Schema: travel; Owner: postgres
--

CREATE SEQUENCE travel.passengers_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE travel.passengers_id_seq OWNER TO postgres;

--
-- TOC entry 5340 (class 0 OID 0)
-- Dependencies: 243
-- Name: passengers_id_seq; Type: SEQUENCE OWNED BY; Schema: travel; Owner: postgres
--

ALTER SEQUENCE travel.passengers_id_seq OWNED BY travel.passengers.id;


--
-- TOC entry 253 (class 1259 OID 17967)
-- Name: payments; Type: TABLE; Schema: travel; Owner: postgres
--

CREATE TABLE travel.payments (
    id integer NOT NULL,
    user_id uuid NOT NULL,
    reservation_id integer,
    amount numeric(10,2) NOT NULL,
    currency character(3) DEFAULT 'EUR'::bpchar NOT NULL,
    method text NOT NULL,
    status travel.payment_status NOT NULL,
    auth_code text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE travel.payments OWNER TO postgres;

--
-- TOC entry 252 (class 1259 OID 17966)
-- Name: payments_id_seq; Type: SEQUENCE; Schema: travel; Owner: postgres
--

CREATE SEQUENCE travel.payments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE travel.payments_id_seq OWNER TO postgres;

--
-- TOC entry 5341 (class 0 OID 0)
-- Dependencies: 252
-- Name: payments_id_seq; Type: SEQUENCE OWNED BY; Schema: travel; Owner: postgres
--

ALTER SEQUENCE travel.payments_id_seq OWNED BY travel.payments.id;


--
-- TOC entry 255 (class 1259 OID 18002)
-- Name: refunds; Type: TABLE; Schema: travel; Owner: postgres
--

CREATE TABLE travel.refunds (
    id integer NOT NULL,
    reservation_id integer NOT NULL,
    payment_id integer,
    amount numeric(10,2) NOT NULL,
    currency character(3) DEFAULT 'EUR'::bpchar NOT NULL,
    status travel.refund_status NOT NULL,
    reason text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE travel.refunds OWNER TO postgres;

--
-- TOC entry 254 (class 1259 OID 18001)
-- Name: refunds_id_seq; Type: SEQUENCE; Schema: travel; Owner: postgres
--

CREATE SEQUENCE travel.refunds_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE travel.refunds_id_seq OWNER TO postgres;

--
-- TOC entry 5342 (class 0 OID 0)
-- Dependencies: 254
-- Name: refunds_id_seq; Type: SEQUENCE OWNED BY; Schema: travel; Owner: postgres
--

ALTER SEQUENCE travel.refunds_id_seq OWNED BY travel.refunds.id;


--
-- TOC entry 251 (class 1259 OID 17935)
-- Name: reservation_extras; Type: TABLE; Schema: travel; Owner: postgres
--

CREATE TABLE travel.reservation_extras (
    id integer NOT NULL,
    reservation_id integer NOT NULL,
    extra_code text NOT NULL,
    quantity integer DEFAULT 1 NOT NULL,
    unit_price numeric(10,2) NOT NULL,
    currency character(3) DEFAULT 'EUR'::bpchar NOT NULL
);


ALTER TABLE travel.reservation_extras OWNER TO postgres;

--
-- TOC entry 250 (class 1259 OID 17934)
-- Name: reservation_extras_id_seq; Type: SEQUENCE; Schema: travel; Owner: postgres
--

CREATE SEQUENCE travel.reservation_extras_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE travel.reservation_extras_id_seq OWNER TO postgres;

--
-- TOC entry 5343 (class 0 OID 0)
-- Dependencies: 250
-- Name: reservation_extras_id_seq; Type: SEQUENCE OWNED BY; Schema: travel; Owner: postgres
--

ALTER SEQUENCE travel.reservation_extras_id_seq OWNED BY travel.reservation_extras.id;


--
-- TOC entry 248 (class 1259 OID 17890)
-- Name: reservation_items; Type: TABLE; Schema: travel; Owner: postgres
--

CREATE TABLE travel.reservation_items (
    id integer NOT NULL,
    reservation_id integer NOT NULL,
    flight_id integer NOT NULL,
    seat_no text NOT NULL,
    fare numeric(10,2) NOT NULL,
    tier text NOT NULL,
    flight_seat_id integer,
    reservation_passenger_id bigint
);


ALTER TABLE travel.reservation_items OWNER TO postgres;

--
-- TOC entry 247 (class 1259 OID 17889)
-- Name: reservation_items_id_seq; Type: SEQUENCE; Schema: travel; Owner: postgres
--

CREATE SEQUENCE travel.reservation_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE travel.reservation_items_id_seq OWNER TO postgres;

--
-- TOC entry 5344 (class 0 OID 0)
-- Dependencies: 247
-- Name: reservation_items_id_seq; Type: SEQUENCE OWNED BY; Schema: travel; Owner: postgres
--

ALTER SEQUENCE travel.reservation_items_id_seq OWNED BY travel.reservation_items.id;


--
-- TOC entry 246 (class 1259 OID 17868)
-- Name: reservation_passengers; Type: TABLE; Schema: travel; Owner: postgres
--

CREATE TABLE travel.reservation_passengers (
    id bigint NOT NULL,
    reservation_id integer NOT NULL,
    passenger_id bigint NOT NULL
);


ALTER TABLE travel.reservation_passengers OWNER TO postgres;

--
-- TOC entry 245 (class 1259 OID 17867)
-- Name: reservation_passengers_id_seq; Type: SEQUENCE; Schema: travel; Owner: postgres
--

CREATE SEQUENCE travel.reservation_passengers_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE travel.reservation_passengers_id_seq OWNER TO postgres;

--
-- TOC entry 5345 (class 0 OID 0)
-- Dependencies: 245
-- Name: reservation_passengers_id_seq; Type: SEQUENCE OWNED BY; Schema: travel; Owner: postgres
--

ALTER SEQUENCE travel.reservation_passengers_id_seq OWNED BY travel.reservation_passengers.id;


--
-- TOC entry 242 (class 1259 OID 17825)
-- Name: reservations; Type: TABLE; Schema: travel; Owner: postgres
--

CREATE TABLE travel.reservations (
    id integer NOT NULL,
    user_id uuid NOT NULL,
    code text DEFAULT encode(public.gen_random_bytes(6), 'hex'::text) NOT NULL,
    status travel.reservation_status DEFAULT 'pendiente'::travel.reservation_status NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE travel.reservations OWNER TO postgres;

--
-- TOC entry 241 (class 1259 OID 17824)
-- Name: reservations_id_seq; Type: SEQUENCE; Schema: travel; Owner: postgres
--

CREATE SEQUENCE travel.reservations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE travel.reservations_id_seq OWNER TO postgres;

--
-- TOC entry 5346 (class 0 OID 0)
-- Dependencies: 241
-- Name: reservations_id_seq; Type: SEQUENCE OWNED BY; Schema: travel; Owner: postgres
--

ALTER SEQUENCE travel.reservations_id_seq OWNED BY travel.reservations.id;


--
-- TOC entry 236 (class 1259 OID 17747)
-- Name: route_defs; Type: TABLE; Schema: travel; Owner: postgres
--

CREATE TABLE travel.route_defs (
    origin_code character(3) NOT NULL,
    dest_code character(3) NOT NULL,
    base_fare numeric(10,2)
);


ALTER TABLE travel.route_defs OWNER TO postgres;

--
-- TOC entry 257 (class 1259 OID 18035)
-- Name: tickets; Type: TABLE; Schema: travel; Owner: postgres
--

CREATE TABLE travel.tickets (
    id integer NOT NULL,
    reservation_id integer NOT NULL,
    payment_id integer NOT NULL,
    ticket_number text,
    issued_at timestamp with time zone DEFAULT now() NOT NULL,
    delivery_method text DEFAULT 'electronico'::text NOT NULL
);


ALTER TABLE travel.tickets OWNER TO postgres;

--
-- TOC entry 256 (class 1259 OID 18034)
-- Name: tickets_id_seq; Type: SEQUENCE; Schema: travel; Owner: postgres
--

CREATE SEQUENCE travel.tickets_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE travel.tickets_id_seq OWNER TO postgres;

--
-- TOC entry 5347 (class 0 OID 0)
-- Dependencies: 256
-- Name: tickets_id_seq; Type: SEQUENCE OWNED BY; Schema: travel; Owner: postgres
--

ALTER SEQUENCE travel.tickets_id_seq OWNED BY travel.tickets.id;


--
-- TOC entry 258 (class 1259 OID 18062)
-- Name: v_flight_info; Type: VIEW; Schema: travel; Owner: postgres
--

CREATE VIEW travel.v_flight_info AS
 SELECT f.id,
    al.name AS airline,
    al.code AS airline_code,
    f.flight_no,
    ao.code AS origin_code,
    ao.city AS origin_city,
    ad.code AS dest_code,
    ad.city AS dest_city,
    to_char(f.departure_time, 'YYYY-MM-DD HH24:MI'::text) AS dep_ts,
    to_char(f.arrival_time, 'YYYY-MM-DD HH24:MI'::text) AS arr_ts,
    f.base_fare,
    f.status
   FROM (((travel.flights f
     JOIN travel.airlines al ON ((al.id = f.airline_id)))
     JOIN travel.airports ao ON ((ao.id = f.origin_airport_id)))
     JOIN travel.airports ad ON ((ad.id = f.dest_airport_id)));


ALTER VIEW travel.v_flight_info OWNER TO postgres;

--
-- TOC entry 259 (class 1259 OID 18067)
-- Name: v_reservation_total; Type: VIEW; Schema: travel; Owner: postgres
--

CREATE VIEW travel.v_reservation_total AS
 SELECT id AS reservation_id,
    COALESCE(( SELECT sum(ri.fare) AS sum
           FROM travel.reservation_items ri
          WHERE (ri.reservation_id = r.id)), (0)::numeric) AS items_total,
    COALESCE(( SELECT sum(((rx.quantity)::numeric * rx.unit_price)) AS sum
           FROM travel.reservation_extras rx
          WHERE (rx.reservation_id = r.id)), (0)::numeric) AS extras_total
   FROM travel.reservations r;


ALTER VIEW travel.v_reservation_total OWNER TO postgres;

--
-- TOC entry 260 (class 1259 OID 18071)
-- Name: v_routes; Type: VIEW; Schema: travel; Owner: postgres
--

CREATE VIEW travel.v_routes AS
 SELECT DISTINCT origin_airport_id,
    dest_airport_id
   FROM travel.flights;


ALTER VIEW travel.v_routes OWNER TO postgres;

--
-- TOC entry 261 (class 1259 OID 18075)
-- Name: v_seatmap; Type: VIEW; Schema: travel; Owner: postgres
--

CREATE VIEW travel.v_seatmap AS
 SELECT flight_id,
    seat_no,
    class,
    is_reserved
   FROM travel.flight_seats fs;


ALTER VIEW travel.v_seatmap OWNER TO postgres;

--
-- TOC entry 5041 (class 2604 OID 18110)
-- Name: audit_logs id; Type: DEFAULT; Schema: core; Owner: postgres
--

ALTER TABLE ONLY core.audit_logs ALTER COLUMN id SET DEFAULT nextval('core.audit_logs_id_seq'::regclass);


--
-- TOC entry 5036 (class 2604 OID 18111)
-- Name: clients id; Type: DEFAULT; Schema: core; Owner: postgres
--

ALTER TABLE ONLY core.clients ALTER COLUMN id SET DEFAULT nextval('core.clients_id_seq'::regclass);


--
-- TOC entry 5034 (class 2604 OID 18112)
-- Name: companies id; Type: DEFAULT; Schema: core; Owner: postgres
--

ALTER TABLE ONLY core.companies ALTER COLUMN id SET DEFAULT nextval('core.companies_id_seq'::regclass);


--
-- TOC entry 5043 (class 2604 OID 18113)
-- Name: airlines id; Type: DEFAULT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.airlines ALTER COLUMN id SET DEFAULT nextval('travel.airlines_id_seq'::regclass);


--
-- TOC entry 5044 (class 2604 OID 18114)
-- Name: airports id; Type: DEFAULT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.airports ALTER COLUMN id SET DEFAULT nextval('travel.airports_id_seq'::regclass);


--
-- TOC entry 5048 (class 2604 OID 18115)
-- Name: flight_seats id; Type: DEFAULT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.flight_seats ALTER COLUMN id SET DEFAULT nextval('travel.flight_seats_id_seq'::regclass);


--
-- TOC entry 5045 (class 2604 OID 18116)
-- Name: flights id; Type: DEFAULT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.flights ALTER COLUMN id SET DEFAULT nextval('travel.flights_id_seq'::regclass);


--
-- TOC entry 5055 (class 2604 OID 17852)
-- Name: passengers id; Type: DEFAULT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.passengers ALTER COLUMN id SET DEFAULT nextval('travel.passengers_id_seq'::regclass);


--
-- TOC entry 5062 (class 2604 OID 18117)
-- Name: payments id; Type: DEFAULT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.payments ALTER COLUMN id SET DEFAULT nextval('travel.payments_id_seq'::regclass);


--
-- TOC entry 5065 (class 2604 OID 18118)
-- Name: refunds id; Type: DEFAULT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.refunds ALTER COLUMN id SET DEFAULT nextval('travel.refunds_id_seq'::regclass);


--
-- TOC entry 5059 (class 2604 OID 18119)
-- Name: reservation_extras id; Type: DEFAULT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservation_extras ALTER COLUMN id SET DEFAULT nextval('travel.reservation_extras_id_seq'::regclass);


--
-- TOC entry 5058 (class 2604 OID 18120)
-- Name: reservation_items id; Type: DEFAULT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservation_items ALTER COLUMN id SET DEFAULT nextval('travel.reservation_items_id_seq'::regclass);


--
-- TOC entry 5057 (class 2604 OID 17871)
-- Name: reservation_passengers id; Type: DEFAULT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservation_passengers ALTER COLUMN id SET DEFAULT nextval('travel.reservation_passengers_id_seq'::regclass);


--
-- TOC entry 5051 (class 2604 OID 18121)
-- Name: reservations id; Type: DEFAULT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservations ALTER COLUMN id SET DEFAULT nextval('travel.reservations_id_seq'::regclass);


--
-- TOC entry 5068 (class 2604 OID 18122)
-- Name: tickets id; Type: DEFAULT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.tickets ALTER COLUMN id SET DEFAULT nextval('travel.tickets_id_seq'::regclass);


--
-- TOC entry 5093 (class 2606 OID 17700)
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: core; Owner: postgres
--

ALTER TABLE ONLY core.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- TOC entry 5087 (class 2606 OID 17677)
-- Name: clients clients_email_key; Type: CONSTRAINT; Schema: core; Owner: postgres
--

ALTER TABLE ONLY core.clients
    ADD CONSTRAINT clients_email_key UNIQUE (email);


--
-- TOC entry 5089 (class 2606 OID 17675)
-- Name: clients clients_pkey; Type: CONSTRAINT; Schema: core; Owner: postgres
--

ALTER TABLE ONLY core.clients
    ADD CONSTRAINT clients_pkey PRIMARY KEY (id);


--
-- TOC entry 5091 (class 2606 OID 18124)
-- Name: clients clients_user_id_key; Type: CONSTRAINT; Schema: core; Owner: postgres
--

ALTER TABLE ONLY core.clients
    ADD CONSTRAINT clients_user_id_key UNIQUE (user_id);


--
-- TOC entry 5083 (class 2606 OID 17650)
-- Name: companies companies_name_key; Type: CONSTRAINT; Schema: core; Owner: postgres
--

ALTER TABLE ONLY core.companies
    ADD CONSTRAINT companies_name_key UNIQUE (name);


--
-- TOC entry 5085 (class 2606 OID 17648)
-- Name: companies companies_pkey; Type: CONSTRAINT; Schema: core; Owner: postgres
--

ALTER TABLE ONLY core.companies
    ADD CONSTRAINT companies_pkey PRIMARY KEY (id);


--
-- TOC entry 5079 (class 2606 OID 17634)
-- Name: users users_email_key; Type: CONSTRAINT; Schema: core; Owner: postgres
--

ALTER TABLE ONLY core.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- TOC entry 5081 (class 2606 OID 17632)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: core; Owner: postgres
--

ALTER TABLE ONLY core.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- TOC entry 5076 (class 2606 OID 17611)
-- Name: session session_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.session
    ADD CONSTRAINT session_pkey PRIMARY KEY (sid);


--
-- TOC entry 5099 (class 2606 OID 17731)
-- Name: airlines airlines_code_key; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.airlines
    ADD CONSTRAINT airlines_code_key UNIQUE (code);


--
-- TOC entry 5101 (class 2606 OID 17729)
-- Name: airlines airlines_pkey; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.airlines
    ADD CONSTRAINT airlines_pkey PRIMARY KEY (id);


--
-- TOC entry 5103 (class 2606 OID 17746)
-- Name: airports airports_code_key; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.airports
    ADD CONSTRAINT airports_code_key UNIQUE (code);


--
-- TOC entry 5105 (class 2606 OID 17744)
-- Name: airports airports_pkey; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.airports
    ADD CONSTRAINT airports_pkey PRIMARY KEY (id);


--
-- TOC entry 5095 (class 2606 OID 17708)
-- Name: currencies currencies_pkey; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.currencies
    ADD CONSTRAINT currencies_pkey PRIMARY KEY (code);


--
-- TOC entry 5131 (class 2606 OID 17933)
-- Name: extras_catalog extras_catalog_pkey; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.extras_catalog
    ADD CONSTRAINT extras_catalog_pkey PRIMARY KEY (code);


--
-- TOC entry 5097 (class 2606 OID 17717)
-- Name: fare_classes fare_classes_pkey; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.fare_classes
    ADD CONSTRAINT fare_classes_pkey PRIMARY KEY (code);


--
-- TOC entry 5112 (class 2606 OID 17811)
-- Name: flight_seats flight_seats_pkey; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.flight_seats
    ADD CONSTRAINT flight_seats_pkey PRIMARY KEY (id);


--
-- TOC entry 5109 (class 2606 OID 17775)
-- Name: flights flights_pkey; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.flights
    ADD CONSTRAINT flights_pkey PRIMARY KEY (id);


--
-- TOC entry 5122 (class 2606 OID 17861)
-- Name: passengers passengers_pkey; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.passengers
    ADD CONSTRAINT passengers_pkey PRIMARY KEY (id);


--
-- TOC entry 5138 (class 2606 OID 17983)
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);


--
-- TOC entry 5141 (class 2606 OID 18017)
-- Name: refunds refunds_pkey; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.refunds
    ADD CONSTRAINT refunds_pkey PRIMARY KEY (id);


--
-- TOC entry 5134 (class 2606 OID 17950)
-- Name: reservation_extras reservation_extras_pkey; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservation_extras
    ADD CONSTRAINT reservation_extras_pkey PRIMARY KEY (id);


--
-- TOC entry 5129 (class 2606 OID 17903)
-- Name: reservation_items reservation_items_pkey; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservation_items
    ADD CONSTRAINT reservation_items_pkey PRIMARY KEY (id);


--
-- TOC entry 5124 (class 2606 OID 17876)
-- Name: reservation_passengers reservation_passengers_pkey; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservation_passengers
    ADD CONSTRAINT reservation_passengers_pkey PRIMARY KEY (id);


--
-- TOC entry 5118 (class 2606 OID 17842)
-- Name: reservations reservations_code_key; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservations
    ADD CONSTRAINT reservations_code_key UNIQUE (code);


--
-- TOC entry 5120 (class 2606 OID 17840)
-- Name: reservations reservations_pkey; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservations
    ADD CONSTRAINT reservations_pkey PRIMARY KEY (id);


--
-- TOC entry 5144 (class 2606 OID 18049)
-- Name: tickets tickets_pkey; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.tickets
    ADD CONSTRAINT tickets_pkey PRIMARY KEY (id);


--
-- TOC entry 5146 (class 2606 OID 18051)
-- Name: tickets tickets_ticket_number_key; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.tickets
    ADD CONSTRAINT tickets_ticket_number_key UNIQUE (ticket_number);


--
-- TOC entry 5115 (class 2606 OID 17813)
-- Name: flight_seats uq_flight_seat; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.flight_seats
    ADD CONSTRAINT uq_flight_seat UNIQUE (flight_id, seat_no);


--
-- TOC entry 5126 (class 2606 OID 17878)
-- Name: reservation_passengers uq_reservation_passenger; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservation_passengers
    ADD CONSTRAINT uq_reservation_passenger UNIQUE (reservation_id, passenger_id);


--
-- TOC entry 5107 (class 2606 OID 17753)
-- Name: route_defs uq_route_defs_pair; Type: CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.route_defs
    ADD CONSTRAINT uq_route_defs_pair UNIQUE (origin_code, dest_code);


--
-- TOC entry 5077 (class 1259 OID 17635)
-- Name: users_email_ci_unique; Type: INDEX; Schema: core; Owner: postgres
--

CREATE UNIQUE INDEX users_email_ci_unique ON core.users USING btree (lower(email));


--
-- TOC entry 5074 (class 1259 OID 17612)
-- Name: IDX_session_expire; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_session_expire" ON public.session USING btree (expire);


--
-- TOC entry 5113 (class 1259 OID 18084)
-- Name: idx_flight_seats_flight; Type: INDEX; Schema: travel; Owner: postgres
--

CREATE INDEX idx_flight_seats_flight ON travel.flight_seats USING btree (flight_id);


--
-- TOC entry 5110 (class 1259 OID 18079)
-- Name: idx_flights_route_time; Type: INDEX; Schema: travel; Owner: postgres
--

CREATE INDEX idx_flights_route_time ON travel.flights USING btree (origin_airport_id, dest_airport_id, departure_time);


--
-- TOC entry 5135 (class 1259 OID 17999)
-- Name: idx_payments_res; Type: INDEX; Schema: travel; Owner: postgres
--

CREATE INDEX idx_payments_res ON travel.payments USING btree (reservation_id);


--
-- TOC entry 5136 (class 1259 OID 18000)
-- Name: idx_payments_user_time; Type: INDEX; Schema: travel; Owner: postgres
--

CREATE INDEX idx_payments_user_time ON travel.payments USING btree (user_id, created_at DESC);


--
-- TOC entry 5139 (class 1259 OID 18033)
-- Name: idx_refunds_reservation; Type: INDEX; Schema: travel; Owner: postgres
--

CREATE INDEX idx_refunds_reservation ON travel.refunds USING btree (reservation_id);


--
-- TOC entry 5132 (class 1259 OID 18082)
-- Name: idx_res_extras_res; Type: INDEX; Schema: travel; Owner: postgres
--

CREATE INDEX idx_res_extras_res ON travel.reservation_extras USING btree (reservation_id);


--
-- TOC entry 5127 (class 1259 OID 18081)
-- Name: idx_res_items_res; Type: INDEX; Schema: travel; Owner: postgres
--

CREATE INDEX idx_res_items_res ON travel.reservation_items USING btree (reservation_id);


--
-- TOC entry 5116 (class 1259 OID 18080)
-- Name: idx_reservations_user; Type: INDEX; Schema: travel; Owner: postgres
--

CREATE INDEX idx_reservations_user ON travel.reservations USING btree (user_id, created_at DESC);


--
-- TOC entry 5142 (class 1259 OID 18083)
-- Name: idx_tickets_res; Type: INDEX; Schema: travel; Owner: postgres
--

CREATE INDEX idx_tickets_res ON travel.tickets USING btree (reservation_id);


--
-- TOC entry 5175 (class 2620 OID 17702)
-- Name: clients trg_clients_updated_at; Type: TRIGGER; Schema: core; Owner: postgres
--

CREATE TRIGGER trg_clients_updated_at BEFORE UPDATE ON core.clients FOR EACH ROW EXECUTE FUNCTION core.set_updated_at();


--
-- TOC entry 5174 (class 2620 OID 17701)
-- Name: users trg_users_updated_at; Type: TRIGGER; Schema: core; Owner: postgres
--

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON core.users FOR EACH ROW EXECUTE FUNCTION core.set_updated_at();


--
-- TOC entry 5147 (class 2606 OID 17683)
-- Name: clients clients_company_id_fkey; Type: FK CONSTRAINT; Schema: core; Owner: postgres
--

ALTER TABLE ONLY core.clients
    ADD CONSTRAINT clients_company_id_fkey FOREIGN KEY (company_id) REFERENCES core.companies(id) ON DELETE SET NULL;


--
-- TOC entry 5148 (class 2606 OID 17678)
-- Name: clients clients_user_id_fkey; Type: FK CONSTRAINT; Schema: core; Owner: postgres
--

ALTER TABLE ONLY core.clients
    ADD CONSTRAINT clients_user_id_fkey FOREIGN KEY (user_id) REFERENCES core.users(id) ON DELETE SET NULL;


--
-- TOC entry 5153 (class 2606 OID 17819)
-- Name: flight_seats fk_flight_seat_class; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.flight_seats
    ADD CONSTRAINT fk_flight_seat_class FOREIGN KEY (class) REFERENCES travel.fare_classes(code);


--
-- TOC entry 5154 (class 2606 OID 17814)
-- Name: flight_seats flight_seats_flight_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.flight_seats
    ADD CONSTRAINT flight_seats_flight_id_fkey FOREIGN KEY (flight_id) REFERENCES travel.flights(id) ON DELETE CASCADE;


--
-- TOC entry 5149 (class 2606 OID 17776)
-- Name: flights flights_airline_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.flights
    ADD CONSTRAINT flights_airline_id_fkey FOREIGN KEY (airline_id) REFERENCES travel.airlines(id);


--
-- TOC entry 5150 (class 2606 OID 17791)
-- Name: flights flights_base_fare_currency_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.flights
    ADD CONSTRAINT flights_base_fare_currency_fkey FOREIGN KEY (base_fare_currency) REFERENCES travel.currencies(code);


--
-- TOC entry 5151 (class 2606 OID 17786)
-- Name: flights flights_dest_airport_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.flights
    ADD CONSTRAINT flights_dest_airport_id_fkey FOREIGN KEY (dest_airport_id) REFERENCES travel.airports(id);


--
-- TOC entry 5152 (class 2606 OID 17781)
-- Name: flights flights_origin_airport_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.flights
    ADD CONSTRAINT flights_origin_airport_id_fkey FOREIGN KEY (origin_airport_id) REFERENCES travel.airports(id);


--
-- TOC entry 5156 (class 2606 OID 17862)
-- Name: passengers passengers_user_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.passengers
    ADD CONSTRAINT passengers_user_id_fkey FOREIGN KEY (user_id) REFERENCES core.users(id) ON DELETE SET NULL;


--
-- TOC entry 5166 (class 2606 OID 17994)
-- Name: payments payments_currency_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.payments
    ADD CONSTRAINT payments_currency_fkey FOREIGN KEY (currency) REFERENCES travel.currencies(code);


--
-- TOC entry 5167 (class 2606 OID 17989)
-- Name: payments payments_reservation_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.payments
    ADD CONSTRAINT payments_reservation_id_fkey FOREIGN KEY (reservation_id) REFERENCES travel.reservations(id);


--
-- TOC entry 5168 (class 2606 OID 17984)
-- Name: payments payments_user_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.payments
    ADD CONSTRAINT payments_user_id_fkey FOREIGN KEY (user_id) REFERENCES core.users(id);


--
-- TOC entry 5169 (class 2606 OID 18028)
-- Name: refunds refunds_currency_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.refunds
    ADD CONSTRAINT refunds_currency_fkey FOREIGN KEY (currency) REFERENCES travel.currencies(code);


--
-- TOC entry 5170 (class 2606 OID 18023)
-- Name: refunds refunds_payment_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.refunds
    ADD CONSTRAINT refunds_payment_id_fkey FOREIGN KEY (payment_id) REFERENCES travel.payments(id);


--
-- TOC entry 5171 (class 2606 OID 18018)
-- Name: refunds refunds_reservation_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.refunds
    ADD CONSTRAINT refunds_reservation_id_fkey FOREIGN KEY (reservation_id) REFERENCES travel.reservations(id) ON DELETE CASCADE;


--
-- TOC entry 5163 (class 2606 OID 17961)
-- Name: reservation_extras reservation_extras_currency_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservation_extras
    ADD CONSTRAINT reservation_extras_currency_fkey FOREIGN KEY (currency) REFERENCES travel.currencies(code);


--
-- TOC entry 5164 (class 2606 OID 17956)
-- Name: reservation_extras reservation_extras_extra_code_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservation_extras
    ADD CONSTRAINT reservation_extras_extra_code_fkey FOREIGN KEY (extra_code) REFERENCES travel.extras_catalog(code);


--
-- TOC entry 5165 (class 2606 OID 17951)
-- Name: reservation_extras reservation_extras_reservation_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservation_extras
    ADD CONSTRAINT reservation_extras_reservation_id_fkey FOREIGN KEY (reservation_id) REFERENCES travel.reservations(id) ON DELETE CASCADE;


--
-- TOC entry 5159 (class 2606 OID 17909)
-- Name: reservation_items reservation_items_flight_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservation_items
    ADD CONSTRAINT reservation_items_flight_id_fkey FOREIGN KEY (flight_id) REFERENCES travel.flights(id);


--
-- TOC entry 5160 (class 2606 OID 17914)
-- Name: reservation_items reservation_items_flight_seat_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservation_items
    ADD CONSTRAINT reservation_items_flight_seat_id_fkey FOREIGN KEY (flight_seat_id) REFERENCES travel.flight_seats(id);


--
-- TOC entry 5161 (class 2606 OID 17904)
-- Name: reservation_items reservation_items_reservation_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservation_items
    ADD CONSTRAINT reservation_items_reservation_id_fkey FOREIGN KEY (reservation_id) REFERENCES travel.reservations(id) ON DELETE CASCADE;


--
-- TOC entry 5162 (class 2606 OID 17919)
-- Name: reservation_items reservation_items_reservation_passenger_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservation_items
    ADD CONSTRAINT reservation_items_reservation_passenger_id_fkey FOREIGN KEY (reservation_passenger_id) REFERENCES travel.reservation_passengers(id);


--
-- TOC entry 5157 (class 2606 OID 17884)
-- Name: reservation_passengers reservation_passengers_passenger_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservation_passengers
    ADD CONSTRAINT reservation_passengers_passenger_id_fkey FOREIGN KEY (passenger_id) REFERENCES travel.passengers(id) ON DELETE RESTRICT;


--
-- TOC entry 5158 (class 2606 OID 17879)
-- Name: reservation_passengers reservation_passengers_reservation_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservation_passengers
    ADD CONSTRAINT reservation_passengers_reservation_id_fkey FOREIGN KEY (reservation_id) REFERENCES travel.reservations(id) ON DELETE CASCADE;


--
-- TOC entry 5155 (class 2606 OID 17843)
-- Name: reservations reservations_user_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.reservations
    ADD CONSTRAINT reservations_user_id_fkey FOREIGN KEY (user_id) REFERENCES core.users(id);


--
-- TOC entry 5172 (class 2606 OID 18057)
-- Name: tickets tickets_payment_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.tickets
    ADD CONSTRAINT tickets_payment_id_fkey FOREIGN KEY (payment_id) REFERENCES travel.payments(id);


--
-- TOC entry 5173 (class 2606 OID 18052)
-- Name: tickets tickets_reservation_id_fkey; Type: FK CONSTRAINT; Schema: travel; Owner: postgres
--

ALTER TABLE ONLY travel.tickets
    ADD CONSTRAINT tickets_reservation_id_fkey FOREIGN KEY (reservation_id) REFERENCES travel.reservations(id);


-- Completed on 2025-10-25 15:01:53

--
-- PostgreSQL database dump complete
--

\unrestrict bbHsn5gteFkNpgYxtKXvVynjPkDS6dQu0c8eHSfbZl9dTLMGHhNUVAhRqzWVsag

