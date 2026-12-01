import { Router } from 'express';
import {
  clearCart,
  getCart,
  mergeCart,
  removeCartItem,
  updateCartQuantity,
  upsertCartItem,
} from '../controllers/cartController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  mergeCartSchema,
  updateCartQuantitySchema,
  upsertCartItemSchema,
} from '../validations/cart.validation.js';
import { productIdParamSchema } from '../validations/common.validation.js';

const router = Router();

router.use(protect);

router.get('/', getCart);
router.post('/items', validate(upsertCartItemSchema), upsertCartItem);
router.post('/merge', validate(mergeCartSchema), mergeCart);
router.put(
  '/items/:productId',
  validate(productIdParamSchema, 'params'),
  validate(updateCartQuantitySchema),
  updateCartQuantity
);
router.delete('/items/:productId', validate(productIdParamSchema, 'params'), removeCartItem);
router.delete('/', clearCart);

export default router;
