import Joi from 'joi';

export const objectIdSchema = Joi.string()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .messages({
    'string.pattern.base': '{{#label}} must be a valid MongoDB ObjectId',
  });

export const idParamSchema = Joi.object({
  id: objectIdSchema.required().label('id'),
});

export const productIdParamSchema = Joi.object({
  productId: objectIdSchema.required().label('productId'),
});
