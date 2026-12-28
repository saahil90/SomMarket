import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  BarChart3,
  Boxes,
  Eye,
  EyeOff,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  Store,
  Tag,
  Trash2,
  Truck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { CATALOG_SCHEMA_VERSION } from '../../lib/catalogSeed';
import {
  AdminSection,
  Category,
  ORDER_STATUSES,
  OrderStatus,
  PAYMENT_STATUSES,
  PaymentStatus,
  Product,
  ROLE_LABELS,
  UserRole,
} from '../../types';
import { formatCurrency, formatDateTime } from '../../lib/validation';
import { ProductImage } from '../ui/ProductImage';
import { CategoryEditorModal, ProductEditorModal } from './ProductCategoryModals';
import {
  ActivitySection,
  ConfirmModal,
  CouponsSection,
  DeliveriesSection,
  MessagesSection,
  ReportsSection,
  SettingsSection,
  StaffSection,
} from './StaffAndOpsSections';

interface AdminDashboardProps {
  initialSection?: AdminSection;
}

const ALL_NAV_ITEMS: {
  id: AdminSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, roles: ['admin'] },
  { id: 'orders', label: 'Orders', icon: Package, roles: ['admin', 'order_processing', 'support'] },
  { id: 'deliveries', label: 'Deliveries', icon: Truck, roles: ['admin', 'delivery'] },
  { id: 'products', label: 'Products', icon: Store, roles: ['admin', 'inventory'] },
  { id: 'categories', label: 'Categories', icon: FolderKanban, roles: ['admin'] },
  { id: 'inventory', label: 'Inventory', icon: Boxes, roles: ['admin', 'order_processing', 'inventory'] },
  { id: 'messages', label: 'Support Inbox', icon: Mail, roles: ['admin', 'support'] },
  { id: 'customers', label: 'Customers', icon: Users, roles: ['admin', 'support'] },
  { id: 'staff', label: 'Staff & Roles', icon: UserCog, roles: ['admin'] },
  { id: 'coupons', label: 'Coupons', icon: Tag, roles: ['admin'] },
  { id: 'reports', label: 'Sales Reports', icon: BarChart3, roles: ['admin'] },
  { id: 'activity', label: 'Activity Logs', icon: Activity, roles: ['admin'] },
  { id: 'settings', label: 'Store Settings', icon: Settings, roles: ['admin'] },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ initialSection }) => {
  const {
    firebaseUser,
    profile,
    userRole,
    isAdmin,
    isStaff,
    defaultDashboardSectionForRole,
    categories,
    products,
    coupons,
    allOrders,
    allCustomers,
    staffMembers,
    contactMessages,
    inventoryLogs,
    activityLogs,
    storeSettings,
    catalogIsSeeded,
    catalogVersion,
    catalogResetState,
    loadingAdminData,
    navigate,
    logout,
    refreshAdminData,
    resetAndReplaceCatalog,
    saveProduct,
    toggleProductActive,
    deleteProduct,
    saveCategory,
    toggleCategoryActive,
    deleteCategory,
    adjustProductStock,
    uploadProductImage,
    updateOrderAdmin,
    replyContactMessage,
    registerStaffEmployee,
    assignExistingUserAsStaff,
    updateStaffMember,
    sendStaffPasswordReset,
    updateCustomerRole,
    saveCoupon,
    deleteCoupon,
    saveStoreSettings,
  } = useStore();

  const allowedNav = useMemo(
    () => ALL_NAV_ITEMS.filter((item) => item.roles.includes(userRole)),
    [userRole]
  );

  const [section, setSection] = useState<AdminSection>(() => {
    const preferred = initialSection || defaultDashboardSectionForRole(userRole);
    const ok = ALL_NAV_ITEMS.find((i) => i.id === preferred && i.roles.includes(userRole));
    return ok ? ok.id : defaultDashboardSectionForRole(userRole);
  });

  useEffect(() => {
    if (
      initialSection &&
      allowedNav.some((i) => i.id === initialSection)
    ) {
      setSection(initialSection);
    } else if (!allowedNav.some((i) => i.id === section) && allowedNav[0]) {
      setSection(allowedNav[0].id);
    }
  }, [initialSection, allowedNav]);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [editingProduct, setEditingProduct] = useState<Product | null | undefined>(undefined);
  const [editingCategory, setEditingCategory] = useState<Category | null | undefined>(undefined);
  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'product' | 'category';
    id: string;
    name: string;
  } | null>(null);
  const [stockDraft, setStockDraft] = useState<Record<string, string>>({});
  const [stockReason, setStockReason] = useState<Record<string, string>>({});
  const [orderNotesDraft, setOrderNotesDraft] = useState<Record<string, string>>({});
  const [orderEtaDraft, setOrderEtaDraft] = useState<Record<string, string>>({});
  const [showResetCatalogModal, setShowResetCatalogModal] = useState(false);

  // RBAC Gate
  if (!firebaseUser || (!isAdmin && !isStaff)) {
    return (
      <div className="min-h-screen bg-[#FAFAF9] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-stone-200 rounded-2xl p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-display text-xl font-bold text-zinc-900">
            Staff Access Required
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            This workspace is restricted to authorized SomMarket administrators and staff accounts.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="h-10 px-5 rounded-lg border border-stone-300 text-xs font-semibold text-zinc-800"
            >
              Return to Store
            </button>
            {!firebaseUser && (
              <button
                type="button"
                onClick={() => navigate({ page: 'login' })}
                className="h-10 px-5 rounded-lg bg-[#0F4C3A] text-white text-xs font-semibold"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const processors = staffMembers.filter(
    (s) => s.active && (s.role === 'order_processing' || s.role === 'admin')
  );
  const couriers = staffMembers.filter(
    (s) => s.active && (s.role === 'delivery' || s.role === 'admin')
  );

  // KPIs
  const validOrders = allOrders.filter(
    (o) => o.status !== 'Cancelled' && o.status !== 'Returned'
  );
  const totalSales = validOrders.reduce((s, o) => s + Number(o.total || 0), 0);
  const lowStockProducts = products.filter((p) => p.stock <= p.lowStockThreshold);
  const unreadMessages = contactMessages.filter((m) => m.status === 'New').length;

  const revenueByCategory = useMemo(() => {
    const map = new Map<string, number>();
    validOrders.forEach((o) => {
      o.items.forEach((item) => {
        const prod = products.find((p) => p.id === item.productId);
        const cat = prod?.categoryName || 'Other';
        map.set(cat, (map.get(cat) || 0) + item.price * item.quantity);
      });
    });
    return Array.from(map.entries()).map(([category, revenue]) => ({
      category,
      revenue: Number(revenue.toFixed(2)),
    }));
  }, [validOrders, products]);

  const filteredProducts = products.filter((p) =>
    `${p.name} ${p.sku} ${p.brand} ${p.categoryName} ${p.subcategory || ''}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  const filteredOrders = allOrders.filter((o) => {
    if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
    if (!search.trim()) return true;
    return `${o.orderNumber} ${o.customerName} ${o.customerEmail} ${o.customerPhone}`
      .toLowerCase()
      .includes(search.trim().toLowerCase());
  });

  const filteredCustomers = allCustomers.filter((c) =>
    `${c.fullName} ${c.email} ${c.phone}`.toLowerCase().includes(search.trim().toLowerCase())
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#18181B] text-stone-200 w-64">
      <div className="p-5 border-b border-white/10">
        <button
          type="button"
          onClick={() => navigate({ page: 'home' })}
          className="font-display text-lg font-bold tracking-tight text-white flex items-center gap-2"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
          SomMarket
        </button>
        <p className="mt-1 text-[11px] text-stone-400">{ROLE_LABELS[userRole]}</p>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {allowedNav.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id);
                setSearch('');
                setMobileOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                active
                  ? 'bg-[#0F4C3A] text-white'
                  : 'text-stone-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </span>
              {item.id === 'messages' && unreadMessages > 0 && (
                <span className="text-[10px] font-bold bg-rose-500 text-white px-1.5 py-0.5 rounded-full tabular-nums">
                  {unreadMessages}
                </span>
              )}
              {item.id === 'inventory' && lowStockProducts.length > 0 && (
                <span className="text-[10px] font-bold bg-amber-500 text-zinc-950 px-1.5 py-0.5 rounded-full tabular-nums">
                  {lowStockProducts.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1 text-xs">
        <button
          type="button"
          onClick={() => navigate({ page: 'home' })}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-stone-300 hover:bg-white/8 hover:text-white"
        >
          <Store className="w-4 h-4" />
          View Storefront
        </button>
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-rose-300 hover:bg-rose-500/15"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAF9] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-zinc-950/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-stone-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden w-9 h-9 rounded-lg border border-stone-200 flex items-center justify-center"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="font-display text-base sm:text-lg font-bold text-zinc-900 truncate">
              {allowedNav.find((n) => n.id === section)?.label || 'Workspace'}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void refreshAdminData()}
              disabled={loadingAdminData}
              className="h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs font-medium text-zinc-700 hover:bg-stone-50 inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAdminData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <div className="hidden sm:block text-right">
              <div className="text-xs font-semibold text-zinc-900 truncate max-w-[160px]">
                {profile?.fullName || firebaseUser.email}
              </div>
              <div className="text-[10px] text-zinc-500">{ROLE_LABELS[userRole]}</div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6">
          {/* OVERVIEW */}
          {section === 'overview' && isAdmin && (
            <div className="space-y-6">
              <div className="p-5 rounded-2xl bg-[#0F4C3A] text-white space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-base font-bold">
                      {catalogVersion === CATALOG_SCHEMA_VERSION && catalogIsSeeded
                        ? 'Storefront Catalog Active (10 Categories · 42 Products · Exact Images & Variations)'
                        : 'Sync Official Catalog (10 Categories · 42 Products)'}
                    </h2>
                    <p className="text-xs text-emerald-100 mt-1">
                      {catalogVersion === CATALOG_SCHEMA_VERSION && catalogIsSeeded
                        ? 'All 42 official products are synced in Firestore with exact model photography and color/size variations. Use reset only if you want to clear custom/demo items and restore the official catalog while preserving accounts and orders.'
                        : 'Exact product photos and structured color/size variations will automatically sync to Firestore without deleting custom products, customer accounts, or order history.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={catalogResetState.running}
                    onClick={() => setShowResetCatalogModal(true)}
                    className="h-10 px-5 rounded-lg bg-white text-[#0F4C3A] text-xs font-bold hover:bg-stone-100 shrink-0 disabled:opacity-60 inline-flex items-center gap-2"
                  >
                    {catalogResetState.running && (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    )}
                    {catalogResetState.running
                      ? 'Updating Firestore...'
                      : 'Reset All Products & Categories'}
                  </button>
                </div>

                {catalogResetState.running && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-[11px] text-emerald-100">
                      <span>{catalogResetState.step}</span>
                      <span className="tabular-nums font-semibold">{catalogResetState.progress}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/20 overflow-hidden">
                      <div
                        className="h-full bg-[#A7F3D0] transition-all duration-300"
                        style={{ width: `${catalogResetState.progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {!catalogResetState.running && catalogResetState.lastSummary && (
                  <div className="text-[11px] bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-emerald-50">
                    {catalogResetState.lastSummary}
                  </div>
                )}

                {!catalogResetState.running && catalogResetState.error && (
                  <div className="text-[11px] bg-rose-500/20 border border-rose-300/40 rounded-lg px-3 py-2 text-rose-100">
                    {catalogResetState.error}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-stone-200 rounded-xl p-5">
                  <div className="text-xs text-zinc-500">Total Valid Sales</div>
                  <div className="mt-1 font-display text-2xl font-bold text-zinc-900 tabular-nums">
                    {formatCurrency(totalSales, storeSettings.currencySymbol)}
                  </div>
                </div>
                <div className="bg-white border border-stone-200 rounded-xl p-5">
                  <div className="text-xs text-zinc-500">Total Orders</div>
                  <div className="mt-1 font-display text-2xl font-bold text-zinc-900 tabular-nums">
                    {allOrders.length}
                  </div>
                </div>
                <div className="bg-white border border-stone-200 rounded-xl p-5">
                  <div className="text-xs text-zinc-500">Customers</div>
                  <div className="mt-1 font-display text-2xl font-bold text-zinc-900 tabular-nums">
                    {allCustomers.length}
                  </div>
                </div>
                <div className="bg-white border border-stone-200 rounded-xl p-5">
                  <div className="text-xs text-zinc-500">Active Products</div>
                  <div className="mt-1 font-display text-2xl font-bold text-zinc-900 tabular-nums">
                    {products.length}
                  </div>
                </div>
              </div>

              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6">
                  <h2 className="text-sm font-bold text-zinc-900 mb-4">
                    Revenue by Category
                  </h2>
                  {revenueByCategory.length === 0 ? (
                    <div className="h-60 flex items-center justify-center text-xs text-zinc-400">
                      Orders placed by customers will appear here automatically.
                    </div>
                  ) : (
                    <div className="h-60 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={revenueByCategory}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                          <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="revenue" fill="#0F4C3A" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-zinc-900">Recent Orders</h2>
                    <button
                      type="button"
                      onClick={() => setSection('orders')}
                      className="text-xs font-medium text-[#0F4C3A] hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="divide-y divide-stone-100">
                    {allOrders.slice(0, 6).map((o) => (
                      <div key={o.id} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-mono font-semibold text-zinc-900">
                            {o.orderNumber}
                          </div>
                          <div className="text-zinc-500">{o.customerName}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold tabular-nums">
                            {formatCurrency(o.total, storeSettings.currencySymbol)}
                          </div>
                          <div className="text-[11px] text-[#0F4C3A]">{o.status}</div>
                        </div>
                      </div>
                    ))}
                    {allOrders.length === 0 && (
                      <p className="py-8 text-center text-xs text-zinc-400">
                        No orders received yet.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PRODUCTS */}
          {section === 'products' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search products, SKU, brand..."
                    className="w-full h-9 pl-9 pr-3 rounded-lg border border-stone-200 bg-white text-xs"
                  />
                </div>
                {isAdmin && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowResetCatalogModal(true)}
                      className="h-9 px-3.5 rounded-lg border border-rose-200 bg-white text-rose-700 text-xs font-semibold hover:bg-rose-50 inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Reset All Products &amp; Categories
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="h-9 px-4 rounded-lg bg-[#0F4C3A] text-white text-xs font-semibold hover:bg-[#14634C] inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Product
                    </button>
                  </div>
                )}
              </div>

              <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead className="bg-stone-50 border-b border-stone-200 text-zinc-500 uppercase tracking-wider">
                    <tr>
                      <th className="p-3.5">Product</th>
                      <th className="p-3.5">Category</th>
                      <th className="p-3.5">Price</th>
                      <th className="p-3.5">Stock</th>
                      <th className="p-3.5">Options</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredProducts.map((p) => (
                      <tr key={p.id}>
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#F4F3F0] shrink-0">
                              <ProductImage src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-zinc-900 truncate max-w-[240px] flex items-center gap-2">
                                <span className={!p.isActive ? 'text-zinc-400 line-through' : ''}>
                                  {p.name}
                                </span>
                                {!p.isActive && (
                                  <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 shrink-0">
                                    Archived
                                  </span>
                                )}
                              </div>
                              <div className="text-zinc-400 font-mono text-[11px]">
                                {p.sku} · {p.brand}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5 text-zinc-700">
                          {p.categoryName}
                          {p.subcategory ? <div className="text-[11px] text-zinc-400">{p.subcategory}</div> : null}
                        </td>
                        <td className="p-3.5 tabular-nums font-semibold text-zinc-900">
                          {formatCurrency(p.price, storeSettings.currencySymbol)}
                        </td>
                        <td className="p-3.5 tabular-nums">
                          <span
                            className={`font-semibold ${
                              p.stock <= 0
                                ? 'text-rose-600'
                                : p.stock <= p.lowStockThreshold
                                ? 'text-amber-700'
                                : 'text-[#0F4C3A]'
                            }`}
                          >
                            {p.stock}
                          </span>
                        </td>
                        <td className="p-3.5 text-zinc-500 tabular-nums">
                          {p.variations?.length || p.variants?.length || 0}
                        </td>
                        <td className="p-3.5 text-right whitespace-nowrap space-x-1">
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => void toggleProductActive(p.id, !p.isActive)}
                                className={`p-1.5 ${
                                  p.isActive
                                    ? 'text-zinc-500 hover:text-amber-700'
                                    : 'text-amber-700 hover:text-[#0F4C3A]'
                                }`}
                                title={p.isActive ? 'Archive (hide from store)' : 'Restore to store'}
                              >
                                {p.isActive ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingProduct(p)}
                                className="p-1.5 text-zinc-500 hover:text-zinc-900"
                                title="Edit product"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({ type: 'product', id: p.id, name: p.name })
                                }
                                className="p-1.5 text-zinc-400 hover:text-rose-600"
                                title="Delete or archive product"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                    {filteredProducts.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-10 text-center text-xs text-zinc-500">
                          {products.length === 0
                            ? 'No products are currently stored in Firestore. Click "Reset All Products & Categories" to populate the catalog or add a product manually.'
                            : 'No products match your search query.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CATEGORIES */}
          {section === 'categories' && isAdmin && (
            <div className="space-y-4">
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowResetCatalogModal(true)}
                  className="h-9 px-3.5 rounded-lg border border-rose-200 bg-white text-rose-700 text-xs font-semibold hover:bg-rose-50 inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Reset All Products &amp; Categories
                </button>
                <button
                  type="button"
                  onClick={() => setEditingCategory(null)}
                  className="h-9 px-4 rounded-lg bg-[#0F4C3A] text-white text-xs font-semibold hover:bg-[#14634C] inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Category
                </button>
              </div>
              {categories.length === 0 ? (
                <div className="bg-white border border-stone-200 rounded-xl p-10 text-center text-xs text-zinc-500">
                  No categories are currently stored in Firestore. Click &ldquo;Reset All Products &amp; Categories&rdquo; to populate the 10 departments or add one manually.
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col"
                    >
                      <div className="aspect-[16/9] bg-[#F4F3F0] overflow-hidden">
                        <ProductImage src={cat.imageUrl} alt={cat.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="p-4 flex-1 flex flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-zinc-900">{cat.name}</h3>
                          <span className={`text-[11px] font-semibold ${cat.isActive ? 'text-[#0F4C3A]' : 'text-zinc-400'}`}>
                            {cat.isActive ? 'Active' : 'Hidden'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-zinc-500 line-clamp-2">{cat.description}</p>
                        {cat.subcategories && cat.subcategories.length > 0 && (
                          <p className="mt-2 text-[11px] text-zinc-600">
                            {cat.subcategories.join(' · ')}
                          </p>
                        )}
                        <div className="mt-auto pt-3 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => void toggleCategoryActive(cat.id, !cat.isActive)}
                            className="h-8 px-3 rounded-lg border border-stone-200 text-xs font-medium text-zinc-700 hover:bg-stone-50"
                          >
                            {cat.isActive ? 'Archive' : 'Restore'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCategory(cat)}
                            className="h-8 px-3 rounded-lg border border-stone-200 text-xs font-medium text-zinc-700 hover:bg-stone-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({ type: 'category', id: cat.id, name: cat.name })
                            }
                            className="h-8 px-3 rounded-lg border border-rose-200 text-xs font-medium text-rose-600 hover:bg-rose-50"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ORDERS */}
          {section === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3 items-center">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Order #, customer name, email..."
                    className="w-full h-9 pl-9 pr-3 rounded-lg border border-stone-200 bg-white text-xs"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) =>
                    setOrderStatusFilter(e.target.value as 'all' | OrderStatus)
                  }
                  className="h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs"
                >
                  <option value="all">All Statuses</option>
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-4">
                {filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white border border-stone-200 rounded-xl p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-stone-100">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-zinc-900">
                            {order.orderNumber}
                          </span>
                          <span className="text-xs text-zinc-400">·</span>
                          <span className="text-xs text-zinc-500">
                            {formatDateTime(order.createdAt)}
                          </span>
                        </div>
                        <div className="text-xs text-zinc-600 mt-1">
                          {order.customerName} ({order.customerEmail} · {order.customerPhone})
                        </div>
                        <div className="text-xs text-zinc-500">
                          {order.shippingAddress}, {order.shippingCity}, {order.shippingCountry}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-base font-bold text-zinc-900 tabular-nums">
                          {formatCurrency(order.total, storeSettings.currencySymbol)}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          {order.paymentMethod}
                          {order.paymentReference ? ` · Ref: ${order.paymentReference}` : ''}
                        </div>
                      </div>
                    </div>

                    {order.items && order.items.length > 0 && (
                      <div className="bg-stone-50 border border-stone-200/80 rounded-lg divide-y divide-stone-200/70">
                        {order.items.map((item, idx) => (
                          <div
                            key={`${order.id}-${item.productId}-${idx}`}
                            className="p-2.5 flex items-center gap-3 text-xs"
                          >
                            <div className="w-10 h-10 rounded-md overflow-hidden bg-[#F4F3F0] border border-stone-200 shrink-0">
                              <ProductImage
                                src={item.imageUrl}
                                alt={item.productName}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-semibold text-zinc-900 truncate">
                                {item.productName}
                              </div>
                              <div className="text-[11px] text-zinc-500 font-mono truncate">
                                {[
                                  item.variant,
                                  item.variationSku ? `SKU: ${item.variationSku}` : '',
                                  `Qty ${item.quantity}`,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </div>
                            </div>
                            <div className="font-semibold text-zinc-900 tabular-nums shrink-0">
                              {formatCurrency(item.price * item.quantity, storeSettings.currencySymbol)}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <div>
                        <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 block mb-1">
                          Order Status
                        </label>
                        <select
                          value={order.status}
                          onChange={(e) =>
                            void updateOrderAdmin(order.id, {
                              status: e.target.value as OrderStatus,
                              trackingNote: orderNotesDraft[order.id] || undefined,
                            })
                          }
                          className="w-full h-9 px-2.5 rounded-lg border border-stone-300 bg-white text-xs font-medium"
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 block mb-1">
                          Payment Status
                        </label>
                        <select
                          value={order.paymentStatus}
                          disabled={!isAdmin && userRole !== 'order_processing'}
                          onChange={(e) =>
                            void updateOrderAdmin(order.id, {
                              paymentStatus: e.target.value as PaymentStatus,
                            })
                          }
                          className="w-full h-9 px-2.5 rounded-lg border border-stone-300 bg-white text-xs disabled:opacity-60"
                        >
                          {PAYMENT_STATUSES.map((ps) => (
                            <option key={ps} value={ps}>
                              {ps}
                            </option>
                          ))}
                        </select>
                      </div>

                      {isAdmin && (
                        <>
                          <div>
                            <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 block mb-1">
                              Assign Processor
                            </label>
                            <select
                              value={order.assignedProcessorId || ''}
                              onChange={(e) => {
                                const found = processors.find((s) => s.uid === e.target.value);
                                void updateOrderAdmin(order.id, {
                                  assignedProcessorId: found?.uid || '',
                                  assignedProcessorName: found?.fullName || '',
                                });
                              }}
                              className="w-full h-9 px-2.5 rounded-lg border border-stone-300 bg-white text-xs"
                            >
                              <option value="">Unassigned</option>
                              {processors.map((s) => (
                                <option key={s.uid} value={s.uid}>
                                  {s.fullName}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 block mb-1">
                              Assign Delivery Staff
                            </label>
                            <select
                              value={order.assignedDeliveryId || ''}
                              onChange={(e) => {
                                const found = couriers.find((s) => s.uid === e.target.value);
                                void updateOrderAdmin(order.id, {
                                  assignedDeliveryId: found?.uid || '',
                                  assignedDeliveryName: found?.fullName || '',
                                });
                              }}
                              className="w-full h-9 px-2.5 rounded-lg border border-stone-300 bg-white text-xs"
                            >
                              <option value="">Unassigned</option>
                              {couriers.map((s) => (
                                <option key={s.uid} value={s.uid}>
                                  {s.fullName}
                                </option>
                              ))}
                            </select>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 items-center">
                      <input
                        type="text"
                        value={orderNotesDraft[order.id] ?? order.trackingNote ?? ''}
                        onChange={(e) =>
                          setOrderNotesDraft((prev) => ({
                            ...prev,
                            [order.id]: e.target.value,
                          }))
                        }
                        placeholder="Customer tracking note..."
                        className="flex-1 min-w-[200px] h-8 px-3 rounded-lg border border-stone-200 text-xs"
                      />
                      <input
                        type="text"
                        value={orderEtaDraft[order.id] ?? order.estimatedDelivery ?? ''}
                        onChange={(e) =>
                          setOrderEtaDraft((prev) => ({
                            ...prev,
                            [order.id]: e.target.value,
                          }))
                        }
                        placeholder="ETA (e.g. Tomorrow, 2-5 PM)"
                        className="w-48 h-8 px-3 rounded-lg border border-stone-200 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void updateOrderAdmin(order.id, {
                            trackingNote:
                              orderNotesDraft[order.id] ?? order.trackingNote ?? '',
                            estimatedDelivery:
                              orderEtaDraft[order.id] ?? order.estimatedDelivery ?? '',
                          })
                        }
                        className="h-8 px-3 rounded-lg bg-zinc-900 text-white text-xs font-semibold hover:bg-[#0F4C3A]"
                      >
                        Save Note / ETA
                      </button>
                    </div>
                  </div>
                ))}
                {filteredOrders.length === 0 && (
                  <div className="bg-white border border-stone-200 rounded-xl p-10 text-center text-sm text-zinc-500">
                    No matching orders found.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* DELIVERIES */}
          {section === 'deliveries' && (
            <DeliveriesSection
              orders={allOrders}
              currentUserId={firebaseUser.uid}
              isAdmin={isAdmin}
              currencySymbol={storeSettings.currencySymbol}
              onUpdateOrder={updateOrderAdmin}
            />
          )}

          {/* INVENTORY */}
          {section === 'inventory' && (
            <div className="space-y-6">
              <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-xs">
                  <thead className="bg-stone-50 border-b border-stone-200 text-zinc-500 uppercase tracking-wider">
                    <tr>
                      <th className="p-3.5">Product</th>
                      <th className="p-3.5">Current Stock</th>
                      <th className="p-3.5">Threshold</th>
                      <th className="p-3.5">New Stock</th>
                      <th className="p-3.5">Reason</th>
                      <th className="p-3.5 text-right">Update</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td className="p-3.5">
                          <div className="font-semibold text-zinc-900">{p.name}</div>
                          <div className="text-[11px] font-mono text-zinc-400">{p.sku}</div>
                        </td>
                        <td className="p-3.5 tabular-nums font-bold">
                          <span
                            className={
                              p.stock <= 0
                                ? 'text-rose-600'
                                : p.stock <= p.lowStockThreshold
                                ? 'text-amber-700'
                                : 'text-[#0F4C3A]'
                            }
                          >
                            {p.stock}
                          </span>
                        </td>
                        <td className="p-3.5 tabular-nums text-zinc-500">
                          {p.lowStockThreshold}
                        </td>
                        <td className="p-3.5">
                          <input
                            type="number"
                            min="0"
                            value={stockDraft[p.id] ?? String(p.stock)}
                            onChange={(e) =>
                              setStockDraft((prev) => ({ ...prev, [p.id]: e.target.value }))
                            }
                            className="w-20 h-8 px-2 rounded border border-stone-300 tabular-nums"
                          />
                        </td>
                        <td className="p-3.5">
                          <input
                            type="text"
                            value={stockReason[p.id] ?? ''}
                            onChange={(e) =>
                              setStockReason((prev) => ({ ...prev, [p.id]: e.target.value }))
                            }
                            placeholder="Restock / Audit"
                            className="w-40 h-8 px-2 rounded border border-stone-200"
                          />
                        </td>
                        <td className="p-3.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              void adjustProductStock(
                                p.id,
                                Number(stockDraft[p.id] ?? p.stock),
                                stockReason[p.id] || 'Manual stock adjustment'
                              )
                            }
                            className="h-8 px-3 rounded-lg bg-zinc-900 text-white text-xs font-semibold hover:bg-[#0F4C3A]"
                          >
                            Apply
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-3">
                <h3 className="font-display text-base font-bold text-zinc-900">
                  Inventory History Log ({inventoryLogs.length})
                </h3>
                <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-xs">
                    <thead className="bg-stone-50 border-b border-stone-200 text-zinc-500 uppercase tracking-wider">
                      <tr>
                        <th className="p-3">Time</th>
                        <th className="p-3">Product</th>
                        <th className="p-3">Change</th>
                        <th className="p-3">Reason</th>
                        <th className="p-3">By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {inventoryLogs.slice(0, 30).map((log) => (
                        <tr key={log.id}>
                          <td className="p-3 text-zinc-500 whitespace-nowrap">
                            {formatDateTime(log.createdAt)}
                          </td>
                          <td className="p-3 font-medium text-zinc-900">
                            {log.productName}
                          </td>
                          <td className="p-3 tabular-nums font-semibold">
                            {log.previousStock} → {log.newStock}{' '}
                            <span
                              className={
                                log.delta >= 0 ? 'text-[#0F4C3A]' : 'text-rose-600'
                              }
                            >
                              ({log.delta >= 0 ? `+${log.delta}` : log.delta})
                            </span>
                          </td>
                          <td className="p-3 text-zinc-600">{log.reason}</td>
                          <td className="p-3 text-zinc-500">{log.actorName}</td>
                        </tr>
                      ))}
                      {inventoryLogs.length === 0 && (
                        <tr>
                          <td colSpan={5} className="p-6 text-center text-zinc-400">
                            Stock deductions from orders and manual adjustments will be logged here.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SUPPORT INBOX */}
          {section === 'messages' && (
            <MessagesSection messages={contactMessages} onReply={replyContactMessage} />
          )}

          {/* CUSTOMERS */}
          {section === 'customers' && (
            <div className="space-y-4">
              <div className="relative max-w-sm">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search customers..."
                  className="w-full h-9 pl-9 pr-3 rounded-lg border border-stone-200 bg-white text-xs"
                />
              </div>
              <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="bg-stone-50 border-b border-stone-200 text-zinc-500 uppercase tracking-wider">
                    <tr>
                      <th className="p-3.5">Customer</th>
                      <th className="p-3.5">Role</th>
                      <th className="p-3.5">Orders</th>
                      <th className="p-3.5">Total Spent</th>
                      {isAdmin && <th className="p-3.5 text-right">Access</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredCustomers.map((c) => {
                      const cOrders = allOrders.filter(
                        (o) => o.userId === c.uid && o.status !== 'Cancelled'
                      );
                      const spent = cOrders.reduce((s, o) => s + o.total, 0);
                      return (
                        <tr key={c.uid}>
                          <td className="p-3.5">
                            <div className="font-semibold text-zinc-900">{c.fullName}</div>
                            <div className="text-zinc-500">{c.email}</div>
                          </td>
                          <td className="p-3.5 text-zinc-700">{ROLE_LABELS[c.role]}</td>
                          <td className="p-3.5 tabular-nums">{cOrders.length}</td>
                          <td className="p-3.5 tabular-nums font-semibold">
                            {formatCurrency(spent, storeSettings.currencySymbol)}
                          </td>
                          {isAdmin && (
                            <td className="p-3.5 text-right">
                              {c.uid !== firebaseUser.uid && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void updateCustomerRole(c.uid, c.role !== 'admin')
                                  }
                                  className="h-7 px-2.5 rounded border border-stone-200 text-[11px] font-medium hover:bg-stone-50"
                                >
                                  {c.role === 'admin' ? 'Remove Admin' : 'Make Admin'}
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STAFF */}
          {section === 'staff' && isAdmin && (
            <StaffSection
              staffMembers={staffMembers}
              allCustomers={allCustomers}
              orders={allOrders}
              onRegister={registerStaffEmployee}
              onAssignExisting={assignExistingUserAsStaff}
              onUpdate={updateStaffMember}
              onSendReset={sendStaffPasswordReset}
            />
          )}

          {/* COUPONS */}
          {section === 'coupons' && isAdmin && (
            <CouponsSection
              coupons={coupons}
              onSave={saveCoupon}
              onDelete={deleteCoupon}
            />
          )}

          {/* REPORTS */}
          {section === 'reports' && isAdmin && (
            <ReportsSection
              orders={allOrders}
              currencySymbol={storeSettings.currencySymbol}
            />
          )}

          {/* ACTIVITY */}
          {section === 'activity' && isAdmin && <ActivitySection logs={activityLogs} />}

          {/* SETTINGS */}
          {section === 'settings' && isAdmin && (
            <SettingsSection settings={storeSettings} onSave={saveStoreSettings} />
          )}
        </main>
      </div>

      {/* Modals */}
      {editingProduct !== undefined && (
        <ProductEditorModal
          product={editingProduct}
          categories={categories}
          onClose={() => setEditingProduct(undefined)}
          onSave={saveProduct}
          onUploadImage={uploadProductImage}
        />
      )}
      {editingCategory !== undefined && (
        <CategoryEditorModal
          category={editingCategory}
          onClose={() => setEditingCategory(undefined)}
          onSave={saveCategory}
          onUploadImage={uploadProductImage}
        />
      )}
      {confirmDelete && (
        <ConfirmModal
          title={
            confirmDelete.type === 'product'
              ? 'Remove product?'
              : 'Delete category?'
          }
          message={
            confirmDelete.type === 'product'
              ? `If "${confirmDelete.name}" is referenced by existing orders, it will be safely archived instead of deleted so order history stays intact. Otherwise it will be permanently deleted.`
              : `Are you sure you want to permanently delete "${confirmDelete.name}"? This action cannot be undone.`
          }
          confirmLabel={confirmDelete.type === 'product' ? 'Remove' : 'Delete'}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            if (confirmDelete.type === 'product') {
              await deleteProduct(confirmDelete.id);
            } else {
              await deleteCategory(confirmDelete.id);
            }
            setConfirmDelete(null);
          }}
        />
      )}
      {showResetCatalogModal && (
        <ConfirmModal
          title="Reset All Products & Categories?"
          message="This will permanently delete all existing demo or old categories and unused products from Firebase Firestore. Any existing product referenced by past orders will be safely archived instead of deleted so order history never breaks. Customer accounts, staff accounts, orders, payment history, and store settings will be preserved. Immediately afterward, all 10 new categories and 42 realistic products (including PlayStation 5) will be saved permanently to Firestore without duplicates."
          confirmLabel="Reset & Populate Catalog"
          onCancel={() => setShowResetCatalogModal(false)}
          onConfirm={async () => {
            await resetAndReplaceCatalog();
            setShowResetCatalogModal(false);
          }}
        />
      )}
    </div>
  );
};
