const adminService = require('../services/adminService');
const bookingService = require('../services/bookingService');
const paymentService = require('../services/paymentService');
const { successResponse } = require('../utils/response');

async function getDashboard(req, res, next) {
  try {
    const stats = await adminService.getDashboardStats();
    return successResponse(res, stats, 'Admin dashboard stats retrieved');
  } catch (err) {
    return next(err);
  }
}

async function listBookings(req, res, next) {
  try {
    const { rows, meta } = await adminService.listAdminBookings(req.query);
    return successResponse(res, rows, 'Bookings retrieved', 200, meta);
  } catch (err) {
    return next(err);
  }
}

async function updateBookingStatus(req, res, next) {
  try {
    const booking = await bookingService.updateBookingStatus(
      Number(req.params.id),
      req.body.status
    );
    return successResponse(res, booking, `Booking status updated to ${booking.status}`);
  } catch (err) {
    return next(err);
  }
}

// Generic CRUD controller factory to avoid duplicated boilerplate
function makeCrudControllers(listFn, createFn, updateFn, deleteFn, resourceName) {
  return {
    list: async (req, res, next) => {
      try {
        const { rows, meta } = await listFn(req.query);
        return successResponse(res, rows, `${resourceName} list retrieved`, 200, meta);
      } catch (err) {
        return next(err);
      }
    },
    create: async (req, res, next) => {
      try {
        const data = await createFn(req.body);
        return successResponse(res, data, `${resourceName} created`, 201);
      } catch (err) {
        return next(err);
      }
    },
    update: async (req, res, next) => {
      try {
        const data = await updateFn(Number(req.params.id), req.body);
        return successResponse(res, data, `${resourceName} updated`);
      } catch (err) {
        return next(err);
      }
    },
    remove: async (req, res, next) => {
      try {
        const data = await deleteFn(Number(req.params.id));
        return successResponse(res, data, `${resourceName} deleted`);
      } catch (err) {
        return next(err);
      }
    },
  };
}

const services = makeCrudControllers(
  adminService.listServices,
  adminService.createService,
  adminService.updateService,
  adminService.deleteService,
  'Service'
);

const menus = makeCrudControllers(
  adminService.listMenus,
  adminService.createMenu,
  adminService.updateMenu,
  adminService.deleteMenu,
  'Menu'
);

const bundles = makeCrudControllers(
  adminService.listBundles,
  adminService.createBundle,
  adminService.updateBundle,
  adminService.deleteBundle,
  'Bundle'
);

const rules = makeCrudControllers(
  adminService.listRules,
  adminService.createRule,
  adminService.updateRule,
  adminService.deleteRule,
  'Recommendation rule'
);

async function listPayments(req, res, next) {
  try {
    const { rows, meta } = await adminService.listPayments(req.query);
    return successResponse(res, rows, 'Payments retrieved', 200, meta);
  } catch (err) {
    return next(err);
  }
}

async function verifyPayment(req, res, next) {
  try {
    const result = await paymentService.verifyPayment(
      Number(req.params.id),
      req.user.id,
      req.body
    );
    return successResponse(res, result, 'Payment verification updated');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboard,
  listBookings,
  updateBookingStatus,
  services,
  menus,
  bundles,
  rules,
  listPayments,
  verifyPayment,
};
