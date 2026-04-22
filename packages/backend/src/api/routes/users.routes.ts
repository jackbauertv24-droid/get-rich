import { Router, Request, Response } from 'express';
import { userService } from '../../core/user/user.service';
import { authMiddleware } from '../middleware/auth.middleware';

export const usersRouter = Router();

usersRouter.get('/me', authMiddleware, (req: Request, res: Response) => {
  const profile = userService.getProfile(req.user!.id);
  res.json(profile);
});

usersRouter.patch('/me', authMiddleware, (req: Request, res: Response) => {
  const { displayName, username } = req.body;
  const profile = userService.updateProfile(req.user!.id, { displayName, username });
  res.json(profile);
});
