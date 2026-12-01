import { Router } from 'express';
import {
  createOrder,
  getMyOrders,
  getOrderById,
  listAllOrders,
  payOrder,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { adminOnly, protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validations/common.validation.js';
import {
  createOrderSchema,
  listOrdersQuerySchema,
  updateOrderStatusSchema,
} from '../validations/order.validation.js';

const router = Router();

router.use(protect);

router.post('/', validate(createOrderSchema), createOrder);
router.get('/my', getMyOrders);
router.get('/', adminOnly, validate(listOrdersQuerySchema, 'query'), listAllOrders);
router.get('/:id', validate(idParamSchema, 'params'), getOrderById);
router.put('/:id/pay', validate(idParamSchema, 'params'), payOrder);
router.put(
  '/:id/status',
  adminOnly,
  validate(idParamSchema, 'params'),
  validate(updateOrderStatusSchema),
  updateOrderStatus
);

export default router;
