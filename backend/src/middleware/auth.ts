import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { supabase } from '../lib/supabase';
import type { AuthRequest } from '../types';

const JWT_SECRET = process.env.SUPABASE_JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('Missing SUPABASE_JWT_SECRET environment variable');
}

export async function authenticate(
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next({ status: 401, message: 'Missing or invalid authorization header' });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET!) as {
      sub: string;
      email: string;
      app_metadata?: { role?: string };
      user_metadata?: { full_name?: string };
    };

    let role = decoded.app_metadata?.role;
    let fullName = decoded.user_metadata?.full_name || '';

    // If role not in token, query profiles table
    if (!role) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role, full_name')
        .eq('id', decoded.sub)
        .single();

      if (profile) {
        role = profile.role;
        fullName = profile.full_name || fullName;
      }
    }

    req.user = {
      id: decoded.sub,
      email: decoded.email,
      role: (role as 'patient' | 'doctor' | 'admin') || 'patient',
      full_name: fullName,
    };

    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      next({ status: 401, message: 'Token expired' });
    } else if (err instanceof jwt.JsonWebTokenError) {
      next({ status: 401, message: 'Invalid token' });
    } else {
      next(err);
    }
  }
}
