//src/controllers/schedules.js
import {
  getAllSchedules as findAllSchedules,
  getSchedulesByTripId as findSchedulesByTripId,
} from "../models/schedules.js";

async function sendSchedules(res, tripId, month) {
  try {
    const schedules = await findSchedulesByTripId(tripId, month);

    if (!schedules) {
      return res.status(404).json({
        error: "Trip not found",
      });
    }

    return res.status(200).json(schedules);
  } catch (error) {
    console.error("Error fetching schedules:", error);

    return res.status(500).json({
      error: "Failed to fetch schedules",
    });
  }
}

export async function getAllSchedules(req, res) {
  try {
    const schedules = await findAllSchedules();

    return res.status(200).json(schedules);
  } catch (error) {
    console.error("Error fetching all schedules:", error);

    return res.status(500).json({
      error: "Failed to fetch schedules",
    });
  }
}

export async function getSchedulesForTrip(req, res) {
  return sendSchedules(res, req.params.id);
}

export async function getSchedulesForTripAndMonth(req, res) {
  const month = Number(req.query.month);

  if (!Number.isInteger(month) || month < 1 || month > 12) {
    return res.status(400).json({
      error: "Month must be a whole number from 1 to 12",
    });
  }

  return sendSchedules(res, req.params.id, month);
}