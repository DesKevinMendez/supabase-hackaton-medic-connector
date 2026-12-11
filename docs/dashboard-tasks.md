# Dashboard MediConnector — tareas de vistas

App Vue + Ornito en `src/dashboard/`, servida en `/app/*` (vue-router con base `/app/`).
Backend: Supabase. **No llames a `supabase` directo desde las vistas**: usa las funciones de
`src/dashboard/core/api/*.ts` y los tipos/labels de `src/dashboard/core/types/database.ts`.
Si te falta una función, agrégala en `core/api/` siguiendo el mismo estilo.

## Roles y flujo
- `patient` (paciente o familiar): publica solicitudes de cuidado (qué necesita, enfermedad, horario, ciudad…),
  ve las postulaciones que llegan y acepta una (`acceptApplication`) o las rechaza.
- `caregiver` (médico/enfermero/cuidador): completa su perfil profesional, ve solicitudes abiertas,
  se postula (`applyToRequest`), y ve sus postulaciones y pacientes asignados.
- `useAuth()` da `role`, `isPatient`, `isCaregiver`, `fullName`, `user`.

## Convenciones
- Usa el skill **ornito-vue**: `ViewHeader` → `Card`s, `DataTable`/`List`, `Modal`, `ConfirmationModal`,
  `Badge`, `StatCard`, formularios con vee-validate `<Form>` + `FormInput`/`FormSelect`/`FormTextarea` y `yup` de `ornito`.
  Textos en español. Colores solo del tema. Corre `check_ornito_usage.py` sobre lo que escribas.
- Estructura: `src/dashboard/modules/<modulo>/views/*.vue` (+ `components/` si hace falta).
- Cada ruta nueva va en `src/dashboard/router/index.ts` (hijos de `LayoutPanel`, con `meta.role: 'patient' | 'caregiver'`
  cuando sea de un solo rol) y su entrada en el `menu` de `src/dashboard/layouts/LayoutPanel.vue` filtrada por rol.
- Errores: `useMessages().pushMessage(texto, true)`; éxitos `pushMessage(texto)`.
- Horas `start_time/end_time` vienen como `HH:MM:SS`; `days_of_week` es array 0=Dom…6=Sáb (`DAY_LABELS`).
- Sin tests. `pnpm build < /dev/null` debe pasar antes de cada PR.

## Vistas (una rama + PR + merge por vista, en este orden)
1. `feat/patient-requests` — **Mis solicitudes** (patient, `/requests`): lista de mis solicitudes con estado (Badge),
   botón "Nueva solicitud" → `/requests/new` con formulario completo (título, nombre y edad del paciente, enfermedad/condición,
   necesidades, profesión requerida, días de la semana, hora inicio/fin, fecha inicio/fin, ciudad, dirección, presupuesto por hora).
   Editar `/requests/:id/edit` solo si está `open`. Cancelar con `ConfirmationModal`.
2. `feat/request-detail` — **Detalle de solicitud** (patient, `/requests/:id`): datos de la solicitud + lista de postulaciones
   con perfil del profesional (profesión, experiencia, tarifa, bio, mensaje). Aceptar (ConfirmationModal → `acceptApplication`)
   o rechazar. En vivo con `onApplicationsChange`. Si está `matched`, mostrar el profesional asignado y su contacto.
3. `feat/profile` — **Mi perfil** (`/profile`, ambos roles): nombre, teléfono, ciudad; si es caregiver además profesión,
   número de colegiado/licencia, años de experiencia, tarifa por hora, bio. Usa `updateMyProfile`.
4. `feat/open-requests` — **Solicitudes disponibles** (caregiver, `/opportunities`): lista/cards de solicitudes abiertas con
   búsqueda y filtro por ciudad; detalle en modal y botón "Postularme" (modal con mensaje y tarifa propuesta → `applyToRequest`).
   Marcar las que ya postulé.
5. `feat/my-applications` — **Mis postulaciones** (caregiver, `/applications`): tabs "Postulaciones" (estado, retirar si pending)
   y "Mis pacientes" (`listAssignedRequests`, con contacto del paciente).
6. ✅ YA HECHA por Claude (PR aparte), sáltala. `feat/dashboard-home` — **Inicio** (`/`): según rol, `StatCard`s (paciente: solicitudes abiertas, postulaciones recibidas,
   asignadas; profesional: oportunidades abiertas, postulaciones pendientes, pacientes asignados) y accesos rápidos.

## Git
- Trabaja en tu propia worktree, rama desde `main` actualizado, nombre exacto de arriba.
- Commits estilo `feat: 🎸 (requests) patient requests list and form`. **Sin** `Co-Authored-By` ni atribución de agentes.
- `gh pr create` (descripción en español, sin atribución) y `gh pr merge --squash --delete-branch`, luego `git pull` de main
  antes de la siguiente vista.
