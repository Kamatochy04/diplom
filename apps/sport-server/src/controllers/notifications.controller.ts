import type { RequestHandler } from 'express';

import { listMyNotificationsService, markMyNotificationReadService } from '../services/notifications.service';

export const listMyNotificationsController: RequestHandler = async (req, res, next) => {
  try {
    const list = await listMyNotificationsService(req.userId!);
    return res.json(list);
  } catch (err) {
    return next(err);
  }
};

export const markMyNotificationReadController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const n = await markMyNotificationReadService({ notificationId: id, userId: req.userId! });
    return res.json(n);
  } catch (err) {
    return next(err);
  }
};

