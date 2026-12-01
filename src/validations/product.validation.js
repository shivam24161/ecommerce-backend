import Joi from 'joi';

export const createProductSchema = Joi.object({
  name: Joi.string().trim().min(2).max(160).required(),
  slug: Joi.string()
    .trim()
    .lowercase()
    .pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(180)
    .optional(),
  description: Joi.string().trim().min(10).max(4000).required(),
  price: Joi.number().min(0).precision(2).required(),
  compareAtPrice: Joi.number().min(0).precision(2).allow(null).optional(),
  category: Joi.string().trim().min(2).max(80).required(),
  brand: Joi.string().trim().min(1).max(80).required(),
  images: Joi.array().items(Joi.string().trim().min(1)).min(1).required(),
  stock: Joi.number().integer().min(0).required(),
  featured: Joi.boolean().default(false),
});

export const updateProductSchema = Joi.object({
  name: Joi.string().trim().min(2).max(160),
  slug: Joi.string()
    .trim()
    .lowercase()
    .pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(180),
  description: Joi.string().trim().min(10).max(4000),
  price: Joi.number().min(0).precision(2),
  compareAtPrice: Joi.number().min(0).precision(2).allow(null),
  category: Joi.string().trim().min(2).max(80),
  brand: Joi.string().trim().min(1).max(80),
  images: Joi.array().items(Joi.string().trim().min(1)).min(1),
  stock: Joi.number().integer().min(0),
  featured: Joi.boolean(),
}).min(1);

export const listProductsQuerySchema = Joi.object({
  search: Joi.string().trim().allow('').max(120),
  category: Joi.string().trim().allow('').max(80),
  featured: Joi.boolean(),
  minPrice: Joi.number().min(0),
  maxPrice: Joi.number().min(0),
  sort: Joi.string().valid('newest', 'price_asc', 'price_desc', 'rating', 'name'),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(48).default(12),
});

export const createReviewSchema = Joi.object({
  rating: Joi.number().integer().min(1).max(5).required(),
  comment: Joi.string().trim().min(3).max(1000).required(),
});
