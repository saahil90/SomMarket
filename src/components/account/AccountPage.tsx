import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Heart,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShoppingBag,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  formatCurrency,
  formatDate,
  getAuthErrorMessage,
  profileSchema,
} from '../../lib/validation';
import { ProductImage } from '../ui/ProductImage';
import { ROLE_LABELS } from '../../types';

interface AccountPageProps {
  initialTab?: 'profile' | 'orders' | 'wishlist' | 'cart' | 'settings';
}

export const AccountPage: React.FC<AccountPageProps> = ({ initialTab = 'profile' }) => {
  const {
    firebaseUser,
    profile,
    userRole,
    isAdmin,
    isStaff,
    defaultDashboardSectionForRole,
    userOrders,
    wishlist,
    cart,
    cartSubtotal,
    products,
    storeSettings,
    navigate,
    logout,
    updateUserProfile,
    resendVerificationEmail,
    changeAccountPassword,
    cancelOwnOrder,
    toggleWishlist,
    addToCart,
    removeFromCart,
    uploadProductImage,
    notify,
  } = useStore();

  const [tab, setTab] = useState(initialTab);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [newsletterOptIn, setNewsletterOptIn] = useState(true);
  const [notificationsOptIn, setNotificationsOptIn] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Password change state
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || '');
      setPhone(profile.phone || '');
      setPhotoURL(profile.photoURL || '');
      setAddress(profile.address || '');
      setCity(profile.city || '');
      setCountry(profile.country || '');
      setPostalCode(profile.postalCode || '');
      setNewsletterOptIn(Boolean(profile.newsletterOptIn));
      setNotificationsOptIn(Boolean(profile.notificationsOptIn));
    }
  }, [profile]);

  if (!firebaseUser || !profile) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-zinc-950 mb-2">
          Sign in to view your account
        </h1>
        <p className="text-sm text-zinc-500 mb-6">
          Manage your profile, order history, wishlist, and settings.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'login' })}
          className="px-6 py-2.5 text-sm font-medium bg-[#0F4C3A] text-white rounded-lg hover:bg-[#0B3A2C]"
        >
          Sign In
        </button>
      </div>
    );
  }

  const isPasswordProvider = firebaseUser.providerData.some(
    (p) => p.providerId === 'password'
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = profileSchema.safeParse({
      fullName,
      phone,
      photoURL,
      address,
      city,
      country,
      postalCode,
      newsletterOptIn,
      notificationsOptIn,
    });
    if (!parsed.success) {
      notify(parsed.error.issues[0].message, 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await updateUserProfile(parsed.data);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const url = await uploadProductImage(file);
      setPhotoURL(url);
      await updateUserProfile({ photoURL: url });
    } catch (err) {
      notify(
        err instanceof Error
          ? err.message
          : 'Could not upload photo. Paste an HTTPS image URL instead.',
        'error'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw.length < 6) {
      notify('New password must be at least 6 characters.', 'error');
      return;
    }
    if (newPw !== confirmPw) {
      notify('New passwords do not match.', 'error');
      return;
    }
    setPwLoading(true);
    try {
      await changeAccountPassword(currentPw, newPw);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
    } catch (err) {
      notify(getAuthErrorMessage(err), 'error');
    } finally {
      setPwLoading(false);
    }
  };

  const navItems: { id: typeof tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'orders', label: `Orders (${userOrders.length})`, icon: Package },
    { id: 'wishlist', label: `Wishlist (${wishlist.length})`, icon: Heart },
    { id: 'cart', label: `Shopping Bag (${cart.reduce((s, i) => s + i.quantity, 0)})`, icon: ShoppingBag },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const initials = (profile.fullName || 'SM')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      {!firebaseUser.emailVerified && isPasswordProvider && (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-900">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <span>
              Your email address is not verified yet. Verify it to unlock full account security.
            </span>
          </div>
          <button
            type="button"
            onClick={resendVerificationEmail}
            className="text-xs font-semibold text-amber-900 underline whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Resend verification email
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-8 items-start">
        {/* Sidebar */}
        <aside className="bg-white border border-zinc-200 rounded-xl p-5 space-y-6">
          <div className="flex items-center gap-3.5 pb-5 border-b border-zinc-200">
            {profile.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.fullName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover border border-zinc-200 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-[#E8F2EE] text-[#0F4C3A] flex items-center justify-center font-semibold text-sm shrink-0">
                {initials}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-zinc-950 truncate">{profile.fullName}</p>
              <p className="text-xs text-zinc-500 truncate">{profile.email}</p>
              <p className="text-[11px] font-medium text-[#0F4C3A] mt-0.5">
                {ROLE_LABELS[userRole]}
              </p>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                    tab === item.id
                      ? 'bg-[#E8F2EE] text-[#0F4C3A]'
                      : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-zinc-200 space-y-1">
            {(isAdmin || isStaff) && (
              <button
                type="button"
                onClick={() =>
                  navigate({
                    page: 'admin',
                    section: defaultDashboardSectionForRole(userRole),
                  })
                }
                className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-zinc-900 bg-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors"
              >
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                {isAdmin ? 'Admin Dashboard' : 'Staff Workspace'}
              </button>
            )}
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <section className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8">
          {tab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-zinc-950">Profile Information</h1>
                <p className="text-sm text-zinc-500 mt-1">
                  Update your contact details and default shipping address.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-zinc-100">
                {photoURL ? (
                  <img
                    src={photoURL}
                    alt={fullName}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-full object-cover border border-zinc-200 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-[#E8F2EE] text-[#0F4C3A] flex items-center justify-center font-semibold text-lg shrink-0">
                    {initials}
                  </div>
                )}
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-zinc-300 rounded-lg cursor-pointer hover:bg-zinc-50">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingPhoto ? 'Uploading...' : 'Upload photo'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handlePhotoUpload}
                      />
                    </label>
                    <input
                      type="url"
                      value={photoURL}
                      onChange={(e) => setPhotoURL(e.target.value)}
                      placeholder="Or paste photo URL (https://...)"
                      className="flex-1 min-w-[200px] px-3 py-1.5 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">Phone Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+252 61 ..."
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">Street Address</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">Country</label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">Postal Code</label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="px-6 py-2.5 text-sm font-medium bg-[#0F4C3A] text-white rounded-lg hover:bg-[#0B3A2C] disabled:opacity-60"
              >
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          )}

          {tab === 'orders' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-zinc-950">Order History</h1>
                <p className="text-sm text-zinc-500 mt-1">
                  Track deliveries or cancel pending orders prior to confirmation.
                </p>
              </div>

              {userOrders.length === 0 ? (
                <div className="py-12 text-center border border-dashed border-zinc-300 rounded-xl">
                  <Package className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
                  <p className="text-sm font-medium text-zinc-900">No orders placed yet</p>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'shop' })}
                    className="mt-4 px-5 py-2 text-xs font-medium bg-[#0F4C3A] text-white rounded-lg"
                  >
                    Start Shopping
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {userOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="border border-zinc-200 rounded-xl p-5 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-100">
                        <div>
                          <span className="font-mono text-sm font-bold text-zinc-950">
                            {ord.orderNumber}
                          </span>
                          <span className="mx-2 text-zinc-300">·</span>
                          <span className="text-xs text-zinc-500">{formatDate(ord.createdAt)}</span>
                        </div>
                        <div className="flex items-center gap-3 text-xs">
                          <span className="font-semibold text-[#0F4C3A]">{ord.status}</span>
                          <span className="text-zinc-400">·</span>
                          <span className="text-zinc-600">{ord.paymentStatus}</span>
                        </div>
                      </div>
                      <div className="text-sm text-zinc-700 space-y-2.5">
                        {ord.items.map((item, idx) => (
                          <div key={idx} className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#F4F3F0] border border-zinc-200 shrink-0">
                              <ProductImage src={item.imageUrl} alt={item.productName} className="w-full h-full object-cover" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium text-zinc-900 truncate">
                                {item.productName} × {item.quantity}
                              </div>
                              {(item.variant || item.color || item.size || item.variationSku) && (
                                <div className="text-[11px] text-zinc-500 font-mono truncate">
                                  {[
                                    item.variant,
                                    item.variationSku ? `SKU: ${item.variationSku}` : '',
                                  ]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </div>
                              )}
                            </div>
                            <span className="font-mono tabular-nums text-sm shrink-0">
                              {formatCurrency(item.price * item.quantity, storeSettings.currencySymbol)}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-zinc-100">
                        <span className="text-sm font-bold text-zinc-950 font-mono tabular-nums">
                          Total: {formatCurrency(ord.total, storeSettings.currencySymbol)}
                        </span>
                        <div className="flex items-center gap-2">
                          {(ord.status === 'Pending' || ord.status === 'Confirmed') && (
                            <button
                              type="button"
                              onClick={() => cancelOwnOrder(ord.id)}
                              className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
                            >
                              Cancel Order
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              navigate({ page: 'track-order', orderNumber: ord.orderNumber })
                            }
                            className="px-3 py-1.5 text-xs font-medium text-zinc-900 border border-zinc-300 rounded-lg hover:bg-zinc-50"
                          >
                            Track Order
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-zinc-950">Saved Wishlist</h1>
              {wishlist.length === 0 ? (
                <p className="text-sm text-zinc-500">No items saved in your wishlist yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {wishlist.map((item) => {
                    const prod = products.find((p) => p.id === item.productId);
                    return (
                      <div
                        key={item.productId}
                        className="flex gap-4 p-4 border border-zinc-200 rounded-xl"
                      >
                        <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0">
                          <ProductImage src={item.imageUrl} alt={item.productName} />
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <button
                              type="button"
                              onClick={() => navigate({ page: 'product', productId: item.productId })}
                              className="text-sm font-semibold text-zinc-950 text-left hover:text-[#0F4C3A] line-clamp-1"
                            >
                              {item.productName}
                            </button>
                            <p className="text-sm font-mono tabular-nums text-zinc-700">
                              {formatCurrency(item.price, storeSettings.currencySymbol)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 pt-2">
                            <button
                              type="button"
                              disabled={!prod || prod.stock <= 0}
                              onClick={() => prod && addToCart(prod, 1)}
                              className="px-3 py-1 text-xs font-medium bg-[#0F4C3A] text-white rounded-md disabled:bg-zinc-200"
                            >
                              Add to Bag
                            </button>
                            <button
                              type="button"
                              onClick={() => prod && toggleWishlist(prod)}
                              className="p-1 text-zinc-400 hover:text-red-600"
                              aria-label="Remove"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'cart' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h1 className="font-display text-2xl font-bold text-zinc-950">Shopping Bag</h1>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'checkout' })}
                  disabled={cart.length === 0}
                  className="px-4 py-2 text-xs font-medium bg-[#0F4C3A] text-white rounded-lg disabled:opacity-40"
                >
                  Checkout ({formatCurrency(cartSubtotal, storeSettings.currencySymbol)})
                </button>
              </div>
              {cart.length === 0 ? (
                <p className="text-sm text-zinc-500">Your bag is currently empty.</p>
              ) : (
                <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl">
                  {cart.map((item) => (
                    <div key={item.id} className="p-4 flex items-center gap-4">
                      <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0">
                        <ProductImage src={item.imageUrl} alt={item.productName} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-zinc-900 truncate">
                          {item.productName}
                        </p>
                        <p className="text-xs text-zinc-600">
                          {item.variant} · Qty {item.quantity}
                        </p>
                        {(item.color || item.size || item.variationSku) && (
                          <p className="text-[10px] text-zinc-400 font-mono truncate">
                            {[
                              item.color ? `Color: ${item.color}` : '',
                              item.size ? `Option: ${item.size}` : '',
                              item.variationSku ? `SKU: ${item.variationSku}` : '',
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                      </div>
                      <span className="font-mono text-sm tabular-nums">
                        {formatCurrency(item.price * item.quantity, storeSettings.currencySymbol)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        aria-label="Remove item"
                        className="text-zinc-400 hover:text-red-600 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'settings' && (
            <div className="space-y-8">
              <div>
                <h1 className="font-display text-2xl font-bold text-zinc-950">Account Settings</h1>
                <p className="text-sm text-zinc-500 mt-1">
                  Manage communication preferences and password security.
                </p>
              </div>

              <div className="space-y-3 pb-6 border-b border-zinc-200">
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-zinc-900">Order &amp; Delivery Updates</p>
                    <p className="text-xs text-zinc-500">Receive status changes for active orders.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notificationsOptIn}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setNotificationsOptIn(next);
                      updateUserProfile({ notificationsOptIn: next });
                    }}
                    className="w-4 h-4 accent-[#0F4C3A]"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 cursor-pointer pt-2">
                  <div>
                    <p className="text-sm font-medium text-zinc-900">Product Announcements</p>
                    <p className="text-xs text-zinc-500">Occasional emails on new arrivals and seasonal offers.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={newsletterOptIn}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setNewsletterOptIn(next);
                      updateUserProfile({ newsletterOptIn: next });
                    }}
                    className="w-4 h-4 accent-[#0F4C3A]"
                  />
                </label>
              </div>

              {isPasswordProvider ? (
                <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
                  <h2 className="text-base font-semibold text-zinc-950">Change Password</h2>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                      Current Password
                    </label>
                    <input
                      type="password"
                      required
                      value={currentPw}
                      onChange={(e) => setCurrentPw(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                      New Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPw}
                      onChange={(e) => setNewPw(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      required
                      value={confirmPw}
                      onChange={(e) => setConfirmPw(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={pwLoading}
                    className="px-5 py-2.5 text-sm font-medium bg-[#0F4C3A] text-white rounded-lg hover:bg-[#0B3A2C] disabled:opacity-60"
                  >
                    {pwLoading ? 'Updating...' : 'Update Password'}
                  </button>
                </form>
              ) : (
                <div className="p-4 bg-[#F4F4F2] rounded-xl text-sm text-zinc-600">
                  You signed in with Google. Password management is handled securely through your Google account.
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
