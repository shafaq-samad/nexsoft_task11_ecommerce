import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { User, Product, Order } from '../types.js';

const DATA_DIR = path.join(process.cwd(), 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

// Ensure data directory and files exist
function initDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  // Pre-seed default users
  if (!fs.existsSync(USERS_FILE)) {
    const defaultAdminHash = bcrypt.hashSync('adminpassword', 10);
    const defaultCustomerHash = bcrypt.hashSync('customerpassword', 10);

    const initialUsers: User[] = [
      {
        id: 'user_admin_1',
        email: 'admin@example.com',
        name: 'Alex Admin',
        role: 'admin',
        passwordHash: defaultAdminHash,
        createdAt: new Date().toISOString()
      },
      {
        id: 'user_customer_1',
        email: 'customer@example.com',
        name: 'Jane Customer',
        role: 'customer',
        passwordHash: defaultCustomerHash,
        createdAt: new Date().toISOString()
      }
    ];
    fs.writeFileSync(USERS_FILE, JSON.stringify(initialUsers, null, 2));
  }

  // Pre-seed default products
  if (!fs.existsSync(PRODUCTS_FILE)) {
    const initialProducts: Product[] = [
      {
        id: 'prod_1',
        name: 'Vanguard Chronograph Watch',
        description: 'Meticulously crafted timepiece featuring an elegant stainless steel chassis, durable sapphire crystal protection, and a genuine Italian leather strap. Designed for the modern professional.',
        price: 249.00,
        stock: 12,
        category: 'Accessories',
        image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=600',
        createdAt: new Date().toISOString()
      },
      {
        id: 'prod_2',
        name: 'AcousticPro ANC Headphones',
        description: 'Immersive sound quality combined with industry-leading active noise cancellation. Features plush memory foam earcups, crystal-clear beamforming microphone array, and up to 40 hours of continuous playback.',
        price: 189.99,
        stock: 25,
        category: 'Electronics',
        image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=600',
        createdAt: new Date().toISOString()
      },
      {
        id: 'prod_3',
        name: 'Meridian Waterproof Backpack',
        description: 'An urban minimalist backpack engineered from high-density ballistic nylon. Fits up to a 16-inch laptop with dedicated waterproof compartments, padded straps, and a concealed security pocket.',
        price: 85.00,
        stock: 18,
        category: 'Accessories',
        image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&q=80&w=600',
        createdAt: new Date().toISOString()
      },
      {
        id: 'prod_4',
        name: 'EcoWeave Knit Sneakers',
        description: 'Ultra-lightweight, high-breathability sneakers crafted from 100% recycled marine fibers. Outfitted with responsive bio-foam cushioning for maximum shock absorption and effortless, style-conscious comfort.',
        price: 110.00,
        stock: 15,
        category: 'Footwear',
        image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=600',
        createdAt: new Date().toISOString()
      },
      {
        id: 'prod_5',
        name: 'Luxe Merino Wool Sweater',
        description: 'Spun from pure, extra-fine Australian Merino wool. Delivers exceptional lightweight warmth, unparalleled natural breathability, and a modern tailored fit that layers perfectly.',
        price: 125.00,
        stock: 8,
        category: 'Apparel',
        image: 'https://images.unsplash.com/photo-1614975058789-41316d0e2e9c?auto=format&fit=crop&q=80&w=600',
        createdAt: new Date().toISOString()
      },
      {
        id: 'prod_6',
        name: 'Titanium Qi Wireless Charger',
        description: 'Premium Qi-certified fast-charging station milled from a single block of aerospace-grade titanium and finished with a soft-touch matte surface. Safe, beautiful, and supports up to 15W wireless output.',
        price: 49.99,
        stock: 30,
        category: 'Electronics',
        image: 'https://images.unsplash.com/photo-1622445262465-2481c4574875?auto=format&fit=crop&q=80&w=600',
        createdAt: new Date().toISOString()
      }
    ];
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(initialProducts, null, 2));
  }

  // Pre-seed empty orders
  if (!fs.existsSync(ORDERS_FILE)) {
    fs.writeFileSync(ORDERS_FILE, JSON.stringify([], null, 2));
  }
}

// Run initial configurations
initDb();

export class Database {
  // --- USERS OPERATIONS ---
  static getUsers(): User[] {
    try {
      const data = fs.readFileSync(USERS_FILE, 'utf8');
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  static getUserByEmail(email: string): User | undefined {
    const users = this.getUsers();
    return users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  static getUserById(id: string): User | undefined {
    const users = this.getUsers();
    return users.find(u => u.id === id);
  }

  static createUser(user: User): User {
    const users = this.getUsers();
    users.push(user);
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
    return user;
  }

  // --- PRODUCTS OPERATIONS ---
  static getProducts(): Product[] {
    try {
      const data = fs.readFileSync(PRODUCTS_FILE, 'utf8');
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  static getProductById(id: string): Product | undefined {
    const products = this.getProducts();
    return products.find(p => p.id === id);
  }

  static createProduct(product: Product): Product {
    const products = this.getProducts();
    products.push(product);
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2));
    return product;
  }

  static updateProduct(id: string, updatedFields: Partial<Product>): Product | undefined {
    const products = this.getProducts();
    const index = products.findIndex(p => p.id === id);
    if (index === -1) return undefined;

    const updatedProduct = { ...products[index], ...updatedFields };
    products[index] = updatedProduct;
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2));
    return updatedProduct;
  }

  static deleteProduct(id: string): boolean {
    const products = this.getProducts();
    const filtered = products.filter(p => p.id !== id);
    if (products.length === filtered.length) return false;

    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(filtered, null, 2));
    return true;
  }

  // --- ORDERS OPERATIONS ---
  static getOrders(): Order[] {
    try {
      const data = fs.readFileSync(ORDERS_FILE, 'utf8');
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  static getOrderById(id: string): Order | undefined {
    const orders = this.getOrders();
    return orders.find(o => o.id === id);
  }

  static getOrdersByUser(userId: string): Order[] {
    const orders = this.getOrders();
    return orders.filter(o => o.userId === userId);
  }

  static createOrder(order: Order): Order {
    const orders = this.getOrders();
    orders.push(order);
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));

    // Deduct stock on successfully placing order (or creating session)
    for (const item of order.items) {
      const prod = this.getProductById(item.productId);
      if (prod) {
        this.updateProduct(item.productId, {
          stock: Math.max(0, prod.stock - item.quantity)
        });
      }
    }

    return order;
  }

  static updateOrderStatus(id: string, paymentStatus: 'pending' | 'paid' | 'canceled'): Order | undefined {
    const orders = this.getOrders();
    const index = orders.findIndex(o => o.id === id);
    if (index === -1) return undefined;

    orders[index].paymentStatus = paymentStatus;
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
    return orders[index];
  }
}
