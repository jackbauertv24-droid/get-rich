import { Router, Request, Response } from 'express';
import { itemService, inventoryService } from '../../core/items/item.service';
import { authMiddleware } from '../middleware/auth.middleware';
import { adminMiddleware } from '../middleware/admin.middleware';
import { queryInt, param } from '../utils';

export const itemsRouter = Router();

itemsRouter.get('/', (req: Request, res: Response) => {
  const items = itemService.getAll({
    limit: queryInt(req, 'limit'),
    offset: queryInt(req, 'offset'),
  });
  res.json(items);
});

itemsRouter.get('/:id', (req: Request, res: Response) => {
  const item = itemService.getById(param(req, 'id'));
  res.json(item);
});

itemsRouter.post('/', authMiddleware, adminMiddleware, (req: Request, res: Response) => {
  const item = itemService.create(req.body);
  res.status(201).json(item);
});

itemsRouter.patch('/:id', authMiddleware, adminMiddleware, (req: Request, res: Response) => {
  const item = itemService.update(param(req, 'id'), req.body);
  res.json(item);
});

itemsRouter.delete('/:id', authMiddleware, adminMiddleware, (req: Request, res: Response) => {
  itemService.delete(param(req, 'id'));
  res.status(204).send();
});

itemsRouter.get('/inventory/me', authMiddleware, (req: Request, res: Response) => {
  const inventory = inventoryService.getUserInventory(req.user!.id);
  res.json(inventory);
});
