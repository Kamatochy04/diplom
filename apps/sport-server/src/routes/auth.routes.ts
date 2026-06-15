import { Router } from 'express';
import { z } from 'zod';

import { authLoginLimiter, authRefreshLimiter, authRegisterLimiter } from '../middlewares/authRateLimit';
import { validateBody } from '../middlewares/validate';
import {
  loginController,
  logoutController,
  refreshController,
  registerController,
} from '../controllers/auth.controller';

export const authRouter = Router();

const registerSchema = z.object({
  userName: z.string().min(1, 'Укажите имя или никнейм'),
  email: z.string().email('Укажите корректный email'),
  password: z.string().min(6, 'Пароль должен быть не короче 6 символов'),
  role: z.enum(['participant', 'organizer']).optional(),
});

const loginSchema = z.object({
  email: z.string().email('Укажите корректный email'),
  password: z.string().min(6, 'Пароль должен быть не короче 6 символов'),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Токен обновления не передан'),
});

authRouter.post('/register', authRegisterLimiter, validateBody(registerSchema), registerController);
authRouter.post('/login', authLoginLimiter, validateBody(loginSchema), loginController);
authRouter.post('/refresh', authRefreshLimiter, validateBody(refreshSchema), refreshController);
authRouter.post('/logout', validateBody(refreshSchema), logoutController);

