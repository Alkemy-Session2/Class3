# AGENTS.md · Feria Andina

## Stack
- Frontend: React 18 + TypeScript (modo estricto) + Redux Toolkit. Estilos con CSS Modules.
- Backend: Node + Express + PostgreSQL (librería `pg`).

## Reglas
- TypeScript estricto: no usar `any`.
- Nombres de variables, funciones y componentes en español.
- El carrito vive en Redux (slice `carrito`): lo comparten varias pantallas.
- Validar los parámetros en la ruta antes de llamar al servicio.
- No sumar dependencias nuevas sin acordarlo con el equipo.
- Todo cambio va con sus tests.
