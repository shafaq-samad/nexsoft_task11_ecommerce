import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ShoppingBag, ShieldCheck, Truck, RefreshCw } from 'lucide-react';
import { Product } from '../types.js';

interface ProductDetailsModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (p: Product) => void;
}

export default function ProductDetailsModal({ product, isOpen, onClose, onAddToCart }: ProductDetailsModalProps) {
  if (!isOpen || !product) return null;

  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= 5;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          id="details-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-neutral-900/60 backdrop-blur-sm"
        />

        {/* Modal Window */}
        <motion.div
          id="details-modal-window"
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative z-10 w-full max-w-4xl overflow-hidden rounded border border-slate-200 bg-white shadow-2xl"
        >
          {/* Close button */}
          <button
            id="details-modal-close"
            onClick={onClose}
            className="absolute top-4 right-4 z-20 rounded bg-white/80 p-1.5 text-slate-500 backdrop-blur-sm border border-slate-200 hover:bg-white hover:text-slate-700 transition-colors shadow-xs"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Grid Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2">
            {/* Left Column: Image */}
            <div className="relative aspect-square md:aspect-auto md:h-[480px] bg-slate-50">
              <img
                src={product.image}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center"
              />
              <span className="absolute top-4 left-4 rounded bg-slate-900/90 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-white border border-white/10">
                {product.category}
              </span>
            </div>

            {/* Right Column: Info details */}
            <div className="flex flex-col p-6 md:p-8 justify-between h-full md:h-[480px] overflow-y-auto">
              <div>
                <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-slate-400">
                  Premium Quality Selection
                </span>
                <h2 id="details-product-title" className="mt-1 font-sans text-xl font-bold text-slate-900 leading-tight">
                  {product.name}
                </h2>

                {/* Price & Stock */}
                <div className="mt-3 flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="font-mono text-xl font-bold text-slate-900">
                    ${product.price.toFixed(2)}
                  </div>

                  <div>
                    {isOutOfStock ? (
                      <span className="text-xs font-mono font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-200">
                        Out of Stock
                      </span>
                    ) : isLowStock ? (
                      <span className="text-xs font-mono font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        {product.stock} left in stock!
                      </span>
                    ) : (
                      <span className="text-xs font-mono font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        In Stock ({product.stock} units)
                      </span>
                    )}
                  </div>
                </div>

                {/* Description */}
                <div className="mt-4">
                  <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Product Description
                  </h4>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                    {product.description}
                  </p>
                </div>

                {/* Guarantees */}
                <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Truck className="h-3.5 w-3.5 text-slate-400" />
                    <span>Free priority shipping on orders over $150</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <RefreshCw className="h-3.5 w-3.5 text-slate-400" />
                    <span>30-day hassle-free returns & replacement guarantee</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
                    <span>Encrypted payments & checkout verification</span>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="mt-6 md:mt-0">
                <button
                  id="details-add-to-cart-action"
                  onClick={() => {
                    onAddToCart(product);
                    onClose();
                  }}
                  disabled={isOutOfStock}
                  className={`flex w-full items-center justify-center gap-2 rounded py-2.5 text-xs font-semibold tracking-wide transition-all ${
                    isOutOfStock
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-[0.98]'
                  }`}
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  {isOutOfStock ? 'Sold Out' : 'Add to Shopping Bag'}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
