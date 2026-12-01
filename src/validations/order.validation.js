import Joi from 'joi';
import { addressJoiSchema } from './auth.validation.js';
import { objectIdSchema } from './common.validation.js';

export const createOrderSchema = Joi.object({
  orderItems: Joi.array()
    .items(
      Joi.object({
        product: objectIdSchema.required().label('product'),
        quantity: Joi.number().integer().min(1).max(99).required(),
      })
    )
    .min(1)
    .required(),
  shippingAddress: addressJoiSchema.required(),
  paymentMethod: Joi.string().valid('card', 'cod', 'upi').default('card'),
  clearCart: Joi.boolean().default(true),
});

export const updateOrderStatusSchema = Joi.object({
  status: Joi.string()
    .valid('pending', 'processing', 'shipped', 'delivered', 'cancelled')
    .required(),
});

export const listOrdersQuerySchema = Joi.object({
  status: Joi.string().valid('pending', 'processing', 'shipped', 'delivered', 'cancelled'),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(20),
});
