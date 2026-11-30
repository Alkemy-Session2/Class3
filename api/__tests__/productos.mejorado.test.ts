import request from 'supertest';
import { app } from '../app';
import { db } from '../db';

jest.mock('../db', () => ({ db: { query: jest.fn() } }));

const consultaSimulada = db.query as unknown as jest.Mock;

const productosDePrueba = [
  { id: 1, nombre: 'Queso de cabra', precio: 3500, foto: '/fotos/queso.jpg' },
  { id: 2, nombre: 'Poncho de llama', precio: 45000, foto: '/fotos/poncho.jpg' },
];

beforeEach(() => {
  jest.clearAllMocks();
});

describe('GET /api/productos · casos válidos', () => {
  test('devuelve 200 con los productos de la cooperativa', async () => {
    consultaSimulada.mockResolvedValue({ rows: productosDePrueba });

    const respuesta = await request(app).get('/api/productos?coop=3');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual(productosDePrueba);
  });

  test('una cooperativa sin productos devuelve 200 con lista vacía (no 404)', async () => {
    consultaSimulada.mockResolvedValue({ rows: [] });

    const respuesta = await request(app).get('/api/productos?coop=3');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([]);
  });

  test('la consulta es parametrizada: el valor de coop no va dentro del SQL', async () => {
    consultaSimulada.mockResolvedValue({ rows: [] });

    await request(app).get('/api/productos?coop=3');

    expect(consultaSimulada).toHaveBeenCalledTimes(1);
    const [sql, parametros] = consultaSimulada.mock.calls[0] as [string, unknown[]];
    expect(sql).toMatch(/cooperativa_id\s*=\s*\$1/);
    expect(sql).not.toMatch(/cooperativa_id\s*=\s*3/);
    expect(parametros).toEqual(expect.arrayContaining([3]));
  });

  test('la consulta paginada tiene un orden estable', async () => {
    consultaSimulada.mockResolvedValue({ rows: [] });

    await request(app).get('/api/productos?coop=3&pagina=2');

    const [sql] = consultaSimulada.mock.calls[0] as [string];
    expect(sql).toMatch(/ORDER BY/i);
  });
});

describe('GET /api/productos · validación de parámetros', () => {
  test.each([
    ['sin coop', '/api/productos'],
    ['coop no numérico', '/api/productos?coop=abc'],
    ['intento de inyección SQL', '/api/productos?coop=1%20OR%201%3D1'],
    ['coop negativo', '/api/productos?coop=-3'],
    ['pagina negativa', '/api/productos?coop=3&pagina=-1'],
    ['pagina decimal', '/api/productos?coop=3&pagina=1.5'],
  ])('%s → 400 y no consulta la base', async (_caso, url) => {
    const respuesta = await request(app).get(url);

    expect(respuesta.status).toBe(400);
    expect(consultaSimulada).not.toHaveBeenCalled();
  });
});

describe('GET /api/productos · errores', () => {
  test('si falla la base devuelve 500 sin exponer detalles internos', async () => {
    consultaSimulada.mockRejectedValue(new Error('relation "productos_secretos" does not exist'));

    const respuesta = await request(app).get('/api/productos?coop=3');

    expect(respuesta.status).toBe(500);
    expect(respuesta.body).not.toHaveProperty('stack');
    expect(JSON.stringify(respuesta.body)).not.toContain('productos_secretos');
  });
});
