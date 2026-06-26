import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Box, ShoppingBag, DollarSign, Package, Check, X } from 'lucide-react';
import { Product, Order } from '../types.js';

interface AdminPanelProps {
  userToken: string;
  onRefreshCatalog: () => void;
  products: Product[];
}

export default function AdminPanel({ userToken, onRefreshCatalog, products }: AdminPanelProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<'products' | 'orders'>('products');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form State for Create/Edit product
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    category: 'Electronics',
    image: '',
  });

  // Fetch admin orders
  const fetchOrders = async () => {
    try {
      const response = await fetch('/api/orders', {
        headers: { Authorization: `Bearer ${userToken}` },
      });
      if (response.ok) {
        const data = await response.json();
        setOrders(data);
      }
    } catch (err) {
      console.error('Failed to load orders:', err);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [userToken]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const payload = {
      name: formData.name,
      description: formData.description,
      price: parseFloat(formData.price),
      stock: parseInt(formData.stock),
      category: formData.category,
      image: formData.image || undefined,
    };

    if (!payload.name || !payload.description || isNaN(payload.price) || isNaN(payload.stock)) {
      setError('Please fill in all fields with valid values.');
      return;
    }

    setLoading(true);
    const url = isEditing ? `/api/products/${editingId}` : '/api/products';
    const method = isEditing ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Operation failed');
      }

      setSuccessMsg(isEditing ? 'Product updated successfully!' : 'Product added successfully!');
      onRefreshCatalog();
      resetForm();
      fetchOrders(); // Refresh orders if stock changed
    } catch (err: any) {
      setError(err.message || 'Server error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleEditInit = (product: Product) => {
    setIsEditing(true);
    setEditingId(product.id);
    setFormData({
      name: product.name,
      description: product.description,
      price: product.price.toString(),
      stock: product.stock.toString(),
      category: product.category,
      image: product.image,
    });
    // Scroll to form smoothly
    const element = document.getElementById('admin-product-form');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you absolutely sure you want to delete this product?')) {
      return;
    }

    setError('');
    setSuccessMsg('');

    try {
      const response = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${userToken}` },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete product');
      }

      setSuccessMsg('Product deleted successfully!');
      onRefreshCatalog();
    } catch (err: any) {
      setError(err.message || 'Failed to delete product');
    }
  };

  const resetForm = () => {
    setIsEditing(false);
    setEditingId(null);
    setFormData({
      name: '',
      description: '',
      price: '',
      stock: '',
      category: 'Electronics',
      image: '',
    });
  };

  // Stat summary calculations
  const totalSales = orders.reduce((sum, order) => sum + (order.paymentStatus === 'paid' ? order.totalPrice : 0), 0);
  const paidOrdersCount = orders.filter(o => o.paymentStatus === 'paid').length;

  return (
    <div id="admin-panel" className="rounded border border-slate-200 bg-white p-4 md:p-6 shadow-sm">
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-200 pb-4 gap-4">
        <div>
          <h2 className="font-sans text-lg font-bold text-slate-900">
            Administrative Management Hub
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            System stats, transaction logs, and catalog database operations
          </p>
        </div>

        {/* Tab triggers */}
        <div className="flex gap-1 rounded bg-slate-100 p-0.5 self-start">
          <button
            id="tab-products"
            onClick={() => setActiveTab('products')}
            className={`rounded px-3 py-1 text-xs font-semibold tracking-wide transition-all ${
              activeTab === 'products'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Catalog Database
          </button>
          <button
            id="tab-orders"
            onClick={() => {
              setActiveTab('orders');
              fetchOrders();
            }}
            className={`rounded px-3 py-1 text-xs font-semibold tracking-wide transition-all ${
              activeTab === 'orders'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Orders ({orders.length})
          </button>
        </div>
      </div>

      {/* Stats Summary Panel */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-4">
        <div className="rounded border border-slate-200 bg-slate-50/50 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">Total Sales Volume</span>
            <DollarSign className="h-3.5 w-3.5 text-slate-400" />
          </div>
          <div className="mt-1 text-lg font-mono font-bold text-slate-900">${totalSales.toFixed(2)}</div>
          <div className="text-[10px] text-slate-400">Sum of paid orders</div>
        </div>

        <div className="rounded border border-slate-200 bg-slate-50/50 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">Paid Orders</span>
            <ShoppingBag className="h-3.5 w-3.5 text-slate-400" />
          </div>
          <div className="mt-1 text-lg font-mono font-bold text-slate-900">{paidOrdersCount} / {orders.length}</div>
          <div className="text-[10px] text-slate-400">Checkout conversion logs</div>
        </div>

        <div className="rounded border border-slate-200 bg-slate-50/50 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">Catalog Count</span>
            <Box className="h-3.5 w-3.5 text-slate-400" />
          </div>
          <div className="mt-1 text-lg font-mono font-bold text-slate-900">{products.length} Items</div>
          <div className="text-[10px] text-slate-400">Available SKU listings</div>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-600">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="mb-4 rounded border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
          {successMsg}
        </div>
      )}

      {/* CRUD PANEL TAB */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          {/* Form */}
          <form
            id="admin-product-form"
            onSubmit={handleCreateOrUpdate}
            className="rounded border border-slate-200 bg-slate-50/50 p-4 space-y-3"
          >
            <h3 className="font-sans text-xs font-bold text-slate-800 uppercase tracking-wide">
              {isEditing ? 'Edit Product Parameters' : 'Add New Product to Database'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Product Name</label>
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Vanguard Chronograph Watch"
                  className="w-full rounded border border-slate-200 bg-white p-1.5 text-xs text-slate-800 focus:border-indigo-600 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Category</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  className="w-full rounded border border-slate-200 bg-white p-1.5 text-xs text-slate-800 focus:border-indigo-600 focus:outline-none transition-all"
                >
                  <option value="Electronics">Electronics</option>
                  <option value="Accessories">Accessories</option>
                  <option value="Footwear">Footwear</option>
                  <option value="Apparel">Apparel</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Description</label>
              <textarea
                name="description"
                required
                rows={2}
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Spun from pure merino wool. Tailored fit layers perfectly."
                className="w-full rounded border border-slate-200 bg-white p-1.5 text-xs text-slate-800 focus:border-indigo-600 focus:outline-none transition-all"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Retail Price ($)</label>
                <input
                  type="number"
                  name="price"
                  required
                  step="0.01"
                  min="0.01"
                  value={formData.price}
                  onChange={handleInputChange}
                  placeholder="149.00"
                  className="w-full rounded border border-slate-200 bg-white p-1.5 text-xs text-slate-800 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Stock Level</label>
                <input
                  type="number"
                  name="stock"
                  required
                  min="0"
                  value={formData.stock}
                  onChange={handleInputChange}
                  placeholder="12"
                  className="w-full rounded border border-slate-200 bg-white p-1.5 text-xs text-slate-800 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Image URL (Optional)</label>
                <input
                  type="url"
                  name="image"
                  value={formData.image}
                  onChange={handleInputChange}
                  placeholder="https://images.unsplash.com/photo-..."
                  className="w-full rounded border border-slate-200 bg-white p-1.5 text-xs text-slate-800 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex gap-2 justify-end border-t border-slate-200/50 pt-3">
              <button
                type="button"
                onClick={resetForm}
                className="rounded bg-slate-200/80 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                Reset Fields
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-1 rounded bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer shadow-xs"
              >
                {isEditing ? <Edit2 className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                {loading ? 'Saving Changes...' : isEditing ? 'Apply Updates' : 'Add Product'}
              </button>
            </div>
          </form>

          {/* Table */}
          <div className="overflow-x-auto rounded border border-slate-200">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="p-3">SKU / Image</th>
                  <th className="p-3">Product details</th>
                  <th className="p-3">Category</th>
                  <th className="p-3 text-right">Price</th>
                  <th className="p-3 text-center">In Stock</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-800">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50/30 transition-colors">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <img
                          src={product.image}
                          alt={product.name}
                          className="h-8 w-8 rounded object-cover bg-slate-50 border border-slate-200"
                        />
                        <span className="font-mono text-[9px] text-slate-400 uppercase">{product.id}</span>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="font-semibold text-slate-900">{product.name}</div>
                      <div className="text-[10px] text-slate-400 line-clamp-1 max-w-xs">{product.description}</div>
                    </td>
                    <td className="p-3 text-[10px] font-mono font-bold uppercase text-slate-500">{product.category}</td>
                    <td className="p-3 text-right font-mono font-bold text-slate-900">${product.price.toFixed(2)}</td>
                    <td className="p-3 text-center">
                      <span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-mono font-bold uppercase ${
                        product.stock === 0
                          ? 'bg-red-50 text-red-600 border border-red-200'
                          : product.stock <= 5
                          ? 'bg-amber-50 text-amber-600 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}>
                        {product.stock} units
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => handleEditInit(product)}
                          className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                          title="Edit"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(product.id)}
                          className="rounded p-1 text-red-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ORDERS HISTORY TAB */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="text-center py-10 rounded border border-dashed border-slate-300">
              <Package className="mx-auto h-8 w-8 text-slate-300 stroke-1" />
              <p className="mt-2 text-xs text-slate-500 font-semibold">No customer orders have been recorded yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded border border-slate-200 bg-slate-50/30 p-4 space-y-3 hover:border-slate-300 transition-colors"
                >
                  {/* Order Top Banner */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-2.5 gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-800 uppercase">{order.id}</span>
                        <span className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider ${
                          order.paymentStatus === 'paid'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : order.paymentStatus === 'pending'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-slate-200 text-slate-700 border border-slate-300'
                        }`}>
                          {order.paymentStatus === 'paid' ? <Check className="h-2.5 w-2.5" /> : <X className="h-2.5 w-2.5" />}
                          {order.paymentStatus}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
                        Placed: {new Date(order.createdAt).toLocaleString()}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">Grand Total:</span>
                      <span className="text-sm font-mono font-bold text-indigo-600 ml-1.5">${order.totalPrice.toFixed(2)}</span>
                    </div>
                  </div>

                  {/* Customer Information Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div>
                      <h4 className="font-bold text-slate-500 uppercase tracking-wider mb-0.5 text-[9px]">Customer Details</h4>
                      <p className="text-slate-800 font-semibold">{order.shippingAddress.name}</p>
                      <p className="text-slate-400 text-[11px] font-mono">{order.userEmail}</p>
                    </div>

                    <div>
                      <h4 className="font-bold text-slate-500 uppercase tracking-wider mb-0.5 text-[9px]">Shipping Address</h4>
                      <p className="text-slate-600 leading-normal text-[11px]">
                        {order.shippingAddress.address}, {order.shippingAddress.city},{' '}
                        {order.shippingAddress.postalCode}, {order.shippingAddress.country}
                      </p>
                    </div>
                  </div>

                  {/* Items list */}
                  <div className="bg-white rounded border border-slate-200 p-2.5">
                    <h4 className="font-bold text-slate-500 uppercase tracking-wider mb-1.5 text-[9px]">Purchased Items</h4>
                    <div className="divide-y divide-slate-100">
                      {order.items.map((item) => (
                        <div key={item.productId} className="flex py-1.5 first:pt-0 last:pb-0 justify-between items-center text-xs">
                          <div className="flex items-center gap-2">
                            <img
                              src={item.product?.image}
                              alt={item.product?.name}
                              className="h-6 w-6 rounded object-cover border border-slate-200"
                            />
                            <div>
                              <span className="font-semibold text-slate-800">{item.product?.name || 'Deleted Product'}</span>
                              <span className="text-slate-400 text-[10px] font-mono ml-2">x{item.quantity}</span>
                            </div>
                          </div>
                          <span className="font-mono font-bold text-slate-700">
                            ${((item.product?.price || 0) * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
