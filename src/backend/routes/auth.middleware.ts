import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Mở rộng interface Request của Express để chứa thông tin user sau khi giải mã token
export interface AuthRequest extends Request {
  user?: any;
}

/**
 * Middleware: Kiểm tra Token hợp lệ
 */
export const verifyToken = (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    // Lấy token từ header Authorization (Format: "Bearer <token>")
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Chưa cung cấp token xác thực' });
    }

    const token = authHeader.split(' ')[1];
    
    // Giải mã token (Sử dụng secret key giống hệt trong auth.service.ts)
    const secretKey = process.env.JWT_SECRET || 'dev_secret_key';
    const decoded = jwt.verify(token, secretKey);
    
    // Gắn thông tin user vào request để các route sau có thể sử dụng (ví dụ: req.user.id)
    req.user = decoded;
    
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Token không hợp lệ hoặc đã hết hạn' });
  }
};

/**
 * Middleware: Kiểm tra quyền (Role) của người dùng
 */
export const requireRole = (role: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    // Cần phải chạy qua verifyToken trước thì mới có req.user
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Yêu cầu xác thực' });
    }

    // Kiểm tra xem role của user trong token có khớp với role yêu cầu không
    if (req.user.role !== role) {
      return res.status(403).json({ 
        success: false, 
        message: 'Bạn không có quyền truy cập tính năng này' 
      });
    }

    next();
  };
};