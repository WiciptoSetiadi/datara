/**
 * Standardized API response helpers.
 */
function successResponse(res, data = null, message = 'Success', statusCode = 200, meta = undefined) {
  const payload = {
    success: true,
    message,
    data,
  };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

function formatRupiah(amount) {
  return `Rp${Number(amount).toLocaleString('id-ID')}`;
}

module.exports = {
  successResponse,
  formatRupiah,
};
