import { Router } from 'express';
import { getAllTrains } from '../controllers/trains.js';
import {
    getAllTrips,
    getTripById,
    updateTrip,
    deleteTrip,
} from '../controllers/trips.js';
import {
    getAllSchedules,
    getSchedulesForTrip,
    getSchedulesForTripAndMonth,
} from '../controllers/schedules.js';
import { getAllStations, getStationById } from '../controllers/stations.js';
import {
    getAllBookings,
    getMyBookings,
    updateBooking,
    deleteBooking,
} from '../controllers/bookings.js';
import { requireApiLogin, requireApiRole } from '../middleware/auth.js';
import {
    getAllTicketClasses,
    getTicketClassesForDay,
} from '../controllers/ticket-classes.js';
import { getUsers, updateUser, deleteUser } from '../controllers/users.js';

const router = Router();

/**
 * @openapi
 * components:
 *   schemas:
 *     Pagination:
 *       type: object
 *       properties:
 *         page: { type: integer, example: 1 }
 *         limit: { type: integer, example: 10 }
 *         totalItems: { type: integer, example: 4 }
 *         totalPages: { type: integer, example: 1 }
 *         hasNextPage: { type: boolean, example: false }
 *         hasPreviousPage: { type: boolean, example: false }
 *     ValidationErrors:
 *       type: object
 *       properties:
 *         errors:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               field: { type: string, example: limit }
 *               message: { type: string, example: limit must be a whole number between 1 and 50. }
 *     Train:
 *       type: object
 *       properties:
 *         id: { type: string, example: series-e353 }
 *         name: { type: string, example: Series E353 Limited Express }
 *         operator: { type: string, example: JR East }
 *         imageUrl: { type: string }
 *         imageAlt: { type: string }
 *         type: { type: string, example: Limited Express }
 *         maxSpeedKmh: { type: number, example: 130 }
 *         capacity: { type: number, example: 360 }
 *         powerSource: { type: string, example: Electric }
 *         bestFor: { type: string }
 *         description: { type: string }
 */

/**
 * @openapi
 * /api/trains:
 *   get:
 *     summary: Search, filter, sort and page through trains
 *     description: Keyword search, the power source filter and sorting can be combined with page and limit. Totals count only the trains that match.
 *     tags:
 *       - Trains
 *     parameters:
 *       - in: query
 *         name: page
 *         required: false
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Which page of results to return.
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *         description: How many trains to return per page.
 *       - in: query
 *         name: q
 *         required: false
 *         schema:
 *           type: string
 *           minLength: 1
 *           maxLength: 100
 *         description: Keyword search across name, operator, type, best-for and description. Several words match any of them.
 *       - in: query
 *         name: powerSource
 *         required: false
 *         schema:
 *           type: string
 *           enum: [Electric, Diesel, Steam]
 *         description: Only return trains with this power source. Matching ignores case.
 *       - in: query
 *         name: sort
 *         required: false
 *         schema:
 *           type: string
 *           enum: [name, maxSpeedKmh, capacity]
 *           default: name
 *         description: Which field controls the order of the results.
 *       - in: query
 *         name: order
 *         required: false
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *         description: Ascending (lowest first) or descending (highest first).
 *     responses:
 *       200:
 *         description: One page of trains with the query and pagination details. An empty data array means nothing matched.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Train'
 *                 query:
 *                   type: object
 *                   properties:
 *                     q: { type: string, example: express }
 *                     powerSource: { type: string, example: Electric }
 *                     sort: { type: string, example: name }
 *                     order: { type: string, example: asc }
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *       400:
 *         description: Invalid page, limit, q, powerSource, sort or order
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationErrors'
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

/**
 * @openapi
 * components:
 *   schemas:
 *     Schedule:
 *       type: object
 *       properties:
 *         id: { type: integer, example: 1 }
 *         tripId: { type: string, example: alpine-panorama }
 *         departureTime: { type: string, example: "08:30" }
 *         arrivalTime: { type: string, example: "13:00" }
 *         daysOfWeek:
 *           type: array
 *           items: { type: string, example: monday }
 *         status: { type: boolean, example: true }
 */

