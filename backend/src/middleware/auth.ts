/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import jwksRsa from 'jwks-rsa';
import { supabase } from '../lib/supabase';
import type { AuthRequest } from '../types';

const SUPABASE_URL = process.env.SUPABASE_URL!;
const JWKS_URI = process.env.SUPABASE_JWKS_URL || `${SUPABASE_URL}/auth/v1/.well-known/jwks.json`;

const jwksClient = jwksRsa({
  jwksUri: JWKS_URI,
  cache: true,
  cacheMaxAge: 600000, // 10 minutes
  rateLimit: true,
});

function getKey(header: jwt.JwtHeader, callback: jwt.SigningKeyCallback) {
  if (!header.kid) {
    callback(new Error('No kid in JWT header'));
    return;
  }
  jwksClient.getSigningKey(header.kid, (err, key) => {
    if (err) {
      callback(err);
      return;
    }
    const signingKey = key?.getPublicKey();
    callback(null, signingKey);
  });
}

function verifyToken(token: string): Promise<jwt.JwtPayload> {
  return new Promise((resolve, reject) => {
    jwt.verify(token, getKey, { algorithms: ['ES256', 'RS256'] }, (err, decoded) => {
      if (err) reject(err);
      else resolve(decoded as jwt.JwtPayload);
    });
  });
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
    const decoded = await verifyToken(token);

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
      id: decoded.sub!,
      email: decoded.email || '',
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
      next({ status: 401, message: 'Authentication failed' });
    }
  }
}
