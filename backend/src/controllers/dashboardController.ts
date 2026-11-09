import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { getDashboardAnalytics } from '../services/dashboardService.js';

export const getDashboard = asyncHandler(async (req: Request, res: Response) => {
  const data = await getDashboardAnalytics(req.user!.id);
  return ok(res, data, 'Dashboard analytics loaded');
});
