import mongoose from 'mongoose';
import Product from '../models/Product.js';

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const SORT_MAP = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  rating: { rating: -1, numReviews: -1 },
  name: { name: 1 },
};

export async function listProducts(req, res, next) {
  try {
    const { search, category, featured, minPrice, maxPrice, sort = 'newest', page, limit } = req.query;

    const filter = {};
    if (category && category !== 'all') {
      filter.category = category;
    }
    if (typeof featured === 'boolean') {
      filter.featured = featured;
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined) filter.price.$gte = minPrice;
      if (maxPrice !== undefined) filter.price.$lte = maxPrice;
    }
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { brand: regex }, { category: regex }];
    }

    const skip = (page - 1) * limit;
    const sortSpec = SORT_MAP[sort] || SORT_MAP.newest;

    const [products, total, categories] = await Promise.all([
      Product.find(filter).sort(sortSpec).skip(skip).limit(limit).select('-reviews'),
      Product.countDocuments(filter),
      Product.distinct('category'),
    ]);

    res.json({
      success: true,
      data: {
        products,
        categories: categories.sort(),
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

export async function getProduct(req, res, next) {
  try {
    const { idOrSlug } = req.params;
    const query = mongoose.Types.ObjectId.isValid(idOrSlug)
      ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug }] }
      : { slug: idOrSlug.toLowerCase() };

    const product = await Product.findOne(query);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.json({ success: true, data: { product } });
  } catch (err) {
    next(err);
  }
}

export async function createProduct(req, res, next) {
  try {
    const baseSlug = req.body.slug || slugify(req.body.name);
    let slug = baseSlug;
    let suffix = 1;
    while (await Product.exists({ slug })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const product = await Product.create({ ...req.body, slug });
    res.status(201).json({ success: true, data: { product } });
  } catch (err) {
    next(err);
  }
}

export async function updateProduct(req, res, next) {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.json({ success: true, data: { product } });
  } catch (err) {
    next(err);
  }
}

export async function deleteProduct(req, res, next) {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.json({ success: true, message: 'Product deleted' });
  } catch (err) {
    next(err);
  }
}

export async function addReview(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const alreadyReviewed = product.reviews.some(
      (rev) => rev.user.toString() === req.user._id.toString()
    );
    if (alreadyReviewed) {
      return res.status(409).json({ success: false, message: 'You have already reviewed this product' });
    }

    product.reviews.push({
      user: req.user._id,
      name: req.user.name,
      rating: req.body.rating,
      comment: req.body.comment,
    });

    product.numReviews = product.reviews.length;
    const sum = product.reviews.reduce((acc, item) => acc + item.rating, 0);
    product.rating = Number((sum / product.numReviews).toFixed(2));

    await product.save();
    res.status(201).json({ success: true, data: { product } });
  } catch (err) {
    next(err);
  }
}