/**
 * @openapi
 * /api/trips/{id}/schedules:
 *   get:
 *     summary: Get the schedules for a trip, optionally for one month
 *     tags:
 *       - Schedules
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The trip ID, such as alpine-panorama.
 *       - in: query
 *         name: month
 *         required: false
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *         description: Month number. Returns an empty list if the trip does not operate that month.
 *     responses:
 *       200:
 *         description: A list of schedules (may be empty)
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Schedule'
 *       400:
 *         description: Month must be a whole number from 1 to 12
 *       404:
 *         description: Trip not found
 *       500:
 *         description: Failed to fetch schedules
 */
router.get('/api/trips/:id/schedules', (req, res, next) => {
    if (req.query.month === undefined) {
        return getSchedulesForTrip(req, res, next);
    }

    return getSchedulesForTripAndMonth(req, res, next);
});

/**
 * @openapi
 * components:
 *   schemas:
 *     Station:
 *       type: object
 *       properties:
 *         id: { type: string, example: nagoya }
 *         name: { type: string, example: Nagoya Station }
 *         prefecture: { type: string, example: Aichi }
 *         region: { type: string, example: central }
 *         facilities:
 *           type: array
 *           items: { type: string, example: restaurant }
 *         description: { type: string, example: Major transportation hub in central Japan. }
 */

/**
 * @openapi
 * /api/stations:
 *   get:
 *     summary: Get all stations
 *     tags:
 *       - Stations
 *     responses:
 *       200:
 *         description: A list of stations
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Station'
 *       500:
 *         description: Failed to fetch stations
 */
router.get('/api/stations', getAllStations);

/**
 * @openapi
 * /api/stations/{id}:
 *   get:
 *     summary: Get a station by ID
 *     tags:
 *       - Stations
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The station ID, such as nagoya.
 *     responses:
 *       200:
 *         description: A single station
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Station'
 *       404:
 *         description: Station not found
 *       500:
 *         description: Failed to fetch station
 */
router.get('/api/stations/:id', getStationById);

/**
 * @openapi
 * components:
 *   schemas:
 *     Booking:
 *       type: object
 *       properties:
 *         id: { type: string, example: JR8K2M4QXZ }
 *         scheduleId: { type: integer, example: 1 }
 *         tripId: { type: string, example: alpine-panorama }
 *         ticketClass: { type: string, example: standard }
 *         selectedDay: { type: string, example: monday }
 *         passengers:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               firstName: { type: string }
 *               lastName: { type: string }
 *               email: { type: string }
 *               phone: { type: string }
 *         createdAt: { type: string, format: date-time }
 *         updatedAt: { type: string, format: date-time }
 */

/**
 * @openapi
 * /api/bookings:
 *   get:
 *     summary: Get bookings
 *     description: Admins get every booking. Other signed-in users get only the bookings where a passenger's email matches theirs. Requires a signed-in session.
 *     tags:
 *       - Bookings
 *     responses:
 *       200:
 *         description: A list of bookings, newest first
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Booking'
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Failed to fetch bookings
 */
router.get('/api/bookings', requireApiLogin, getAllBookings);

/**
 * @openapi
 * components:
 *   schemas:
 *     TicketClass:
 *       type: object
 *       properties:
 *         class: { type: string, example: standard }
 *         name: { type: string, example: Standard Class }
 *         pricePerKm: { type: number, example: 80 }
 *         amenities:
 *           type: array
 *           items: { type: string }
 *         description: { type: string }
 *         availableDays:
 *           type: array
 *           items: { type: string, example: monday }
 */

/**
 * @openapi
 * /api/ticket-classes:
 *   get:
 *     summary: Get ticket classes, optionally only those available on a day
 *     tags:
 *       - Ticket Classes
 *     parameters:
 *       - in: query
 *         name: day
 *         required: false
 *         schema:
 *           type: string
 *           enum: [monday, tuesday, wednesday, thursday, friday, saturday, sunday]
 *         description: Only return ticket classes available on this day.
 *     responses:
 *       200:
 *         description: A list of ticket classes, cheapest first
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/TicketClass'
 *       400:
 *         description: Day must be a day of the week
 *       500:
 *         description: Failed to fetch ticket classes
 */
