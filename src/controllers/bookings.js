import {
  createBooking as createBookingInDb,
  getAllBookings as findAllBookings,
  getBookingById as findBookingById,
  getBookingsByPassengerEmail as findBookingsByPassengerEmail,
} from "../models/bookings.js";
import { getScheduleById as findScheduleById } from "../models/schedules.js";
import { getTripById as findTripById } from "../models/trips.js";
import { getAllTicketClasses as findAllTicketClasses } from "../models/ticket-classes.js";

// ---------- API controllers (JSON) ----------

export async function getAllBookings(req, res) {
  try {
    const bookings = await findAllBookings();

    return res.status(200).json(bookings);
  } catch (error) {
    console.error("Error fetching bookings:", error);

    return res.status(500).json({
      error: "Failed to fetch bookings",
    });
  }
}

export async function getMyBookings(req, res) {
  try {
    const bookings = await findBookingsByPassengerEmail(req.user.email);

    return res.status(200).json(bookings);
  } catch (error) {
    console.error("Error fetching bookings for user:", error);

    return res.status(500).json({
      error: "Failed to fetch bookings",
    });
  }
}

// ---------- EJS controllers (HTML pages) ----------

export async function bookingPage(req, res, next) {
  const scheduleId = Number(req.params.scheduleId);
  const schedule = Number.isInteger(scheduleId) ? await findScheduleById(scheduleId) : null;
  const trip = schedule ? await findTripById(schedule.tripId) : null;

  if (!schedule || !trip) {
    const err = new Error("Schedule not found");
    err.status = 404;
    return next(err);
  }

  const ticketClasses = await findAllTicketClasses();
  const ticketOptions = ticketClasses.map((ticketClass) => ({
    class: ticketClass.class,
    name: ticketClass.name,
    price: trip.distance * ticketClass.pricePerKm,
    amenities: ticketClass.amenities,
    description: ticketClass.description,
  }));

  return res.render("trips/book", {
    title: "Book Trip",
    schedule,
    ticketOptions,
  });
}

export async function processBookingRequest(req, res, next) {
  try {
    const { scheduleId, tripId, ticketClass, selectedDay, passengers } = req.body;

    const booking = await createBookingInDb({
      scheduleId,
      tripId,
      ticketClass,
      selectedDay,
      passengers,
    });

    return res.redirect(`/trips/confirmation/${booking.id}`);
  } catch (error) {
    if (error.name === "ValidationError") {
      const err = new Error("Invalid booking data.");
      err.status = 400;
      return next(err);
    }

    return next(error);
  }
}

export async function bookingConfirmationPage(req, res, next) {
  const { bookingId } = req.params;
  const booking = await findBookingById(bookingId);

  if (!booking) {
    const err = new Error("Booking not found");
    err.status = 404;
    return next(err);
  }

  return res.render("trips/confirm", {
    title: "Trip Confirmation",
    booking,
  });
}

export function bookingsAdminPage(req, res) {
  return res.render("bookings", { title: "Bookings Admin" });
}