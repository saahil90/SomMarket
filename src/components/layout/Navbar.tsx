import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Scale,
  Search,
  Settings,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatCurrency, formatDateTime } from '../../lib/validation';
import { AdminSection, ROLE_LABELS } from '../../types';

export const Navbar: React.FC = () => {
  const {
    route,
    navigate,
    categories,
    products,
    storeSettings,
    cartCount,
    wishlist,
    compareIds,
    setCartDrawerOpen,
    firebaseUser,
    profile,
    userRole,
    isStaff,
    defaultDashboardSectionForRole,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    logout,
  } = useStore();

  const [announcementVisible, setAnnouncementVisible] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const accountRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return products
      .filter(
        (p) =>
          p.isActive &&
          `${p.name} ${p.brand} ${p.categoryName} ${p.subcategory || ''}`
            .toLowerCase()
            .includes(q)
      )
      .slice(0, 5);
  }, [products, searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate({ page: 'shop', search: q || undefined });
    setSearchOpen(false);
    setMobileMenuOpen(false);
  };

  const handleNotificationClick = (notif: (typeof notifications)[number]) => {
    markNotificationRead(notif.id);
    setNotifOpen(false);
    if (notif.linkPage === 'admin') {
      navigate({
        page: 'admin',
        section: (notif.linkRef as AdminSection) || defaultDashboardSectionForRole(userRole),
      });
    } else if (notif.linkPage === 'track-order') {
      navigate({ page: 'track-order', orderNumber: notif.linkRef || undefined });
    } else if (notif.linkPage === 'contact') {
      navigate({ page: 'contact', orderNumber: notif.linkRef || undefined });
    } else {
      navigate({ page: 'home' });
    }
  };

  const navLinkClass = (active: boolean) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 py-1 ${
      active
        ? 'text-zinc-950 border-[#0F4C3A]'
        : 'text-zinc-600 border-transparent hover:text-zinc-950 hover:border-zinc-300'
    }`;

  return (
    <>
      {storeSettings.showAnnouncement && announcementVisible && (
        <div className="hidden sm:flex items-center justify-center relative bg-[#18181B] text-zinc-100 text-xs py-2 px-10 tracking-wide">
          <span className="truncate">{storeSettings.announcementText}</span>
          <button
            type="button"
            onClick={() => setAnnouncementVisible(false)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-zinc-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Left: Mobile toggle + Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 text-zinc-700 hover:text-zinc-950"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="font-display text-xl font-bold tracking-tight text-zinc-950 whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
            >
              {storeSettings.storeName}
            </button>
          </div>

          {/* Center: Clean single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-6" aria-label="Main navigation">
            <button type="button" onClick={() => navigate({ page: 'home' })} className={navLinkClass(route.page === 'home')}>
              Home
            </button>
            <button type="button" onClick={() => navigate({ page: 'shop' })} className={navLinkClass(route.page === 'shop' && !route.filter)}>
              Shop
            </button>
            <button type="button" onClick={() => navigate({ page: 'shop', filter: 'offers' })} className={navLinkClass(route.page === 'shop' && route.filter === 'offers')}>
              Offers
            </button>
            <button type="button" onClick={() => navigate({ page: 'track-order' })} className={navLinkClass(route.page === 'track-order')}>
              Track Order
            </button>
            <button type="button" onClick={() => navigate({ page: 'contact' })} className={navLinkClass(route.page === 'contact')}>
              Contact
            </button>
          </nav>

          {/* Right: Utility icons + Account Dropdown */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search products"
              className="p-2 text-zinc-700 hover:text-zinc-950 rounded-lg hover:bg-zinc-100 transition-colors"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => navigate({ page: 'compare' })}
                aria-label="Compare products"
                className="relative hidden sm:inline-flex p-2 text-zinc-700 hover:text-zinc-950 rounded-lg hover:bg-zinc-100 transition-colors"
              >
                <Scale className="w-[18px] h-[18px]" />
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full bg-zinc-900 text-white text-[10px] font-medium tabular-nums">
                  {compareIds.length}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate({ page: 'wishlist' })}
              aria-label="Wishlist"
              className="relative p-2 text-zinc-700 hover:text-zinc-950 rounded-lg hover:bg-zinc-100 transition-colors"
            >
              <Heart className="w-[18px] h-[18px]" />
              {wishlist.length > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full bg-zinc-900 text-white text-[10px] font-medium tabular-nums">
                  {wishlist.length}
                </span>
              )}
            </button>

            {/* Notifications Bell (signed-in users) */}
            {firebaseUser && (
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((v) => !v);
                    setAccountOpen(false);
                  }}
                  aria-label="Notifications"
                  className="relative p-2 text-zinc-700 hover:text-zinc-950 rounded-lg hover:bg-zinc-100 transition-colors"
                >
                  <Bell className="w-[18px] h-[18px]" />
                  {unreadNotificationsCount > 0 && (
                    <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full bg-red-600 text-white text-[10px] font-medium tabular-nums">
                      {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-zinc-200 rounded-xl shadow-xl z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between">
                      <span className="text-sm font-semibold text-zinc-950">Notifications</span>
                      {unreadNotificationsCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-xs font-medium text-[#0F4C3A] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100">
                      {notifications.length === 0 ? (
                        <p className="p-6 text-center text-xs text-zinc-500">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.slice(0, 12).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => handleNotificationClick(n)}
                            className={`w-full text-left px-4 py-3 hover:bg-zinc-50 transition-colors ${
                              n.read ? 'bg-white' : 'bg-[#E8F2EE]/40'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className={`text-xs ${n.read ? 'font-medium text-zinc-800' : 'font-semibold text-zinc-950'}`}>
                                {n.title}
                              </p>
                              {!n.read && (
                                <span className="w-2 h-2 rounded-full bg-[#0F4C3A] shrink-0 mt-1" />
                              )}
                            </div>
                            <p className="text-xs text-zinc-600 mt-0.5 line-clamp-2">{n.message}</p>
                            <p className="text-[11px] text-zinc-400 mt-1">{formatDateTime(n.createdAt)}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label="Shopping cart"
              className="relative p-2 text-zinc-700 hover:text-zinc-950 rounded-lg hover:bg-zinc-100 transition-colors"
            >
              <ShoppingBag className="w-[18px] h-[18px]" />
              {cartCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full bg-[#0F4C3A] text-white text-[10px] font-medium tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Account Dropdown or Sign In */}
            {firebaseUser ? (
              <div ref={accountRef} className="relative hidden sm:block ml-1">
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen((v) => !v);
                    setNotifOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-zinc-100 hover:bg-zinc-200 text-zinc-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <User className="w-3.5 h-3.5" />
                  <span className="max-w-[90px] truncate">
                    {profile?.fullName?.split(' ')[0] || 'Account'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
                </button>

                {accountOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-zinc-200 rounded-xl shadow-xl z-50 py-1.5">
                    <div className="px-4 py-2.5 border-b border-zinc-100">
                      <p className="text-xs font-semibold text-zinc-950 truncate">
                        {profile?.fullName || 'Account'}
                      </p>
                      <p className="text-[11px] text-zinc-500 truncate">{profile?.email}</p>
                      <p className="text-[11px] font-medium text-[#0F4C3A] mt-0.5">
                        {ROLE_LABELS[userRole]}
                      </p>
                    </div>

                    {isStaff && (
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          navigate({ page: 'admin', section: defaultDashboardSectionForRole(userRole) });
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#0F4C3A] hover:bg-[#E8F2EE]"
                      >
                        <LayoutDashboard className="w-3.5 h-3.5" />
                        {userRole === 'admin' ? 'Admin Dashboard' : 'Staff Workspace'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        navigate({ page: 'account', tab: 'profile' });
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-zinc-700 hover:bg-zinc-50"
                    >
                      <User className="w-3.5 h-3.5" />
                      My Account
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        navigate({ page: 'account', tab: 'orders' });
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-zinc-700 hover:bg-zinc-50"
                    >
                      <Package className="w-3.5 h-3.5" />
                      My Orders
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        navigate({ page: 'wishlist' });
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-zinc-700 hover:bg-zinc-50"
                    >
                      <Heart className="w-3.5 h-3.5" />
                      Wishlist
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        navigate({ page: 'account', tab: 'settings' });
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-zinc-700 hover:bg-zinc-50"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      Settings
                    </button>
                    <div className="border-t border-zinc-100 mt-1 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          logout();
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => navigate({ page: 'login' })}
                className="hidden sm:inline-flex items-center gap-1.5 ml-1 px-3.5 py-2 text-xs font-medium bg-[#0F4C3A] text-white rounded-lg hover:bg-[#0B3A2C] transition-colors whitespace-nowrap shrink-0"
              >
                <User className="w-3.5 h-3.5" />
                Sign In
              </button>
            )}
          </div>
        </div>

        {/* Inline search bar with live suggestions */}
        {searchOpen && (
          <div className="border-t border-zinc-200 bg-white relative">
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-3xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3"
            >
              <Search className="w-4 h-4 text-zinc-400 shrink-0" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search iPhone, MacBook, Samsung, Sony, perfumes, jackets..."
                className="flex-1 text-sm text-zinc-900 placeholder:text-zinc-400 bg-transparent focus:outline-none py-1"
              />
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-medium bg-[#0F4C3A] text-white rounded-md hover:bg-[#0B3A2C] whitespace-nowrap"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1.5 text-zinc-400 hover:text-zinc-700"
              >
                <X className="w-4 h-4" />
              </button>
            </form>

            {searchSuggestions.length > 0 && (
              <div className="max-w-3xl mx-auto px-4 sm:px-6 pb-3">
                <div className="border border-zinc-200 rounded-xl bg-white shadow-lg divide-y divide-zinc-100 overflow-hidden">
                  {searchSuggestions.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery('');
                        navigate({ page: 'product', productId: p.id });
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-zinc-50 transition-colors"
                    >
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="w-10 h-10 rounded object-cover border border-zinc-200 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-zinc-950 truncate">{p.name}</p>
                        <p className="text-xs text-zinc-500">
                          {p.brand} · {p.categoryName}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-semibold tabular-nums text-zinc-900">
                        {formatCurrency(p.price, storeSettings.currencySymbol)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Mobile slide-over menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-80 max-w-[85vw] bg-white h-full flex flex-col shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between px-5 h-16 border-b border-zinc-200">
              <span className="font-display text-lg font-bold text-zinc-950">
                {storeSettings.storeName}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-2 text-zinc-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSearchSubmit} className="p-4 border-b border-zinc-100">
              <div className="flex items-center gap-2 border border-zinc-200 rounded-lg px-3 py-2">
                <Search className="w-4 h-4 text-zinc-400 shrink-0" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products..."
                  className="flex-1 text-sm bg-transparent focus:outline-none"
                />
              </div>
            </form>

            <div className="px-4 py-4 space-y-1">
              {[
                { label: 'Home', action: () => navigate({ page: 'home' }) },
                { label: 'Shop All', action: () => navigate({ page: 'shop' }) },
                { label: 'Special Offers', action: () => navigate({ page: 'shop', filter: 'offers' }) },
                { label: 'Compare Products', action: () => navigate({ page: 'compare' }) },
                { label: 'Wishlist', action: () => navigate({ page: 'wishlist' }) },
                { label: 'Shopping Cart', action: () => navigate({ page: 'cart' }) },
                { label: 'Track Order', action: () => navigate({ page: 'track-order' }) },
                { label: 'Contact Us', action: () => navigate({ page: 'contact' }) },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    item.action();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-100 rounded-lg"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="px-4 py-3 border-t border-zinc-100">
              <p className="px-3 text-xs font-medium text-zinc-500 mb-2">Categories</p>
              <div className="space-y-1">
                {categories
                  .filter((c) => c.isActive)
                  .map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        navigate({ page: 'shop', category: cat.id });
                        setMobileMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-sm text-zinc-600 hover:text-zinc-950 hover:bg-zinc-50 rounded-lg"
                    >
                      {cat.name}
                    </button>
                  ))}
              </div>
            </div>

            <div className="mt-auto p-4 border-t border-zinc-200 space-y-2">
              {isStaff && (
                <button
                  type="button"
                  onClick={() => {
                    navigate({ page: 'admin', section: defaultDashboardSectionForRole(userRole) });
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-medium border border-zinc-300 text-zinc-900 rounded-lg"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  {userRole === 'admin' ? 'Admin Dashboard' : 'Staff Workspace'}
                </button>
              )}
              {firebaseUser ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      navigate({ page: 'account', tab: 'profile' });
                      setMobileMenuOpen(false);
                    }}
                    className="w-full py-2.5 text-sm font-medium bg-[#0F4C3A] text-white rounded-lg"
                  >
                    My Account
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full py-2 text-xs font-medium text-red-700"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    navigate({ page: 'login' });
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 text-sm font-medium bg-[#0F4C3A] text-white rounded-lg"
                >
                  Sign In / Register
                </button>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
