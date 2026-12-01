import crypto from 'node:crypto';
import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${datePart}-${randomPart}`;
}

function roundMoney(value) {
  return Number(value.toFixed(2));
}

export async function createOrder(req, res, next) {
  const decremented = [];
  try {
    const { orderItems, shippingAddress, paymentMethod, clearCart } = req.body;

    // Aggregate duplicate product IDs in payload before checking inventory
    const quantityByProduct = new Map();
    for (const item of orderItems) {
      quantityByProduct.set(
        item.product,
        (quantityByProduct.get(item.product) || 0) + item.quantity
      );
    }

    const resolvedItems = [];
    for (const [productId, quantity] of quantityByProduct.entries()) {
      const updatedProduct = await Product.findOneAndUpdate(
        { _id: productId, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { new: true }
      );

      if (!updatedProduct) {
        const exists = await Product.findById(productId);
        const reason = !exists
          ? `Product ${productId} not found`
          : `Insufficient stock for ${exists.name} (available: ${exists.stock})`;

        // Compensate previously decremented stock if any item fails
        for (const prev of decremented) {
          await Product.findByIdAndUpdate(prev.productId, { $inc: { stock: prev.quantity } });
        }

        return res.status(exists ? 400 : 404).json({ success: false, message: reason });
      }

      decremented.push({ productId: updatedProduct._id, quantity });
      resolvedItems.push({
        product: updatedProduct._id,
        name: updatedProduct.name,
        image: updatedProduct.images[0] || '',
        price: updatedProduct.price,
        quantity,
      });
    }

    const itemsPrice = roundMoney(
      resolvedItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
    );
    const shippingPrice = itemsPrice >= 100 ? 0 : 9.99;
    const taxPrice = roundMoney(itemsPrice * 0.08);
    const totalPrice = roundMoney(itemsPrice + shippingPrice + taxPrice);

    const isImmediateDigitalPay = paymentMethod === 'card' || paymentMethod === 'upi';

    const order = await Order.create({
      user: req.user._id,
      orderNumber: generateOrderNumber(),
      orderItems: resolvedItems,
      shippingAddress,
      paymentMethod,
      itemsPrice,
      shippingPrice,
      taxPrice,
      totalPrice,
      isPaid: isImmediateDigitalPay,
      paidAt: isImmediateDigitalPay ? new Date() : null,
      status: isImmediateDigitalPay ? 'processing' : 'pending',
    });

    if (clearCart) {
      await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] });
    }

    res.status(201).json({ success: true, data: { order } });
  } catch (err) {
    for (const prev of decremented) {
      await Product.findByIdAndUpdate(prev.productId, { $inc: { stock: prev.quantity } });
    }
    next(err);
  }
}

export async function getMyOrders(req, res, next) {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, data: { orders } });
  } catch (err) {
    next(err);
  }
}

export async function getOrderById(req, res, next) {
  try {
    const order = await Order.findById(req.params.id).populate('user', 'name email');
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const isOwner = order.user._id.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, data: { order } });
  } catch (err) {
    next(err);
  }
}

export async function payOrder(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const isOwner = order.user.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    if (order.isPaid) {
      return res.status(400).json({ success: false, message: 'Order is already paid' });
    }

    order.isPaid = true;
    order.paidAt = new Date();
    if (order.status === 'pending') {
      order.status = 'processing';
    }
    await order.save();

    res.json({ success: true, data: { order } });
  } catch (err) {
    next(err);
  }
}

export async function listAllOrders(req, res, next) {
  try {
    const { status, page, limit } = req.query;
    const filter = status ? { status } : {};
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          page,
          limit,
          total,
          pages: Math.max(1, Math.ceil(total / limit)),
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateOrderStatus(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const previousStatus = order.status;
    const nextStatus = req.body.status;

    if (nextStatus === 'cancelled' && previousStatus !== 'cancelled') {
      for (const item of order.orderItems) {
        await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
      }
    }

    order.status = nextStatus;
    if (nextStatus === 'delivered' && !order.isPaid) {
      order.isPaid = true;
      order.paidAt = new Date();
    }

    await order.save();
    res.json({ success: true, data: { order } });
  } catch (err) {
    next(err);
  }
}
