# Revisión del catálogo (versión corta)

## Hallazgos

| Archivo y línea | Aspecto | Hallazgo | Veredicto | Por qué | Mejora |
|---|---|---|---|---|---|
| `productos.ts:12` | Consultas | `coop` se mete directo en el SQL | Ajustar | Hay inyección SQL: con `?coop=1 OR 1=1` se ven los productos de todas las cooperativas | Usar parámetros: `WHERE cooperativa_id = $1` |
| `productos.ts:9-10` | Tipos | No se validan `coop` ni `pagina` | Ajustar | `AGENTS.md` pide validar en la ruta, y con `pagina=-1` la respuesta es un error 500 | Responder 400 si no son números válidos |
| `productos.ts:14-16` | HTTP | Responde 404 si no hay productos | Ajustar | Una lista vacía no es un error | Responder `200 []` |
| `productos.ts:19` | HTTP | Devuelve `error.stack` al cliente | Ajustar | Muestra detalles internos del servidor | Responder solo "Error interno" |
| `productos.ts:18` | Tipos | Usa `error: any` | Ajustar | `AGENTS.md` prohíbe `any` | Usar `error: unknown` |
| `productos.ts:7` | HTTP | Usa `GET` para listar | Aceptar | Es el método correcto | — |
| `Catalogo.tsx:5` | Tipos | Las props son `any` | Ajustar | `AGENTS.md` prohíbe `any` | Tipar con `{ cooperativaId: number }` |
| `Catalogo.tsx:7` | Estado | El carrito es `useState` | Ajustar | `AGENTS.md` dice que el carrito va en Redux | Usar el slice `carrito` |
| `Catalogo.tsx:10-12` | Efectos | El `useEffect` tiene `[]` como dependencias | Ajustar | Si cambia la cooperativa, no vuelve a cargar los productos | Usar `[cooperativaId]` |
| `Catalogo.tsx:11` | Estado | No hay estados de carga, error ni vacío | Ajustar | Si la petición falla, el usuario no ve nada | Agregar los tres estados |
| `Catalogo.tsx:22` | Render | Usa `key={i}` | Ajustar | Usar el índice como key causa errores al reordenar la lista | Usar `key={p.id}` |
| `Catalogo.tsx:25` | Render | `${p.precio}` parece un error | Descartar | En JSX muestra "$45000", que está bien | — |
| `productos.test.ts:13-17` | Tests | Solo verifica que se llamó a la base | Ajustar | Repite lo que hace el código en vez de probar una regla | Probar que una lista vacía devuelve `200 []` |
| `Catalogo.test.tsx:7-11` | Tests | Solo verifica que se muestre un nombre | Ajustar | No prueba el carrito, los errores ni la carga | Agregar tests de esos casos |

**Conclusión:** todavía no está listo para producción. Lo más urgente es arreglar la inyección SQL.

## Dos reglas nuevas para `AGENTS.md`

1. **Las consultas SQL siempre van con parámetros (`$1`, `$2`) y los errores no muestran detalles internos al cliente.**
2. **Las pantallas que cargan datos muestran los estados de carga, error y vacío, y los tests prueban reglas de negocio, no solo el caso feliz.**
