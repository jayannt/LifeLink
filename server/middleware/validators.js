import {
  DEFAULT_PAGE,
  DEFAULT_LIMIT,
  MAX_LIMIT,
} from "../config/constants.js";

// parsePagination — reads page/limit from query, clamps to safe bounds.
export const parsePagination = (query) => {
  let page = parseInt(query.page, 10);
  let limit = parseInt(query.limit, 10);
  if (!page || page < 1) page = DEFAULT_PAGE;
  if (!limit || limit < 1) limit = DEFAULT_LIMIT;
  if (limit > MAX_LIMIT) limit = MAX_LIMIT;
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

// paginatedResponse — standard envelope for list endpoints.
export const paginatedResponse = (data, total, page, limit) => ({
  data,
  pagination: {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit) || 1,
    hasNext: page * limit < total,
    hasPrev: page > 1,
  },
});

// Lightweight body sanitiser — strips $-prefixed keys to prevent MongoDB
// operator injection ($where, $gt, etc.) and removes common mass-assignment
// traps like role / tokenVersion / accountStatus from public-facing payloads.
export const sanitizeBody = (forbiddenKeys = []) => (req, _res, next) => {
  if (req.body && typeof req.body === "object") {
    const clean = {};
    for (const [k, v] of Object.entries(req.body)) {
      if (k.startsWith("$")) continue;
      if (forbiddenKeys.includes(k)) continue;
      clean[k] = v;
    }
    req.body = clean;
  }
  next();
};

// Simple validators — used where express-validator would be overkill.
export const isEmail = (v) =>
  typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export const isStrongPassword = (v) =>
  typeof v === "string" &&
  v.length >= 8 &&
  /[A-Z]/.test(v) &&
  /[a-z]/.test(v) &&
  /[0-9]/.test(v);

export const isPhoneIN = (v) =>
  typeof v === "string" && /^[6-9]\d{9}$/.test(v.replace(/\D/g, "").slice(-10));
