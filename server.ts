import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import Stripe from 'stripe';
import { createServer as createViteServer } from 'vite';
import { Database } from './src/server/db.js';
import { User, Product, Order, UserRole, CartItem } from './src/types.js';

// Extend Express Request types to hold user information
interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
    role: UserRole;
  };
}

const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'ecommerce_secret_key_2026';

// Lazy-initialize Stripe client to prevent crashing if the key is missing
let stripeClient: Stripe | null = null;
function getStripe(): Stripe | null {
  if (!stripeClient) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (key) {
      stripeClient = new Stripe(key);
    }
  }
  return stripeClient;
}

// Authentication Middleware
function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ error: 'Access token required' });
    return;
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err || !decoded) {
      res.status(403).json({ error: 'Invalid or expired token' });
      return;
    }
    req.user = decoded as AuthenticatedRequest['user'];
    next();
  });
}

// Authorization Middleware
function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Administrative privileges required' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // --- HEALTH CHECK ---
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // --- AUTH ENDPOINTS ---
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      res.status(400).json({ error: 'Name, email, and password are required' });
      return;
    }

    const existingUser = Database.getUserByEmail(email);
    if (existingUser) {
      res.status(400).json({ error: 'An account with this email already exists' });
      return;
    }

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);
    const id = 'user_' + Math.random().toString(36).substr(2, 9);

    // Default first user to admin, everyone else to customer
    const role: UserRole = Database.getUsers().length === 0 ? 'admin' : 'customer';

    const newUser: User = {
      id,
      email: email.toLowerCase(),
      name,
      role,
      passwordHash,
      createdAt: new Date().toISOString(),
    };

    Database.createUser(newUser);

    const token = jwt.sign({ id: newUser.id, email: newUser.email, name: newUser.name, role: newUser.role }, JWT_SECRET, {
      expiresIn: '24h',
    });

    res.status(210).json({
      token,
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        role: newUser.role,
      },
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const user = Database.getUserByEmail(email);
    if (!user || !user.passwordHash) {
      res.status(400).json({ error: 'Invalid email or password' });
      return;
    }

    const isMatch = bcrypt.compareSync(password, user.passwordHash);
    if (!isMatch) {
      res.status(400).json({ error: 'Invalid email or password' });
      return;
    }

    const token = jwt.sign({ id: user.id, email: user.email, name: user.name, role: user.role }, JWT_SECRET, {
      expiresIn: '24h',
    });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  });

  app.get('/api/auth/me', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ user: req.user });
  });

  // --- PRODUCTS ENDPOINTS ---
  app.get('/api/products', (req: Request, res: Response) => {
    const { category, search, sortBy } = req.query;
    let products = Database.getProducts();

    if (category && typeof category === 'string') {
      products = products.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }

    if (search && typeof search === 'string') {
      const q = search.toLowerCase();
      products = products.filter(
        (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
      );
    }

    if (sortBy && typeof sortBy === 'string') {
      if (sortBy === 'price-low') {
        products.sort((a, b) => a.price - b.price);
      } else if (sortBy === 'price-high') {
        products.sort((a, b) => b.price - a.price);
      } else if (sortBy === 'newest') {
        products.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }
    }

    res.json(products);
  });

  app.get('/api/products/:id', (req: Request, res: Response) => {
    const product = Database.getProductById(req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json(product);
  });

  app.post('/api/products', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const { name, description, price, stock, category, image } = req.body;

    if (!name || !description || typeof price !== 'number' || typeof stock !== 'number' || !category) {
      res.status(400).json({ error: 'Missing product parameters or incorrect types' });
      return;
    }

    const defaultImage = image || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=600';

    const newProduct: Product = {
      id: 'prod_' + Math.random().toString(36).substr(2, 9),
      name,
      description,
      price,
      stock,
      category,
      image: defaultImage,
      createdAt: new Date().toISOString(),
    };

    Database.createProduct(newProduct);
    res.status(201).json(newProduct);
  });

  app.put('/api/products/:id', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const updated = Database.updateProduct(req.params.id, req.body);
    if (!updated) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/products/:id', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const success = Database.deleteProduct(req.params.id);
    if (!success) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json({ message: 'Product deleted successfully' });
  });

  // --- ORDERS ENDPOINTS ---
  app.get('/api/orders', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const orders = Database.getOrders();
    // Sort orders from newest to oldest
    orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(orders);
  });

  app.get('/api/orders/my', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthenticated' });
      return;
    }
    const orders = Database.getOrdersByUser(req.user.id);
    orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(orders);
  });

  app.post('/api/orders', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthenticated' });
      return;
    }

    const { items, shippingAddress } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0 || !shippingAddress) {
      res.status(400).json({ error: 'Cart items and shipping address are required' });
      return;
    }

    // Validate stock and compute price
    let totalPrice = 0;
    const validatedItems: CartItem[] = [];

    for (const item of items) {
      const dbProduct = Database.getProductById(item.productId || item.product?.id);
      if (!dbProduct) {
        res.status(400).json({ error: `Product with ID ${item.productId} not found` });
        return;
      }
      if (dbProduct.stock < item.quantity) {
        res.status(400).json({ error: `Insufficient stock for product ${dbProduct.name}` });
        return;
      }
      totalPrice += dbProduct.price * item.quantity;
      validatedItems.push({
        productId: dbProduct.id,
        product: dbProduct,
        quantity: item.quantity,
      });
    }

    const newOrder: Order = {
      id: 'ord_' + Math.random().toString(36).substr(2, 9),
      userId: req.user.id,
      userEmail: req.user.email,
      items: validatedItems,
      totalPrice,
      paymentStatus: 'paid', // Standard order logs directly to 'paid' in manual flow
      shippingAddress,
      createdAt: new Date().toISOString(),
    };

    Database.createOrder(newOrder);
    res.status(201).json(newOrder);
  });

  // --- STRIPE CHECKOUT PAYMENT ---
  app.post('/api/payment/checkout-session', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthenticated' });
      return;
    }

    const { items, shippingAddress } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0 || !shippingAddress) {
      res.status(400).json({ error: 'Cart items and shipping address are required' });
      return;
    }

    // Verify stock and calculate total price
    let totalPrice = 0;
    const validatedItems: CartItem[] = [];

    for (const item of items) {
      const dbProduct = Database.getProductById(item.productId || item.product?.id);
      if (!dbProduct) {
        res.status(400).json({ error: `Product with ID ${item.productId} not found` });
        return;
      }
      if (dbProduct.stock < item.quantity) {
        res.status(400).json({ error: `Insufficient stock for ${dbProduct.name}` });
        return;
      }
      totalPrice += dbProduct.price * item.quantity;
      validatedItems.push({
        productId: dbProduct.id,
        product: dbProduct,
        quantity: item.quantity,
      });
    }

    // Generate internal Order ID so we can match it back on successful checkout
    const orderId = 'ord_' + Math.random().toString(36).substr(2, 9);
    const stripe = getStripe();
    const appUrl = process.env.APP_URL || 'http://localhost:3000';

    if (!stripe) {
      // Graceful local test fallback if Stripe API Key is not configured
      // Creates a real order in the local file database as pending/paid, and directs to mock payment screen
      const newOrder: Order = {
        id: orderId,
        userId: req.user.id,
        userEmail: req.user.email,
        items: validatedItems,
        totalPrice,
        paymentStatus: 'pending',
        shippingAddress,
        createdAt: new Date().toISOString(),
      };
      Database.createOrder(newOrder);

      // Return a simulated checkout session redirect URL
      res.json({
        id: 'sim_session_' + Math.random().toString(36).substr(2, 9),
        url: `${appUrl}/?status=success&order_id=${orderId}&simulated=true`,
        isSimulated: true,
      });
      return;
    }

    try {
      // 1. Create a "pending" Order in the database first
      const newOrder: Order = {
        id: orderId,
        userId: req.user.id,
        userEmail: req.user.email,
        items: validatedItems,
        totalPrice,
        paymentStatus: 'pending',
        shippingAddress,
        createdAt: new Date().toISOString(),
      };
      Database.createOrder(newOrder);

      // 2. Create the real Stripe Checkout Session
      const lineItems = validatedItems.map((item) => ({
        price_data: {
          currency: 'usd',
          product_data: {
            name: item.product.name,
            description: item.product.description.substring(0, 100) + '...',
            images: [item.product.image],
          },
          unit_amount: Math.round(item.product.price * 100), // Stripe expects cents
        },
        quantity: item.quantity,
      }));

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: lineItems,
        mode: 'payment',
        success_url: `${appUrl}/?status=success&order_id=${orderId}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${appUrl}/?status=canceled&order_id=${orderId}`,
        customer_email: req.user.email,
        metadata: {
          orderId,
          userId: req.user.id,
        },
      });

      res.json({
        id: session.id,
        url: session.url,
        isSimulated: false,
      });
    } catch (stripeErr: any) {
      console.error('Stripe Checkout Session creation failed:', stripeErr);
      res.status(500).json({ error: stripeErr.message || 'Payment initiation failed' });
    }
  });

  // Success Confirmation Web Endpoint (Updates order status to 'paid')
  app.post('/api/payment/confirm-payment', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    const { orderId } = req.body;
    if (!orderId) {
      res.status(400).json({ error: 'Order ID is required for verification' });
      return;
    }

    const order = Database.getOrderById(orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    // Verify ownership
    if (order.userId !== req.user?.id && req.user?.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized to verify this order' });
      return;
    }

    Database.updateOrderStatus(orderId, 'paid');
    res.json({ message: 'Order payment successfully verified', order: Database.getOrderById(orderId) });
  });

  // --- VITE MIDDLEWARE SETUP ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // --- SERVER LISTEN ---
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[E-Commerce Platform] Backend listening on http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start full-stack server:', error);
});
