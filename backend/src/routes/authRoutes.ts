import { Router, Request, Response, NextFunction } from 'express';
import { authenticateToken, requireRoles } from '../middleware/auth';
import { authValidators } from '../middleware/validation';
import { authService } from '../services/authService';
import { AuthenticatedRequest, UserRole } from '../types';

const router = Router();

router.post(
  '/login',
  authValidators.login,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { username, password } = req.body;
      const result = await authService.login(username, password);
      
      res.json({
        success: true,
        data: {
          user: {
            id: result.user.id,
            username: result.user.username,
            role: result.user.role,
            name: result.user.name
          },
          token: result.token
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  '/me',
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: '未授权' });
      }
      
      const user = await authService.getCurrentUser(req.user.userId);
      
      res.json({
        success: true,
        data: user
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  '/users',
  authenticateToken,
  requireRoles(UserRole.ADMIN),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const users = await authService.findAll();
      
      res.json({
        success: true,
        data: users
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
