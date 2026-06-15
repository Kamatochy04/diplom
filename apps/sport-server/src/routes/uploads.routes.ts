import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';

import { Router } from 'express';
import multer from 'multer';

import { requireAuth } from '../middlewares/requireAuth';
import { db } from '../models/inMemoryDb';

export const uploadsRoot = path.join(process.cwd(), 'uploads');

fs.mkdirSync(uploadsRoot, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsRoot);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safe = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.webp';
    cb(null, `${randomUUID()}${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype);
    cb(null, ok);
  },
});

export const uploadsRouter = Router();

uploadsRouter.post('/avatar', requireAuth, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400).json({ message: 'File is required (field name: file)' });
      return;
    }
    const url = `/uploads/${req.file.filename}`;
    await db.updateUser(req.userId!, { avatarUrl: url });
    res.json({ url });
  } catch (err) {
    next(err);
  }
});

uploadsRouter.post('/event-cover', requireAuth, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400).json({ message: 'File is required (field name: file)' });
      return;
    }
    const url = `/uploads/${req.file.filename}`;
    res.json({ url });
  } catch (err) {
    next(err);
  }
});

uploadsRouter.post('/team-logo', requireAuth, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400).json({ message: 'File is required (field name: file)' });
      return;
    }
    const url = `/uploads/${req.file.filename}`;
    res.json({ url });
  } catch (err) {
    next(err);
  }
});

uploadsRouter.post('/tournament-poster', requireAuth, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400).json({ message: 'File is required (field name: file)' });
      return;
    }
    const url = `/uploads/${req.file.filename}`;
    res.json({ url });
  } catch (err) {
    next(err);
  }
});
