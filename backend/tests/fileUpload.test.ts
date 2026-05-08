import { validateFile, MAX_FILE_SIZE, ALLOWED_MIME_TYPES } from '../src/utils/fileUpload';

describe('File Upload Validation Tests', () => {
  describe('validateFile function', () => {
    it('should return valid for PDF file', () => {
      const mockFile: any = {
        originalname: 'test-report.pdf',
        mimetype: 'application/pdf',
        size: 1024 * 1024
      };

      const result = validateFile(mockFile);
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should reject missing file', () => {
      const result = validateFile(null as any);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('请选择要上传的文件');
    });

    it('should reject unsupported file type', () => {
      const mockFile: any = {
        originalname: 'test-image.jpg',
        mimetype: 'image/jpeg',
        size: 1024 * 1024
      };

      const result = validateFile(mockFile);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('不支持的文件类型');
    });

    it('should reject file that is too large', () => {
      const largeSize = MAX_FILE_SIZE + 1024 * 1024;
      const mockFile: any = {
        originalname: 'large-report.pdf',
        mimetype: 'application/pdf',
        size: largeSize
      };

      const result = validateFile(mockFile);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('文件大小超出限制');
    });

    it('should accept file at exact max size limit', () => {
      const mockFile: any = {
        originalname: 'max-size-report.pdf',
        mimetype: 'application/pdf',
        size: MAX_FILE_SIZE
      };

      const result = validateFile(mockFile);
      expect(result.valid).toBe(true);
    });

    it('should accept file just under max size limit', () => {
      const mockFile: any = {
        originalname: 'just-under-report.pdf',
        mimetype: 'application/pdf',
        size: MAX_FILE_SIZE - 1024
      };

      const result = validateFile(mockFile);
      expect(result.valid).toBe(true);
    });

    it('should reject docx file type', () => {
      const mockFile: any = {
        originalname: 'test-report.docx',
        mimetype: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        size: 1024 * 1024
      };

      const result = validateFile(mockFile);
      expect(result.valid).toBe(false);
    });

    it('should reject txt file type', () => {
      const mockFile: any = {
        originalname: 'test-report.txt',
        mimetype: 'text/plain',
        size: 1024 * 1024
      };

      const result = validateFile(mockFile);
      expect(result.valid).toBe(false);
    });

    it('should include file size in error message', () => {
      const largeSize = MAX_FILE_SIZE + 1024 * 1024 * 5;
      const mockFile: any = {
        originalname: 'huge-report.pdf',
        mimetype: 'application/pdf',
        size: largeSize
      };

      const result = validateFile(mockFile);
      const maxSizeMB = MAX_FILE_SIZE / (1024 * 1024);
      expect(result.error).toContain(maxSizeMB.toFixed(2));
    });

    it('should include allowed mime types in error message', () => {
      const mockFile: any = {
        originalname: 'test-image.png',
        mimetype: 'image/png',
        size: 1024 * 1024
      };

      const result = validateFile(mockFile);
      expect(result.error).toContain(ALLOWED_MIME_TYPES.join(', '));
    });
  });

  describe('Constants validation', () => {
    it('MAX_FILE_SIZE should be a number', () => {
      expect(typeof MAX_FILE_SIZE).toBe('number');
      expect(MAX_FILE_SIZE).toBeGreaterThan(0);
    });

    it('ALLOWED_MIME_TYPES should be an array', () => {
      expect(Array.isArray(ALLOWED_MIME_TYPES)).toBe(true);
      expect(ALLOWED_MIME_TYPES.length).toBeGreaterThan(0);
    });

    it('ALLOWED_MIME_TYPES should include application/pdf', () => {
      expect(ALLOWED_MIME_TYPES).toContain('application/pdf');
    });
  });

  describe('Edge cases', () => {
    it('should handle zero byte file', () => {
      const mockFile: any = {
        originalname: 'empty.pdf',
        mimetype: 'application/pdf',
        size: 0
      };

      const result = validateFile(mockFile);
      expect(result.valid).toBe(true);
    });

    it('should handle file with special characters in name', () => {
      const mockFile: any = {
        originalname: '报告_测试@#$%.pdf',
        mimetype: 'application/pdf',
        size: 1024
      };

      const result = validateFile(mockFile);
      expect(result.valid).toBe(true);
    });

    it('should handle very small PDF file', () => {
      const mockFile: any = {
        originalname: 'tiny.pdf',
        mimetype: 'application/pdf',
        size: 1
      };

      const result = validateFile(mockFile);
      expect(result.valid).toBe(true);
    });

    it('should handle mime type with case variation', () => {
      const mockFile: any = {
        originalname: 'test.pdf',
        mimetype: 'Application/PDF',
        size: 1024
      };

      const result = validateFile(mockFile);
      expect(result.valid).toBe(false);
    });
  });

  describe('Input validation combinations', () => {
    it('should reject file that is both wrong type and too large', () => {
      const mockFile: any = {
        originalname: 'test.jpg',
        mimetype: 'image/jpeg',
        size: MAX_FILE_SIZE + 1024 * 1024
      };

      const result = validateFile(mockFile);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('不支持的文件类型');
    });
  });
});
