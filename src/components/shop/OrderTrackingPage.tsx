import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  MessageSquare,
  PackageSearch,
  Search,
  Truck,
  XCircle,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ORDER_FLOW_STEPS, Order } from '../../types';
import { formatCurrency, formatDateTime } from '../../lib/validation';
import { ProductImage } from '../ui/ProductImage';

interface OrderTrackingPageProps {
  initialOrderNumber?: string;
}

export const OrderTrackingPage: React.FC<OrderTrackingPageProps> = ({
  initialOrderNumber,
}) => {
  const {
    trackOrderByNumber,
    userOrders,
    cancelOwnOrder,
    navigate,
    storeSettings,
    firebaseUser,
  } = useStore();

  const [query, setQuery] = useState(initialOrderNumber || '');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const performLookup = async (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const local = userOrders.find((o) => o.orderNumber.toUpperCase() === clean);
      if (local) {
        setOrder(local);
        return;
      }
      const found = await trackOrderByNumber(clean);
      if (!found) {
        setOrder(null);
        setError('No order found with that order number. Check the code and ensure you are signed in to the ordering account.');
      } else {
        setOrder(found);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to look up order.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrderNumber) {
      setQuery(initialOrderNumber);
      void performLookup(initialOrderNumber);
    }
  }, [initialOrderNumber]);

  const handleCancelOrder = async () => {
    if (!order || cancelling) return;
    setCancelling(true);
    try {
      await cancelOwnOrder(order.id);
      setOrder((prev) => (prev ? { ...prev, status: 'Cancelled' } : prev));
      setConfirmCancel(false);
    } finally {
      setCancelling(false);
    }
  };

  const flowIndex = order ? ORDER_FLOW_STEPS.indexOf(order.status) : -1;
  const isSpecialStatus =
    order && ['Cancelled', 'Failed Delivery', 'Returned'].includes(order.status);
  const canCancel =
    order &&
    firebaseUser &&
    order.userId === firebaseUser.uid &&
    (order.status === 'Pending' || order.status === 'Confirmed');

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="text-center max-w-xl mx-auto mb-8">
        <div className="w-11 h-11 rounded-full bg-[#0F4C3A]/10 text-[#0F4C3A] flex items-center justify-center mx-auto mb-3">
          <PackageSearch className="w-5 h-5" />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
          Track Your Order
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          Enter your SomMarket order number (for example, <span className="font-mono">SM-123456</span>) to view live fulfillment progress and delivery updates.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void performLookup(query);
          }}
          className="mt-6 flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value.toUpperCase())}
              placeholder="SM-XXXXXX"
              className="w-full h-11 pl-10 pr-3 rounded-lg border border-stone-300 bg-white text-sm font-mono uppercase focus:outline-none focus:border-[#0F4C3A]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="h-11 px-6 rounded-lg bg-[#0F4C3A] text-white text-sm font-semibold hover:bg-[#14634C] disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Track'}
          </button>
        </form>
      </div>

      {/* Quick pick from signed-in user orders */}
      {!order && userOrders.length > 0 && (
        <div className="mb-8 bg-white border border-stone-200 rounded-2xl p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
            Your Recent Orders
          </h2>
          <div className="divide-y divide-stone-100">
            {userOrders.slice(0, 5).map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => {
                  setQuery(o.orderNumber);
                  setOrder(o);
                  setError('');
                }}
                className="w-full py-3 flex items-center justify-between text-left hover:bg-stone-50 px-2 rounded-lg transition-colors"
              >
                <div>
                  <div className="font-mono text-sm font-semibold text-zinc-900">
                    {o.orderNumber}
                  </div>
                  <div className="text-xs text-zinc-500">
                    {o.items.length} items · {formatCurrency(o.total, storeSettings.currencySymbol)}
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#0F4C3A]">{o.status}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 text-center">
          {error}
        </div>
      )}

      {order && (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-stone-200">
            <div>
              <p className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
                Order Number
              </p>
              <h2 className="mt-1 font-mono text-2xl font-bold text-zinc-900">
                {order.orderNumber}
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Placed {formatDateTime(order.createdAt)} · Payment: {order.paymentMethod} ({order.paymentStatus})
              </p>
            </div>
            <div className="text-left sm:text-right">
              <div className="text-xs text-zinc-500">Current Status</div>
              <div
                className={`mt-1 text-base font-bold ${
                  order.status === 'Cancelled' || order.status === 'Failed Delivery'
                    ? 'text-rose-600'
                    : order.status === 'Returned'
                    ? 'text-amber-700'
                    : 'text-[#0F4C3A]'
                }`}
              >
                {order.status}
              </div>
              {order.estimatedDelivery && !isSpecialStatus && (
                <div className="mt-0.5 text-xs text-zinc-500">
                  ETA: <span className="font-medium text-zinc-800">{order.estimatedDelivery}</span>
                </div>
              )}
            </div>
          </div>

          {/* 6-step Visual Timeline */}
          {isSpecialStatus ? (
            <div
              className={`p-4 rounded-xl border flex items-start gap-3 ${
                order.status === 'Returned'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {order.status === 'Cancelled' ? (
                <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="text-sm font-semibold">Order {order.status}</div>
                <p className="mt-0.5 text-xs opacity-90">
                  {order.trackingNote || 'Contact support if you need assistance regarding this order.'}
                </p>
              </div>
            </div>
          ) : (
            <div>
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                {ORDER_FLOW_STEPS.map((step, idx) => {
                  const done = flowIndex >= idx;
                  const current = flowIndex === idx;
                  return (
                    <div key={step} className="flex flex-col items-start sm:items-center sm:text-center">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${
                          done
                            ? 'bg-[#0F4C3A] border-[#0F4C3A] text-white'
                            : 'bg-white border-stone-200 text-zinc-400'
                        }`}
                      >
                        {done ? <Check className="w-4 h-4" /> : idx + 1}
                      </div>
                      <span
                        className={`mt-2 text-[11px] leading-tight ${
                          current
                            ? 'font-bold text-[#0F4C3A]'
                            : done
                            ? 'font-medium text-zinc-800'
                            : 'text-zinc-400'
                        }`}
                      >
                        {step}
                      </span>
                    </div>
                  );
                })}
              </div>
              {order.trackingNote && (
                <div className="mt-5 p-3.5 rounded-lg bg-stone-50 border border-stone-200 text-xs text-zinc-700 flex items-start gap-2.5">
                  <Truck className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
                  <span>{order.trackingNote}</span>
                </div>
              )}
            </div>
          )}

          {/* Assigned Staff Info (if assigned) */}
          {(order.assignedProcessorName || order.assignedDeliveryName) && (
            <div className="grid sm:grid-cols-2 gap-4 text-xs bg-stone-50 border border-stone-200 rounded-xl p-4">
              {order.assignedProcessorName && (
                <div>
                  <span className="text-zinc-500">Order Processor:</span>{' '}
                  <span className="font-semibold text-zinc-900">
                    {order.assignedProcessorName}
                  </span>
                </div>
              )}
              {order.assignedDeliveryName && (
                <div>
                  <span className="text-zinc-500">Delivery Courier:</span>{' '}
                  <span className="font-semibold text-zinc-900">
                    {order.assignedDeliveryName}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Status History */}
          {order.statusHistory && order.statusHistory.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
                Status History
              </h3>
              <div className="space-y-2.5 border-l-2 border-stone-200 pl-4">
                {[...order.statusHistory].reverse().map((ev, idx) => (
                  <div key={`${ev.timestamp}-${idx}`} className="text-xs">
                    <div className="font-semibold text-zinc-900">{ev.status}</div>
                    <div className="text-zinc-600">{ev.note}</div>
                    <div className="text-zinc-400 mt-0.5">
                      {formatDateTime(ev.timestamp)} · {ev.actorName}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Items */}
          <div className="border-t border-stone-200 pt-6">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
              Items in This Order
            </h3>
            <div className="divide-y divide-stone-100">
              {order.items.map((item, idx) => (
                <div key={`${item.productId}-${idx}`} className="py-3 flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#F4F3F0] shrink-0">
                    <ProductImage
                      src={item.imageUrl}
                      alt={item.productName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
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
            <div className="mt-4 pt-3 border-t border-stone-100 flex justify-between text-sm font-bold text-zinc-900">
              <span>Order Total</span>
              <span className="tabular-nums">
                {formatCurrency(order.total, storeSettings.currencySymbol)}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() =>
                navigate({ page: 'contact', orderNumber: order.orderNumber })
              }
              className="h-10 px-4 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-zinc-800 hover:bg-stone-50 inline-flex items-center gap-2"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#0F4C3A]" />
              Contact Support About This Order
            </button>

            {canCancel && (
              <div>
                {!confirmCancel ? (
                  <button
                    type="button"
                    onClick={() => setConfirmCancel(true)}
                    className="h-10 px-4 rounded-lg border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    Cancel Order
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-600">Cancel this order?</span>
                    <button
                      type="button"
                      disabled={cancelling}
                      onClick={handleCancelOrder}
                      className="h-9 px-3 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-50"
                    >
                      {cancelling ? 'Cancelling...' : 'Yes, Cancel'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmCancel(false)}
                      className="h-9 px-3 rounded-lg border border-stone-200 text-xs font-semibold text-zinc-700"
                    >
                      Keep
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
