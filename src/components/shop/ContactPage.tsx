import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { contactSchema } from '../../lib/validation';

const FAQS = [
  {
    q: 'How fast is delivery across Mogadishu and regional cities?',
    a: 'In-stock orders placed before 2:00 PM EAT are typically processed the same business day. Mogadishu deliveries arrive within 24–48 hours; regional courier orders take 2–4 business days.',
  },
  {
    q: 'Which payment methods do you accept?',
    a: 'We support Cash on Delivery, Mobile Money, and Bank Transfer. For Mobile Money and Bank Transfer, enter the transaction reference provided by your payment service at checkout so our team can verify payment promptly.',
  },
  {
    q: 'Can I buy multiple different products in a single order?',
    a: 'Yes. Select your quantity and variation on any product page, add it to your cart, click Continue Shopping, and add additional items before completing one combined checkout.',
  },
  {
    q: 'What warranty and return options are included?',
    a: 'Smartphones, computers, and electronics include manufacturer or SomMarket-verified warranty coverage listed on each product page. Unopened items can be returned or exchanged within 14 days.',
  },
  {
    q: 'How do I cancel or modify a pending order?',
    a: 'Open Track Order or Account → My Orders to cancel eligible Pending or Confirmed orders. Cancelled orders automatically restore product stock.',
  },
];

interface ContactPageProps {
  initialOrderNumber?: string;
}

export const ContactPage: React.FC<ContactPageProps> = ({ initialOrderNumber }) => {
  const { storeSettings, profile, submitContactMessage } = useStore();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber || '');
  const [subject, setSubject] = useState(
    initialOrderNumber ? `Inquiry about order ${initialOrderNumber}` : ''
  );
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    if (profile) {
      setFullName((v) => v || profile.fullName || '');
      setEmail((v) => v || profile.email || '');
      setPhone((v) => v || profile.phone || '');
    }
  }, [profile]);

  const cleanWa = (storeSettings.whatsappNumber || '').replace(/[^0-9]/g, '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = contactSchema.safeParse({
      fullName,
      email,
      phone,
      subject,
      message,
      orderNumber,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage(parsed.data);
      setSubmitted(true);
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-[#0F4C3A] mb-2">Customer Support</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-zinc-950 tracking-tight">
          Contact Us
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 mt-3 leading-relaxed">
          Have a question about an order, product availability, warranty, or delivery? Send our support team a message or reach us directly on WhatsApp.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form */}
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8">
          {submitted ? (
            <div className="py-10 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-[#0F4C3A] mx-auto" />
              <h2 className="font-display text-2xl font-semibold text-zinc-950">
                Message Received
              </h2>
              <p className="text-sm text-zinc-600 max-w-md mx-auto">
                Thank you for contacting {storeSettings.storeName}. Our support staff has been notified and will respond to <strong>{email}</strong> shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-5 py-2.5 text-sm font-medium bg-[#0F4C3A] text-white rounded-lg hover:bg-[#0B3A2C]"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-lg font-semibold text-zinc-950 pb-2 border-b border-zinc-100">
                Send a Support Request
              </h2>
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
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
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Order Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    placeholder="SM-123456"
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">Subject</label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Delivery inquiry, product specs, warranty..."
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">Message</label>
                  <textarea
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us how we can help..."
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-6 py-3 text-sm font-medium bg-[#0F4C3A] text-white rounded-lg hover:bg-[#0B3A2C] disabled:opacity-60"
              >
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>

        {/* Support Channels */}
        <aside className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-5">
            <h2 className="text-base font-semibold text-zinc-950">Direct Support</h2>
            <div className="space-y-4 text-sm text-zinc-600">
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-zinc-900">Email</p>
                  <p>{storeSettings.supportEmail}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-zinc-900">Phone</p>
                  <p className="tabular-nums">{storeSettings.supportPhone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-zinc-900">Showroom &amp; Dispatch</p>
                  <p>{storeSettings.storeAddress}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-zinc-900">Business Hours</p>
                  <p>{storeSettings.businessHours}</p>
                </div>
              </div>
            </div>

            {cleanWa && (
              <a
                href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                  `Hello ${storeSettings.storeName} Support, I need help with my order.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium bg-[#18181B] text-white rounded-lg hover:bg-zinc-800 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                Chat on WhatsApp
              </a>
            )}
          </div>
        </aside>
      </div>

      {/* FAQ */}
      <section className="max-w-3xl">
        <h2 className="font-display text-2xl font-bold text-zinc-950 mb-6">
          Frequently Asked Questions
        </h2>
        <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-2xl bg-white overflow-hidden">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 px-6 py-4 text-left hover:bg-zinc-50 transition-colors"
                >
                  <span className="text-sm font-semibold text-zinc-950">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-zinc-500 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="px-6 pb-5 text-sm text-zinc-600 leading-relaxed">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
