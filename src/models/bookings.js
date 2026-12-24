//src/models/bookings.js
import booking from "./schemas/bookings.js";
import { generateBookingCode } from "../includes/helpers.js";

export async function createBooking(bookingData) {
  const created = await booking.create({
    ...bookingData,
    id: generateBookingCode(),
  });

  return created.toObject();
}

export async function getAllBookings() {
  return booking.find({}).sort({ createdAt: -1 }).lean();
}

export async function getBookingById(id) {
  return booking.findOne({ id }).lean();
}

export async function getBookingsByPassengerEmail(email) {
  return booking
    .find({ "passengers.email": email })
    .collation({ locale: "en", strength: 2 })
    .sort({ createdAt: -1 })
    .lean();
}

export async function updateBooking(id, updates) {
  const found = await booking.findOne({ id });

  if (!found) {
    return null;
  }

  // Only these fields can change. Saving validates every field, including each passenger.
  found.ticketClass = updates.ticketClass;
  found.selectedDay = updates.selectedDay;
  found.passengers = updates.passengers;
  await found.save();

  return found.toObject();
}

export async function deleteBooking(id) {
  const deleted = await booking.findOneAndDelete({ id });

  return Boolean(deleted);
}