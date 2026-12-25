//src/models/trips.js
import trip from "./schemas/trips.js";

export async function getTripById(id) {
  return trip.findOne({ id }).lean();
}

export async function getAllTrips() {
  return trip.find({}).lean();
}

export async function updateTrip(id, updates) {
  const found = await trip.findOne({ id });

  if (!found) {
    return null;
  }

  // The id is never changed. Saving validates every field.
  found.name = updates.name;
  found.description = updates.description;
  found.region = updates.region;
  found.startStation = updates.startStation;
  found.endStation = updates.endStation;
  found.duration = updates.duration;
  found.distance = updates.distance;
  found.bestSeason = updates.bestSeason;
  found.operatingMonths = updates.operatingMonths;
  found.highlights = updates.highlights;
  found.imageUrl = updates.imageUrl || undefined;
  await found.save();

  return found.toObject();
}

export async function deleteTrip(id) {
  const deleted = await trip.findOneAndDelete({ id });

  return Boolean(deleted);
}