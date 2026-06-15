import type { RequestHandler } from 'express';

import { loginService, refreshTokenService, registerService } from '../services/auth.service';
import { db } from '../models/inMemoryDb';

export const registerController: RequestHandler = async (req, res, next) => {
  try {
    const { userName, email, password, role } = req.body as {
      userName: string;
      email: string;
      password: string;
      role?: 'participant' | 'organizer';
    };
    const result = await registerService({ userName, email, password, role });
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
};

export const loginController: RequestHandler = async (req, res, next) => {
  try {
    const { email, password } = req.body as { email: string; password: string };
    const result = await loginService({ email, password });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
};

export const refreshController: RequestHandler = async (req, res, next) => {
  try {
    const { refreshToken } = req.body as { refreshToken: string };
    const result = await refreshTokenService(refreshToken);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
};

export const logoutController: RequestHandler = async (req, res, next) => {
  try {
    const { refreshToken } = req.body as { refreshToken: string };
    if (refreshToken) await db.revokeRefreshToken(refreshToken);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
};

