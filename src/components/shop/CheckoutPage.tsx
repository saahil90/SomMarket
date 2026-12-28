import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  Building2,
  CheckCircle2,
  Info,
  Lock,
  Smartphone,
  Tag,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { PaymentMethod } from '../../types';
import { checkoutSchema, formatCurrency } from '../../lib/validation';
import { ProductImage } from '../ui/ProductImage';

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    storeSettings,
    firebaseUser,
    profile,
    navigate,
    placeOrder,
    validateCoupon,
    notify,
  } = useStore();

  const enabledPaymentMethods = useMemo<PaymentMethod[]>(() => {
    const list: PaymentMethod[] = [];
    if (storeSettings.mobileMoneyEnabled) list.push('Mobile Money');
    if (storeSettings.bankTransferEnabled) list.push('Bank Transfer');
    if (storeSettings.codEnabled) list.push('Cash on Delivery');
    return list.length > 0 ? list : ['Cash on Delivery'];
  }, [storeSettings]);

  const [customerName, setCustomerName] = useState(profile?.fullName || '');
  const [customerEmail, setCustomerEmail] = useState(profile?.email || firebaseUser?.email || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(profile?.address || '');
  const [shippingCity, setShippingCity] = useState(profile?.city || 'Mogadishu');
  const [shippingCountry, setShippingCountry] = useState(profile?.country || 'Somalia');
  const [shippingPostalCode, setShippingPostalCode] = useState(profile?.postalCode || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(enabledPaymentMethods[0]);
  const [paymentReference, setPaymentReference] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState('');
  const [couponMessage, setCouponMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!enabledPaymentMethods.includes(paymentMethod)) {
      setPaymentMethod(enabledPaymentMethods[0]);
    }
  }, [enabledPaymentMethods, paymentMethod]);

  useEffect(() => {
    if (profile) {
      setCustomerName((prev) => prev || profile.fullName);
      setCustomerEmail((prev) => prev || profile.email);
      setCustomerPhone((prev) => prev || profile.phone);
      setShippingAddress((prev) => prev || profile.address);
      setShippingCity((prev) => prev || profile.city || 'Mogadishu');
      setShippingCountry((prev) => prev || profile.country || 'Somalia');
      setShippingPostalCode((prev) => prev || profile.postalCode);
    }
  }, [profile]);

  const couponEval = useMemo(() => {
    if (!appliedCouponCode) return { discount: 0, coupon: null };
    return validateCoupon(appliedCouponCode, cartSubtotal);
  }, [appliedCouponCode, cartSubtotal, validateCoupon]);

  const shippingFee =
    cartSubtotal >= storeSettings.freeShippingThreshold ? 0 : storeSettings.standardShippingFee;
  const taxAmount = Number(((cartSubtotal * storeSettings.taxRatePercent) / 100).toFixed(2));
  const discountAmount = couponEval.discount;
  const orderTotal = Math.max(0, cartSubtotal - discountAmount + shippingFee + taxAmount);

  const handleApplyCoupon = () => {
    const clean = couponInput.trim().toUpperCase();
    if (!clean) {
      setAppliedCouponCode('');
      setCouponMessage(null);
      return;
    }
    const res = validateCoupon(clean, cartSubtotal);
    if (res.error || !res.coupon) {
      setAppliedCouponCode('');
      setCouponMessage({ type: 'err', text: res.error || 'Invalid coupon code' });
      return;
    }
    setAppliedCouponCode(res.coupon.code);
    setCouponMessage({
      type: 'ok',
      text: `Applied ${res.coupon.code} (-${formatCurrency(res.discount, storeSettings.currencySymbol)})`,
    });
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-zinc-900">Your cart is empty</h1>
        <p className="mt-2 text-sm text-zinc-500">
          Add products to your shopping cart before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop' })}
          className="mt-6 h-11 px-6 rounded-lg bg-[#0F4C3A] text-white text-sm font-semibold"
        >
          Browse Products
        </button>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="w-12 h-12 rounded-full bg-stone-100 text-zinc-700 flex items-center justify-center mx-auto mb-4">
          <Lock className="w-5 h-5" />
        </div>
        <h1 className="font-display text-2xl font-bold text-zinc-900">
          Sign in to complete your order
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          Your shopping cart is safely preserved. Sign in or create an account to save your delivery details and track your order.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate({ page: 'login' })}
            className="h-11 px-6 rounded-lg bg-[#0F4C3A] text-white text-sm font-semibold hover:bg-[#14634C]"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'register' })}
            className="h-11 px-6 rounded-lg border border-stone-300 bg-white text-sm font-semibold text-zinc-900 hover:bg-stone-50"
          >
            Create Account
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const parsed = checkoutSchema.safeParse({
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      shippingCity,
      shippingCountry,
      shippingPostalCode,
      paymentMethod,
      paymentReference: paymentReference.trim() || undefined,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check all required fields.');
      return;
    }

    if (
      (paymentMethod === 'Mobile Money' || paymentMethod === 'Bank Transfer') &&
      !paymentReference.trim()
    ) {
      setError(
        `Please enter your ${paymentMethod} transaction reference so our team can verify your payment.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await placeOrder({
        ...parsed.data,
        couponCode: appliedCouponCode || undefined,
      });
      navigate({ page: 'order-confirmation', orderId: created.id });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to place order. Please try again.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <button
        type="button"
        onClick={() => navigate({ page: 'cart' })}
        className="text-xs text-zinc-500 hover:text-zinc-900 inline-flex items-center gap-1 mb-4"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Cart
      </button>

      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 mb-8">
        Checkout
      </h1>

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-12 gap-8">
        {/* Left: Delivery & Payment */}
        <div className="lg:col-span-7 space-y-6">
          {/* Contact & Shipping */}
          <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-zinc-900">
              1. Delivery Address & Contact Details
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-zinc-600 block mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-stone-200 text-sm focus:outline-none focus:border-[#0F4C3A]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-600 block mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-stone-200 text-sm focus:outline-none focus:border-[#0F4C3A]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-600 block mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+252 61 ..."
                  className="w-full h-11 px-3.5 rounded-lg border border-stone-200 text-sm focus:outline-none focus:border-[#0F4C3A]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-600 block mb-1.5">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-stone-200 text-sm focus:outline-none focus:border-[#0F4C3A]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-zinc-600 block mb-1.5">
                  Street Address & Landmark *
                </label>
                <input
                  type="text"
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="District, street, building or nearby landmark"
                  className="w-full h-11 px-3.5 rounded-lg border border-stone-200 text-sm focus:outline-none focus:border-[#0F4C3A]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-600 block mb-1.5">
                  Country *
                </label>
                <input
                  type="text"
                  required
                  value={shippingCountry}
                  onChange={(e) => setShippingCountry(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-stone-200 text-sm focus:outline-none focus:border-[#0F4C3A]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-600 block mb-1.5">
                  Postal Code (optional)
                </label>
                <input
                  type="text"
                  value={shippingPostalCode}
                  onChange={(e) => setShippingPostalCode(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-stone-200 text-sm focus:outline-none focus:border-[#0F4C3A]"
                />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-zinc-900">
              2. Payment Method
            </h2>

            <div className="p-3.5 rounded-lg bg-stone-50 border border-stone-200 text-xs text-zinc-600 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
              <span>
                Manual payment orders (Mobile Money and Bank Transfer) remain <strong className="text-zinc-900">Pending</strong> until our team verifies your transaction reference. Cash on Delivery orders are confirmed by phone prior to dispatch.
              </span>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              {enabledPaymentMethods.map((method) => {
                const active = paymentMethod === method;
                const Icon =
                  method === 'Mobile Money'
                    ? Smartphone
                    : method === 'Bank Transfer'
                    ? Building2
                    : Banknote;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`p-3.5 rounded-xl border text-left transition-all flex flex-col gap-2 ${
                      active
                        ? 'border-[#0F4C3A] bg-[#0F4C3A]/5 ring-1 ring-[#0F4C3A]'
                        : 'border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${active ? 'text-[#0F4C3A]' : 'text-zinc-500'}`} />
                    <span className="text-xs font-semibold text-zinc-900">{method}</span>
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'Mobile Money' && (
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
                {storeSettings.mobileMoneyInstructions.trim() ? (
                  <p className="text-xs text-zinc-700 leading-relaxed whitespace-pre-line">
                    {storeSettings.mobileMoneyInstructions}
                  </p>
                ) : (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3 leading-relaxed">
                    Merchant mobile money payment details have not been configured yet. Please contact support ({storeSettings.supportEmail || storeSettings.supportPhone}) to confirm where to send payment before submitting your transaction ID.
                  </p>
                )}
                <div>
                  <label className="text-xs font-medium text-zinc-700 block mb-1">
                    Mobile Money Transaction Reference *
                  </label>
                  <p className="text-[11px] text-zinc-500 mb-2">
                    After sending the payment, enter the transaction reference provided by your mobile money service. Use the transaction ID from your SMS or receipt — not your phone number.
                  </p>
                  <input
                    type="text"
                    required
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="Enter your payment transaction ID"
                    className="w-full h-10 px-3 rounded-lg border border-stone-300 bg-white text-sm font-mono focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
              </div>
            )}

            {paymentMethod === 'Bank Transfer' && (
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
                {storeSettings.bankAccountInfo.trim() ? (
                  <p className="text-xs text-zinc-700 leading-relaxed whitespace-pre-line">
                    {storeSettings.bankAccountInfo}
                  </p>
                ) : (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3 leading-relaxed">
                    Bank account details have not been configured yet. Please contact support ({storeSettings.supportEmail || storeSettings.supportPhone}) to obtain transfer details.
                  </p>
                )}
                <div>
                  <label className="text-xs font-medium text-zinc-700 block mb-1">
                    Bank Transfer Reference Number *
                  </label>
                  <p className="text-[11px] text-zinc-500 mb-2">
                    Enter the transfer confirmation or receipt reference from your bank so our team can verify your payment.
                  </p>
                  <input
                    type="text"
                    required
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="Enter your bank transfer reference"
                    className="w-full h-10 px-3 rounded-lg border border-stone-300 bg-white text-sm font-mono focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
              </div>
            )}

            {paymentMethod === 'Cash on Delivery' && (
              <p className="text-xs text-zinc-600">
                Pay in cash when our delivery staff arrives at your address. Your order will be confirmed by phone before dispatch.
              </p>
            )}
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {error}
            </div>
          )}
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-base font-bold text-zinc-900">
              Order Summary ({cart.reduce((s, i) => s + i.quantity, 0)} items)
            </h2>

            <div className="divide-y divide-stone-100 max-h-72 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={item.id} className="py-3 flex items-center gap-3">
                  <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#F4F3F0] shrink-0">
                    <ProductImage
                      src={item.imageUrl}
                      alt={item.productName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-zinc-900 truncate">
                      {item.productName}
                    </div>
                    {item.variant && (
                      <div className="text-[11px] text-zinc-600 truncate">{item.variant}</div>
                    )}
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
                    <div className="text-[11px] text-zinc-500 tabular-nums mt-0.5">
                      Qty {item.quantity} × {formatCurrency(item.price, storeSettings.currencySymbol)}
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-zinc-900 tabular-nums shrink-0">
                    {formatCurrency(item.price * item.quantity, storeSettings.currencySymbol)}
                  </div>
                </div>
              ))}
            </div>

            {/* Coupon */}
            <div className="pt-4 border-t border-stone-200">
              <label className="text-xs font-medium text-zinc-600 flex items-center gap-1.5 mb-2">
                <Tag className="w-3.5 h-3.5 text-[#0F4C3A]" />
                Promo / Coupon Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter coupon code"
                  className="flex-1 h-10 px-3 rounded-lg border border-stone-200 text-xs font-mono uppercase focus:outline-none focus:border-[#0F4C3A]"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="h-10 px-4 rounded-lg bg-zinc-900 text-white text-xs font-semibold hover:bg-[#0F4C3A] transition-colors"
                >
                  Apply
                </button>
              </div>
              {couponMessage && (
                <p
                  className={`mt-2 text-xs flex items-center gap-1 ${
                    couponMessage.type === 'ok' ? 'text-[#0F4C3A] font-medium' : 'text-rose-600'
                  }`}
                >
                  {couponMessage.type === 'ok' && <CheckCircle2 className="w-3.5 h-3.5" />}
                  {couponMessage.text}
                </p>
              )}
            </div>

            {/* Totals */}
            <div className="pt-4 border-t border-stone-200 space-y-2 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium">
                  {formatCurrency(cartSubtotal, storeSettings.currencySymbol)}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#0F4C3A]">
                  <span>Discount ({appliedCouponCode})</span>
                  <span className="tabular-nums font-medium">
                    -{formatCurrency(discountAmount, storeSettings.currencySymbol)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-zinc-600">
                <span>Delivery Fee</span>
                <span className="tabular-nums font-medium">
                  {shippingFee === 0
                    ? 'Free'
                    : formatCurrency(shippingFee, storeSettings.currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Tax ({storeSettings.taxRatePercent}%)</span>
                <span className="tabular-nums font-medium">
                  {formatCurrency(taxAmount, storeSettings.currencySymbol)}
                </span>
              </div>
              <div className="pt-3 border-t border-stone-200 flex justify-between text-base font-bold text-zinc-900">
                <span>Total</span>
                <span className="tabular-nums">
                  {formatCurrency(orderTotal, storeSettings.currencySymbol)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 rounded-lg bg-[#0F4C3A] text-white text-sm font-semibold hover:bg-[#14634C] transition-colors disabled:opacity-50"
            >
              {submitting ? 'Placing Order...' : `Place Order · ${formatCurrency(orderTotal, storeSettings.currencySymbol)}`}
            </button>

            <button
              type="button"
              onClick={() => navigate({ page: 'shop' })}
              className="w-full h-10 rounded-lg border border-stone-200 text-xs font-semibold text-zinc-700 hover:bg-stone-50"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
