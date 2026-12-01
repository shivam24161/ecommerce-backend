import Joi from 'joi';
import { objectIdSchema } from './common.validation.js';

export const upsertCartItemSchema = Joi.object({
  productId: objectIdSchema.required().label('productId'),
  quantity: Joi.number().integer().min(1).max(99).required(),
});

export const updateCartQuantitySchema = Joi.object({
  quantity: Joi.number().integer().min(0).max(99).required(),
});

export const mergeCartSchema = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        productId: objectIdSchema.required().label('productId'),
        quantity: Joi.number().integer().min(1).max(99).required(),
      })
    )
    .required(),
});
