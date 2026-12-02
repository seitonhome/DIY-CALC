# Migraciones de seguridad: orden para aplicarlas

Auditoría del 2026-12-02. Producción está pausada a propósito: nada de esto se ha aplicado en ninguna base. Se aplica a mano en Supabase → SQL Editor, en este orden, cuando se reactive.

## 0. Antes de tocar nada: consultas de solo lectura

Corre estas consultas y guarda el resultado. Sirven para saber si alguien ya abusó de los huecos C-01 (hacerse admin) y C-02 (activarse la licencia sin pagar).

```sql
-- ¿Quién es admin? Debería salir solo la cuenta de Cesar.
select user_id, email, full_name, role, created_at, updated_at
from public.users_profile
where role = 'admin';

-- Licencias activas: crúzalas con las ventas de Hotmart / Seiton.
select p.email, p.full_name, l.status, l.plan, l.activated_at, l.updated_at, l.created_at
from public.licenses l
join public.users_profile p using (user_id)
where l.status = 'active'
order by l.activated_at nulls first;

-- Señal fuerte de autoactivación: licencia activa sin fecha de activación,
-- o con un plan distinto al que pone el servidor ('premium').
select p.email, l.status, l.plan, l.activated_at
from public.licenses l
join public.users_profile p using (user_id)
where l.status = 'active' and (l.activated_at is null or l.plan <> 'premium');

-- Correo del perfil distinto al de Auth (B-01: el usuario podía editarlo).
select p.user_id, p.email as perfil, u.email as auth
from public.users_profile p
join auth.users u on u.id = p.user_id
where p.email is distinct from u.email;

-- Fórmulas marcadas como públicas (ninguna pantalla lo hace).
select id, user_id, name, created_at from public.formulas where is_public;

-- ¿Alguien escribió en app_settings? (la app no la usa)
select * from public.app_settings;
```

Si aparece un admin que no es Cesar, una licencia activa que no compró, o filas en `app_settings`: no sigas, se abre respuesta a incidente (`engineering:incident-response`) y se decide qué hacer con esas cuentas.

## 1. Desplegar el código primero (o a la vez)

El commit que agrega `006_harden_rls.sql` también cambia `src/app/api/activate-license/route.ts` para escribir la licencia con la llave `service_role`. **Ese código debe estar desplegado antes de correr el SQL**: si el SQL va primero, los compradores que activan su código desde `/activate` reciben «license_update_failed».

Variables en Vercel (Production y Preview) antes de desplegar:

| Variable | Valor | Nota |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | llave service_role del proyecto | ya debería existir; sin ella fallan registro y activación |
| `ADMIN_EMAILS` | correo(s) de admin separados por coma | sin esto `/admin` queda cerrado para todos |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | llaves del sitio en Cloudflare Turnstile | opcional; sin ellas el captcha se omite (ver `.env.local.example`) |
| `NEXT_PUBLIC_APP_URL` | `https://diycalc.seitonhome.com` | se usa para `metadataBase` y la imagen al compartir |

## 2. Aplicar las migraciones

| Orden | Archivo | Qué hace |
|---|---|---|
| 1 | `supabase/migrations/006_harden_rls.sql` | Perfil: solo se puede editar `full_name`. Licencias: solo el servidor escribe. RLS en `app_settings`. Retira `check_activation_code` y la lectura de `activation_codes`. Fórmulas públicas solo para usuarios con sesión. |
| 2 | `supabase/migrations/007_registration_consent.sql` | Guarda la autorización de tratamiento de datos (Ley 1581) del registro: fecha y versión de la política. |

Después de aplicar, verifica (solo lectura):

```sql
select tablename, rowsecurity from pg_tables where schemaname = 'public' order by 1;
-- todas en true, incluida app_settings

select grantee, table_name, privilege_type, column_name
from information_schema.column_privileges
where table_schema = 'public' and table_name in ('users_profile', 'licenses')
  and grantee in ('anon', 'authenticated') and privilege_type in ('INSERT', 'UPDATE')
order by 2, 3, 4;
-- debe salir solo: authenticated | users_profile | UPDATE | full_name
```

## 3. Prueba de humo en producción

1. Entra con una cuenta normal → Ajustes → cambia el nombre → «Guardado». Debe funcionar.
2. Con esa sesión, desde la consola del navegador, intenta `update({ role: 'admin' })` en `users_profile` y `update({ status: 'active' })` en `licenses`: las dos deben fallar con «permission denied».
3. Activa un código real desde `/activate` (o con una cuenta de prueba): debe pasar a la app.
4. `/es/admin` con la cuenta de Cesar debe abrir; con cualquier otra, mandar al panel.

## 4. Pendiente después

- Límite de peticiones: el de la app es en memoria (por instancia de Vercel). Para un límite global, regla en Vercel → Firewall: 5 peticiones/min por IP en `/api/register` y `/api/activate-license`. El inicio de sesión va directo a Supabase Auth: su límite se ajusta en Supabase → Authentication → Rate Limits (y Bot Protection con Turnstile).

- Exportar `activation_codes` (respaldo) y luego `drop table public.activation_codes cascade;` en una migración nueva.
- Pasar `Content-Security-Policy-Report-Only` a `Content-Security-Policy` tras una semana sin reportes.
