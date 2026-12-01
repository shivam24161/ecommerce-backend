import { Router } from 'express';
import {
  addReview,
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  updateProduct,
} from '../controllers/productController.js';
import { adminOnly, protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validations/common.validation.js';
import {
  createProductSchema,
  createReviewSchema,
  listProductsQuerySchema,
  updateProductSchema,
} from '../validations/product.validation.js';

const router = Router();

router.get('/', validate(listProductsQuerySchema, 'query'), listProducts);
router.get('/:idOrSlug', getProduct);

router.post('/', protect, adminOnly, validate(createProductSchema), createProduct);
router.put(
  '/:id',
  protect,
  adminOnly,
  validate(idParamSchema, 'params'),
  validate(updateProductSchema),
  updateProduct
);
router.delete('/:id', protect, adminOnly, validate(idParamSchema, 'params'), deleteProduct);
router.post(
  '/:id/reviews',
  protect,
  validate(idParamSchema, 'params'),
  validate(createReviewSchema),
  addReview
);

export default router;
