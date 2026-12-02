# Decisiones (ADR corto)

Tomadas el 2026-12-02 durante las correcciones de la auditoría (lotes 1 y 2). Cada una se puede revertir; dice por qué se eligió así.

## 1. KOH se calcula desde los valores SAP de NaOH
Los SAP de la tabla son de NaOH. KOH = NaOH × 56,11 / 40,00 ÷ 0,90 (pureza típica del KOH en escamas). 1 kg de oliva al 3 % → 202,6 g. Prueba en `src/lib/calculations/soap.test.ts`. Si el proveedor vende KOH al 100 %, cambiar `KOH_PURITY`.

## 2. Escrituras de licencia solo con `service_role`
`/api/register` y `/api/activate-license` validan el código con Seiton y escriben `licenses` con `createAdminClient()`. El usuario ya no puede editar su licencia ni su rol (migración 006). Requiere `SUPABASE_SERVICE_ROLE_KEY` en Vercel.

## 3. Admin con lista blanca `ADMIN_EMAILS`
Además del rol `admin` en la base, el correo debe estar en `ADMIN_EMAILS`. Si la variable falta, nadie entra al admin (falla cerrado).

## 4. Límite de peticiones en memoria
`src/lib/rate-limit.ts` cuenta por instancia de Vercel. Es un atajo: frena abuso simple, no un ataque distribuido. Para un límite global: regla del Firewall de Vercel (ver `docs/seguridad-migraciones.md`).

## 5. Turnstile opcional por variables
Sin `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` el widget no se pinta y el servidor deja pasar. Al activarlo hay que encender también Bot Protection en Supabase Auth (el login va directo a Supabase).

## 6. Sentry se queda en 10.x
`npm audit --omit=dev` queda sin críticas ni altas. Las 5 moderadas son de los plugins de build de Sentry (no se usan: `next.config.ts` no envuelve con `withSentryConfig`). Corregirlas exige Sentry 11 (cambio mayor); se deja para cuando se configure Sentry de verdad.

## 7. CSP en modo Report-Only
Se publicó en `Content-Security-Policy-Report-Only` para no romper Turnstile, Vercel Analytics ni Sentry sin haberlo visto en producción. Pasar a definitiva después de una semana sin reportes.

## 8. Nombre del producto opcional en velas
Era el único calculador que lo exigía y bloqueaba el cálculo. Si queda vacío, la fórmula se guarda con el nombre de la categoría.

## 9. «Guardar fórmula» guarda gramos
`formula_materials` guarda la receta por unidad en gramos (lo que el artesano pesa). Multimaterial no tiene receta propia y sigue guardando el reparto de costos en %. Las fórmulas viejas ya guardadas siguen en %.

## 10. Margen deseado tope 95 % y aviso desde 80 %
El precio sugerido es costo ÷ (1 − margen − comisiones − impuestos). Desde 80 % el precio pasa de 5 veces el costo y se avisa; arriba de 95 % la fórmula no tiene sentido.

## 11. Enlace de compra
«Comprar licencia» en Activar lleva a `https://www.seitonhome.com/diy-calc-pro` (la página de venta; el pago sigue por Hotmart).

## 12. Formato es-CO
Números, moneda y fechas en `es-CO` (antes `es-MX`). El español de la app es de Colombia: «mesón» en vez de «encimera», «solución de sosa» en vez de «lejía».

## 13. Recuadro de seguridad de la sosa arriba en la guía PDF
Va antes de la tabla de jabones, con alto calculado según el texto, para que nunca quede cortado por el pie de página.

## 14. App privada: noindex
Todas las páginas envían `noindex, nofollow`. La página que debe posicionar es `seitonhome.com/diy-calc-pro`.

## Pendiente de alguien del oficio
- Cera de soja: el texto dice verter a 75–80 °C en un sitio y 57 °C en otro. No se cambió; necesita validación de alguien que haga velas.
