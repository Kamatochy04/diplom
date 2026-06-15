import type { RequestHandler } from 'express';

import {
  listOrganizerVerificationsService,
  myOrganizerVerificationStatusService,
  reviewOrganizerVerificationService,
  submitOrganizerVerificationService,
} from '../services/organizer.service';

export const submitOrganizerVerificationController: RequestHandler = async (req, res, next) => {
  try {
    const { organizationName, note } = req.body as { organizationName: string; note: string };
    const verification = await submitOrganizerVerificationService({
      userId: req.userId!,
      organizationName,
      note,
    });
    return res.status(201).json(verification);
  } catch (err) {
    return next(err);
  }
};

export const myOrganizerVerificationStatusController: RequestHandler = async (req, res, next) => {
  try {
    const status = await myOrganizerVerificationStatusService(req.userId!);
    return res.json(status);
  } catch (err) {
    return next(err);
  }
};

export const listOrganizerVerificationsController: RequestHandler = async (_req, res, next) => {
  try {
    const list = await listOrganizerVerificationsService();
    return res.json(list);
  } catch (err) {
    return next(err);
  }
};

export const reviewOrganizerVerificationController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const { approve, rejectionReason } = req.body as { approve: boolean; rejectionReason?: string };
    const nextStatus = await reviewOrganizerVerificationService({
      verificationId: id,
      approve,
      rejectionReason,
    });
    return res.json(nextStatus);
  } catch (err) {
    return next(err);
  }
};

