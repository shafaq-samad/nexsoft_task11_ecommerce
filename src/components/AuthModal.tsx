import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Mail, Lock, User, Shield } from 'lucide-react';
import { AuthResponse } from '../types.js';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (authData: AuthResponse) => void;
}

export default function AuthModal({ isOpen, onClose, onAuthSuccess }: AuthModalProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const url = isLogin ? '/api/auth/login' : '/api/auth/register';
    const payload = isLogin ? { email, password } : { name, email, password };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      onAuthSuccess(data);
      onClose();
      // Clear inputs
      setName('');
      setEmail('');
      setPassword('');
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          id="auth-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-neutral-900/60 backdrop-blur-sm"
        />

        {/* Modal Window */}
        <motion.div
          id="auth-modal-window"
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative z-10 w-full max-w-md overflow-hidden rounded border border-slate-200 bg-white p-6 shadow-2xl"
        >
          {/* Close button */}
          <button
            id="auth-modal-close"
            onClick={onClose}
            className="absolute top-4 right-4 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Heading */}
          <div className="mb-4 text-center">
            <h2 id="auth-modal-title" className="font-sans text-lg font-bold tracking-tight text-slate-900">
              {isLogin ? 'Sign In to Account' : 'Create Account'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {isLogin ? 'Log in to authorize orders and payments' : 'Register to begin shopping and managing catalog'}
            </p>
          </div>

          {error && (
            <div id="auth-error-alert" className="mb-3 flex items-center gap-2 rounded border border-red-200 bg-red-50 p-2 text-xs font-semibold text-red-600">
              <Shield className="h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form id="auth-form" onSubmit={handleSubmit} className="space-y-3">
            {!isLogin && (
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-500 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <User className="h-3.5 w-3.5" />
                  </span>
                  <input
                    id="register-name-input"
                    type="text"
                    required
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded border border-slate-200 py-1.5 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-600 focus:outline-none transition-colors bg-slate-50/50"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-500 mb-1">
                Email Address
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Mail className="h-3.5 w-3.5" />
                </span>
                <input
                  id="auth-email-input"
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded border border-slate-200 py-1.5 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-600 focus:outline-none transition-colors bg-slate-50/50"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-500 mb-1">
                Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Lock className="h-3.5 w-3.5" />
                </span>
                <input
                  id="auth-password-input"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded border border-slate-200 py-1.5 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-600 focus:outline-none transition-colors bg-slate-50/50"
                />
              </div>
            </div>

            <button
              id="auth-submit-button"
              type="submit"
              disabled={loading}
              className="mt-1 w-full rounded bg-indigo-600 py-2 text-xs font-bold tracking-wide text-white hover:bg-indigo-700 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer shadow-xs"
            >
              {loading ? 'Please wait...' : isLogin ? 'Sign In' : 'Sign Up'}
            </button>
          </form>

          {/* Quick Demo Help Text */}
          <div className="mt-3 rounded border border-slate-200 bg-slate-50 p-2.5 text-center text-[10px] text-slate-500">
            <p className="font-bold text-slate-700 uppercase tracking-wider">Demo Accounts Available:</p>
            <p className="mt-1">
              Customer: <span className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200 text-slate-800">customer@example.com</span> / <span className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200 text-slate-800">customerpassword</span>
            </p>
            <p className="mt-0.5">
              Admin: <span className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200 text-slate-800">admin@example.com</span> / <span className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200 text-slate-800">adminpassword</span>
            </p>
          </div>

          {/* Switch Tab link */}
          <div className="mt-4 text-center text-xs text-slate-500">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}
            <button
              id="auth-toggle-tab"
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
              }}
              className="ml-1 font-bold text-indigo-600 hover:underline cursor-pointer"
            >
              {isLogin ? 'Create one' : 'Sign in'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
