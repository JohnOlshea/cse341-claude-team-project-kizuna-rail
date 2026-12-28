//src/controllers/trains.js
import {
  getTrainById as findTrainById,
  getPaginatedTrains as findPaginatedTrains,
} from "../models/trains.js";
import { parsePagination, buildPagination } from "../includes/query.js";

export async function getTrainById(req, res) {
  try {
    const { id } = req.params;

    const train = await findTrainById(id);

    if (!train) {
      return res.status(404).json({
        error: "Train not found",
      });
    }

    return res.status(200).json(train);
  } catch (error) {
    console.error("Error fetching train:", error);

    return res.status(500).json({
      error: "Failed to fetch train",
    });
  }
}

export async function getAllTrains(req, res) {
  const { page, limit, errors } = parsePagination(req.query);

  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  try {
    const { trains, totalItems } = await findPaginatedTrains({
      page,
      limit,
      sort: "name",
      order: 1,
    });

    return res.status(200).json({
      data: trains,
      query: { sort: "name", order: "asc" },
      pagination: buildPagination({ page, limit, totalItems }),
    });
  } catch (error) {
    console.error("Error fetching trains:", error);

    return res.status(500).json({
      error: "Failed to fetch trains",
    });
  }
}

export function trainsPage(req, res) {
  return res.render("trains", { title: "Trains" });
}