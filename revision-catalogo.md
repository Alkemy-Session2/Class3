# Revisión de código · Catálogo de productos (Feria Andina)

**Alcance:** `src/componentes/Catalogo.tsx`, `src/componentes/__tests__/Catalogo.test.tsx`, `api/rutas/productos.ts`, `api/__tests__/productos.test.ts`.
**Referencia de reglas:** `AGENTS.md`.

**Convención:**
- **[Confirmado]**: el error se ve en el código tal como está.
- **[Riesgo]**: puede fallar según datos o configuración que no están en el repositorio (esquema de la BD, `package.json`, configuración de Jest o de Express).

---

## 1. Frontend · `src/componentes/Catalogo.tsx`

| Archivo y línea | Aspecto evaluado | Hallazgo | Veredicto | Justificación | Propuesta de mejora |
|---|---|---|---|---|---|
| `Catalogo.tsx:5` | Tipos | **[Confirmado]** Las props se declaran como `{ cooperativaId }: any`. | Ajustar | `AGENTS.md`: "TypeScript estricto: no usar `any`". Con `any` se puede pasar `cooperativaId` como `undefined` o como `string` y el compilador no avisa. | Declarar `interface PropsCatalogo { cooperativaId: number }`. |
| `Catalogo.tsx:6`, `:14`, `:21` | Tipos | **[Confirmado]** No hay un tipo `Producto`. `useState([])` infiere `never[]`, y por eso después hace falta `p: any` en `agregar` y en el `map`. | Ajustar | Misma regla de `any`. Además, `p.foto`, `p.nombre` y `p.precio` se usan sin ningún contrato con el backend. | Definir `interface Producto { id: number; nombre: string; precio: number; foto: string }` y usar `useState<Producto[]>([])`. |
| `Catalogo.tsx:7`, `:15` | Estado | **[Confirmado]** El carrito es estado local (`useState<any[]>`). | Ajustar | `AGENTS.md`: "El carrito vive en Redux (slice `carrito`): lo comparten varias pantallas". Tal como está, el carrito se pierde al desmontar el componente y ninguna otra pantalla lo ve. | Despachar una acción del slice `carrito` (por ejemplo `agregarProducto(producto)`) con `useDispatch`. |
| `Catalogo.tsx:8`, `:16` | Estado | **[Confirmado]** `total` es estado derivado que se guarda aparte del carrito y se actualiza a mano. | Ajustar | Es una fuente de verdad duplicada: si el carrito cambia por otro lado (quitar un producto, otra pantalla), el total queda desincronizado. | Calcular el total con un selector del slice `carrito`. |
| `Catalogo.tsx:16` | Tipos | **[Riesgo]** `total + p.precio` puede concatenar texto en vez de sumar. | Ajustar | Si `precio` es `NUMERIC`/`DECIMAL` en PostgreSQL, `pg` lo devuelve como `string`, y `0 + "45000"` da `"045000"`. El esquema no está en el repo, así que no se puede confirmar. | Confirmar el tipo de la columna y convertir o validar el precio en el backend antes de responder. |
| `Catalogo.tsx:15-16` | Estado | **[Riesgo]** `setCarrito([...carrito, p])` y `setTotal(total + p.precio)` usan el valor capturado en el render. | Ajustar | Si hay varias actualizaciones en el mismo ciclo de render, alguna se puede perder. Se resuelve al pasar el carrito a Redux. | Mientras siga siendo estado local, usar actualizaciones funcionales: `setCarrito(prev => [...prev, p])`. |
| `Catalogo.tsx:10-12` | Efectos | **[Confirmado]** El efecto usa `cooperativaId` pero sus dependencias son `[]`. | Ajustar | Si la prop cambia (por ejemplo al navegar a otra cooperativa), no se vuelve a pedir el catálogo y quedan productos de la cooperativa anterior. Es lo que marca la regla `react-hooks/exhaustive-deps`. | Usar `[cooperativaId]` como dependencias. |
| `Catalogo.tsx:10-12` | Efectos | **[Riesgo]** El efecto no tiene limpieza. | Ajustar | Si `cooperativaId` cambia rápido o el componente se desmonta, una respuesta vieja puede pisar a la nueva (condición de carrera). | Usar `AbortController` y cancelar la petición en el cleanup del efecto. |
| `Catalogo.tsx:11` | Estado / HTTP | **[Confirmado]** No hay estado de carga ni de error, y la promesa no tiene `.catch`. | Ajustar | Mientras carga se ve una grilla vacía con "Total: $0". Si la petición falla, la promesa rechazada queda sin manejar y el usuario no ve ningún mensaje. | Agregar los estados `cargando` y `error`, con `try/catch` o `.catch`, y mostrar algo en la interfaz para cada uno. |
| `Catalogo.tsx:11` + `productos.ts:14-16` | Estado / HTTP | **[Confirmado]** No hay estado vacío. Una cooperativa sin productos recibe un 404, que axios trata como error, y ese error no se maneja (fila anterior). | Ajustar | Juntando front y back, "no hay productos" termina en un rechazo sin manejar en lugar de un mensaje como "Esta cooperativa no tiene productos". | El backend responde `200 []` y el frontend muestra un mensaje cuando `productos.length === 0`. |
| `Catalogo.tsx:11` | Tipos / HTTP | **[Confirmado]** `cooperativaId` se interpola en la URL sin validar. Si llega `undefined`, se pide `?coop=undefined`. | Ajustar | En el backend, eso arma `WHERE cooperativa_id = undefined`, que es un error de SQL y termina en un 500. Hoy nada impide pasar ese valor porque las props son `any`. | Tipar la prop. Además, armar la URL con `params: { coop: cooperativaId }` de axios para que codifique el valor. |
| `Catalogo.tsx:11` | HTTP | **[Riesgo]** El frontend pide `/api/productos`, pero la ruta está definida como `/productos`. | Ajustar | Funciona solo si el router se monta en `app.use('/api', router)`. `api/app.ts` no existe en el repo, así que no se puede verificar. | Revisar dónde se monta el router y cubrir la URL en un test. |
| `Catalogo.tsx:2` | Dependencias | **[Riesgo]** Se usa `axios`. | Ajustar | `AGENTS.md`: "No sumar dependencias nuevas sin acordarlo con el equipo". Como no hay `package.json`, no se puede saber si axios ya estaba acordado. | Confirmarlo con el equipo o usar `fetch`. |
| `Catalogo.tsx:3` | Estilos | **[Confirmado]** Importa `./catalogo.css`, que es CSS global, y ese archivo no existe en `src/componentes/`. | Ajustar | `AGENTS.md`: "Estilos con CSS Modules". Además, el import roto hace fallar el build y el test. | Crear `Catalogo.module.css`, importarlo con `import estilos from './Catalogo.module.css'` y usar `className={estilos.grilla}`. |
| `Catalogo.tsx:22` | Estado / render | **[Confirmado]** Usa `key={i}`, el índice del array. | Ajustar | Con paginación o reordenamiento, React reutiliza mal los nodos. El backend devuelve `id` (lo muestra el mock de `productos.test.ts:8`). | Usar `key={p.id}`. |
| `Catalogo.tsx:22` | Accesibilidad | **[Confirmado]** El clic se maneja en un `<div>`, que no recibe foco ni responde al teclado. | Ajustar | Quien navega con teclado o lector de pantalla no puede agregar productos al carrito. | Usar un `<button>` con la acción explícita, por ejemplo "Agregar". |
| `Catalogo.tsx:23` | Accesibilidad | **[Confirmado]** `<img>` no tiene `alt`. | Ajustar | El lector de pantalla no describe el producto. | Usar `alt={p.nombre}`. |
| `Catalogo.tsx:25`, `:28` | Tipos / render | `${p.precio}` dentro de JSX parece un template literal mal escrito. | Descartar | En JSX, el `$` es texto literal y `{p.precio}` es la expresión, así que muestra "$45000", que es lo que se busca. Solo cambiaría el formato. | Opcional: formatear el precio con `Intl.NumberFormat`. |
| `Catalogo.tsx:5`, `:14` | Convenciones | Los nombres `Catalogo`, `agregar`, `productos` y `carrito` están en español. | Aceptar | Cumple la regla de nombres en español de `AGENTS.md`. | — |
| `Catalogo.tsx:6` | Estado | La lista de productos es estado local del componente. | Aceptar | Ninguna regla pide que el catálogo esté en Redux (solo el carrito), y nadie más usa esa lista. | Solo agregarle el tipo (ver arriba). |

