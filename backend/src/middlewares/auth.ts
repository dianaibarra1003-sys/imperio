import { Response, NextFunction } from 'express';
import { verifyToken } from '../config/jwt';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        email: string;
        rol_acceso: 'Admin' | 'Supervisor' | 'Guarda';
        empleado_id: number;
      };
    }
  }
}

export const authMiddleware = (req: any, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Token no proporcionado' });
  }

  try {
    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido' });
  }
};

export const requireRole = (roles: string[]) => {
  return (req: any, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.rol_acceso)) {
      return res.status(403).json({ error: 'Acceso denegado' });
    }
    next();
  };
};
