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

const ticketClassSchema = new mongoose.Schema(
  {
    class: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    pricePerKm: { type: Number, required: true, min: 0 },
    amenities: { type: [String], default: [] },
    description: { type: String, required: false, trim: true },
    availableDays: {
      type: [{ type: String, enum: weekdays }],
      default: [],
    },
  },
  {
    timestamps: true,
    // The seed data uses "ticketClasses", not the name Mongoose would generate.
    collection: "ticketClasses",
  }
);

const ticketClass = mongoose.model("TicketClass", ticketClassSchema);

export default ticketClass;