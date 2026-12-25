import {
  getAllTrips as findAllTrips,
  getTripById as findTripById,
  updateTrip as updateTripInDb,
  deleteTrip as deleteTripInDb,
} from "../models/trips.js";
import { getStationById as findStationById } from "../models/stations.js";
import {
  getSchedulesByIds as findSchedulesByIds,
  assignSchedulesToTrip,
  deleteSchedulesByTripId,
} from "../models/schedules.js";

const text = (value) => (typeof value === "string" ? value.trim() : "");

// Returns the cleaned trip details, or null if anything is missing or the wrong type.
const parseTripDetails = (body) => {
  const details = {
    name: text(body.name),
    description: text(body.description),
    // Regions are stored in lowercase, like the starter data.
    region: text(body.region).toLowerCase(),
    startStation: text(body.startStation),
    endStation: text(body.endStation),
    duration: text(body.duration),
    distance: body.distance,
    bestSeason: text(body.bestSeason).toLowerCase(),
    operatingMonths: body.operatingMonths,
    highlights: body.highlights,
    imageUrl: text(body.imageUrl),
  };

  const textFields = [
    details.name,
    details.description,
    details.region,
    details.startStation,
    details.endStation,
    details.duration,
    details.bestSeason,
  ];
  const validDistance =
    typeof details.distance === "number" &&
    Number.isFinite(details.distance) &&
    details.distance >= 0;
  const validMonths =
    Array.isArray(details.operatingMonths) &&
    details.operatingMonths.every(
      (month) => Number.isInteger(month) && month >= 1 && month <= 12
    );
  const validHighlights =
    Array.isArray(details.highlights) &&
    details.highlights.every((highlight) => text(highlight));

  if (
    textFields.some((value) => !value) ||
    !validDistance ||
    !validMonths ||
    !validHighlights
  ) {
    return null;
  }

  return {
    ...details,
    operatingMonths: [...new Set(details.operatingMonths)].sort((a, b) => a - b),
    highlights: details.highlights.map((highlight) => highlight.trim()),
  };
};

// Returns a list of unique schedule ids, or null if the value is not a list of whole numbers.
const parseScheduleIds = (value) => {
  if (value === undefined) {
    return [];
  }

  if (!Array.isArray(value) || !value.every((id) => Number.isInteger(id))) {
    return null;
  }

  return [...new Set(value)];
};

// ---------- API controllers (JSON) ----------

export async function getAllTrips(req, res) {
  try {
    const trips = await findAllTrips();

    return res.status(200).json(trips);
  } catch (error) {
    console.error("Error fetching trips:", error);

    return res.status(500).json({
      error: "Failed to fetch trips",
    });
  }
}

export async function getTripById(req, res) {
  try {
    const { id } = req.params;

    const trip = await findTripById(id);

    if (!trip) {
      return res.status(404).json({
        error: "Trip not found",
      });
    }

    return res.status(200).json(trip);
  } catch (error) {
    console.error("Error fetching trip:", error);

    return res.status(500).json({
      error: "Failed to fetch trip",
    });
  }
}

export async function updateTrip(req, res) {
  const { id } = req.params;
  const body = req.body ?? {};

  try {
    const existing = await findTripById(id);

    if (!existing) {
      return res.status(404).json({ message: "Trip not found." });
    }

    const details = parseTripDetails(body);
    const scheduleIds = parseScheduleIds(body.addScheduleIds);

    if (!details || !scheduleIds) {
      return res.status(400).json({
        message: "Please check the trip information.",
      });
    }

    // Stations and schedules must be chosen from the ones that already exist.
    const [startStation, endStation] = await Promise.all([
      findStationById(details.startStation),
      findStationById(details.endStation),
    ]);

    if (!startStation || !endStation) {
      return res.status(400).json({
        message: "Choose existing stations.",
      });
    }

    const schedules = await findSchedulesByIds(scheduleIds);

    if (schedules.length !== scheduleIds.length) {
      return res.status(400).json({
        message: "Choose existing schedules.",
      });
    }

    const updated = await updateTripInDb(id, details);

    if (!updated) {
      return res.status(404).json({ message: "Trip not found." });
    }

    if (scheduleIds.length > 0) {
      await assignSchedulesToTrip(id, scheduleIds);
    }

    return res.status(200).json(updated);
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Please check the trip information.",
      });
    }

    console.error("Error updating trip:", error);

    return res.status(500).json({ message: "Unable to update trip." });
  }
}

export async function deleteTrip(req, res) {
  const { id } = req.params;

  try {
    const deleted = await deleteTripInDb(id);

    if (!deleted) {
      return res.status(404).json({ message: "Trip not found." });
    }

    // Every schedule belongs to a trip, so they go with it. Bookings are kept.
    await deleteSchedulesByTripId(id);

    return res.status(204).send();
  } catch (error) {
    console.error("Error deleting trip:", error);

    return res.status(500).json({ message: "Unable to delete trip." });
  }
}

// ---------- EJS controllers (HTML pages) ----------

export function tripsListPage(req, res) {
  return res.render("trips/list", { title: "Scenic Train Trips" });
}

export async function tripDetailsPage(req, res, next) {
  const { tripId } = req.params;
  const details = await findTripById(tripId);

  if (!details) {
    const err = new Error("Trip not found");
    err.status = 404;
    return next(err);
  }

  return res.render("trips/details", {
    title: "Trip Details",
    details,
  });
}

export function tripsAdminPage(req, res) {
  return res.render("trips-admin", { title: "Trip Administration" });
}