import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export const Footer: React.FC = () => {
  const { navigate, categories, storeSettings, firebaseUser } = useStore();
  const cleanWa = (storeSettings.whatsappNumber || '').replace(/[^0-9]/g, '');

  return (
    <footer className="bg-[#18181B] text-zinc-300 border-t border-zinc-800 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="font-display text-xl font-bold text-white tracking-tight"
            >
              {storeSettings.storeName}
            </button>
            <p className="text-sm text-zinc-400 leading-relaxed max-w-xs">
              {storeSettings.tagline}
            </p>
            <p className="text-xs text-zinc-500 pt-1">{storeSettings.storeAddress}</p>
            {cleanWa && (
              <a
                href={`https://wa.me/${cleanWa}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 mt-2 px-3.5 py-2 text-xs font-medium bg-[#0F4C3A] text-white rounded-lg hover:bg-[#14654d] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Chat on WhatsApp
              </a>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Categories</h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:text-sm">
              {categories
                .filter((c) => c.isActive)
                .slice(0, 10)
                .map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'shop', category: cat.id })}
                      className="text-zinc-400 hover:text-white transition-colors text-left"
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Customer Care</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button type="button" onClick={() => navigate({ page: 'contact' })} className="text-zinc-400 hover:text-white">
                  Contact Us &amp; FAQ
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate({ page: 'track-order' })} className="text-zinc-400 hover:text-white">
                  Track Your Order
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate({ page: 'cart' })} className="text-zinc-400 hover:text-white">
                  Shopping Cart
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate({ page: 'wishlist' })} className="text-zinc-400 hover:text-white">
                  Wishlist
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate(firebaseUser ? { page: 'account', tab: 'orders' } : { page: 'login' })}
                  className="text-zinc-400 hover:text-white"
                >
                  {firebaseUser ? 'Order History' : 'Sign In'}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Support &amp; Hours</h3>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li>{storeSettings.supportEmail}</li>
              <li className="tabular-nums">{storeSettings.supportPhone}</li>
              <li className="text-xs text-zinc-500 pt-1 leading-relaxed">
                {storeSettings.businessHours}
              </li>
              <li className="text-xs text-zinc-500 pt-1">
                Cash on Delivery · Mobile Money · Bank Transfer
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} {storeSettings.storeName}. All rights reserved.</p>
          <p>Prices shown in USD. Manual payment orders are verified prior to dispatch.</p>
        </div>
      </div>
    </footer>
  );
};
