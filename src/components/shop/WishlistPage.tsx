import React from 'react';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatCurrency } from '../../lib/validation';
import { ProductImage } from '../ui/ProductImage';

export const WishlistPage: React.FC = () => {
  const { wishlist, products, storeSettings, toggleWishlist, addToCart, navigate } = useStore();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="pb-6 border-b border-zinc-200 mb-8">
        <h1 className="font-display text-3xl font-bold text-zinc-950 tracking-tight">Wishlist</h1>
        <p className="text-sm text-zinc-500 mt-1 tabular-nums">
          {wishlist.length} saved item{wishlist.length === 1 ? '' : 's'}
        </p>
      </div>

      {wishlist.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-16 text-center max-w-xl mx-auto">
          <Heart className="w-12 h-12 text-zinc-300 stroke-[1.5] mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-zinc-950 mb-1">No saved items yet</h2>
          <p className="text-sm text-zinc-500 mb-6">
            Tap the heart icon on any product to keep favorites handy for later.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'shop' })}
            className="px-6 py-2.5 text-sm font-medium bg-[#0F4C3A] text-white rounded-lg hover:bg-[#0B3A2C]"
          >
            Browse Catalog
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {wishlist.map((item) => {
            const fullProduct = products.find((p) => p.id === item.productId);
            return (
              <div
                key={item.productId}
                className="bg-white border border-zinc-200 rounded-xl overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => navigate({ page: 'product', productId: item.productId })}
                  className="aspect-[4/3] bg-[#F4F4F2] block overflow-hidden"
                >
                  <ProductImage src={item.imageUrl} alt={item.productName} />
                </button>
                <div className="p-5 flex-1 flex flex-col">
                  <p className="text-xs text-zinc-500 mb-1">{item.categoryName}</p>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'product', productId: item.productId })}
                    className="text-base font-semibold text-zinc-950 text-left hover:text-[#0F4C3A] mb-2"
                  >
                    {item.productName}
                  </button>
                  <p className="text-base font-mono font-semibold tabular-nums text-zinc-950 mb-4">
                    {formatCurrency(item.price, storeSettings.currencySymbol)}
                  </p>
                  <div className="mt-auto flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!fullProduct || fullProduct.stock <= 0}
                      onClick={() => fullProduct && addToCart(fullProduct, 1)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium bg-[#0F4C3A] text-white rounded-lg hover:bg-[#0B3A2C] disabled:bg-zinc-200 disabled:text-zinc-500"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      {fullProduct && fullProduct.stock > 0 ? 'Add to Bag' : 'Out of Stock'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        fullProduct && toggleWishlist(fullProduct)
                      }
                      aria-label="Remove from wishlist"
                      className="p-2.5 border border-zinc-200 rounded-lg text-zinc-500 hover:text-red-600 hover:border-red-200 transition-colors"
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
  );
};
