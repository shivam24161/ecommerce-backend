import Joi from 'joi';

export const addressJoiSchema = Joi.object({
  fullName: Joi.string().trim().min(2).max(100).required(),
  phone: Joi.string().trim().min(6).max(24).required(),
  street: Joi.string().trim().min(3).max(200).required(),
  city: Joi.string().trim().min(2).max(80).required(),
  state: Joi.string().trim().min(2).max(80).required(),
  postalCode: Joi.string().trim().min(3).max(20).required(),
  country: Joi.string().trim().min(2).max(80).required(),
});

export const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required(),
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().min(6).max(128).required(),
});

export const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().min(1).required(),
});

export const updateProfileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80),
  password: Joi.string().min(6).max(128),
  defaultAddress: addressJoiSchema,
}).min(1);
