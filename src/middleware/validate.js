/**
 * Express middleware factory for Joi schema validation across body, query, and params.
 */
export function validate(schema, property = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });

    if (error) {
      const details = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message.replaceAll('"', ''),
      }));

      return res.status(400).json({
        success: false,
        message: details[0]?.message || 'Validation failed',
        errors: details,
      });
    }

    req[property] = value;
    next();
  };
}
