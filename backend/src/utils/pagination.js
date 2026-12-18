/**
 * Parses and clamps pagination query parameters (`page`, `limit`).
 */
function parsePagination(query = {}, { defaultLimit = 10, maxLimit = 100 } = {}) {
  const rawPage = parseInt(query.page, 10);
  const rawLimit = parseInt(query.limit, 10);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(rawLimit, maxLimit)
      : defaultLimit;

  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

/**
 * Builds a standardized pagination metadata object.
 */
function buildPaginationMeta(total, page, limit) {
  const totalCount = Number(total) || 0;
  const totalPages = totalCount === 0 ? 0 : Math.ceil(totalCount / limit);
  return {
    pagination: {
      total: totalCount,
      page,
      limit,
      total_pages: totalPages,
      has_next_page: page < totalPages,
      has_prev_page: page > 1,
    },
  };
}

/**
 * Helper to execute Sequelize findAndCountAll with standardized pagination.
 */
async function paginateModel(model, options = {}, query = {}, paginationDefaults = {}) {
  const { page, limit, offset } = parsePagination(query, paginationDefaults);
  const { count, rows } = await model.findAndCountAll({
    ...options,
    limit,
    offset,
    distinct: true,
  });

  return {
    rows,
    meta: buildPaginationMeta(count, page, limit),
  };
}

module.exports = {
  parsePagination,
  buildPaginationMeta,
  paginateModel,
};
