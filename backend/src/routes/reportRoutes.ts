import { Router, Response, NextFunction } from 'express';
import { authenticateToken, requireRoles } from '../middleware/auth';
import { reportValidators } from '../middleware/validation';
import { reportService } from '../services/reportService';
import { upload } from '../utils/fileUpload';
import { AuthenticatedRequest, UserRole, CreateReportInput } from '../types';

const router = Router();

router.get(
  '/sample/:sampleId',
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { sampleId } = req.params;
      const reports = await reportService.findBySampleId(sampleId);
      
      res.json({
        success: true,
        data: reports
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  '/:id',
  authenticateToken,
  reportValidators.idParam,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const report = await reportService.findById(id);
      
      if (!report) {
        return res.status(404).json({
          success: false,
          error: '报告不存在'
        });
      }
      
      res.json({
        success: true,
        data: report
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/',
  authenticateToken,
  reportValidators.create,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: '未授权' });
      }
      
      const data: CreateReportInput = req.body;
      const report = await reportService.create(
        data,
        req.user.userId,
        req.user.role
      );
      
      res.status(201).json({
        success: true,
        data: report
      });
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  '/:id',
  authenticateToken,
  reportValidators.idParam,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: '未授权' });
      }
      
      const { id } = req.params;
      const data: Partial<CreateReportInput> = req.body;
      const report = await reportService.update(
        id,
        data,
        req.user.userId,
        req.user.role
      );
      
      res.json({
        success: true,
        data: report
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/:id/publish',
  authenticateToken,
  requireRoles(UserRole.ADMIN, UserRole.REVIEWER),
  reportValidators.idParam,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: '未授权' });
      }
      
      const { id } = req.params;
      const report = await reportService.publish(
        id,
        req.user.userId,
        req.user.role
      );
      
      res.json({
        success: true,
        data: report
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/:id/cancel',
  authenticateToken,
  requireRoles(UserRole.ADMIN),
  reportValidators.idParam,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: '未授权' });
      }
      
      const { id } = req.params;
      const report = await reportService.cancel(
        id,
        req.user.userId,
        req.user.role
      );
      
      res.json({
        success: true,
        data: report
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/:id/attachment',
  authenticateToken,
  upload.single('file'),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: '未授权' });
      }
      
      const { id } = req.params;
      const file = req.file;
      
      if (!file) {
        return res.status(400).json({
          success: false,
          error: '请选择要上传的文件'
        });
      }
      
      const report = await reportService.uploadAttachment(
        id,
        file,
        req.user.userId,
        req.user.role
      );
      
      res.json({
        success: true,
        data: report
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
