//src/includes/query.js
// Shared rules for list endpoints, so every endpoint validates and reports its query the same way.
const defaultPage = 1;
const defaultLimit = 10;
const maxLimit = 50;
const maxSearchLength = 100;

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

// q is free-text search. It must be one string of 1 to 100 characters once trimmed.
export const parseSearch = (query) => {
  if (query.q === undefined) {
    return { q: undefined, errors: [] };
  }

  const searchText = typeof query.q === "string" ? query.q.trim() : "";

  if (!searchText || searchText.length > maxSearchLength) {
    return {
      q: undefined,
      errors: [
        {
          field: "q",
          message: `q must be one search text of 1 to ${maxSearchLength} characters.`,
        },
      ],
    };
  }

  return { q: searchText, errors: [] };
};

// A filter that must be one of a fixed list. Matching ignores case, and the value that is
// returned uses the spelling from the list, so it matches what is stored.
export const parseChoice = (query, field, choices) => {
  if (query[field] === undefined) {
    return { value: undefined, errors: [] };
  }

  const wanted = typeof query[field] === "string" ? query[field].toLowerCase() : "";
  const value = choices.find((choice) => choice.toLowerCase() === wanted);

  if (!value) {
    return {
      value: undefined,
      errors: [
        {
          field,
          message: `${field} must be one of: ${choices.join(", ")}.`,
        },
      ],
    };
  }

  return { value, errors: [] };
};

// sort must be one of the allowed fields, and order must be asc or desc.
export const parseSort = (query, { allowed, defaultSort, defaultOrder = "asc" }) => {
  const errors = [];
  let sort = defaultSort;
  let order = defaultOrder;

  if (query.sort !== undefined) {
    if (typeof query.sort === "string" && allowed.includes(query.sort)) {
      sort = query.sort;
    } else {
      errors.push({
        field: "sort",
        message: `sort must be one of: ${allowed.join(", ")}.`,
      });
    }
  }

  if (query.order !== undefined) {
    if (query.order === "asc" || query.order === "desc") {
      order = query.order;
    } else {
      errors.push({
        field: "order",
        message: "order must be asc or desc.",
      });
    }
  }

  return { sort, order, errors };
};