## 2. Backend · `api/rutas/productos.ts`

| Archivo y línea | Aspecto evaluado | Hallazgo | Veredicto | Justificación | Propuesta de mejora |
|---|---|---|---|---|---|
| `productos.ts:12` | Consultas | **[Confirmado]** Hay inyección SQL: `coop` se interpola directo en el texto de la consulta. | Ajustar (bloqueante) | Con `?coop=1 OR 1=1` se ven los productos de todas las cooperativas, y con `?coop=1; DROP TABLE productos--` la consulta ejecuta SQL arbitrario. `pg` permite parametrizar. | `db.query('SELECT ... WHERE cooperativa_id = $1 ORDER BY id LIMIT $2 OFFSET $3', [coop, 20, offset])`. |
| `productos.ts:9` | Tipos / validación | **[Confirmado]** `coop` no se valida. Su tipo es `string \| string[] \| ParsedQs \| undefined` y se usa tal cual. | Ajustar | `AGENTS.md`: "Validar los parámetros en la ruta antes de llamar al servicio". Si falta `coop` o no es numérico, hoy la consulta falla con un 500 o se abre la inyección. | Validar que sea un entero positivo y, si no, responder `400 { error: 'coop inválido' }` antes de consultar. |
| `productos.ts:10` | Tipos / validación | **[Confirmado]** `pagina` solo pasa por `Number(...) \|\| 1`. Con `pagina=-1` queda `OFFSET -40`, que PostgreSQL rechaza, y la respuesta es un 500. `pagina=1.5` da un offset de 10. | Ajustar | El fallback cubre `NaN` y `0`, pero no los negativos ni los decimales. Es un error del cliente que hoy se responde como error del servidor. | Exigir un entero ≥ 1 y responder 400 en cualquier otro caso. Opcional: poner un tope para evitar `OFFSET` enormes. |
| `productos.ts:12` | Consultas | **[Confirmado]** Usa `LIMIT/OFFSET` sin `ORDER BY`. | Ajustar | PostgreSQL no garantiza el orden de las filas sin `ORDER BY`, así que entre páginas puede haber productos repetidos o faltantes. | Agregar `ORDER BY id` (o por nombre, más un desempate estable). |
| `productos.ts:12` | Consultas | **[Riesgo]** `SELECT *` devuelve todas las columnas de la tabla. | Ajustar | Si la tabla tiene columnas internas (costos, stock, datos de proveedores), se exponen en la API. Además viaja más dato del que necesita el front, que usa `id`, `nombre`, `precio` y `foto`. | Listar las columnas explícitamente. |
| `productos.ts:14-16` | HTTP | **[Confirmado]** Responde 404 cuando la lista viene vacía. | Ajustar | El recurso `/productos` existe; que el resultado esté vacío es una respuesta válida. Con paginación, pedir una página después de la última también da 404. Además rompe el front (ver la fila de estado vacío del frontend). | Responder `200 []`. El 404 queda para el caso de una cooperativa inexistente, si se decide validarla. |
| `productos.ts:18` | Tipos | **[Confirmado]** Usa `catch (error: any)`. | Ajustar | Incumple la regla de `AGENTS.md` sobre `any`. | Usar `catch (error: unknown)` y acotar el tipo con `instanceof Error` si hace falta. |
| `productos.ts:19` | HTTP / seguridad | **[Confirmado]** El 500 devuelve `error.message` y `error.stack` al cliente. | Ajustar (bloqueante) | Expone rutas internas, versiones y mensajes de PostgreSQL (nombres de tablas y columnas), lo que facilita explotar la inyección de la línea 12. | Registrar el error en el servidor y responder `500 { error: 'Error interno' }`. |
| `productos.ts:2` | Dependencias | **[Confirmado]** Importa `../db`, pero `api/db.ts` no existe en el repo. | Ajustar | El archivo no compila, y el test (`productos.test.ts:3`) depende de ese módulo. | Agregar el módulo `db` (un `Pool` de `pg`) o corregir la ruta del import. |
| `productos.ts:7` | HTTP | Usa `GET` para listar los productos. | Aceptar | Es una lectura idempotente y el método es el correcto. | — |
| `productos.ts:8`, `:18-20` | HTTP | La ruta es `async` y está envuelta en `try/catch`, que responde 500. | Aceptar | Evita que un rechazo quede sin manejar en Express 4. Solo hay que corregir el contenido de la respuesta (línea 19). | — |
| `productos.ts:7-21` | Arquitectura | **[Confirmado]** La consulta SQL está escrita dentro de la ruta y no hay capa de servicio. | Ajustar | `AGENTS.md` habla de "validar ... antes de llamar al servicio", lo que supone que existe un servicio. Hoy la ruta valida (mal), consulta y responde, todo en el mismo lugar. | Pasar la consulta a `servicios/productos.ts` (por ejemplo `obtenerProductos(coop, pagina)`) y dejar la ruta para validar y responder. |

