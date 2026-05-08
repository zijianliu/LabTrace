import { Request, Response, NextFunction } from 'express';
import { body, query, param, validationResult } from 'express-validator';
import {
  SampleStatusValues,
  SampleTypeValues,
  PriorityValues,
  UserRoleValues,
  ReportStatusValues
} from '../types';

export function validate(req: Request, res: Response, next: NextFunction) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: '参数验证失败',
      errors: errors.array().map(e => ({
        field: 'param' in e ? e.param : 'unknown',
        message: e.msg
      }))
    });
  }
  next();
}

export const sampleValidators = {
  create: [
    body('sampleCode')
      .notEmpty().withMessage('样本编号不能为空')
      .isString().withMessage('样本编号必须是字符串')
      .isLength({ min: 1, max: 50 }).withMessage('样本编号长度应在1-50个字符之间'),
    
    body('sampleName')
      .notEmpty().withMessage('样本名称不能为空')
      .isString().withMessage('样本名称必须是字符串')
      .isLength({ min: 1, max: 100 }).withMessage('样本名称长度应在1-100个字符之间'),
    
    body('sampleType')
      .notEmpty().withMessage('样本类型不能为空')
      .isIn(SampleTypeValues).withMessage('无效的样本类型'),
    
    body('submissionUnit')
      .notEmpty().withMessage('送检单位不能为空')
      .isString().withMessage('送检单位必须是字符串'),
    
    body('submitter')
      .notEmpty().withMessage('送检人不能为空')
      .isString().withMessage('送检人必须是字符串'),
    
    body('testItems')
      .notEmpty().withMessage('检测项目不能为空')
      .isString().withMessage('检测项目必须是字符串'),
    
    body('priority')
      .optional()
      .isIn(PriorityValues).withMessage('无效的优先级'),
    
    body('expectedCompleteAt')
      .optional()
      .isISO8601().withMessage('预计完成时间必须是有效的ISO日期格式'),
    
    validate
  ],

  update: [
    body('sampleName')
      .optional()
      .isString().withMessage('样本名称必须是字符串')
      .isLength({ min: 1, max: 100 }).withMessage('样本名称长度应在1-100个字符之间'),
    
    body('sampleType')
      .optional()
      .isIn(SampleTypeValues).withMessage('无效的样本类型'),
    
    body('submissionUnit')
      .optional()
      .isString().withMessage('送检单位必须是字符串'),
    
    body('submitter')
      .optional()
      .isString().withMessage('送检人必须是字符串'),
    
    body('testItems')
      .optional()
      .isString().withMessage('检测项目必须是字符串'),
    
    body('priority')
      .optional()
      .isIn(PriorityValues).withMessage('无效的优先级'),
    
    body('expectedCompleteAt')
      .optional()
      .isISO8601().withMessage('预计完成时间必须是有效的ISO日期格式'),
    
    validate
  ],

  filter: [
    query('status')
      .optional()
      .isIn(SampleStatusValues).withMessage('无效的样本状态'),
    
    query('sampleType')
      .optional()
      .isIn(SampleTypeValues).withMessage('无效的样本类型'),
    
    query('priority')
      .optional()
      .isIn(PriorityValues).withMessage('无效的优先级'),
    
    query('page')
      .optional()
      .isInt({ min: 1 }).withMessage('页码必须是大于0的整数'),
    
    query('pageSize')
      .optional()
      .isInt({ min: 1, max: 100 }).withMessage('每页数量必须是1-100之间的整数'),
    
    validate
  ],

  statusTransition: [
    body('newStatus')
      .notEmpty().withMessage('新状态不能为空')
      .isIn(SampleStatusValues).withMessage('无效的样本状态'),
    
    body('responsibleTesterId')
      .optional()
      .isUUID().withMessage('责任人ID必须是有效的UUID'),
    
    validate
  ],

  idParam: [
    param('id')
      .notEmpty().withMessage('样本ID不能为空')
      .isUUID().withMessage('样本ID必须是有效的UUID'),
    
    validate
  ]
};

export const testRecordValidators = {
  create: [
    body('sampleId')
      .notEmpty().withMessage('样本ID不能为空')
      .isUUID().withMessage('样本ID必须是有效的UUID'),
    
    body('testItem')
      .notEmpty().withMessage('检测项目不能为空')
      .isString().withMessage('检测项目必须是字符串'),
    
    body('testResult')
      .notEmpty().withMessage('检测结果不能为空')
      .isString().withMessage('检测结果必须是字符串'),
    
    body('testMethod')
      .optional()
      .isString().withMessage('检测方法必须是字符串'),
    
    body('remark')
      .optional()
      .isString().withMessage('备注必须是字符串'),
    
    validate
  ],

  update: [
    body('testItem')
      .optional()
      .isString().withMessage('检测项目必须是字符串'),
    
    body('testResult')
      .optional()
      .isString().withMessage('检测结果必须是字符串'),
    
    body('testMethod')
      .optional()
      .isString().withMessage('检测方法必须是字符串'),
    
    body('remark')
      .optional()
      .isString().withMessage('备注必须是字符串'),
    
    validate
  ],

  idParam: [
    param('id')
      .notEmpty().withMessage('检测记录ID不能为空')
      .isUUID().withMessage('检测记录ID必须是有效的UUID'),
    
    validate
  ]
};

export const reviewValidators = {
  create: [
    body('sampleId')
      .notEmpty().withMessage('样本ID不能为空')
      .isUUID().withMessage('样本ID必须是有效的UUID'),
    
    body('isPassed')
      .notEmpty().withMessage('复核结果不能为空')
      .isBoolean().withMessage('复核结果必须是布尔值'),
    
    body('reason')
      .optional()
      .isString().withMessage('原因必须是字符串'),
    
    validate
  ]
};

export const reportValidators = {
  create: [
    body('sampleId')
      .notEmpty().withMessage('样本ID不能为空')
      .isUUID().withMessage('样本ID必须是有效的UUID'),
    
    body('conclusion')
      .optional()
      .isString().withMessage('检测结论必须是字符串'),
    
    body('resultSummary')
      .optional()
      .isString().withMessage('结果摘要必须是字符串'),
    
    validate
  ],

  idParam: [
    param('id')
      .notEmpty().withMessage('报告ID不能为空')
      .isUUID().withMessage('报告ID必须是有效的UUID'),
    
    validate
  ]
};

export const authValidators = {
  login: [
    body('username')
      .notEmpty().withMessage('用户名不能为空')
      .isString().withMessage('用户名必须是字符串'),
    
    body('password')
      .notEmpty().withMessage('密码不能为空')
      .isString().withMessage('密码必须是字符串'),
    
    validate
  ]
};

export const aiValidators = {
  interpret: [
    body('sampleId')
      .notEmpty().withMessage('样本ID不能为空')
      .isUUID().withMessage('样本ID必须是有效的UUID'),
    
    validate
  ]
};
