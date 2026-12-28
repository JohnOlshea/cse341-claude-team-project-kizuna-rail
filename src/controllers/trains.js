//src/controllers/trains.js
import {
  getTrainById as findTrainById,
  getPaginatedTrains as findPaginatedTrains,
} from "../models/trains.js";
import {
  parsePagination,
  parseSearch,
  parseChoice,
  parseSort,
  buildPagination,
} from "../includes/query.js";

const powerSources = ["Electric", "Diesel", "Steam"];
const sortFields = ["name", "maxSpeedKmh", "capacity"];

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
  const { page, limit, errors: pageErrors } = parsePagination(req.query);
  const { q, errors: searchErrors } = parseSearch(req.query);
  const { value: powerSource, errors: powerErrors } = parseChoice(
    req.query,
    "powerSource",
    powerSources
  );
  const { sort, order, errors: sortErrors } = parseSort(req.query, {
    allowed: sortFields,
    defaultSort: "name",
  });

  const errors = [...pageErrors, ...searchErrors, ...powerErrors, ...sortErrors];

  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  // The filter is built only from the values that passed validation.
  const filter = {};

  if (q) {
    filter.$text = { $search: q };
  }

  if (powerSource) {
    filter.powerSource = powerSource;
  }

  const query = {};

  if (q) {
    query.q = q;
  }

  if (powerSource) {
    query.powerSource = powerSource;
  }

  query.sort = sort;
  query.order = order;

  try {
    const { trains, totalItems } = await findPaginatedTrains({
      filter,
      page,
      limit,
      sort,
      order: order === "desc" ? -1 : 1,
    });

    return res.status(200).json({
      data: trains,
      query,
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