const { BadRequestError } = require('../utils/errors');

/**
 * Validates request body/query/params against a Zod schema.
 */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new BadRequestError('Validation failed', details, 'VALIDATION_ERROR'));
    }
    req[source] = result.data;
    return next();
  };
}

module.exports = validate;
