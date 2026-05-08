import { Router, Response, NextFunction } from 'express';
import { authenticateToken } from '../middleware/auth';
import { aiValidators } from '../middleware/validation';
import { aiService } from '../services/aiService';
import { AuthenticatedRequest } from '../types';

const router = Router();

router.post(
  '/interpret',
  authenticateToken,
  aiValidators.interpret,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: '未授权' });
      }
      
      const { sampleId } = req.body;
      const interpretation = await aiService.interpretSample(
        sampleId,
        req.user.userId,
        req.user.role
      );
      
      res.json({
        success: true,
        data: interpretation
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  '/sample/:sampleId',
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { sampleId } = req.params;
      const interpretations = await aiService.findBySampleId(sampleId);
      
      res.json({
        success: true,
        data: interpretations
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  '/sample/:sampleId/latest',
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { sampleId } = req.params;
      const interpretation = await aiService.findLatestBySampleId(sampleId);
      
      res.json({
        success: true,
        data: interpretation
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
