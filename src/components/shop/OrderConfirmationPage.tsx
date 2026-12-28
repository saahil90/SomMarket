import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { CheckCircle2, PackageSearch, Printer, ShoppingBag } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { db } from '../../lib/firebase';
import { Order } from '../../types';
import { formatCurrency, formatDateTime } from '../../lib/validation';
import { ProductImage } from '../ui/ProductImage';

interface OrderConfirmationPageProps {
  orderId: string;
}

export const OrderConfirmationPage: React.FC<OrderConfirmationPageProps> = ({
  orderId,
}) => {
  const { userOrders, navigate, storeSettings } = useStore();
  const [order, setOrder] = useState<Order | null>(
    userOrders.find((o) => o.id === orderId) || null
  );
  const [loading, setLoading] = useState(!order);

  useEffect(() => {
    const local = userOrders.find((o) => o.id === orderId);
    if (local) {
      setOrder(local);
      setLoading(false);
      return;
    }
    getDoc(doc(db, 'orders', orderId))
      .then((snap) => {
        if (snap.exists()) {
          setOrder({ id: snap.id, ...snap.data() } as Order);
        }
      })
      .finally(() => setLoading(false));
  }, [orderId, userOrders]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-sm text-zinc-500">
        Loading your receipt...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-zinc-900">Order confirmed</h1>
        <p className="mt-2 text-sm text-zinc-500">
          View your orders inside your account dashboard.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'account', tab: 'orders' })}
          className="mt-6 h-11 px-6 rounded-lg bg-[#0F4C3A] text-white text-sm font-semibold"
        >
          Go to My Orders
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-stone-200">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-full bg-emerald-50 text-[#0F4C3A] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-zinc-900">
                Thank you for your order
              </h1>
              <p className="mt-1 text-sm text-zinc-500">
                Order <span className="font-mono font-semibold text-zinc-900">{order.orderNumber}</span> has been recorded.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-3.5 rounded-lg border border-stone-200 text-xs font-semibold text-zinc-700 hover:bg-stone-50 inline-flex items-center gap-1.5 print:hidden self-start"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Receipt
          </button>
        </div>

        {/* Key Metadata */}
        <div className="grid sm:grid-cols-2 gap-4 py-6 border-b border-stone-200 text-xs">
          <div className="space-y-1.5">
            <div className="font-semibold uppercase tracking-wider text-zinc-400">
              Delivery Information
            </div>
            <div className="text-zinc-900 font-medium">{order.customerName}</div>
            <div className="text-zinc-600">{order.shippingAddress}</div>
            <div className="text-zinc-600">
              {order.shippingCity}, {order.shippingCountry}
              {order.shippingPostalCode ? ` ${order.shippingPostalCode}` : ''}
            </div>
            <div className="text-zinc-600">{order.customerPhone}</div>
          </div>

          <div className="space-y-1.5">
            <div className="font-semibold uppercase tracking-wider text-zinc-400">
              Receipt Details
            </div>
            <div className="text-zinc-600">
              Placed: <span className="text-zinc-900 font-medium">{formatDateTime(order.createdAt)}</span>
            </div>
            <div className="text-zinc-600">
              Payment: <span className="text-zinc-900 font-medium">{order.paymentMethod}</span>
            </div>
            {order.paymentReference && (
              <div className="text-zinc-600">
                Reference: <span className="font-mono text-zinc-900 font-medium">{order.paymentReference}</span>
              </div>
            )}
            <div className="text-zinc-600">
              Payment Status: <span className="text-zinc-900 font-medium">{order.paymentStatus}</span>
            </div>
            {order.estimatedDelivery && (
              <div className="text-zinc-600">
                Estimated Delivery: <span className="text-[#0F4C3A] font-semibold">{order.estimatedDelivery}</span>
              </div>
            )}
          </div>
        </div>

        {/* Items */}
        <div className="py-6 border-b border-stone-200 divide-y divide-stone-100">
          {order.items.map((item, idx) => (
            <div key={`${item.productId}-${idx}`} className="py-3 flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#F4F3F0] shrink-0">
                <ProductImage
                  src={item.imageUrl}
                  alt={item.productName}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-zinc-900 truncate">
                  {item.productName}
                </div>
                <div className="text-xs text-zinc-600">
                  {item.variant ? `${item.variant} · ` : ''}Qty {item.quantity}
                </div>
                {(item.color || item.size || item.variationSku) && (
                  <div className="text-[10px] text-zinc-400 font-mono truncate">
                    {[
                      item.color ? `Color: ${item.color}` : '',
                      item.size ? `Option: ${item.size}` : '',
                      item.variationSku ? `SKU: ${item.variationSku}` : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                )}
              </div>
              <div className="text-sm font-semibold text-zinc-900 tabular-nums">
                {formatCurrency(item.price * item.quantity, storeSettings.currencySymbol)}
              </div>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="py-6 space-y-2 text-sm">
          <div className="flex justify-between text-zinc-600">
            <span>Subtotal</span>
            <span className="tabular-nums">
              {formatCurrency(order.subtotal, storeSettings.currencySymbol)}
            </span>
          </div>
          {order.discountAmount > 0 && (
            <div className="flex justify-between text-[#0F4C3A]">
              <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
              <span className="tabular-nums">
                -{formatCurrency(order.discountAmount, storeSettings.currencySymbol)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-zinc-600">
            <span>Delivery Fee</span>
            <span className="tabular-nums">
              {order.shippingFee === 0
                ? 'Free'
                : formatCurrency(order.shippingFee, storeSettings.currencySymbol)}
            </span>
          </div>
          <div className="flex justify-between text-zinc-600">
            <span>Tax</span>
            <span className="tabular-nums">
              {formatCurrency(order.taxAmount, storeSettings.currencySymbol)}
            </span>
          </div>
          <div className="pt-3 border-t border-stone-200 flex justify-between text-base font-bold text-zinc-900">
            <span>Total</span>
            <span className="tabular-nums">
              {formatCurrency(order.total, storeSettings.currencySymbol)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2 print:hidden">
          <button
            type="button"
            onClick={() => navigate({ page: 'track-order', orderNumber: order.orderNumber })}
            className="flex-1 min-w-[160px] h-11 px-5 rounded-lg bg-[#0F4C3A] text-white text-sm font-semibold hover:bg-[#14634C] inline-flex items-center justify-center gap-2"
          >
            <PackageSearch className="w-4 h-4" />
            Track Order
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'shop' })}
            className="flex-1 min-w-[160px] h-11 px-5 rounded-lg border border-stone-300 bg-white text-sm font-semibold text-zinc-900 hover:bg-stone-50 inline-flex items-center justify-center gap-2"
          >
            <ShoppingBag className="w-4 h-4" />
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
};
