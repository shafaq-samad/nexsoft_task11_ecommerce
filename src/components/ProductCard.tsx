import React from 'react';
import { ShoppingBag, Eye } from 'lucide-react';
import { Product } from '../types.js';

interface ProductCardProps {
  key?: string;
  product: Product;
  onAddToCart: (p: Product) => void;
  onViewDetails: (p: Product) => void;
}

export default function ProductCard({ product, onAddToCart, onViewDetails }: ProductCardProps) {
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= 5;

  return (
    <div
      id={`product-card-${product.id}`}
      className="group relative flex flex-col overflow-hidden rounded border border-slate-200 bg-white hover:border-slate-300 hover:shadow-md/5 transition-all duration-300"
    >
      {/* Product Image Area */}
      <div className="relative aspect-square overflow-hidden bg-slate-50 border-b border-slate-100">
        <img
          src={product.image}
          alt={product.name}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center group-hover:scale-102 transition-transform duration-500"
        />

        {/* Badge Overlay */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          <span className="rounded bg-white/95 border border-slate-200 px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider text-slate-700 shadow-xs">
            {product.category}
          </span>
          {isOutOfStock ? (
            <span className="rounded bg-red-600 px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider text-white shadow-xs">
              Out of Stock
            </span>
          ) : isLowStock ? (
            <span className="rounded bg-amber-500 px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider text-white shadow-xs">
              {product.stock} units left
            </span>
          ) : null}
        </div>

        {/* Quick View Button Hover Overlay */}
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <button
            id={`quick-view-btn-${product.id}`}
            onClick={() => onViewDetails(product)}
            className="flex items-center gap-1.5 rounded border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 shadow-md hover:bg-slate-50 transition-colors"
          >
            <Eye className="h-3.5 w-3.5 text-slate-500" />
            <span>Quick View</span>
          </button>
        </div>
      </div>

      {/* Info Area */}
      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex-1">
          <h3 className="font-sans text-xs font-semibold text-slate-900 hover:text-indigo-600 transition-colors line-clamp-1">
            <button onClick={() => onViewDetails(product)} className="text-left focus:outline-none cursor-pointer">
              {product.name}
            </button>
          </h3>
          <p className="mt-1 text-xs text-slate-400 line-clamp-2 leading-relaxed h-8">
            {product.description}
          </p>
        </div>

        {/* Footer Area */}
        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
          <div className="font-mono text-xs font-bold text-slate-900">
            ${product.price.toFixed(2)}
          </div>

          <button
            id={`add-to-cart-btn-${product.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onAddToCart(product);
            }}
            disabled={isOutOfStock}
            className={`flex items-center gap-1 rounded px-2.5 py-1.5 text-xs font-semibold tracking-wide transition-all ${
              isOutOfStock
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95 cursor-pointer'
            }`}
          >
            <ShoppingBag className="h-3 w-3" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </div>
  );
}
