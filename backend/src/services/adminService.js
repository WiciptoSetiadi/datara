const { fn, col } = require('sequelize');
const {
  Service,
  ServicePrice,
  Menu,
  MenuCategory,
  BundlePackage,
  BundleItem,
  RecommendationRule,
  Booking,
  BookingItem,
  BookingPayment,
  EventType,
  User,
} = require('../models');
const { BadRequestError, NotFoundError } = require('../utils/errors');
const { paginateModel } = require('../utils/pagination');

async function getDashboardStats() {
  const [bookingsByStatus, paymentsByStatus, totalRevenueVerified] = await Promise.all([
    Booking.findAll({
      attributes: ['status', [fn('COUNT', col('id')), 'count']],
      group: ['status'],
      raw: true,
    }),
    BookingPayment.findAll({
      attributes: ['verification_status', [fn('COUNT', col('id')), 'count']],
      group: ['verification_status'],
      raw: true,
    }),
    BookingPayment.sum('amount', {
      where: { verification_status: 'verified' },
    }),
  ]);

  return {
    bookings_by_status: bookingsByStatus.reduce((acc, r) => {
      acc[r.status] = Number(r.count);
      return acc;
    }, {}),
    payments_by_status: paymentsByStatus.reduce((acc, r) => {
      acc[r.verification_status] = Number(r.count);
      return acc;
    }, {}),
    total_verified_revenue: Number(totalRevenueVerified || 0),
  };
}

async function listAdminBookings(query = {}) {
  const where = {};
  if (query.status) where.status = query.status;
  if (query.event_date) where.event_date = query.event_date;

  return paginateModel(
    Booking,
    {
      where,
      include: [
        { model: User, as: 'user', attributes: ['id', 'name', 'email', 'phone'] },
        { model: EventType, as: 'event_type', attributes: ['id', 'code', 'name'] },
        { model: BookingItem, as: 'items' },
        { model: BookingPayment, as: 'payments' },
      ],
      order: [['created_at', 'DESC']],
    },
    query,
    { defaultLimit: 20 }
  );
}

// --- Services CRUD ---
async function listServices(query = {}) {
  return paginateModel(
    Service,
    {
      include: [{ model: ServicePrice, as: 'prices' }],
      order: [['id', 'ASC']],
    },
    query
  );
}

async function createService(data) {
  return Service.create(data);
}

async function updateService(id, data) {
  const service = await Service.findByPk(id);
  if (!service) throw new NotFoundError('Service not found');
  return service.update(data);
}

async function deleteService(id) {
  const service = await Service.findByPk(id);
  if (!service) throw new NotFoundError('Service not found');
  await service.destroy();
  return { deleted: true, id: Number(id) };
}

// --- Menus CRUD ---
async function listMenus(query = {}) {
  return paginateModel(
    Menu,
    {
      include: [
        { model: Service, as: 'service', attributes: ['id', 'code', 'name'] },
        { model: MenuCategory, as: 'category', attributes: ['id', 'name', 'slug'] },
      ],
      order: [['id', 'ASC']],
    },
    query
  );
}

async function createMenu(data) {
  return Menu.create(data);
}

async function updateMenu(id, data) {
  const menu = await Menu.findByPk(id);
  if (!menu) throw new NotFoundError('Menu not found');
  return menu.update(data);
}

async function deleteMenu(id) {
  const menu = await Menu.findByPk(id);
  if (!menu) throw new NotFoundError('Menu not found');
  await menu.destroy();
  return { deleted: true, id: Number(id) };
}

// --- Bundles CRUD (is_customizable remains false in MVP) ---
async function listBundles(query = {}) {
  return paginateModel(
    BundlePackage,
    {
      include: [{ model: BundleItem, as: 'items' }],
      order: [['price', 'ASC']],
    },
    query
  );
}

async function createBundle(data) {
  return BundlePackage.create({
    ...data,
    is_customizable: false,
  });
}

async function updateBundle(id, data) {
  const bundle = await BundlePackage.findByPk(id);
  if (!bundle) throw new NotFoundError('Bundle not found');
  if (data.is_customizable === true) {
    throw new BadRequestError('Bundle customization is disabled in MVP');
  }
  return bundle.update({ ...data, is_customizable: false });
}

async function deleteBundle(id) {
  const bundle = await BundlePackage.findByPk(id);
  if (!bundle) throw new NotFoundError('Bundle not found');
  await bundle.destroy();
  return { deleted: true, id: Number(id) };
}

// --- Recommendation Rules CRUD ---
async function listRules(query = {}) {
  return paginateModel(
    RecommendationRule,
    { order: [['priority', 'ASC'], ['id', 'ASC']] },
    query
  );
}

async function createRule(data) {
  return RecommendationRule.create(data);
}

async function updateRule(id, data) {
  const rule = await RecommendationRule.findByPk(id);
  if (!rule) throw new NotFoundError('Recommendation rule not found');
  return rule.update(data);
}

async function deleteRule(id) {
  const rule = await RecommendationRule.findByPk(id);
  if (!rule) throw new NotFoundError('Recommendation rule not found');
  await rule.destroy();
  return { deleted: true, id: Number(id) };
}

// --- Payments List ---
async function listPayments(query = {}) {
  const where = {};
  if (query.verification_status) where.verification_status = query.verification_status;
  if (query.booking_id) where.booking_id = query.booking_id;

  return paginateModel(
    BookingPayment,
    {
      where,
      include: [
        { model: Booking, as: 'booking', attributes: ['id', 'booking_code', 'total_amount', 'status'] },
        { model: User, as: 'verifier', attributes: ['id', 'name', 'email'], required: false },
      ],
      order: [['created_at', 'DESC']],
    },
    query
  );
}

module.exports = {
  getDashboardStats,
  listAdminBookings,
  listServices,
  createService,
  updateService,
  deleteService,
  listMenus,
  createMenu,
  updateMenu,
  deleteMenu,
  listBundles,
  createBundle,
  updateBundle,
  deleteBundle,
  listRules,
  createRule,
  updateRule,
  deleteRule,
  listPayments,
};
