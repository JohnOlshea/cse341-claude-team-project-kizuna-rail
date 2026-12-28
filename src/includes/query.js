// Shared rules for list endpoints, so every endpoint validates and reports pagination the same way.
const defaultPage = 1;
const defaultLimit = 10;
const maxLimit = 50;

// Query values arrive as strings (or arrays if a parameter is repeated), so check them before use.
const parsePositiveInteger = (value) => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return null;
  }

  const parsed = Number(value);

  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : null;
};

export const parsePagination = (query) => {
  const errors = [];
  let page = defaultPage;
  let limit = defaultLimit;

  if (query.page !== undefined) {
    page = parsePositiveInteger(query.page);

    if (page === null) {
      errors.push({
        field: "page",
        message: "page must be a whole number of 1 or more.",
      });
    }
  }

  if (query.limit !== undefined) {
    limit = parsePositiveInteger(query.limit);

    if (limit === null || limit > maxLimit) {
      errors.push({
        field: "limit",
        message: `limit must be a whole number between 1 and ${maxLimit}.`,
      });
    }
  }

  return { page, limit, errors };
};

export const buildPagination = ({ page, limit, totalItems }) => {
  const totalPages = Math.ceil(totalItems / limit);

  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
};