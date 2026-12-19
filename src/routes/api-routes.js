import { Router } from 'express';
import { getAllTrains } from '../controllers/trains.js';
import { getAllTrips, getTripById } from '../controllers/trips.js';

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

/**
 * @openapi
 * components:
 *   schemas:
 *     Trip:
 *       type: object
 *       properties:
 *         id: { type: string, example: alpine-panorama }
 *         name: { type: string, example: Alpine Panorama Express }
 *         description: { type: string }
 *         region: { type: string, example: central }
 *         startStation: { type: string, example: nagoya }
 *         endStation: { type: string, example: toyama }
 *         duration: { type: string, example: 4.5 hours }
 *         distance: { type: number, example: 180 }
 *         highlights: { type: array, items: { type: string } }
 *         bestSeason: { type: string, enum: [spring, summer, autumn, winter] }
 *         operatingMonths: { type: array, items: { type: integer } }
 *         imageUrl: { type: string }
 */

/**
 * @openapi
 * /api/trips:
 *   get:
 *     summary: Get all trips
 *     tags:
 *       - Trips
 *     responses:
 *       200:
 *         description: A list of trips
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Trip'
 *       500:
 *         description: Failed to fetch trips
 */
router.get('/api/trips', getAllTrips);

/**
 * @openapi
 * /api/trips/{id}:
 *   get:
 *     summary: Get a trip by ID
 *     tags:
 *       - Trips
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The trip ID, such as alpine-panorama.
 *     responses:
 *       200:
 *         description: A single trip
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Trip'
 *       404:
 *         description: Trip not found
 *       500:
 *         description: Failed to fetch trip
 */
router.get('/api/trips/:id', getTripById);

export default router;