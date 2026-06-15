import type { RequestHandler } from 'express';

import {
  cancelMyRegistrationService,
  createRegistrationService,
  listMyRegistrationsService,
  listPendingRegistrationsForOrganizerService,
  listPendingRegistrationsForTargetService,
  listRegistrationsService,
  reviewRegistrationService,
} from '../services/registrations.service';

export const createRegistrationController: RequestHandler = async (req, res, next) => {
  try {
    const { targetType, targetId, teamId, mode } = req.body as {
      targetType: 'match' | 'tournament';
      targetId: string;
      teamId?: string;
      mode: 'solo' | 'team';
    };
    const reg = await createRegistrationService({ targetType, targetId, teamId, mode, userId: req.userId! });
    return res.status(201).json(reg);
  } catch (err) {
    return next(err);
  }
};

export const listRegistrationsController: RequestHandler = async (_req, res, next) => {
  try {
    const list = await listRegistrationsService();
    return res.json(list);
  } catch (err) {
    return next(err);
  }
};

export const listMyRegistrationsController: RequestHandler = async (req, res, next) => {
  try {
    const list = await listMyRegistrationsService(req.userId!);
    return res.json(list);
  } catch (err) {
    return next(err);
  }
};

export const listMyPendingRegistrationsController: RequestHandler = async (req, res, next) => {
  try {
    const list = await listPendingRegistrationsForOrganizerService(req.userId!);
    return res.json(list);
  } catch (err) {
    return next(err);
  }
};

export const listTargetPendingRegistrationsController: RequestHandler = async (req, res, next) => {
  try {
    const { targetType, targetId } = req.query as { targetType: 'match' | 'tournament'; targetId: string };
    const list = await listPendingRegistrationsForTargetService({ targetType, targetId, reviewerUserId: req.userId! });
    return res.json(list);
  } catch (err) {
    return next(err);
  }
};

export const cancelMyRegistrationController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const result = await cancelMyRegistrationService({ registrationId: id, userId: req.userId! });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
};

export const reviewRegistrationController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const { approve, rejectionReason } = req.body as { approve: boolean; rejectionReason?: string };
    const result = await reviewRegistrationService({ registrationId: id, approve, rejectionReason, reviewerUserId: req.userId! });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
};

