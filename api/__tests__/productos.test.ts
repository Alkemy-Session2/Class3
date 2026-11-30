import request from 'supertest';
import { app } from '../app';
import { db } from '../db';

jest.mock('../db');

test('GET /productos devuelve 200', async () => {
  (db.query as jest.Mock).mockResolvedValue({ rows: [{ id: 1, nombre: 'Queso de cabra' }] });
  const res = await request(app).get('/productos?coop=3');
  expect(res.status).toBe(200);
});

test('GET /productos llama a la base', async () => {
  (db.query as jest.Mock).mockResolvedValue({ rows: [] });
  await request(app).get('/productos?coop=3');
  expect(db.query).toHaveBeenCalled();
});
