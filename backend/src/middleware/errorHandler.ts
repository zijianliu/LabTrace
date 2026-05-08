import { Request, Response, NextFunction } from 'express';

export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = statusCode < 500;
    Error.captureStackTrace(this, this.constructor);
  }
}

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) {
  console.error('Error:', err);

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      statusCode: err.statusCode
    });
  }

  if (err.message.includes('Validation')) {
    return res.status(400).json({
      error: '参数验证失败',
      message: err.message
    });
  }

  if (err.message.includes('Unique constraint')) {
    return res.status(409).json({
      error: '数据冲突',
      message: '记录已存在'
    });
  }

  if (err.message.includes('File too large')) {
    return res.status(413).json({
      error: '文件过大',
      message: '上传的文件大小超出限制'
    });
  }

  if (err.message.includes('不支持的文件类型')) {
    return res.status(415).json({
      error: '不支持的文件类型',
      message: err.message
    });
  }

  return res.status(500).json({
    error: '服务器内部错误',
    message: process.env.NODE_ENV === 'development' ? err.message : '请稍后重试'
  });
}

export function notFoundHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  res.status(404).json({
    error: '资源不存在',
    message: `请求的路径 ${req.method} ${req.path} 不存在`
  });
}
