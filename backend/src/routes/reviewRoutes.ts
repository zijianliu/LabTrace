import { Router, Response, NextFunction } from 'express';
import { authenticateToken, requireRoles } from '../middleware/auth';
import { reviewValidators } from '../middleware/validation';
import { reviewService } from '../services/reviewService';
import { AuthenticatedRequest, UserRole, CreateReviewInput } from '../types';

const router = Router();

router.get(
  '/pending',
  authenticateToken,
  requireRoles(UserRole.ADMIN, UserRole.REVIEWER),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: '未授权' });
      }
      
      const samples = await reviewService.findPendingReviews(
        req.user.userId,
        req.user.role
      );
      
      res.json({
        success: true,
        data: samples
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
      const reviewRecords = await reviewService.findBySampleId(sampleId);
      
      res.json({
        success: true,
        data: reviewRecords
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  '/:id',
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const reviewRecord = await reviewService.findById(id);
      
      if (!reviewRecord) {
        return res.status(404).json({
          success: false,
          error: '复核记录不存在'
        });
      }
      
      res.json({
        success: true,
        data: reviewRecord
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/',
  authenticateToken,
  requireRoles(UserRole.ADMIN, UserRole.REVIEWER),
  reviewValidators.create,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: '未授权' });
      }
      
      const data: CreateReviewInput = req.body;
      const reviewRecord = await reviewService.createReview(
        data,
        req.user.userId,
        req.user.role
      );
      
      res.status(201).json({
        success: true,
        data: reviewRecord
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
