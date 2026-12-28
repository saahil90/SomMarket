import React from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatCurrency } from '../../lib/validation';
import { ProductImage } from '../ui/ProductImage';

export const CartPage: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    storeSettings,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    navigate,
  } = useStore();

  const shippingFee =
    cart.length === 0 || cartSubtotal >= storeSettings.freeShippingThreshold
      ? 0
      : storeSettings.standardShippingFee;
  const taxAmount = Number(((cartSubtotal * storeSettings.taxRatePercent) / 100).toFixed(2));
  const total = cartSubtotal + shippingFee + taxAmount;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="flex items-end justify-between gap-4 pb-6 border-b border-zinc-200 mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-zinc-950 tracking-tight">
            Shopping Bag
          </h1>
          <p className="text-sm text-zinc-500 mt-1 tabular-nums">
            {cart.reduce((s, i) => s + i.quantity, 0)} item(s) ready for checkout
          </p>
        </div>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-medium text-zinc-500 hover:text-red-600 transition-colors"
          >
            Clear Bag
          </button>
        )}
      </div>

      {cart.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-16 text-center max-w-xl mx-auto">
          <ShoppingBag className="w-12 h-12 text-zinc-300 stroke-[1.5] mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-zinc-950 mb-1">Your shopping bag is empty</h2>
          <p className="text-sm text-zinc-500 mb-6">
            Explore curated electronics, watches, leather travel essentials, and home appliances.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'shop' })}
            className="px-6 py-3 text-sm font-medium bg-[#0F4C3A] text-white rounded-lg hover:bg-[#0B3A2C]"
          >
            Start Shopping
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-xl divide-y divide-zinc-200">
            {cart.map((item) => (
              <div key={item.id} className="p-5 flex gap-4 sm:gap-6">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'product', productId: item.productId })}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg overflow-hidden shrink-0 border border-zinc-200"
                >
                  <ProductImage src={item.imageUrl} alt={item.productName} />
                </button>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-zinc-500">{item.categoryName}</p>
                      <button
                        type="button"
                        onClick={() => navigate({ page: 'product', productId: item.productId })}
                        className="text-base font-semibold text-zinc-950 hover:text-[#0F4C3A] text-left"
                      >
                        {item.productName}
                      </button>
                      <p className="text-xs text-zinc-600 mt-0.5">{item.variant}</p>
                      {(item.color || item.size || item.variationSku) && (
                        <p className="text-[11px] text-zinc-400 font-mono mt-0.5">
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
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      aria-label={`Remove ${item.productName}`}
                      className="text-zinc-400 hover:text-red-600 p-1.5 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-4 pt-4">
                    <div className="inline-flex items-center border border-zinc-300 rounded-lg">
                      <button
                        type="button"
                        onClick={() =>
                          item.quantity > 1
                            ? updateCartQuantity(item.id, item.quantity - 1)
                            : removeFromCart(item.id)
                        }
                        aria-label="Decrease quantity"
                        className="p-2 text-zinc-600 hover:text-zinc-950"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-sm font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="p-2 text-zinc-600 hover:text-zinc-950"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-base font-semibold text-zinc-950 font-mono tabular-nums">
                      {formatCurrency(item.price * item.quantity, storeSettings.currencySymbol)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl p-6 space-y-4 lg:sticky lg:top-24">
            <h2 className="text-base font-semibold text-zinc-950 pb-3 border-b border-zinc-200">
              Order Summary
            </h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-zinc-900">
                  {formatCurrency(cartSubtotal, storeSettings.currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Shipping</span>
                <span className="font-mono tabular-nums text-zinc-900">
                  {shippingFee === 0
                    ? 'Free'
                    : formatCurrency(shippingFee, storeSettings.currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Estimated Tax ({storeSettings.taxRatePercent}%)</span>
                <span className="font-mono tabular-nums text-zinc-900">
                  {formatCurrency(taxAmount, storeSettings.currencySymbol)}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-200 flex justify-between text-base font-bold text-zinc-950">
              <span>Total</span>
              <span className="font-mono tabular-nums">
                {formatCurrency(total, storeSettings.currencySymbol)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => navigate({ page: 'checkout' })}
              className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-medium bg-[#0F4C3A] text-white rounded-lg hover:bg-[#0B3A2C] transition-colors"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'shop' })}
              className="w-full py-2.5 text-sm font-medium text-zinc-700 border border-zinc-300 rounded-lg hover:bg-zinc-50"
            >
              Continue Shopping
            </button>
          </aside>
        </div>
      )}
    </div>
  );
};
