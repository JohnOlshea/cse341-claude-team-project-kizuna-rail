import { Router } from 'express';
import { homePage, aboutPage, testErrorPage } from './index.js';
import { trainsPage } from '../controllers/trains.js';
import { tripsListPage, tripDetailsPage } from '../controllers/trips.js';
import {
    bookingPage,
    processBookingRequest,
    bookingConfirmationPage,
    bookingsAdminPage,
} from '../controllers/bookings.js';

const router = Router();

router.get('/', homePage);
router.get('/about', aboutPage);
router.get('/trains', trainsPage);

// Trips
router.get('/trips', tripsListPage);
router.get('/trips/:tripId', tripDetailsPage);

// Bookings
router.get('/trips/booking/:scheduleId', bookingPage);
router.post('/trips/book', processBookingRequest);
router.get('/trips/confirmation/:bookingId', bookingConfirmationPage);
router.get('/bookings-admin', bookingsAdminPage);

router.get('/500', testErrorPage);

export default router;