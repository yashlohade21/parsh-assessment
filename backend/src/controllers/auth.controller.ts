/**
 * Copyright (c) 2026 Yash Lohade. All rights reserved.
 * Unauthorized copying or distribution is strictly prohibited.
 */

import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { supabase } from '../lib/supabase';
import type { AuthRequest } from '../types';

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  full_name: z.string().min(1, 'Full name is required'),
  phone: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, 'Password is required'),
});

export async function signup(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = signupSchema.parse(req.body);

    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: body.email,
      password: body.password,
      email_confirm: true,
      user_metadata: { full_name: body.full_name },
      app_metadata: { role: 'patient' },
    });

    if (authError) {
      next({ status: 400, message: authError.message });
      return;
    }

    // Create profile record
    const { error: profileError } = await supabase.from('profiles').insert({
      id: authData.user.id,
      full_name: body.full_name,
      phone: body.phone || null,
      role: 'patient',
    });

    if (profileError) {
      console.error('Profile creation error:', profileError);
    }

    // Generate a session for the new user
    const { data: session, error: sessionError } = await supabase.auth.admin.generateLink({
      type: 'magiclink',
      email: body.email,
    });

    // Sign in the user to get tokens
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: body.email,
      password: body.password,
    });

    if (signInError) {
      // User created but couldn't sign in automatically
      res.status(201).json({
        message: 'Account created successfully. Please log in.',
        user: {
          id: authData.user.id,
          email: body.email,
          full_name: body.full_name,
          role: 'patient',
        },
      });
      return;
    }

    res.status(201).json({
      message: 'Account created successfully',
      user: {
        id: authData.user.id,
        email: body.email,
        full_name: body.full_name,
        role: 'patient',
      },
      session: {
        access_token: signInData.session?.access_token,
        refresh_token: signInData.session?.refresh_token,
        expires_at: signInData.session?.expires_at,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = loginSchema.parse(req.body);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: body.email,
      password: body.password,
    });

    if (error) {
      next({ status: 401, message: 'Invalid email or password' });
      return;
    }

    // Fetch profile for role info
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    res.json({
      user: {
        id: data.user.id,
        email: data.user.email,
        full_name: profile?.full_name || data.user.user_metadata?.full_name || '',
        role: profile?.role || data.user.app_metadata?.role || 'patient',
        avatar_url: profile?.avatar_url || null,
      },
      session: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_at: data.session.expires_at,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      next({ status: 401, message: 'Not authenticated' });
      return;
    }

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', req.user.id)
      .single();

    if (error || !profile) {
      next({ status: 404, message: 'Profile not found' });
      return;
    }

    // email is not in profiles table, get it from the auth user
    res.json({
      user: {
        ...profile,
        email: req.user!.email,
      },
    });
  } catch (err) {
    next(err);
  }
}
