import { Router, Request, Response, NextFunction } from 'express';
import { authenticateToken, requireRoles } from '../middleware/auth';
import { sampleValidators } from '../middleware/validation';
import { sampleService } from '../services/sampleService';
import { AuthenticatedRequest, UserRole, SampleFilterParams, CreateSampleInput, UpdateSampleInput } from '../types';

const router = Router();

router.get(
  '/',
  authenticateToken,
  sampleValidators.filter,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const params: SampleFilterParams = {
        status: req.query.status as any,
        sampleType: req.query.sampleType as any,
        priority: req.query.priority as any,
        testItems: req.query.testItems as string,
        submissionUnit: req.query.submissionUnit as string,
        expectedCompleteAtFrom: req.query.expectedCompleteAtFrom as string,
        expectedCompleteAtTo: req.query.expectedCompleteAtTo as string,
        search: req.query.search as string,
        page: req.query.page ? parseInt(req.query.page as string, 10) : undefined,
        pageSize: req.query.pageSize ? parseInt(req.query.pageSize as string, 10) : undefined
      };
      
      const result = await sampleService.findAll(params);
      
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  '/:id',
  authenticateToken,
  sampleValidators.idParam,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const sample = await sampleService.findById(id);
      
      if (!sample) {
        return res.status(404).json({
          success: false,
          error: '样本不存在'
        });
      }
      
      res.json({
        success: true,
        data: sample
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/',
  authenticateToken,
  sampleValidators.create,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: '未授权' });
      }
      
      const data: CreateSampleInput = req.body;
      const sample = await sampleService.create(data, req.user.userId);
      
      res.status(201).json({
        success: true,
        data: sample
      });
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  '/:id',
  authenticateToken,
  sampleValidators.idParam,
  sampleValidators.update,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: '未授权' });
      }
      
      const { id } = req.params;
      const data: UpdateSampleInput = req.body;
      
      const canEdit = await sampleService.canEditSample(id, req.user.userId, req.user.role);
      if (!canEdit) {
        return res.status(403).json({
          success: false,
          error: '您没有权限编辑该样本'
        });
      }
      
      const sample = await sampleService.update(id, data, req.user.userId);
      
      res.json({
        success: true,
        data: sample
      });
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  '/:id',
  authenticateToken,
  requireRoles(UserRole.ADMIN),
  sampleValidators.idParam,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: '未授权' });
      }
      
      const { id } = req.params;
      await sampleService.delete(id, req.user.userId);
      
      res.json({
        success: true,
        message: '样本已删除'
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/:id/transition',
  authenticateToken,
  sampleValidators.idParam,
  sampleValidators.statusTransition,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: '未授权' });
      }
      
      const { id } = req.params;
      const { newStatus, responsibleTesterId } = req.body;
      
      const sample = await sampleService.transitionStatus(
        id,
        newStatus,
        req.user.userId,
        req.user.role,
        responsibleTesterId
      );
      
      res.json({
        success: true,
        data: sample
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  '/:id/allowed-transitions',
  authenticateToken,
  sampleValidators.idParam,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: '未授权' });
      }
      
      const { id } = req.params;
      const allowedTransitions = await sampleService.getAllowedTransitionsForUser(
        id,
        req.user.role
      );
      
      res.json({
        success: true,
        data: allowedTransitions
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
