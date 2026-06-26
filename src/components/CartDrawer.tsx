import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Trash2, Plus, Minus, ArrowRight, ShoppingCart, ShoppingBag, ShieldCheck } from 'lucide-react';
import { CartItem, Product, ShippingAddress } from '../types.js';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (productId: string, q: number) => void;
  onRemoveItem: (productId: string) => void;
  userToken: string | null;
  userEmail: string | null;
  onOpenAuth: () => void;
}

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  userToken,
  userEmail,
  onOpenAuth,
}: CartDrawerProps) {
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  // Address Form States
  const [shippingAddress, setShippingAddress] = useState<ShippingAddress>({
    name: '',
    email: userEmail || '',
    address: '',
    city: '',
    postalCode: '',
    country: 'United States',
  });

  const [formError, setFormError] = useState('');

  // Calculations
  const subtotal = cartItems.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const tax = subtotal * 0.08; // 8% Tax
  const shippingCost = subtotal > 150 || subtotal === 0 ? 0 : 15.00;
  const total = subtotal + tax + shippingCost;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setShippingAddress((prev) => ({ ...prev, [name]: value }));
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!userToken) {
      onOpenAuth();
      return;
    }

    if (!shippingAddress.name || !shippingAddress.address || !shippingAddress.city || !shippingAddress.postalCode) {
      setFormError('Please fill out all shipping fields.');
      return;
    }

    setCheckoutLoading(true);

    try {
      // Direct integration to full-stack checkout-session API
      const response = await fetch('/api/payment/checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userToken}`,
        },
        body: JSON.stringify({
          items: cartItems.map(item => ({
            productId: item.productId,
            quantity: item.quantity
          })),
          shippingAddress,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Checkout initiation failed');
      }

      // If Stripe or simulated payment provider gives a checkout URL, redirect
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error('No checkout redirection URL provided.');
      }
    } catch (err: any) {
      setFormError(err.message || 'Payment server connection failed.');
    } finally {
      setCheckoutLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-hidden">
        {/* Backdrop overlay */}
        <motion.div
          id="cart-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-neutral-900/40 backdrop-blur-sm"
        />

        {/* Drawer panel */}
        <div className="absolute inset-y-0 right-0 flex max-w-full pl-10">
          <motion.div
            id="cart-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="flex w-screen max-w-md flex-col bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 p-4 bg-slate-50">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-slate-800" />
                <h2 className="font-sans text-sm font-bold text-slate-900 uppercase tracking-wide">
                  Shopping Bag
                </h2>
                <span className="rounded bg-indigo-100 px-2 py-0.5 text-xs font-mono font-bold text-indigo-700">
                  {cartItems.reduce((sum, item) => sum + item.quantity, 0)}
                </span>
              </div>
              <button
                id="cart-close-btn"
                onClick={onClose}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Content body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {cartItems.length === 0 ? (
                <div id="cart-empty-state" className="flex flex-col items-center justify-center h-64 text-center">
                  <ShoppingBag className="h-10 w-10 text-slate-300 stroke-1 mb-3" />
                  <p className="text-xs font-semibold text-slate-500">Your shopping bag is empty</p>
                  <button
                    onClick={onClose}
                    className="mt-3 text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline"
                  >
                    Continue Exploring Catalog
                  </button>
                </div>
              ) : !showAddressForm ? (
                /* Item list view */
                <div className="divide-y divide-slate-100">
                  {cartItems.map((item) => (
                    <div key={item.productId} className="flex py-3 first:pt-0 last:pb-0 gap-3">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded border border-slate-200 bg-slate-50">
                        <img
                          src={item.product.image}
                          alt={item.product.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-center"
                        />
                      </div>

                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <div className="flex justify-between text-xs font-semibold text-slate-900">
                            <h3 className="line-clamp-1">{item.product.name}</h3>
                            <p className="ml-4 font-mono font-bold text-slate-900">${(item.product.price * item.quantity).toFixed(2)}</p>
                          </div>
                          <p className="mt-0.5 text-[10px] font-mono text-slate-400 uppercase tracking-wider">{item.product.category}</p>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          {/* Quantity modifiers */}
                          <div className="flex items-center gap-1 rounded border border-slate-200 bg-slate-50 p-0.5">
                            <button
                              id={`qty-minus-${item.productId}`}
                              disabled={item.quantity <= 1}
                              onClick={() => onUpdateQuantity(item.productId, item.quantity - 1)}
                              className="rounded p-0.5 text-slate-500 hover:bg-white disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer"
                            >
                              <Minus className="h-2.5 w-2.5" />
                            </button>
                            <span className="w-4 text-center text-xs font-mono font-bold text-slate-700">
                              {item.quantity}
                            </span>
                            <button
                              id={`qty-plus-${item.productId}`}
                              disabled={item.quantity >= item.product.stock}
                              onClick={() => onUpdateQuantity(item.productId, item.quantity + 1)}
                              className="rounded p-0.5 text-slate-500 hover:bg-white disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer"
                            >
                              <Plus className="h-2.5 w-2.5" />
                            </button>
                          </div>

                          <button
                            id={`remove-item-${item.productId}`}
                            onClick={() => onRemoveItem(item.productId)}
                            className="flex items-center gap-0.5 text-xs font-semibold text-red-500 hover:text-red-700 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* Shipping Information Form */
                <form id="shipping-address-form" onSubmit={handleCheckoutSubmit} className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h3 className="font-sans text-xs font-bold text-slate-800 uppercase tracking-wide">
                      Shipping Address
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowAddressForm(false)}
                      className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      Back to items
                    </button>
                  </div>

                  {formError && (
                    <div className="rounded bg-red-50 p-2 text-xs font-semibold text-red-600 border border-red-200">
                      {formError}
                    </div>
                  )}

                  <div className="space-y-2">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Recipient Name</label>
                      <input
                        type="text"
                        name="name"
                        required
                        value={shippingAddress.name}
                        onChange={handleInputChange}
                        placeholder="John Doe"
                        className="w-full rounded border border-slate-200 p-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-600 focus:outline-none transition-colors bg-slate-50/50"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Delivery Email</label>
                      <input
                        type="email"
                        name="email"
                        required
                        value={shippingAddress.email}
                        onChange={handleInputChange}
                        placeholder="john@example.com"
                        className="w-full rounded border border-slate-200 p-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-600 focus:outline-none transition-colors bg-slate-50/50"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Street Address</label>
                      <input
                        type="text"
                        name="address"
                        required
                        value={shippingAddress.address}
                        onChange={handleInputChange}
                        placeholder="123 Shopping Blvd Apt 4B"
                        className="w-full rounded border border-slate-200 p-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-600 focus:outline-none transition-colors bg-slate-50/50"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">City</label>
                        <input
                          type="text"
                          name="city"
                          required
                          value={shippingAddress.city}
                          onChange={handleInputChange}
                          placeholder="San Francisco"
                          className="w-full rounded border border-slate-200 p-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-600 focus:outline-none transition-colors bg-slate-50/50"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Postal Code</label>
                        <input
                          type="text"
                          name="postalCode"
                          required
                          value={shippingAddress.postalCode}
                          onChange={handleInputChange}
                          placeholder="94103"
                          className="w-full rounded border border-slate-200 p-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-600 focus:outline-none transition-colors bg-slate-50/50"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Country</label>
                      <select
                        name="country"
                        value={shippingAddress.country}
                        onChange={handleInputChange}
                        className="w-full rounded border border-slate-200 p-1.5 text-xs text-slate-800 bg-white focus:border-indigo-600 focus:outline-none transition-colors"
                      >
                        <option value="United States">United States</option>
                        <option value="Canada">Canada</option>
                        <option value="United Kingdom">United Kingdom</option>
                        <option value="Germany">Germany</option>
                        <option value="France">France</option>
                      </select>
                    </div>
                  </div>

                  <button
                    id="submit-payment-btn"
                    type="submit"
                    disabled={checkoutLoading}
                    className="w-full mt-3 flex items-center justify-center gap-1.5 rounded bg-indigo-600 py-2.5 text-xs font-bold tracking-wide text-white hover:bg-indigo-700 focus:outline-none disabled:opacity-40 transition-all cursor-pointer shadow-sm"
                  >
                    {checkoutLoading ? (
                      <span>Redirecting to payment gateway...</span>
                    ) : (
                      <>
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Authorize Secure Stripe Checkout</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>

            {/* Footer Calculation checkout Panel */}
            {cartItems.length > 0 && (
              <div className="border-t border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="space-y-1 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-mono font-bold text-slate-900">${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Estimated Tax (8%)</span>
                    <span className="font-mono font-bold text-slate-900">${tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span className="font-mono font-bold text-slate-900">
                      {shippingCost === 0 ? 'FREE' : `$${shippingCost.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-1.5 text-xs font-bold text-slate-900">
                    <span>Estimated Total</span>
                    <span className="font-mono text-sm font-bold text-indigo-600">${total.toFixed(2)}</span>
                  </div>
                </div>

                {!showAddressForm ? (
                  /* Action trigger to checkout details */
                  <div>
                    {userToken ? (
                      <button
                        id="proceed-to-shipping-btn"
                        onClick={() => {
                          // Prefill shipping email if present
                          setShippingAddress(prev => ({ ...prev, email: userEmail || '' }));
                          setShowAddressForm(true);
                        }}
                        className="flex w-full items-center justify-center gap-1.5 rounded bg-indigo-600 py-2.5 text-xs font-bold tracking-wide text-white hover:bg-indigo-700 transition-colors cursor-pointer shadow-sm"
                      >
                        <span>Proceed to Delivery details</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        id="prompt-signin-checkout-btn"
                        onClick={onOpenAuth}
                        className="w-full rounded bg-indigo-600 py-2.5 text-xs font-bold tracking-wide text-white hover:bg-indigo-700 transition-colors text-center cursor-pointer shadow-sm"
                      >
                        Sign In to Complete Checkout
                      </button>
                    )}
                  </div>
                ) : null}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </AnimatePresence>
  );
}