router.get('/api/ticket-classes', (req, res, next) => {
    if (req.query.day === undefined) {
        return getAllTicketClasses(req, res, next);
    }

    return getTicketClassesForDay(req, res, next);
});

/**
 * @openapi
 * /api/bookings/me:
 *   get:
 *     summary: Get the signed-in user's bookings
 *     description: Returns the bookings where a passenger's email matches the signed-in user's email. Requires a signed-in session.
 *     tags:
 *       - Bookings
 *     responses:
 *       200:
 *         description: A list of the user's bookings, newest first
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Booking'
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Failed to fetch bookings
 */
router.get('/api/bookings/me', requireApiLogin, getMyBookings);

/**
 * @openapi
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       properties:
 *         id: { type: string, example: 64f1a2b3c4d5e6f7a8b9c0d1 }
 *         displayName: { type: string, example: Ada Lovelace }
 *         username: { type: string, example: ada }
 *         email: { type: string, example: ada@example.com }
 *         role: { type: string, enum: [customer, admin] }
 *         createdAt: { type: string, format: date-time }
 */

/**
 * @openapi
 * /api/users:
 *   get:
 *     summary: Get users
 *     description: Admins get every user. Other signed-in users get only their own user. Requires a signed-in session.
 *     tags:
 *       - Users
 *     responses:
 *       200:
 *         description: A list of users
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/User'
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Failed to fetch users
 */
router.get('/api/users', requireApiLogin, getUsers);

/**
 * @openapi
 * /api/users/{id}:
 *   put:
 *     summary: Update a user
 *     description: Admins can update any user. Other users can only update themselves. Requires a signed-in session.
 *     tags:
 *       - Users
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The user ID.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - displayName
 *               - username
 *               - email
 *             properties:
 *               displayName:
 *                 type: string
 *               username:
 *                 type: string
 *               email:
 *                 type: string
 *           example:
 *             displayName: Ada Lovelace
 *             username: ada
 *             email: ada@example.com
 *     responses:
 *       200:
 *         description: The updated user
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       400:
 *         description: Missing or invalid fields, or an invalid user id
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Not allowed to update this user
 *       404:
 *         description: User not found
 *       409:
 *         description: Email or username already in use
 *       500:
 *         description: Unable to update user
 */
router.put('/api/users/:id', requireApiLogin, updateUser);

/**
 * @openapi
 * /api/users/{id}:
 *   delete:
 *     summary: Delete a user
 *     description: Admins can delete any user. Other users can only delete themselves. Requires a signed-in session.
 *     tags:
 *       - Users
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The user ID.
 *     responses:
 *       204:
 *         description: User deleted
 *       400:
 *         description: Invalid user id
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Not allowed to delete this user
 *       404:
 *         description: User not found
 *       500:
 *         description: Unable to delete user
 */
router.delete('/api/users/:id', requireApiLogin, deleteUser);

/**
 * @openapi
 * /api/bookings/{id}:
 *   put:
 *     summary: Update a booking
 *     description: Admins can update any booking. Other users can only update bookings where they are a passenger. Requires a signed-in session.
 *     tags:
 *       - Bookings
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The booking reference.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - ticketClass
 *               - selectedDay
 *               - passengers
 *             properties:
 *               ticketClass:
 *                 type: string
 *               selectedDay:
 *                 type: string
 *                 enum: [monday, tuesday, wednesday, thursday, friday, saturday, sunday]
 *               passengers:
 *                 type: array
 *                 minItems: 1
 *                 maxItems: 8
 *                 items:
 *                   type: object
 *                   required:
 *                     - firstName
 *                     - lastName
 *                     - email
 *                     - phone
 *                   properties:
 *                     firstName: { type: string }
 *                     lastName: { type: string }
 *                     email: { type: string }
 *                     phone: { type: string }
 *           example:
 *             ticketClass: premium
 *             selectedDay: tuesday
 *             passengers:
 *               - firstName: Ada
 *                 lastName: Lovelace
 *                 email: ada@example.com
 *                 phone: 555-0100
 *     responses:
 *       200:
 *         description: The updated booking
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Booking'
 *       400:
 *         description: Missing or invalid booking information
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Not allowed to update this booking
 *       404:
 *         description: Booking not found
 *       500:
 *         description: Unable to update booking
 */
