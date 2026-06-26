import React from 'react';
import { ShoppingBag, Search, User, LogOut, ShieldAlert, SlidersHorizontal } from 'lucide-react';
import { UserRole } from '../types.js';

interface NavbarProps {
  onOpenCart: () => void;
  cartCount: number;
  userToken: string | null;
  userName: string | null;
  userRole: UserRole | null;
  onLogout: () => void;
  onOpenAuth: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: string;
  onCategoryChange: (cat: string) => void;
  isAdminView: boolean;
  onToggleAdminView: () => void;
}

export default function Navbar({
  onOpenCart,
  cartCount,
  userToken,
  userName,
  userRole,
  onLogout,
  onOpenAuth,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  isAdminView,
  onToggleAdminView,
}: NavbarProps) {
  const categories = ['All', 'Accessories', 'Electronics', 'Footwear', 'Apparel'];

  return (
    <nav className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between gap-4">
          
          {/* Brand Logo */}
          <div className="flex shrink-0 items-center">
            <button
              onClick={() => {
                onCategoryChange('All');
                if (isAdminView) onToggleAdminView();
              }}
              className="font-mono text-base font-bold tracking-widest text-slate-900 focus:outline-none cursor-pointer flex items-center gap-2"
            >
              <span className="bg-indigo-600 text-white px-1.5 py-0.5 rounded text-xs font-black">M</span>
              <span className="font-extrabold tracking-widest">MÉRIDIAN</span>
            </button>
          </div>

          {/* Search Bar - hidden in Admin View */}
          {!isAdminView && (
            <div className="hidden md:flex flex-1 max-w-sm relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
                <Search className="h-3.5 w-3.5" />
              </span>
              <input
                id="navbar-search"
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search catalog, categories, collections..."
                className="w-full rounded bg-slate-50 border border-slate-200 py-1.5 pl-9 pr-4 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
              />
            </div>
          )}

          {/* Actions & Session indicators */}
          <div className="flex items-center gap-3">
            {/* Quick admin switch badge */}
            {userToken && userRole === 'admin' && (
              <button
                id="admin-dashboard-toggle"
                onClick={onToggleAdminView}
                className={`flex items-center gap-1 rounded px-3 py-1.5 text-xs font-semibold tracking-wide transition-all ${
                  isAdminView
                    ? 'bg-red-50 text-red-600 border border-red-200'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                {isAdminView ? (
                  <>
                    <SlidersHorizontal className="h-3 w-3" />
                    <span>Storefront</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-3 w-3" />
                    <span>Admin Dashboard</span>
                  </>
                )}
              </button>
            )}

            {/* Auth panel */}
            {userToken ? (
              <div id="user-profile-badge" className="flex items-center gap-2.5">
                <div className="hidden sm:flex flex-col text-right">
                  <span className="text-xs font-bold text-slate-800 leading-tight">{userName}</span>
                  <span className="text-[9px] font-mono font-semibold text-slate-400 tracking-wider">
                    {userRole === 'admin' ? 'SYSTEM ADMIN' : 'CUSTOMER'}
                  </span>
                </div>
                
                {/* Logout trigger */}
                <button
                  id="logout-btn"
                  onClick={onLogout}
                  title="Log Out"
                  className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                id="signin-modal-trigger"
                onClick={onOpenAuth}
                className="flex items-center gap-1.5 rounded bg-slate-50 border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <User className="h-3 w-3.5" />
                <span>Sign In</span>
              </button>
            )}

            {/* Cart Trigger Button - hidden in Admin View */}
            {!isAdminView && (
              <button
                id="cart-trigger-btn"
                onClick={onOpenCart}
                className="relative rounded p-1.5 text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <ShoppingBag className="h-4.5 w-4.5 text-slate-800" />
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-[9px] font-mono font-bold text-white shadow-sm">
                    {cartCount}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Categories ribbon sub-menu - hidden in Admin View */}
        {!isAdminView && (
          <div className="border-t border-slate-100 py-1.5 flex items-center justify-between gap-4 overflow-x-auto scrollbar-none">
            <div className="flex gap-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => onCategoryChange(cat)}
                  className={`rounded px-2.5 py-1 text-xs font-semibold tracking-wide transition-all ${
                    (selectedCategory === cat)
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Mobile search bar */}
            <div className="flex md:hidden relative w-40 shrink-0">
              <span className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-slate-400 pointer-events-none">
                <Search className="h-3 w-3" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search..."
                className="w-full rounded border border-slate-200 py-0.5 pl-7 pr-2 text-[10px] text-slate-800 placeholder-slate-400 focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
