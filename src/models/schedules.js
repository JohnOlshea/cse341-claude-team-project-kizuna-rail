import schedule from "./schemas/schedules.js";
import { getTripById } from "./trips.js";

export async function getSchedulesByTripId(tripId, month) {
  const trip = await getTripById(tripId);

  if (!trip) {
    return null;
  }

  // Schedules have no month of their own, so use the months the trip operates.
  if (month !== undefined && !trip.operatingMonths.includes(month)) {
    return [];
  }

  return schedule.find({ tripId }).sort({ id: 1 }).lean();
}

export async function getScheduleById(id) {
  return schedule.findOne({ id }).lean();
}

export async function getAllSchedules() {
  return schedule.find({}).sort({ id: 1 }).lean();
}

export async function getSchedulesByIds(ids) {
  return schedule.find({ id: { $in: ids } }).lean();
}

export async function assignSchedulesToTrip(tripId, scheduleIds) {
  await schedule.updateMany({ id: { $in: scheduleIds } }, { $set: { tripId } });
}

export async function deleteSchedulesByTripId(tripId) {
  await schedule.deleteMany({ tripId });
}