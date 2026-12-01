import Cart from '../models/Cart.js';
import Product from '../models/Product.js';

async function formatCartResponse(userId) {
  const cart = await Cart.findOne({ user: userId }).populate(
    'items.product',
    'name slug price images stock category brand'
  );

  if (!cart) {
    return { items: [], subtotal: 0, itemCount: 0 };
  }

  const validItems = cart.items.filter((item) => item.product !== null);
  if (validItems.length !== cart.items.length) {
    cart.items = validItems.map((item) => ({ product: item.product._id, quantity: item.quantity }));
    await cart.save();
  }

  const items = validItems.map((item) => ({
    product: item.product,
    quantity: item.quantity,
    lineTotal: Number((item.product.price * item.quantity).toFixed(2)),
  }));

  const subtotal = Number(items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2));
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return { items, subtotal, itemCount };
}

export async function getCart(req, res, next) {
  try {
    const data = await formatCartResponse(req.user._id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function upsertCartItem(req, res, next) {
  try {
    const { productId, quantity } = req.body;
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    if (product.stock < 1) {
      return res.status(400).json({ success: false, message: 'Product is out of stock' });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    const existing = cart.items.find((item) => item.product.toString() === productId);
    const nextQuantity = (existing ? existing.quantity : 0) + quantity;

    if (nextQuantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} unit(s) available in stock`,
      });
    }

    if (existing) {
      existing.quantity = nextQuantity;
    } else {
      cart.items.push({ product: productId, quantity });
    }

    await cart.save();
    const data = await formatCartResponse(req.user._id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateCartQuantity(req, res, next) {
  try {
    const { productId } = req.params;
    const { quantity } = req.body;

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }

    if (quantity === 0) {
      cart.items = cart.items.filter((item) => item.product.toString() !== productId);
      await cart.save();
      const data = await formatCartResponse(req.user._id);
      return res.json({ success: true, data });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    if (quantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} unit(s) available in stock`,
      });
    }

    const existing = cart.items.find((item) => item.product.toString() === productId);
    if (!existing) {
      cart.items.push({ product: productId, quantity });
    } else {
      existing.quantity = quantity;
    }

    await cart.save();
    const data = await formatCartResponse(req.user._id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function removeCartItem(req, res, next) {
  try {
    const { productId } = req.params;
    const cart = await Cart.findOne({ user: req.user._id });

    if (cart) {
      cart.items = cart.items.filter((item) => item.product.toString() !== productId);
      await cart.save();
    }

    const data = await formatCartResponse(req.user._id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function clearCart(req, res, next) {
  try {
    await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] });
    res.json({ success: true, data: { items: [], subtotal: 0, itemCount: 0 } });
  } catch (err) {
    next(err);
  }
}

export async function mergeCart(req, res, next) {
  try {
    const { items } = req.body;
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    for (const incoming of items) {
      const product = await Product.findById(incoming.productId);
      if (!product || product.stock < 1) continue;

      const existing = cart.items.find((i) => i.product.toString() === incoming.productId);
      const desiredQty = (existing ? existing.quantity : 0) + incoming.quantity;
      const cappedQty = Math.min(desiredQty, product.stock, 99);

      if (existing) {
        existing.quantity = cappedQty;
      } else {
        cart.items.push({ product: incoming.productId, quantity: cappedQty });
      }
    }

    await cart.save();
    const data = await formatCartResponse(req.user._id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
