import mongoose from "mongoose";

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const weekdays = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

const scheduleSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true },
    // Custom id of a document in the trips collection.
    tripId: { type: String, required: true, trim: true, index: true },
    departureTime: { type: String, required: true, match: timePattern },
    arrivalTime: { type: String, required: true, match: timePattern },
    daysOfWeek: {
      type: [{ type: String, enum: weekdays }],
      default: [],
    },
    status: { type: Boolean, default: true },
  },
  {
    timestamps: true,
  }
);

const schedule = mongoose.model("Schedule", scheduleSchema);

export default schedule;