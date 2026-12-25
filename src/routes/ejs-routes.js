import { Router } from 'express';
import { homePage, aboutPage, testErrorPage } from './index.js';
import { trainsPage } from '../controllers/trains.js';
import { tripsListPage, tripDetailsPage, tripsAdminPage } from '../controllers/trips.js';
import {
    bookingPage,
    processBookingRequest,
    bookingConfirmationPage,
    bookingsAdminPage,
} from '../controllers/bookings.js';
import {
    registerPage,
    loginPage,
    dashboardPage,
    usersAdminPage,
    register,
    login,
    logout,
} from '../controllers/users.js';
import { adminDashboardPage } from '../controllers/admin.js';
import { requirePageLogin, requirePageRole } from '../middleware/auth.js';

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
router.get('/bookings-admin', requirePageLogin, bookingsAdminPage);

// Authentication
router.get('/register', registerPage);
router.post('/register', register);
router.get('/login', loginPage);
router.post('/login', login);
router.post('/logout', logout);

// Dashboards
router.get('/dashboard', requirePageLogin, dashboardPage);
router.get('/admin-dashboard', requirePageRole('admin'), adminDashboardPage);

// User admin
router.get('/users-admin', requirePageLogin, usersAdminPage);
router.get('/trips-admin', requirePageRole('admin'), tripsAdminPage);

router.get('/500', testErrorPage);

export default router;