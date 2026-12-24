import { Router } from 'express';
import { asyncHandler, requireAuth } from '../middleware/auth.js';
import { getDashboardSummary } from '../services/dashboardService.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const summary = await getDashboardSummary(req.user!);
    res.json(summary);
  }),
);

export default router;
