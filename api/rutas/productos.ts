import { Router } from 'express';
import { db } from '../db';

const router = Router();

// GET /productos?coop=3&pagina=1
router.get('/productos', async (req, res) => {
  try {
    const coop = req.query.coop;
    const pagina = Number(req.query.pagina) || 1;
    const resultado = await db.query(
      `SELECT * FROM productos WHERE cooperativa_id = ${coop} LIMIT 20 OFFSET ${(pagina - 1) * 20}`
    );
    if (resultado.rows.length === 0) {
      return res.status(404).json({ error: 'No hay productos' });
    }
    res.json(resultado.rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message, stack: error.stack });
  }
});

export default router;