router.put('/api/bookings/:id', requireApiLogin, updateBooking);

/**
 * @openapi
 * /api/bookings/{id}:
 *   delete:
 *     summary: Delete a booking
 *     description: Admins can delete any booking. Other users can only delete bookings where they are a passenger. Requires a signed-in session.
 *     tags:
 *       - Bookings
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The booking reference.
 *     responses:
 *       204:
 *         description: Booking deleted
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Not allowed to delete this booking
 *       404:
 *         description: Booking not found
 *       500:
 *         description: Unable to delete booking
 */
router.delete('/api/bookings/:id', requireApiLogin, deleteBooking);

/**
 * @openapi
 * /api/schedules:
 *   get:
 *     summary: Get every schedule
 *     tags:
 *       - Schedules
 *     responses:
 *       200:
 *         description: A list of all schedules, sorted by id
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Schedule'
 *       500:
 *         description: Failed to fetch schedules
 */
router.get('/api/schedules', getAllSchedules);

/**
 * @openapi
 * /api/trips/{id}:
 *   put:
 *     summary: Update a trip
 *     description: Admin only. Every field except the id can be changed. Schedules listed in addScheduleIds are moved onto this trip. Requires a signed-in admin session.
 *     tags:
 *       - Trips
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The trip ID, such as alpine-panorama.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - description
 *               - region
 *               - startStation
 *               - endStation
 *               - duration
 *               - distance
 *               - bestSeason
 *               - operatingMonths
 *               - highlights
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *               region: { type: string }
 *               startStation: { type: string, description: The id of an existing station }
 *               endStation: { type: string, description: The id of an existing station }
 *               duration: { type: string }
 *               distance: { type: number, minimum: 0 }
 *               bestSeason: { type: string, enum: [spring, summer, autumn, winter] }
 *               operatingMonths:
 *                 type: array
 *                 items: { type: integer, minimum: 1, maximum: 12 }
 *               highlights:
 *                 type: array
 *                 items: { type: string }
 *               imageUrl: { type: string }
 *               addScheduleIds:
 *                 type: array
 *                 description: Ids of existing schedules to move onto this trip
 *                 items: { type: integer }
 *           example:
 *             name: Alpine Panorama Express
 *             description: Journey through the Japanese Alps with stunning mountain views and traditional villages.
 *             region: central
 *             startStation: nagoya
 *             endStation: toyama
 *             duration: 4.5 hours
 *             distance: 180
 *             bestSeason: autumn
 *             operatingMonths: [4, 5, 6, 7, 8, 9, 10, 11]
 *             highlights:
 *               - Mount Tateyama views
 *               - Hida River gorge
 *               - Traditional alpine villages
 *             imageUrl: /images/routes/alpine-panorama.png
 *             addScheduleIds: []
 *     responses:
 *       200:
 *         description: The updated trip
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Trip'
 *       400:
 *         description: Missing or invalid trip information, or a station or schedule that does not exist
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin role required
 *       404:
 *         description: Trip not found
 *       500:
 *         description: Unable to update trip
 */
router.put('/api/trips/:id', requireApiRole('admin'), updateTrip);

/**
 * @openapi
 * /api/trips/{id}:
 *   delete:
 *     summary: Delete a trip
 *     description: Admin only. The trip's schedules are deleted with it. Existing bookings are kept. Requires a signed-in admin session.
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
 *       204:
 *         description: Trip deleted
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin role required
 *       404:
 *         description: Trip not found
 *       500:
 *         description: Unable to delete trip
 */
router.delete('/api/trips/:id', requireApiRole('admin'), deleteTrip);

export default router;