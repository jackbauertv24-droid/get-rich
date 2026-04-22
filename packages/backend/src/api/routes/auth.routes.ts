import { Router, Request, Response } from 'express';
import passport from 'passport';
import { authService } from '../../core/auth/auth.service';
import { validateRegister, validateLogin } from '../validators/auth.validators';
import { createLogger } from '../../utils/logger';
import { asyncHandler } from '../middleware/async.middleware';

const logger = createLogger('AuthRoutes');
export const authRouter = Router();

authRouter.post('/register', validateRegister, asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.registerWithEmail(req.body);
  res.status(201).json({
    user: {
      id: result.user.id,
      email: result.user.email,
      username: result.user.username,
      displayName: result.user.displayName,
      role: result.user.role,
      pointBalance: result.user.pointBalance,
    },
    token: result.token,
  });
}));

authRouter.post('/login', validateLogin, asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.loginWithEmail(req.body);
  res.json({
    user: {
      id: result.user.id,
      email: result.user.email,
      username: result.user.username,
      displayName: result.user.displayName,
      role: result.user.role,
      pointBalance: result.user.pointBalance,
    },
    token: result.token,
  });
}));

authRouter.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

interface GoogleProfile {
  id: string;
  displayName: string;
  emails: Array<{ value: string }>;
}

authRouter.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/login' }),
  asyncHandler(async (req: Request, res: Response) => {
    const googleProfile = req.user as unknown as GoogleProfile;
    const result = await authService.handleGoogleOAuth(googleProfile);
    const redirectUrl = `${process.env.WEB_URL || 'http://localhost:5173'}/auth/callback?token=${result.token}`;
    res.redirect(redirectUrl);
  })
);

authRouter.post('/logout', (_req: Request, res: Response) => {
  res.json({ message: 'Logged out successfully' });
});
