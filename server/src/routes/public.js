import { Router } from 'express';
import { all, get } from '../db/index.js';
import { menu as mapMenu, storeSettings } from '../mappers.js';
import { ah, notFound } from '../errors.js';

const router = Router();

router.get(
  '/home',
  ah(async (_req, res) => {
    const menus = all(
      `SELECT * FROM menus WHERE is_available = 1
        ORDER BY is_best_seller DESC, category ASC, name ASC`,
    ).map(mapMenu);
    const settings = storeSettings(get('SELECT * FROM store_settings WHERE id = 1'));

    const categories = [...new Set(menus.map((item) => item.category))];
    res.json({ menus, categories, settings });
  }),
);

router.get(
  '/menus',
  ah(async (_req, res) => {
    const menus = all('SELECT * FROM menus WHERE is_available = 1 ORDER BY is_best_seller DESC, category, name').map(
      mapMenu,
    );
    res.json({ menus });
  }),
);

router.get(
  '/menus/:id',
  ah(async (req, res) => {
    const row = get('SELECT * FROM menus WHERE id = ? AND is_available = 1', [req.params.id]);
    if (!row) throw notFound('Menu tidak tersedia.');
    res.json({ menu: mapMenu(row) });
  }),
);

export default router;