## 3. Tests

| Archivo y línea | Aspecto evaluado | Hallazgo | Veredicto | Justificación | Propuesta de mejora |
|---|---|---|---|---|---|
| `api/__tests__/productos.test.ts:7-11` | Tests | **[Confirmado]** Solo prueba el camino feliz y únicamente mira el código 200. No verifica el cuerpo de la respuesta. | Ajustar | Pasaría aunque la respuesta tuviera datos de otra cooperativa o columnas de más. No verifica ninguna regla de negocio. | Verificar también el cuerpo (`res.body`) y que la consulta reciba `coop` como parámetro (`toHaveBeenCalledWith(expect.any(String), [3, 20, 0])`). |
| `api/__tests__/productos.test.ts:13-17` | Tests | **[Confirmado]** "llama a la base" solo comprueba `toHaveBeenCalled()`. | Ajustar | Copia la implementación ("llama a `db.query`") y no comprueba el comportamiento esperado. Además usa `rows: []`, que hoy da 404, y no verifica el código de respuesta, así que tapa el error del 404 en lugar de detectarlo. | Reemplazarlo por "lista vacía → `200 []`". |
| `api/__tests__/productos.test.ts:5`, `:16` | Tests | **[Riesgo]** El mock no se reinicia entre tests: no hay `beforeEach` con `jest.clearAllMocks()` ni configuración de Jest con `clearMocks`. | Ajustar | La llamada que hizo el primer test cuenta para el segundo, así que `toHaveBeenCalled()` pasaría aunque el segundo test no llamara a la base. Como no hay configuración de Jest en el repo, no se puede descartar. | Agregar `beforeEach(() => jest.clearAllMocks())`. |
| `api/__tests__/productos.test.ts` (general) | Tests | **[Confirmado]** No hay tests para las reglas de la ruta: `coop` faltante o no numérico → 400, `pagina` negativa → 400, intento de inyección (`coop=1 OR 1=1`) → 400 sin consultar la base, y un error de la base → 500 sin `stack`. | Ajustar | `AGENTS.md` pide "Todo cambio va con sus tests" y "Validar los parámetros en la ruta". Hoy ninguna de esas reglas está cubierta. | Agregar esos casos. Un test que afirme `expect(db.query).not.toHaveBeenCalled()` ante entrada inválida protege contra la inyección. |
| `api/__tests__/productos.test.ts:2` | Tests | **[Confirmado]** Importa `../app`, pero `api/app.ts` no existe. | Ajustar | La suite no se puede ejecutar. | Crear `app.ts`, que monte el router, y exportar `app` sin llamar a `listen`. |
| `src/componentes/__tests__/Catalogo.test.tsx:7-11` | Tests | **[Confirmado]** Solo prueba que se renderice un nombre de producto. | Ajustar | No cubre la regla de negocio principal del componente, que es agregar un producto al carrito y actualizar el total. Tampoco cubre la carga, el error ni el estado vacío. | Agregar tests para: clic → el carrito en Redux incluye el producto, carga visible, error visible, estado vacío visible. |
| `src/componentes/__tests__/Catalogo.test.tsx:8` | Tests | **[Confirmado]** El mock del producto no tiene `id` ni `foto`. | Ajustar | El fixture se adapta a la implementación actual (`key={i}`) en vez de usar el contrato del backend, que sí devuelve `id` (`productos.test.ts:8`). | Compartir un fixture tipado `Producto` entre el front y el back. |
| `src/componentes/__tests__/Catalogo.test.tsx:9` | Tests | **[Confirmado]** No comprueba que se pida la cooperativa correcta. | Ajustar | Pasaría aunque se ignorara `cooperativaId`. Tampoco hay un test de que, si cambia la prop, se vuelvan a pedir los datos, que es justo el error del efecto. | Verificar `axios.get` con la URL o los params esperados, y agregar un test con `rerender` que cambie `cooperativaId`. |
| `src/componentes/__tests__/Catalogo.test.tsx:9` | Tests | **[Confirmado]** Renderiza el componente sin un `Provider` de Redux. | Ajustar | Confirma que el test se escribió contra la implementación actual (carrito local) y no contra la regla del proyecto. Cuando el carrito pase a Redux, este test va a fallar. | Renderizar con un store de prueba (`renderConProveedor`). |
| `src/componentes/__tests__/Catalogo.test.tsx` (general) | Tests | **[Confirmado]** El test no puede ejecutarse en el estado actual del repo. | Ajustar | `Catalogo.tsx:3` importa un `.css` que no existe, y no hay configuración de Jest (`moduleNameMapper`) para manejar estilos. | Pasar a CSS Modules y configurar `identity-obj-proxy` o algo equivalente, previo acuerdo por la regla de dependencias. |

