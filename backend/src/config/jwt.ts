import jwt, { SignOptions } from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

interface TokenPayload {
  id: number;
  email: string;
  rol_acceso: 'Admin' | 'Supervisor' | 'Guarda';
  empleado_id: number;
}

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET && process.env.NODE_ENV === 'production') {
  throw new Error('JWT_SECRET es obligatorio en producción');
}

const SECRET = JWT_SECRET || 'default_secret';

export const generateToken = (payload: TokenPayload): string => {
  const options: SignOptions = {
    expiresIn: (process.env.JWT_EXPIRATION || '24h') as SignOptions['expiresIn']
  };
  return jwt.sign(payload, SECRET, options);
};

export const verifyToken = (token: string): TokenPayload => {
  return jwt.verify(token, SECRET) as TokenPayload;
};
