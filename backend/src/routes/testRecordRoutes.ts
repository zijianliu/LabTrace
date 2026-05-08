import { Router, Response, NextFunction } from 'express';
import { authenticateToken, requireRoles } from '../middleware/auth';
import { testRecordValidators } from '../middleware/validation';
import { testRecordService } from '../services/testRecordService';
import { AuthenticatedRequest, UserRole, CreateTestRecordInput } from '../types';

const router = Router();

router.get(
  '/sample/:sampleId',
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { sampleId } = req.params;
      const testRecords = await testRecordService.findBySampleId(sampleId);
      
      res.json({
        success: true,
        data: testRecords
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  '/:id',
  authenticateToken,
  testRecordValidators.idParam,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const testRecord = await testRecordService.findById(id);
      
      if (!testRecord) {
        return res.status(404).json({
          success: false,
          error: '检测记录不存在'
        });
      }
      
      res.json({
        success: true,
        data: testRecord
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/',
  authenticateToken,
  testRecordValidators.create,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: '未授权' });
      }
      
      const data: CreateTestRecordInput = req.body;
      const testRecord = await testRecordService.create(
        data,
        req.user.userId,
        req.user.role
      );
      
      res.status(201).json({
        success: true,
        data: testRecord
      });
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  '/:id',
  authenticateToken,
  testRecordValidators.idParam,
  testRecordValidators.update,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: '未授权' });
      }
      
      const { id } = req.params;
      const data: Partial<CreateTestRecordInput> = req.body;
      const testRecord = await testRecordService.update(
        id,
        data,
        req.user.userId,
        req.user.role
      );
      
      res.json({
        success: true,
        data: testRecord
      });
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  '/:id',
  authenticateToken,
  testRecordValidators.idParam,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: '未授权' });
      }
      
      const { id } = req.params;
      await testRecordService.delete(id, req.user.userId, req.user.role);
      
      res.json({
        success: true,
        message: '检测记录已删除'
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
