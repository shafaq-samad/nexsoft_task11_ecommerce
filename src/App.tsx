import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShoppingBag,
  SlidersHorizontal,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  ShoppingBag as CartIcon,
  X,
  CreditCard,
  History,
  ExternalLink,
} from 'lucide-react';

import Navbar from './components/Navbar.tsx';
import ProductCard from './components/ProductCard.tsx';
import ProductDetailsModal from './components/ProductDetailsModal.tsx';
import CartDrawer from './components/CartDrawer.tsx';
import AuthModal from './components/AuthModal.tsx';
import AdminPanel from './components/AdminPanel.tsx';
import { Product, CartItem, UserRole, AuthResponse, Order } from './types.ts';

export default function App() {
  // Session States
  const [userToken, setUserToken] = useState<string | null>(localStorage.getItem('token'));
  const [userName, setUserName] = useState<string | null>(localStorage.getItem('userName'));
  const [userEmail, setUserEmail] = useState<string | null>(localStorage.getItem('userEmail'));
  const [userRole, setUserRole] = useState<UserRole | null>(localStorage.getItem('userRole') as UserRole);

  // UI States
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isAdminView, setIsAdminView] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Catalog States
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');

  // Cart State (loaded from localStorage or empty)
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('cart');
    return saved ? JSON.parse(saved) : [];
  });

  // Purchase/Receipt States
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [paymentCancelAlert, setPaymentCancelAlert] = useState(false);
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  // Sync cart to localStorage
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cartItems));
  }, [cartItems]);

  // Fetch products from full-stack backend
  const fetchProducts = async () => {
    setLoadingProducts(true);
    try {
      const url = new URL('/api/products', window.location.origin);
      if (selectedCategory !== 'All') {
        url.searchParams.append('category', selectedCategory);
      }
      if (searchQuery) {
        url.searchParams.append('search', searchQuery);
      }
      if (sortBy !== 'featured') {
        url.searchParams.append('sortBy', sortBy);
      }

      const response = await fetch(url.toString());
      if (response.ok) {
        const data = await response.json();
        setProducts(data);
      }
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setLoadingProducts(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [selectedCategory, searchQuery, sortBy]);

  // Fetch user's orders
  const fetchMyOrders = async () => {
    if (!userToken) return;
    try {
      const response = await fetch('/api/orders/my', {
        headers: { Authorization: `Bearer ${userToken}` },
      });
      if (response.ok) {
        const data = await response.json();
        setMyOrders(data);
      }
    } catch (err) {
      console.error('Failed to load history:', err);
    }
  };

  useEffect(() => {
    if (userToken) {
      fetchMyOrders();
    }
  }, [userToken]);

  // Handle URL callback parameters for Stripe/checkout redirections
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('status');
    const orderId = params.get('order_id');

    if (status === 'success' && orderId) {
      // 1. Trigger backend payment verification & update to 'paid'
      const verifyPayment = async () => {
        try {
          const response = await fetch('/api/payment/confirm-payment', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${userToken}`,
            },
            body: JSON.stringify({ orderId }),
          });

          if (response.ok) {
            const data = await response.json();
            setCompletedOrder(data.order);
            setShowReceipt(true);
            
            // 2. Safely wipe out local shopping basket state
            setCartItems([]);
            localStorage.removeItem('cart');
            
            // Clean browser address bar query strings cleanly
            window.history.replaceState({}, document.title, '/');
            
            // Refresh catalog stock
            fetchProducts();
            fetchMyOrders();
          }
        } catch (err) {
          console.error('Verification failed:', err);
        }
      };

      if (userToken) {
        verifyPayment();
      }
    } else if (status === 'canceled') {
      setPaymentCancelAlert(true);
      window.history.replaceState({}, document.title, '/');
    }
  }, [userToken]);

  // Auth Operations
  const handleAuthSuccess = (data: AuthResponse) => {
    setUserToken(data.token);
    setUserName(data.user.name);
    setUserEmail(data.user.email);
    setUserRole(data.user.role);

    localStorage.setItem('token', data.token);
    localStorage.setItem('userName', data.user.name);
    localStorage.setItem('userEmail', data.user.email);
    localStorage.setItem('userRole', data.user.role);
  };

  const handleLogout = () => {
    setUserToken(null);
    setUserName(null);
    setUserEmail(null);
    setUserRole(null);
    setIsAdminView(false);

    localStorage.removeItem('token');
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userRole');
  };

  // Cart Operations
  const handleAddToCart = (product: Product) => {
    const existing = cartItems.find((item) => item.productId === product.id);

    if (existing) {
      if (existing.quantity >= product.stock) {
        alert(`Cannot add more. Only ${product.stock} units are currently available in stock.`);
        return;
      }
      setCartItems(
        cartItems.map((item) =>
          item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item
        )
      );
    } else {
      setCartItems([...cartItems, { productId: product.id, product, quantity: 1 }]);
    }

    // Visual feedback - slide cart open
    setIsCartOpen(true);
  };

  const handleUpdateCartQuantity = (productId: string, quantity: number) => {
    setCartItems(
      cartItems.map((item) => (item.productId === productId ? { ...item, quantity } : item))
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCartItems(cartItems.filter((item) => item.productId !== productId));
  };

  return (
    <div className="min-h-screen bg-white font-sans text-neutral-800 antialiased flex flex-col justify-between">
      <div>
        {/* Navigation */}
        <Navbar
          onOpenCart={() => setIsCartOpen(true)}
          cartCount={cartItems.reduce((sum, item) => sum + item.quantity, 0)}
          userToken={userToken}
          userName={userName}
          userRole={userRole}
          onLogout={handleLogout}
          onOpenAuth={() => setIsAuthOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          isAdminView={isAdminView}
          onToggleAdminView={() => setIsAdminView(!isAdminView)}
        />

        {/* Warning Toast Alerts */}
        {paymentCancelAlert && (
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-4 animate-fade-in">
            <div className="flex items-center justify-between rounded border border-amber-200 bg-amber-50/80 p-3 text-xs font-semibold text-amber-800 shadow-xs">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                <span>Checkout operation canceled. Your items have been securely retained in your shopping bag.</span>
              </div>
              <button onClick={() => setPaymentCancelAlert(false)} className="text-amber-500 hover:text-amber-700 cursor-pointer">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* --- CORE BODY WRAPPER --- */}
        <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          {isAdminView && userToken && userRole === 'admin' ? (
            /* Admin view portal */
            <AdminPanel userToken={userToken} onRefreshCatalog={fetchProducts} products={products} />
          ) : (
            /* Customer View Storefront */
            <div className="space-y-8">
              
              {/* Hero Showcase Banner */}
              {selectedCategory === 'All' && !searchQuery && (
                <div className="relative overflow-hidden rounded border border-slate-200 bg-slate-950 text-white shadow-xs">
                  {/* Visual Background image overlay */}
                  <div className="absolute inset-0 z-0 opacity-25">
                    <img
                      src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=1200"
                      alt="Meridian Store Showcase"
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-900/70 to-transparent z-0" />

                  {/* Content area */}
                  <div className="relative z-10 px-6 py-12 sm:p-16 max-w-2xl space-y-4">
                    <span className="inline-block text-[9px] uppercase font-mono font-bold tracking-widest text-slate-300 bg-white/10 border border-white/10 rounded px-2.5 py-0.5">
                      New Season Arrival
                    </span>
                    <h1 className="font-sans text-2xl sm:text-4xl font-extrabold tracking-tight leading-none text-white">
                      Curated luxury. Engineered for life.
                    </h1>
                    <p className="text-xs text-slate-300 leading-relaxed max-w-md font-sans">
                      Meticulously crafted items, custom functional specifications, and minimal silhouettes designed to optimize your day-to-day operations.
                    </p>
                    <div className="flex gap-2.5 pt-1">
                      <a
                        href="#catalog-grid"
                        className="inline-flex items-center gap-1.5 rounded bg-white px-4 py-2 text-xs font-bold text-slate-950 shadow hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <span>Explore Collections</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </a>
                      
                      {userToken && (
                        <button
                          onClick={() => {
                            fetchMyOrders();
                            setShowHistoryModal(true);
                          }}
                          className="inline-flex items-center gap-1.5 rounded bg-white/10 border border-white/10 backdrop-blur-xs px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20 transition-colors cursor-pointer"
                        >
                          <History className="h-3.5 w-3.5" />
                          <span>Order History</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Catalog Section Header */}
              <div id="catalog-grid" className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-3 gap-3">
                <div>
                  <h2 className="font-sans text-sm font-bold uppercase tracking-wider text-slate-900">
                    {selectedCategory === 'All' ? 'Curated Catalog' : `${selectedCategory} Collection`}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5 font-sans">
                    {products.length} elegant items matching your selected criteria
                  </p>
                </div>

                {/* Sort selector dropdown */}
                <div className="flex items-center gap-1.5 self-start sm:self-auto">
                  <SlidersHorizontal className="h-3 w-3 text-slate-400" />
                  <span className="text-xs text-slate-500 font-semibold">Sort by:</span>
                  <select
                    id="sortBy-selector"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="rounded border border-slate-200 bg-white py-1 pl-2 pr-7 text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-600 transition-colors cursor-pointer"
                  >
                    <option value="featured">Featured Picks</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                    <option value="newest">Newest Arrivals</option>
                  </select>
                </div>
              </div>

              {/* Products Grid list */}
              {loadingProducts ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className="animate-pulse flex flex-col rounded border border-slate-200 bg-white p-3 space-y-3 shadow-xs">
                      <div className="aspect-square w-full rounded bg-slate-100" />
                      <div className="h-3 w-2/3 rounded bg-slate-100" />
                      <div className="h-2 w-5/6 rounded bg-slate-100" />
                      <div className="h-6 w-1/3 rounded bg-slate-100" />
                    </div>
                  ))}
                </div>
              ) : products.length === 0 ? (
                <div className="text-center py-16 rounded border border-dashed border-slate-200">
                  <ShoppingBag className="mx-auto h-8 w-8 text-slate-300 stroke-1" />
                  <p className="mt-2 text-xs font-bold text-slate-700">No items matched your queries</p>
                  <p className="text-xs text-slate-400 mt-0.5">Try resetting criteria or updating parameters</p>
                  <button
                    onClick={() => {
                      setSelectedCategory('All');
                      setSearchQuery('');
                      setSortBy('featured');
                    }}
                    className="mt-4 rounded bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer shadow-xs"
                  >
                    Reset Search Parameters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onAddToCart={handleAddToCart}
                      onViewDetails={setSelectedProduct}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* --- FOOTER BANNER --- */}
      <footer className="border-t border-slate-200 bg-slate-50 py-10 mt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center space-y-3">
          <div className="font-sans text-xs font-extrabold tracking-widest text-slate-900">
            MÉRIDIAN
          </div>
          <p className="text-[10px] text-slate-400 max-w-md mx-auto leading-relaxed">
            Curators of high-end accessories, footwear, technical apparel, and premium hardware. Underwritten by certified secure Stripe checkout sandbox.
          </p>
          <div className="flex justify-center gap-4 text-[9px] text-slate-400 font-bold uppercase tracking-wider pt-1">
            <span>Secure SSL Encrypted</span>
            <span>•</span>
            <span>Stripe Sandbox verified</span>
            <span>•</span>
            <span>Developer Space</span>
          </div>
          <p className="text-[9px] text-slate-400 font-mono">
            &copy; 2026 Meridian Curated Goods Inc. All rights reserved.
          </p>
        </div>
      </footer>

      {/* --- OVERLAYS & MODALS SYSTEMS --- */}

      {/* Product Details Modal */}
      <ProductDetailsModal
        product={selectedProduct}
        isOpen={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Cart Slider Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        userToken={userToken}
        userEmail={userEmail}
        onOpenAuth={() => {
          setIsCartOpen(false);
          setIsAuthOpen(true);
        }}
      />

      {/* Authentication Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      {/* History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setShowHistoryModal(false)}
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded border border-slate-200 bg-white p-5 shadow-2xl">
            <button
              onClick={() => setShowHistoryModal(false)}
              className="absolute top-4 right-4 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="font-sans text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-2.5 mb-3">
              <History className="h-4 w-4 text-slate-500" />
              <span>Your Personal Order History</span>
            </h3>

            <div className="max-h-96 overflow-y-auto space-y-3 pr-1">
              {myOrders.length === 0 ? (
                <div className="text-center py-10">
                  <ShoppingBag className="mx-auto h-8 w-8 text-slate-300 stroke-1 mb-2" />
                  <p className="text-xs text-slate-400 font-bold">You haven't placed any orders yet.</p>
                </div>
              ) : (
                myOrders.map((order) => (
                  <div key={order.id} className="rounded border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                    <div className="flex justify-between items-center text-xs">
                      <div>
                        <span className="font-mono font-bold text-slate-800">{order.id}</span>
                        <p className="text-[10px] text-slate-400 mt-0.5">{new Date(order.createdAt).toLocaleDateString()}</p>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-slate-900 font-mono">${order.totalPrice.toFixed(2)}</span>
                        <span className="block text-[10px] text-emerald-600 font-bold uppercase tracking-wider">{order.paymentStatus}</span>
                      </div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded p-2 text-[10px] space-y-1">
                      {order.items.map((item) => (
                        <div key={item.productId} className="flex justify-between text-slate-600">
                          <span>{item.product?.name} x{item.quantity}</span>
                          <span className="font-mono text-slate-800">${((item.product?.price || 0) * item.quantity).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Successful Purchase/Receipt Modal */}
      {showReceipt && completedOrder && (
        <div id="receipt-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop overlay */}
          <div
            onClick={() => setShowReceipt(false)}
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
          />

          {/* Receipt Window container */}
          <div className="relative z-10 w-full max-w-lg overflow-hidden rounded border border-slate-200 bg-white p-5 shadow-2xl space-y-4">
            <div className="text-center space-y-1">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h3 className="font-sans text-base font-bold text-slate-900">
                Payment Authorized Successfully
              </h3>
              <p className="text-xs text-slate-400">
                Thank you for shopping at Meridian. Your invoice has been generated.
              </p>
            </div>

            {/* Order stats metadata */}
            <div className="rounded border border-slate-200 bg-slate-50 p-3 text-xs space-y-2">
              <div className="flex justify-between border-b border-slate-200/50 pb-1.5">
                <span className="text-slate-500 font-semibold">Invoice Ref:</span>
                <span className="font-mono font-bold text-slate-800">{completedOrder.id}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/50 pb-1.5">
                <span className="text-slate-500 font-semibold">Customer Email:</span>
                <span className="font-bold text-slate-800">{completedOrder.userEmail}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-semibold">Delivery Address:</span>
                <span className="font-bold text-slate-800 text-right max-w-xs truncate">
                  {completedOrder.shippingAddress.address}, {completedOrder.shippingAddress.city}
                </span>
              </div>
            </div>

            {/* Checklist of products */}
            <div className="border border-slate-200 rounded overflow-hidden text-xs">
              <div className="bg-slate-50 px-3 py-1.5 font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                Purchased Items Summary
              </div>
              <div className="divide-y divide-slate-200 px-3">
                {completedOrder.items.map((item) => (
                  <div key={item.productId} className="flex py-2 justify-between">
                    <span className="text-slate-600">
                      {item.product?.name} <span className="text-slate-400 font-semibold">x{item.quantity}</span>
                    </span>
                    <span className="font-mono font-bold text-slate-800">
                      ${((item.product?.price || 0) * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="bg-slate-50 px-3 py-2 border-t border-slate-200 flex justify-between font-bold text-slate-900 text-xs uppercase tracking-wider">
                <span>Grand Total Paid</span>
                <span className="font-mono text-sm">${completedOrder.totalPrice.toFixed(2)}</span>
              </div>
            </div>

            {/* Actions button */}
            <button
              id="receipt-close-action"
              onClick={() => setShowReceipt(false)}
              className="w-full rounded bg-indigo-600 py-2.5 text-xs font-bold tracking-wide text-white hover:bg-indigo-700 transition-colors text-center cursor-pointer shadow-xs"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
