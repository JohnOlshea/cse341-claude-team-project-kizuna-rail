//src/controllers/bookings.js
import {
  createBooking as createBookingInDb,
  getAllBookings as findAllBookings,
  getBookingById as findBookingById,
  getBookingsByPassengerEmail as findBookingsByPassengerEmail,
  updateBooking as updateBookingInDb,
  deleteBooking as deleteBookingInDb,
} from "../models/bookings.js";
import { getScheduleById as findScheduleById } from "../models/schedules.js";
import { getTripById as findTripById } from "../models/trips.js";
import { getAllTicketClasses as findAllTicketClasses } from "../models/ticket-classes.js";

const isPassenger = (booking, email) => {
  const wanted = String(email).toLowerCase();

  return booking.passengers.some(
    (passenger) => String(passenger.email).toLowerCase() === wanted
  );
};

// Admins can manage any booking. Everyone else can only manage bookings they are a passenger on.
const canManageBooking = (req, booking) => {
  return req.user.role === "admin" || isPassenger(booking, req.user.email);
};

// ---------- API controllers (JSON) ----------

export async function getAllBookings(req, res) {
  try {
    const bookings =
      req.user.role === "admin"
        ? await findAllBookings()
        : await findBookingsByPassengerEmail(req.user.email);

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

export async function updateBooking(req, res) {
  const { id } = req.params;

  try {
    const existing = await findBookingById(id);

    if (!existing) {
      return res.status(404).json({ message: "Booking not found." });
    }

    if (!canManageBooking(req, existing)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const { ticketClass, selectedDay, passengers } = req.body ?? {};

    if (
      typeof ticketClass !== "string" ||
      !ticketClass.trim() ||
      typeof selectedDay !== "string" ||
      !selectedDay.trim() ||
      !Array.isArray(passengers)
    ) {
      return res.status(400).json({
        message: "Ticket class, travel day, and passengers are required.",
      });
    }

    const updated = await updateBookingInDb(id, {
      ticketClass,
      selectedDay: selectedDay.trim().toLowerCase(),
      passengers,
    });

    if (!updated) {
      return res.status(404).json({ message: "Booking not found." });
    }

    return res.status(200).json(updated);
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Please check the booking information.",
      });
    }

    console.error("Error updating booking:", error);

    return res.status(500).json({ message: "Unable to update booking." });
  }
}

export async function deleteBooking(req, res) {
  const { id } = req.params;

  try {
    const existing = await findBookingById(id);

    if (!existing) {
      return res.status(404).json({ message: "Booking not found." });
    }

    if (!canManageBooking(req, existing)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const deleted = await deleteBookingInDb(id);

    if (!deleted) {
      return res.status(404).json({ message: "Booking not found." });
    }

    return res.status(204).send();
  } catch (error) {
    console.error("Error deleting booking:", error);

    return res.status(500).json({ message: "Unable to delete booking." });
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