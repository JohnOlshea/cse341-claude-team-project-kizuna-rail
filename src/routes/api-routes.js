import { Router } from 'express';
import { getAllTrains } from '../controllers/trains.js';

const router = Router();

/**
 * @openapi
 * /api/trains:
 *   get:
 *     summary: Get all trains
 *     tags:
 *       - Trains
 *     responses:
 *       200:
 *         description: A list of trains
 *       500:
 *         description: Failed to fetch trains
 */
router.get('/api/trains', getAllTrains);

export default router;