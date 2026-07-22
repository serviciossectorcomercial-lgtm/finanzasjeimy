# Finanzas Jeimy

Control financiero personal. Next.js 14 + Supabase + Tailwind. PWA instalable en el celular.

---

## 1. Base de datos

En Supabase → **SQL Editor**, pega y ejecuta el contenido de `supabase/schema.sql`.

Es idempotente: puedes correrlo varias veces sin romper nada.

## 2. Crear el usuario de Jeimy

Supabase → **Authentication → Users → Add user**:

- Email y contraseña
- Marca **Auto Confirm User**
- En *User Metadata* pon:

```json
{ "nombre": "Jeimy" }
```

Al crearla, el trigger le genera solo: perfil, 3 cuentas (Efectivo, Nequi, Cuenta banco),
12 categorías y 4 etiquetas.

Para dejarla como admin: Table Editor → `profiles` → cambia `rol` a `admin`.

## 3. Correr en local

```bash
npm install
npm run dev
```

Abre http://localhost:3000

El archivo `.env.local` ya viene con la URL y la llave anon.

## 4. Desplegar en Vercel

```bash
npx vercel
```

O sube el repo a GitHub e impórtalo desde vercel.com.

En Vercel → **Settings → Environment Variables**, agrega:

| Variable | Valor |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://hcnskmqcuqiajtxhjfhk.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | (la llave anon) |

**Nunca** subas la llave `service_role` a Vercel ni al frontend.

## 5. Instalar en el celular

Abre la URL de Vercel en el navegador del celular:

- **Android / Chrome**: menú ⋮ → *Instalar aplicación*
- **iPhone / Safari**: botón compartir → *Agregar a pantalla de inicio*

Queda como una app nativa, a pantalla completa.

---

## Qué incluye

**Dashboard** — saldo total, ingresos/gastos/balance del mes, gráfica de 14 días,
carrusel de cuentas, alertas de vencimiento, movimientos recientes.

**Movimientos** — historial agrupado por día con subtotales, buscador, filtros por tipo.
Toca cualquier registro para editarlo o eliminarlo.

**Compromisos** — pagos recurrentes (arriendo, servicios, cuotas) con periodicidad
semanal, quincenal, mensual, bimestral, trimestral, semestral o anual.
Botón "Marcar como pagado" que crea el gasto y avanza la fecha al siguiente período.

**Patrimonio** — patrimonio neto (liquidez + activos − deudas), gráfica de composición,
activos y deudas con barra de progreso de pago.

**Tiempo real** — todo se sincroniza al instante vía Supabase Realtime.
Notificaciones toast automáticas en cada ingreso y gasto.

---

## Notas técnicas

- Los saldos se calculan en la vista `v_saldos_cuentas`, nunca se guardan denormalizados.
  Editar un movimiento recalcula todo automáticamente.
- Las transferencias entre cuentas no cuentan como ingreso ni gasto.
- RLS activo en todas las tablas: cada usuario solo ve sus propios datos.
- Las tres vistas usan `security_invoker` para respetar RLS.
- Para agregar cuentas o categorías nuevas: Supabase → Table Editor → `cuentas` / `categorias`.

## Estructura

```
app/
  layout.tsx              Fuente Poppins, metadata PWA
  page.tsx                Login
  globals.css             Tema y animaciones
  app/
    layout.tsx            Guard de sesión + navegación inferior
    page.tsx              Dashboard
    movimientos/page.tsx  Historial editable
    compromisos/page.tsx  Pagos recurrentes
    patrimonio/page.tsx   Activos y deudas
components/
  FormTransaccion.tsx     Alta y edición de movimientos
  Sheet.tsx               Modal deslizante
  Toasts.tsx              Notificaciones
lib/
  supabase.ts             Cliente
  store.tsx               Estado global + suscripciones realtime
  format.ts               Formato de moneda y fechas
  types.ts                Tipos
supabase/
  schema.sql              Esquema completo
```
