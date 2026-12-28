//src/models/schemas/trains.js.
import mongoose from "mongoose";

const trainSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    operator: {
      type: String,
      required: true,
      trim: true,
    },
    imageUrl: {
      type: String,
      required: false,
      trim: true,
    },
    imageAlt: {
      type: String,
      required: false,
      trim: true,
    },
    type: {
      type: String,
      required: true,
      trim: true,
    },
    maxSpeedKmh: {
      type: Number,
      required: true,
      min: 0,
    },
    capacity: {
      type: Number,
      required: true,
      min: 0,
    },
    powerSource: {
      type: String,
      required: true,
      trim: true,
    },
    bestFor: {
      type: String,
      required: false,
      trim: true,
    },
    description: {
      type: String,
      required: false,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Keyword search ($text) needs a text index on the fields that should be searched.
// src/db/initialize.js creates the same index, so keep the two in step.
trainSchema.index(
  {
    name: "text",
    operator: "text",
    type: "text",
    bestFor: "text",
    description: "text",
  },
  { name: "trains_text" }
);

const train = mongoose.model("Train", trainSchema);

export default train;