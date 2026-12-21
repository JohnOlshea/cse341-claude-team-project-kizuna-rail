import mongoose from "mongoose";

const weekdays = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];
const maxPassengers = 8;

const passengerSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    // Custom id of a document in the schedules collection.
    scheduleId: { type: Number, required: true },
    // Custom id of a document in the trips collection.
    tripId: { type: String, required: true, trim: true },
    // Key of a ticket class, such as "standard".
    ticketClass: { type: String, required: true, trim: true },
    selectedDay: { type: String, required: true, enum: weekdays },
    passengers: {
      type: [passengerSchema],
      validate: {
        validator: (list) => list.length >= 1 && list.length <= maxPassengers,
        message: `A booking needs between 1 and ${maxPassengers} passengers.`,
      },
    },
  },
  {
    timestamps: true,
  }
);

const booking = mongoose.model("Booking", bookingSchema);

export default booking;