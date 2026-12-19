import { Router } from 'express';
import { homePage, aboutPage, testErrorPage } from './index.js';
import { trainsPage } from '../controllers/trains.js';
import railTripsRouter from './trips.js';
import { tripsListPage, tripDetailsPage } from '../controllers/trips.js';

const router = Router();

router.get('/', homePage);
router.get('/about', aboutPage);
router.get('/trains', trainsPage);
router.use('/trips', railTripsRouter);
router.get('/trips', tripsListPage);
router.get('/trips/:tripId', tripDetailsPage);
router.use('/trips', railTripsRouter);

router.get('/500', testErrorPage);

export default router;