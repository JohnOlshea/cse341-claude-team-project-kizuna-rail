//src/models/trains.js. 
import train from "./schemas/trains.js";

export async function getTrainById(id) {
  return train.findOne({ id }).lean();
}

export async function getAllTrains() {
  return train.find({}).lean();
}

export async function getPaginatedTrains({ filter = {}, page, limit, sort, order }) {
  const skip = (page - 1) * limit;

  const [trains, totalItems] = await Promise.all([
    // _id is a tie-breaker, so trains with equal values always come back in the same order.
    train.find(filter).sort({ [sort]: order, _id: 1 }).skip(skip).limit(limit).lean(),
    train.countDocuments(filter),
  ]);

  return { trains, totalItems };
}