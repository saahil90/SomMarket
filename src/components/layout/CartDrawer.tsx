import React from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatCurrency } from '../../lib/validation';
import { ProductImage } from '../ui/ProductImage';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQuantity,
    removeFromCart,
    storeSettings,
    navigate,
  } = useStore();

  if (!cartDrawerOpen) return null;

  const remainingForFreeShipping = Math.max(
    0,
    storeSettings.freeShippingThreshold - cartSubtotal
  );
  const progress = Math.min(
    100,
    (cartSubtotal / Math.max(1, storeSettings.freeShippingThreshold)) * 100
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
        onClick={() => setCartDrawerOpen(false)}
      />
      <aside
        aria-label="Shopping cart"
        className="relative w-full max-w-md bg-white h-full flex flex-col shadow-2xl"
      >
        <div className="flex items-center justify-between px-6 h-16 border-b border-zinc-200">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-zinc-900" />
            <h2 className="text-base font-semibold text-zinc-950">
              Shopping Cart ({cartCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close shopping cart"
            className="p-2 text-zinc-500 hover:text-zinc-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#F4F4F2] border-b border-zinc-200">
            <p className="text-xs text-zinc-700 mb-2">
              {remainingForFreeShipping === 0
                ? 'You unlocked free express delivery.'
                : `Add ${formatCurrency(remainingForFreeShipping, storeSettings.currencySymbol)} more for free shipping.`}
            </p>
            <div className="h-1.5 w-full bg-zinc-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0F4C3A] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <ShoppingBag className="w-10 h-10 text-zinc-300 stroke-[1.5] mb-3" />
              <p className="text-base font-medium text-zinc-900 mb-1">
                Your shopping cart is empty
              </p>
              <p className="text-sm text-zinc-500 mb-6 max-w-xs">
                Add smartphones, laptops, electronics, fashion, or perfumes to purchase together in one order.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate({ page: 'shop' });
                }}
                className="px-5 py-2.5 text-sm font-medium bg-[#0F4C3A] text-white rounded-lg hover:bg-[#0B3A2C]"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-zinc-200">
              {cart.map((item) => (
                <li key={item.id} className="py-4 flex gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setCartDrawerOpen(false);
                      navigate({ page: 'product', productId: item.productId });
                    }}
                    className="w-20 h-20 rounded-lg overflow-hidden shrink-0 border border-zinc-200"
                  >
                    <ProductImage src={item.imageUrl} alt={item.productName} />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCartDrawerOpen(false);
                          navigate({ page: 'product', productId: item.productId });
                        }}
                        className="text-sm font-medium text-zinc-950 text-left line-clamp-2 hover:text-[#0F4C3A]"
                      >
                        {item.productName}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        aria-label={`Remove ${item.productName}`}
                        className="text-zinc-400 hover:text-red-600 p-1 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="mt-1 space-y-0.5 text-xs text-zinc-500">
                      <p className="truncate">{item.variant}</p>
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
                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border border-zinc-200 rounded-md">
                        <button
                          type="button"
                          onClick={() =>
                            item.quantity > 1
                              ? updateCartQuantity(item.id, item.quantity - 1)
                              : removeFromCart(item.id)
                          }
                          aria-label="Decrease quantity"
                          className="p-1.5 text-zinc-600 hover:text-zinc-950"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-medium text-zinc-900 tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 text-zinc-600 hover:text-zinc-950"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-zinc-950 font-mono tabular-nums">
                        {formatCurrency(item.price * item.quantity, storeSettings.currencySymbol)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-zinc-200 p-6 space-y-3 bg-white">
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-600">Subtotal ({cartCount} item{cartCount === 1 ? '' : 's'})</span>
              <span className="font-semibold text-zinc-950 font-mono tabular-nums">
                {formatCurrency(cartSubtotal, storeSettings.currencySymbol)}
              </span>
            </div>
            <p className="text-xs text-zinc-500">
              Shipping, coupons, and taxes calculated at checkout.
            </p>
            <div className="grid grid-cols-1 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate({ page: 'checkout' });
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium bg-[#0F4C3A] text-white rounded-lg hover:bg-[#0B3A2C]"
              >
                Proceed to Checkout
                <ArrowRight className="w-4 h-4" />
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCartDrawerOpen(false)}
                  className="py-2.5 px-3 text-xs font-medium text-zinc-800 border border-zinc-300 rounded-lg hover:bg-zinc-50"
                >
                  Continue Shopping
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCartDrawerOpen(false);
                    navigate({ page: 'cart' });
                  }}
                  className="py-2.5 px-3 text-xs font-medium text-zinc-800 bg-zinc-100 rounded-lg hover:bg-zinc-200"
                >
                  View Cart
                </button>
              </div>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