---

## 4. Resumen

| Severidad | Hallazgos |
|---|---|
| **Bloqueantes** | Inyección SQL (`productos.ts:12`), exposición de `stack` (`productos.ts:19`), falta de validación de parámetros (`productos.ts:9-10`), módulos inexistentes (`db`, `app`, `catalogo.css`) |
| **Incumplen `AGENTS.md`** | Uso de `any` (5 lugares), carrito fuera de Redux, CSS no modular, validación en la ruta, tests que no cubren el cambio |
| **Funcionales** | Dependencias del efecto, falta de carga, error y estado vacío, 404 ante una lista vacía, `key={i}`, paginación sin `ORDER BY` |
| **Tests** | Los cuatro tests copian la implementación actual; ninguno verifica una regla de negocio |

**Veredicto general:** no está listo para producción.

---

## 5. Reglas propuestas para `AGENTS.md`

Revisé las reglas actuales: TypeScript estricto sin `any`, nombres en español, carrito en Redux, validación en la ruta, dependencias acordadas y tests en cada cambio. Las dos reglas siguientes cubren huecos que esas reglas no tocan.

### Regla 1: Consultas parametrizadas y errores sin detalles internos
> Las consultas SQL usan siempre parámetros de `pg` (`$1`, `$2`, …) y columnas explícitas: nunca se interpolan valores en el texto de la consulta ni se usa `SELECT *`. Las consultas paginadas llevan `ORDER BY`. Ante un error, la API responde un mensaje genérico; `message` y `stack` se registran solo en el servidor.

**Previene:** la inyección SQL (`productos.ts:12`), la exposición de columnas, la paginación inestable y la fuga de `stack` (`productos.ts:19`). La regla actual de "validar parámetros" no alcanza, porque validar no reemplaza a parametrizar.

### Regla 2: Datos remotos con todos sus estados y tests de reglas
> Todo componente que pida datos maneja y muestra los estados `cargando`, `error` y `vacío`, y declara todas las dependencias de sus `useEffect` (sin desactivar `exhaustive-deps`). Las listas vacías se responden `200 []`. Los tests verifican reglas de negocio y contratos (códigos de respuesta, parámetros enviados, estados de la interfaz, acciones de Redux), no solo el camino feliz ni que "se llamó a una función".

**Previene:** el efecto con `[]` (`Catalogo.tsx:10-12`), la falta de carga, error y estado vacío, el 404 ante una lista vacía, y tests como `toHaveBeenCalled()` que solo copian la implementación. Complementa la regla "Todo cambio va con sus tests", que exige tener tests pero no dice qué tienen que verificar.
