const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(150),
  password: z.string().min(6).max(100),
  phone: z.string().trim().max(30).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const refreshTokenSchema = z.object({
  refresh_token: z.string().min(10, 'refresh_token is required'),
});

const addonItemSchema = z.object({
  menu_id: z.number().int().positive().nullable().optional(),
  package_code: z.string().trim().max(20).nullable().optional(),
  name: z.string().trim().max(150).optional(),
  qty: z.number().int().positive(),
});

const pricingCalculateSchema = z.object({
  event_type: z.string().trim().min(1),
  invitation_quantity: z.number().int(),
  mode: z.enum(['custom', 'recommendation', 'bundle']).optional().default('custom'),
  bundle_id: z.number().int().positive().nullable().optional(),
  package_code: z.string().trim().max(20).nullable().optional(),
  package_quantity: z.number().int().positive().nullable().optional(),
  addons: z.array(addonItemSchema).optional().default([]),
  custom_bundle_items: z.array(z.any()).nullable().optional(),
  items: z
    .array(
      z.object({
        menu_id: z.number().int().positive(),
        portions: z.number().int().positive().optional(),
        slot_index: z.number().int().positive().optional(),
      })
    )
    .optional()
    .default([]),
});

const recommendationSchema = z.object({
  event_type: z.string().trim().min(1),
  invitation_quantity: z.number().int(),
  budget: z.number().positive(),
  service_preferences: z.array(z.enum(['buffet', 'joglo', 'bundle'])).optional(),
  menu_preferences: z.array(z.number().int().positive()).optional(),
});

const createBookingSchema = z.object({
  event_type: z.string().trim().min(1),
  event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'event_date must be YYYY-MM-DD'),
  event_time: z.string().trim().max(30).optional().nullable(),
  location: z.string().trim().min(3),
  invitation_quantity: z.number().int(),
  budget: z.number().positive(),
  configuration_type: z.enum(['recommendation', 'custom', 'bundle']).optional().default('custom'),
  bundle_id: z.number().int().positive().nullable().optional(),
  package_code: z.string().trim().max(20).nullable().optional(),
  package_quantity: z.number().int().positive().nullable().optional(),
  addons: z.array(addonItemSchema).optional().default([]),
  recommendation_rule_id: z.number().int().positive().nullable().optional(),
  custom_bundle_items: z.array(z.any()).nullable().optional(),
  client_total_amount: z.number().nonnegative().nullable().optional(),
  notes: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        menu_id: z.number().int().positive(),
        portions: z.number().int().positive().optional(),
        slot_index: z.number().int().positive().optional(),
      })
    )
    .optional()
    .default([]),
});

const updateBookingStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'cancelled', 'completed']),
});

const submitPaymentSchema = z.object({
  amount: z.number().positive(),
  payment_type: z.enum(['dp', 'installment', 'full']).optional().default('dp'),
  proof_url: z.string().trim().min(3),
});

const verifyPaymentSchema = z.object({
  verification_status: z.enum(['verified', 'rejected']),
  rejection_reason: z.string().trim().optional().nullable(),
});

module.exports = {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  pricingCalculateSchema,
  recommendationSchema,
  createBookingSchema,
  updateBookingStatusSchema,
  submitPaymentSchema,
  verifyPaymentSchema,
};
