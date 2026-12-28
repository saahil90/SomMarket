import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Download,
  KeyRound,
  Mail,
  Plus,
  Send,
  Trash2,
  Truck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  ActivityLog,
  ContactMessage,
  Coupon,
  MessageStatus,
  Order,
  OrderStatus,
  STAFF_ROLES,
  StaffMember,
  StaffRole,
  StoreSettings,
  UserProfile,
} from '../../types';
import {
  couponSchema,
  exportToCsv,
  formatCurrency,
  formatDateTime,
  safeId,
  storeSettingsSchema,
} from '../../lib/validation';
import { ProductImage } from '../ui/ProductImage';

/* ---------- Inline Confirmation Modal ---------- */
export const ConfirmModal: React.FC<{
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}> = ({ title, message, confirmLabel = 'Confirm', danger = true, onConfirm, onCancel }) => {
  const [busy, setBusy] = useState(false);
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-zinc-950/50 backdrop-blur-xs">
      <div className="w-full max-w-sm bg-white rounded-2xl border border-stone-200 shadow-2xl p-6">
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
              danger ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-[#0F4C3A]'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-zinc-900">{title}</h3>
            <p className="mt-1 text-xs text-zinc-600 leading-relaxed">{message}</p>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="h-9 px-4 rounded-lg border border-stone-300 text-xs font-semibold text-zinc-700"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
              } finally {
                setBusy(false);
              }
            }}
            className={`h-9 px-4 rounded-lg text-xs font-semibold text-white disabled:opacity-50 ${
              danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#0F4C3A] hover:bg-[#14634C]'
            }`}
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------- Deliveries Queue ---------- */
export const DeliveriesSection: React.FC<{
  orders: Order[];
  currentUserId: string;
  isAdmin: boolean;
  currencySymbol: string;
  onUpdateOrder: (
    orderId: string,
    updates: { status?: OrderStatus; trackingNote?: string }
  ) => Promise<void>;
}> = ({ orders, currentUserId, isAdmin, currencySymbol, onUpdateOrder }) => {
  const [noteById, setNoteById] = useState<Record<string, string>>({});

  const queue = useMemo(() => {
    const activeDeliveryStatuses: OrderStatus[] = [
      'Ready for Delivery',
      'Out for Delivery',
      'Failed Delivery',
      'Delivered',
    ];
    return orders.filter((o) => {
      if (!isAdmin && o.assignedDeliveryId !== currentUserId) return false;
      return (
        activeDeliveryStatuses.includes(o.status) ||
        Boolean(o.assignedDeliveryId && o.status !== 'Cancelled')
      );
    });
  }, [orders, currentUserId, isAdmin]);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-bold text-zinc-900">
          Deliveries Queue ({queue.length})
        </h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          {isAdmin
            ? 'Monitor assigned courier runs and update final delivery status.'
            : 'Orders assigned directly to you for delivery.'}
        </p>
      </div>

      {queue.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-10 text-center text-sm text-zinc-500">
          <Truck className="w-8 h-8 text-stone-300 mx-auto mb-2" />
          No active deliveries assigned yet.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {queue.map((order) => (
            <div
              key={order.id}
              className="bg-white border border-stone-200 rounded-xl p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-sm font-bold text-zinc-900">
                    {order.orderNumber}
                  </span>
                  <div className="text-xs text-zinc-500 mt-0.5">
                    {order.customerName} · {order.customerPhone}
                  </div>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    order.status === 'Delivered'
                      ? 'text-[#0F4C3A]'
                      : order.status === 'Failed Delivery'
                      ? 'text-rose-600'
                      : 'text-amber-700'
                  }`}
                >
                  {order.status}
                </span>
              </div>

              <div className="text-xs text-zinc-600 bg-stone-50 rounded-lg p-3 space-y-1">
                <div className="font-medium text-zinc-900">{order.shippingAddress}</div>
                <div>
                  {order.shippingCity}, {order.shippingCountry}
                </div>
                <div className="tabular-nums pt-1 border-t border-stone-200 flex justify-between">
                  <span>
                    {order.paymentMethod} ({order.paymentStatus})
                  </span>
                  <span className="font-bold text-zinc-900">
                    {formatCurrency(order.total, currencySymbol)}
                  </span>
                </div>
                {order.assignedDeliveryName && (
                  <div className="text-[11px] text-zinc-500">
                    Courier: {order.assignedDeliveryName}
                  </div>
                )}
              </div>

              {order.items && order.items.length > 0 && (
                <div className="border border-stone-200 rounded-lg divide-y divide-stone-100">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${order.id}-del-${item.productId}-${idx}`}
                      className="p-2 flex items-center gap-2.5 text-xs"
                    >
                      <div className="w-9 h-9 rounded overflow-hidden bg-[#F4F3F0] border border-stone-200 shrink-0">
                        <ProductImage
                          src={item.imageUrl}
                          alt={item.productName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-zinc-900 truncate">
                          {item.productName}
                        </div>
                        <div className="text-[11px] text-zinc-500 font-mono truncate">
                          {[
                            item.variant,
                            item.variationSku ? `SKU: ${item.variationSku}` : '',
                            `Qty ${item.quantity}`,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <input
                type="text"
                value={noteById[order.id] ?? ''}
                onChange={(e) =>
                  setNoteById((prev) => ({ ...prev, [order.id]: e.target.value }))
                }
                placeholder="Optional delivery note (e.g. Left with reception)"
                className="w-full h-9 px-3 rounded-lg border border-stone-200 text-xs focus:outline-none focus:border-[#0F4C3A]"
              />

              <div className="flex flex-wrap gap-2">
                {order.status !== 'Out for Delivery' && order.status !== 'Delivered' && (
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdateOrder(order.id, {
                        status: 'Out for Delivery',
                        trackingNote: noteById[order.id] || 'Courier is on the way.',
                      })
                    }
                    className="h-8 px-3 rounded-lg bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800"
                  >
                    Mark Out for Delivery
                  </button>
                )}
                {order.status !== 'Delivered' && (
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdateOrder(order.id, {
                        status: 'Delivered',
                        trackingNote: noteById[order.id] || 'Delivered to customer.',
                      })
                    }
                    className="h-8 px-3 rounded-lg bg-[#0F4C3A] text-white text-xs font-semibold hover:bg-[#14634C]"
                  >
                    Mark Delivered
                  </button>
                )}
                {order.status !== 'Delivered' && order.status !== 'Failed Delivery' && (
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdateOrder(order.id, {
                        status: 'Failed Delivery',
                        trackingNote:
                          noteById[order.id] || 'Customer unreachable at delivery address.',
                      })
                    }
                    className="h-8 px-3 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50"
                  >
                    Failed Delivery
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ---------- Support Messages Inbox ---------- */
export const MessagesSection: React.FC<{
  messages: ContactMessage[];
  onReply: (messageId: string, reply: string, status: MessageStatus) => Promise<void>;
}> = ({ messages, onReply }) => {
  const [filterStatus, setFilterStatus] = useState<'all' | MessageStatus>('all');
  const [selectedId, setSelectedId] = useState<string | null>(messages[0]?.id || null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState<MessageStatus>('Replied');
  const [sending, setSending] = useState(false);

  const filtered = useMemo(
    () =>
      messages.filter((m) => filterStatus === 'all' || m.status === filterStatus),
    [messages, filterStatus]
  );

  const active = filtered.find((m) => m.id === selectedId) || filtered[0] || null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !replyText.trim()) return;
    setSending(true);
    try {
      await onReply(active.id, replyText.trim(), replyStatus);
      setReplyText('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-zinc-900">
            Customer Support Inbox ({messages.length})
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Read inquiries from the Contact Us page and send replies.
          </p>
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as 'all' | MessageStatus)}
          className="h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs"
        >
          <option value="all">All Statuses</option>
          <option value="New">New</option>
          <option value="In Progress">In Progress</option>
          <option value="Replied">Replied</option>
          <option value="Resolved">Resolved</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-10 text-center text-sm text-zinc-500">
          <Mail className="w-8 h-8 text-stone-300 mx-auto mb-2" />
          No support messages match this filter.
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl divide-y divide-stone-100 max-h-[540px] overflow-y-auto">
            {filtered.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelectedId(m.id);
                  setReplyStatus(m.status === 'Resolved' ? 'Resolved' : 'Replied');
                }}
                className={`w-full text-left p-4 hover:bg-stone-50 transition-colors ${
                  active?.id === m.id ? 'bg-[#0F4C3A]/5' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-zinc-900 truncate">
                    {m.fullName}
                  </span>
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider shrink-0 ${
                      m.status === 'New'
                        ? 'text-rose-600'
                        : m.status === 'Resolved'
                        ? 'text-[#0F4C3A]'
                        : 'text-amber-700'
                    }`}
                  >
                    {m.status}
                  </span>
                </div>
                <div className="text-xs font-medium text-zinc-700 truncate mt-1">
                  {m.subject}
                </div>
                <div className="text-[11px] text-zinc-400 mt-1">
                  {formatDateTime(m.createdAt)}
                  {m.orderNumber ? ` · Order ${m.orderNumber}` : ''}
                </div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-5 flex flex-col">
            {active ? (
              <>
                <div className="pb-4 border-b border-stone-100">
                  <h3 className="text-base font-bold text-zinc-900">{active.subject}</h3>
                  <div className="mt-1 text-xs text-zinc-500">
                    From <span className="font-medium text-zinc-800">{active.fullName}</span> ·{' '}
                    {active.email}
                    {active.phone ? ` · ${active.phone}` : ''}
                    {active.orderNumber ? ` · Order ${active.orderNumber}` : ''}
                  </div>
                </div>
                <div className="py-4 text-sm text-zinc-700 whitespace-pre-wrap leading-relaxed">
                  {active.message}
                </div>

                {active.adminReply && (
                  <div className="mb-4 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-zinc-800">
                    <div className="font-semibold text-[#0F4C3A] mb-1">
                      Previous reply by {active.repliedBy || 'Support Team'}:
                    </div>
                    <p className="whitespace-pre-wrap">{active.adminReply}</p>
                  </div>
                )}

                <form onSubmit={handleSend} className="mt-auto pt-4 border-t border-stone-100 space-y-3">
                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type your response to the customer..."
                    className="w-full p-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#0F4C3A]"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <select
                      value={replyStatus}
                      onChange={(e) => setReplyStatus(e.target.value as MessageStatus)}
                      className="h-9 px-3 rounded-lg border border-stone-300 bg-white text-xs"
                    >
                      <option value="In Progress">Mark In Progress</option>
                      <option value="Replied">Mark Replied</option>
                      <option value="Resolved">Mark Resolved</option>
                    </select>
                    <button
                      type="submit"
                      disabled={sending || !replyText.trim()}
                      className="h-9 px-4 rounded-lg bg-[#0F4C3A] text-white text-xs font-semibold hover:bg-[#14634C] inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {sending ? 'Sending...' : 'Save Reply'}
                    </button>
                  </div>
                </form>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------- Staff Management ---------- */
export const StaffSection: React.FC<{
  staffMembers: StaffMember[];
  allCustomers: UserProfile[];
  orders: Order[];
  onRegister: (input: {
    fullName: string;
    email: string;
    phone: string;
    role: StaffRole;
    departmentNote: string;
    tempPassword: string;
  }) => Promise<void>;
  onAssignExisting: (
    user: UserProfile,
    role: StaffRole,
    departmentNote: string
  ) => Promise<void>;
  onUpdate: (
    uid: string,
    updates: Partial<Pick<StaffMember, 'fullName' | 'phone' | 'role' | 'active' | 'departmentNote'>>
  ) => Promise<void>;
  onSendReset: (email: string) => Promise<void>;
}> = ({ staffMembers, allCustomers, orders, onRegister, onAssignExisting, onUpdate, onSendReset }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState<'create' | 'existing'>('create');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<StaffRole>('order_processing');
  const [departmentNote, setDepartmentNote] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const eligibleUsers = useMemo(
    () =>
      allCustomers.filter((u) => !staffMembers.some((s) => s.uid === u.uid && s.active)),
    [allCustomers, staffMembers]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'existing') {
        const picked = allCustomers.find((c) => c.uid === selectedUserId);
        if (!picked) {
          setError('Please select a registered user account.');
          setSubmitting(false);
          return;
        }
        await onAssignExisting(picked, role, departmentNote.trim());
        setModalOpen(false);
        setSelectedUserId('');
        setDepartmentNote('');
        return;
      }

      if (tempPassword.length < 6) {
        setError('Temporary password must be at least 6 characters.');
        setSubmitting(false);
        return;
      }
      await onRegister({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role,
        departmentNote: departmentNote.trim(),
        tempPassword,
      });
      setModalOpen(false);
      setFullName('');
      setEmail('');
      setPhone('');
      setDepartmentNote('');
      setTempPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register employee.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-zinc-900">
            Employees & Staff ({staffMembers.length})
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Register real Firebase Auth employee accounts and assign role-based workspace access.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="h-9 px-4 rounded-lg bg-[#0F4C3A] text-white text-xs font-semibold hover:bg-[#14634C] inline-flex items-center gap-1.5"
        >
          <UserPlus className="w-3.5 h-3.5" />
          Add Employee
        </button>
      </div>

      <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
        <table className="w-full min-w-[700px] text-left text-xs">
          <thead className="bg-stone-50 border-b border-stone-200 text-zinc-500 uppercase tracking-wider">
            <tr>
              <th className="p-3.5 font-semibold">Employee</th>
              <th className="p-3.5 font-semibold">Role</th>
              <th className="p-3.5 font-semibold">Assigned Orders</th>
              <th className="p-3.5 font-semibold">Status</th>
              <th className="p-3.5 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {staffMembers.map((member) => {
              const assignedCount = orders.filter(
                (o) =>
                  o.assignedProcessorId === member.uid ||
                  o.assignedDeliveryId === member.uid
              ).length;
              return (
                <tr key={member.uid}>
                  <td className="p-3.5">
                    <div className="font-semibold text-zinc-900">{member.fullName}</div>
                    <div className="text-zinc-500">{member.email}</div>
                    {member.phone && <div className="text-zinc-400">{member.phone}</div>}
                  </td>
                  <td className="p-3.5">
                    <select
                      value={member.role}
                      onChange={(e) =>
                        void onUpdate(member.uid, { role: e.target.value as StaffRole })
                      }
                      className="h-8 px-2 rounded border border-stone-200 bg-white text-xs"
                    >
                      {STAFF_ROLES.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3.5 tabular-nums font-medium text-zinc-700">
                    {assignedCount}
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`font-semibold ${
                        member.active ? 'text-[#0F4C3A]' : 'text-rose-600'
                      }`}
                    >
                      {member.active ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => void onSendReset(member.email)}
                      title="Send password reset email"
                      className="h-7 px-2.5 rounded border border-stone-200 text-zinc-700 hover:bg-stone-50 inline-flex items-center gap-1"
                    >
                      <KeyRound className="w-3 h-3" />
                      Reset PW
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdate(member.uid, { active: !member.active })
                      }
                      className={`h-7 px-2.5 rounded border font-semibold ${
                        member.active
                          ? 'border-rose-200 text-rose-600 hover:bg-rose-50'
                          : 'border-emerald-200 text-[#0F4C3A] hover:bg-emerald-50'
                      }`}
                    >
                      {member.active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              );
            })}
            {staffMembers.length === 0 && (
              <tr>
                <td colSpan={5} className="p-8 text-center text-zinc-500">
                  No staff members registered yet. Click &quot;Add Employee&quot; to onboard order processors, delivery staff, support agents, or inventory clerks.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/50 backdrop-blur-xs">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-zinc-900">
                Add Employee / Assign Staff Role
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-stone-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-stone-100 border border-stone-200">
                <button
                  type="button"
                  onClick={() => {
                    setMode('create');
                    setError('');
                  }}
                  className={`py-1.5 rounded-md font-semibold transition-colors ${
                    mode === 'create'
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-800'
                  }`}
                >
                  New Email / Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('existing');
                    setError('');
                  }}
                  className={`py-1.5 rounded-md font-semibold transition-colors ${
                    mode === 'existing'
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-800'
                  }`}
                >
                  Existing Account
                </button>
              </div>

              {mode === 'existing' ? (
                <div>
                  <label className="font-medium text-zinc-600 block mb-1">
                    Select Registered User (Google or Email) *
                  </label>
                  <select
                    required
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-stone-300 bg-white text-sm"
                  >
                    <option value="">Choose a user account...</option>
                    {eligibleUsers.map((u) => (
                      <option key={u.uid} value={u.uid}>
                        {u.fullName} ({u.email})
                      </option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-[11px] text-zinc-500">
                    Ask your employee to sign in once with Google, then select their account here to grant staff access immediately without logging you out.
                  </p>
                </div>
              ) : (
                <>
                  <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-200 text-[11px] text-zinc-600 leading-relaxed">
                    Creates the employee account without signing you out of your admin session.
                  </div>
                  <div>
                    <label className="font-medium text-zinc-600 block mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-stone-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-zinc-600 block mb-1">Work Email *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-stone-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-zinc-600 block mb-1">Phone</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-stone-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-zinc-600 block mb-1">
                      Temporary Password * (min 6 chars)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={tempPassword}
                      onChange={(e) => setTempPassword(e.target.value)}
                      placeholder="Employee should change after first sign-in"
                      className="w-full h-9 px-3 rounded-lg border border-stone-300 text-sm"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="font-medium text-zinc-600 block mb-1">Assigned Role *</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as StaffRole)}
                  className="w-full h-9 px-3 rounded-lg border border-stone-300 bg-white text-sm"
                >
                  {STAFF_ROLES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label} — {r.description}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-medium text-zinc-600 block mb-1">
                  Department / Shift Note
                </label>
                <input
                  type="text"
                  value={departmentNote}
                  onChange={(e) => setDepartmentNote(e.target.value)}
                  placeholder="e.g. Hodan Zone Courier"
                  className="w-full h-9 px-3 rounded-lg border border-stone-300 text-sm"
                />
              </div>
              {error && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 leading-relaxed">
                  {error}
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-stone-200 bg-stone-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 px-4 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-zinc-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="h-9 px-4 rounded-lg bg-[#0F4C3A] text-white text-xs font-semibold hover:bg-[#14634C] disabled:opacity-50"
              >
                {submitting
                  ? 'Saving...'
                  : mode === 'existing'
                  ? 'Assign Staff Role'
                  : 'Create Account'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

/* ---------- Coupons ---------- */
export const CouponsSection: React.FC<{
  coupons: Coupon[];
  onSave: (coupon: Omit<Coupon, 'createdAt' | 'updatedAt'>, isNew: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}> = ({ coupons, onSave, onDelete }) => {
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [value, setValue] = useState('10');
  const [minOrderAmount, setMinOrderAmount] = useState('0');
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = couponSchema.safeParse({
      code: code.trim().toUpperCase(),
      description: description.trim(),
      discountType,
      value: Number(value),
      minOrderAmount: Number(minOrderAmount || 0),
      active: true,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check coupon fields.');
      return;
    }
    await onSave({ id: safeId('cpn'), ...parsed.data, usageCount: 0 }, true);
    setCode('');
    setDescription('');
    setValue('10');
    setMinOrderAmount('0');
  };

  return (
    <div className="space-y-5">
      <h2 className="font-display text-xl font-bold text-zinc-900">
        Discount Coupons ({coupons.length})
      </h2>

      <form
        onSubmit={handleAdd}
        className="bg-white border border-stone-200 rounded-xl p-5 grid sm:grid-cols-6 gap-3 items-end"
      >
        <div>
          <label className="text-[11px] font-medium text-zinc-500 block mb-1">Code</label>
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="SAVE15"
            className="w-full h-9 px-2.5 rounded-lg border border-stone-300 text-xs font-mono uppercase"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="text-[11px] font-medium text-zinc-500 block mb-1">
            Description
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="15% off weekend orders"
            className="w-full h-9 px-2.5 rounded-lg border border-stone-300 text-xs"
          />
        </div>
        <div>
          <label className="text-[11px] font-medium text-zinc-500 block mb-1">Type</label>
          <select
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
            className="w-full h-9 px-2 rounded-lg border border-stone-300 bg-white text-xs"
          >
            <option value="percent">Percent (%)</option>
            <option value="fixed">Fixed ($)</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[11px] font-medium text-zinc-500 block mb-1">Val</label>
            <input
              type="number"
              step="0.01"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="w-full h-9 px-2 rounded-lg border border-stone-300 text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="text-[11px] font-medium text-zinc-500 block mb-1">Min $</label>
            <input
              type="number"
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
              className="w-full h-9 px-2 rounded-lg border border-stone-300 text-xs tabular-nums"
            />
          </div>
        </div>
        <button
          type="submit"
          className="h-9 px-3 rounded-lg bg-[#0F4C3A] text-white text-xs font-semibold inline-flex items-center justify-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" /> Add
        </button>
        {error && <p className="sm:col-span-6 text-xs text-rose-600">{error}</p>}
      </form>

      <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-xs">
          <thead className="bg-stone-50 border-b border-stone-200 text-zinc-500 uppercase tracking-wider">
            <tr>
              <th className="p-3.5">Code</th>
              <th className="p-3.5">Discount</th>
              <th className="p-3.5">Min Order</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="p-3.5">
                  <div className="font-mono font-bold text-zinc-900">{c.code}</div>
                  <div className="text-zinc-500">{c.description}</div>
                </td>
                <td className="p-3.5 tabular-nums font-medium">
                  {c.discountType === 'percent' ? `${c.value}%` : `$${c.value}`}
                </td>
                <td className="p-3.5 tabular-nums">${c.minOrderAmount}</td>
                <td className="p-3.5">
                  <button
                    type="button"
                    onClick={() => void onSave({ ...c, active: !c.active }, false)}
                    className={`font-semibold ${c.active ? 'text-[#0F4C3A]' : 'text-zinc-400'}`}
                  >
                    {c.active ? 'Active' : 'Paused'}
                  </button>
                </td>
                <td className="p-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(c.id)}
                    className="p-1.5 text-zinc-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {confirmDeleteId && (
        <ConfirmModal
          title="Delete coupon?"
          message="Customers will no longer be able to apply this discount code at checkout."
          confirmLabel="Delete"
          onCancel={() => setConfirmDeleteId(null)}
          onConfirm={async () => {
            await onDelete(confirmDeleteId);
            setConfirmDeleteId(null);
          }}
        />
      )}
    </div>
  );
};

/* ---------- Sales Reports & CSV Export ---------- */
export const ReportsSection: React.FC<{
  orders: Order[];
  currencySymbol: string;
}> = ({ orders, currencySymbol }) => {
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const validOrders = useMemo(
    () => orders.filter((o) => o.status !== 'Cancelled' && o.status !== 'Returned'),
    [orders]
  );

  const chartData = useMemo(() => {
    const map = new Map<string, { label: string; revenue: number; orders: number }>();
    validOrders.forEach((o) => {
      let date: Date;
      const raw = o.createdAt;
      if (
        raw &&
        typeof raw === 'object' &&
        'toDate' in raw &&
        typeof (raw as { toDate: () => Date }).toDate === 'function'
      ) {
        date = (raw as { toDate: () => Date }).toDate();
      } else {
        date = raw ? new Date(raw as string) : new Date();
      }
      if (Number.isNaN(date.getTime())) date = new Date();

      let key = '';
      if (granularity === 'daily') {
        key = date.toISOString().slice(0, 10);
      } else if (granularity === 'monthly') {
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      } else {
        const start = new Date(date);
        start.setDate(date.getDate() - date.getDay());
        key = `Wk ${start.toISOString().slice(5, 10)}`;
      }
      const prev = map.get(key) || { label: key, revenue: 0, orders: 0 };
      prev.revenue += Number(o.total || 0);
      prev.orders += 1;
      map.set(key, prev);
    });
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [validOrders, granularity]);

  const totalRevenue = validOrders.reduce((s, o) => s + o.total, 0);
  const avgOrder = validOrders.length > 0 ? totalRevenue / validOrders.length : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-zinc-900">
            Sales Reports & Exports
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Excludes cancelled and returned orders.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                `sommarket-sales-${granularity}.csv`,
                chartData.map((d) => ({
                  period: d.label,
                  orders: d.orders,
                  revenue_usd: d.revenue.toFixed(2),
                }))
              )
            }
            className="h-9 px-3.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-zinc-800 hover:bg-stone-50 inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export Report CSV
          </button>
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'sommarket-orders.csv',
                orders.map((o) => ({
                  orderNumber: o.orderNumber,
                  customerName: o.customerName,
                  customerEmail: o.customerEmail,
                  status: o.status,
                  paymentMethod: o.paymentMethod,
                  paymentStatus: o.paymentStatus,
                  total: o.total.toFixed(2),
                  date: formatDateTime(o.createdAt),
                }))
              )
            }
            className="h-9 px-3.5 rounded-lg bg-[#0F4C3A] text-white text-xs font-semibold hover:bg-[#14634C] inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export All Orders CSV
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <div className="text-xs text-zinc-500">Gross Valid Revenue</div>
          <div className="mt-1 font-display text-2xl font-bold text-zinc-900 tabular-nums">
            {formatCurrency(totalRevenue, currencySymbol)}
          </div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <div className="text-xs text-zinc-500">Valid Orders</div>
          <div className="mt-1 font-display text-2xl font-bold text-zinc-900 tabular-nums">
            {validOrders.length}
          </div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <div className="text-xs text-zinc-500">Average Order Value</div>
          <div className="mt-1 font-display text-2xl font-bold text-zinc-900 tabular-nums">
            {formatCurrency(avgOrder, currencySymbol)}
          </div>
        </div>
      </div>

      <div className="bg-white border border-stone-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-zinc-900">Revenue Trend</h3>
          <div className="inline-flex rounded-lg border border-stone-200 p-0.5 bg-stone-50">
            {(['daily', 'weekly', 'monthly'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGranularity(g)}
                className={`px-3 py-1 rounded-md text-xs font-medium capitalize ${
                  granularity === g ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
        {chartData.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-sm text-zinc-400">
            Place orders to populate sales analytics.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#71717A" />
                <YAxis tick={{ fontSize: 11 }} stroke="#71717A" />
                <Tooltip />
                <Bar dataKey="revenue" fill="#0F4C3A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------- Activity Logs ---------- */
export const ActivitySection: React.FC<{ logs: ActivityLog[] }> = ({ logs }) => (
  <div className="space-y-4">
    <h2 className="font-display text-xl font-bold text-zinc-900">
      Staff & Admin Activity Log ({logs.length})
    </h2>
    <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-xs">
        <thead className="bg-stone-50 border-b border-stone-200 text-zinc-500 uppercase tracking-wider">
          <tr>
            <th className="p-3.5">Time</th>
            <th className="p-3.5">Actor</th>
            <th className="p-3.5">Action</th>
            <th className="p-3.5">Details</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {logs.map((l) => (
            <tr key={l.id}>
              <td className="p-3.5 whitespace-nowrap text-zinc-500">
                {formatDateTime(l.createdAt)}
              </td>
              <td className="p-3.5">
                <span className="font-semibold text-zinc-900">{l.actorName}</span>{' '}
                <span className="text-zinc-400">({l.actorRole})</span>
              </td>
              <td className="p-3.5 font-mono text-[11px] text-[#0F4C3A]">{l.action}</td>
              <td className="p-3.5 text-zinc-700">{l.details}</td>
            </tr>
          ))}
          {logs.length === 0 && (
            <tr>
              <td colSpan={4} className="p-8 text-center text-zinc-500">
                No logged actions yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </div>
);

/* ---------- Store Settings ---------- */
export const SettingsSection: React.FC<{
  settings: StoreSettings;
  onSave: (s: Omit<StoreSettings, 'updatedAt'>) => Promise<void>;
}> = ({ settings, onSave }) => {
  const [form, setForm] = useState<Omit<StoreSettings, 'updatedAt'>>({
    storeName: settings.storeName,
    tagline: settings.tagline,
    announcementText: settings.announcementText,
    showAnnouncement: settings.showAnnouncement,
    supportEmail: settings.supportEmail,
    supportPhone: settings.supportPhone,
    whatsappNumber: settings.whatsappNumber,
    businessHours: settings.businessHours,
    storeAddress: settings.storeAddress,
    currencySymbol: settings.currencySymbol,
    freeShippingThreshold: settings.freeShippingThreshold,
    standardShippingFee: settings.standardShippingFee,
    taxRatePercent: settings.taxRatePercent,
    codEnabled: settings.codEnabled,
    mobileMoneyEnabled: settings.mobileMoneyEnabled,
    bankTransferEnabled: settings.bankTransferEnabled,
    mobileMoneyInstructions: settings.mobileMoneyInstructions,
    bankAccountInfo: settings.bankAccountInfo,
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = storeSettingsSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check settings values.');
      return;
    }
    setSaving(true);
    try {
      await onSave(parsed.data);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
      <h2 className="font-display text-xl font-bold text-zinc-900">Store Settings</h2>

      <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4 text-xs">
        <h3 className="text-sm font-bold text-zinc-900">Brand & Contact</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="font-medium text-zinc-600 block mb-1">Store Name</label>
            <input
              type="text"
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className="w-full h-9 px-3 rounded-lg border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="font-medium text-zinc-600 block mb-1">Support Email</label>
            <input
              type="email"
              value={form.supportEmail}
              onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
              className="w-full h-9 px-3 rounded-lg border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="font-medium text-zinc-600 block mb-1">Support Phone</label>
            <input
              type="text"
              value={form.supportPhone}
              onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
              className="w-full h-9 px-3 rounded-lg border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="font-medium text-zinc-600 block mb-1">
              WhatsApp Number (digits only)
            </label>
            <input
              type="text"
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              placeholder="252614008820"
              className="w-full h-9 px-3 rounded-lg border border-stone-300 text-sm font-mono"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-medium text-zinc-600 block mb-1">Business Hours</label>
            <input
              type="text"
              value={form.businessHours}
              onChange={(e) => setForm({ ...form, businessHours: e.target.value })}
              className="w-full h-9 px-3 rounded-lg border border-stone-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-medium text-zinc-600 block mb-1">Store Address</label>
            <input
              type="text"
              value={form.storeAddress}
              onChange={(e) => setForm({ ...form, storeAddress: e.target.value })}
              className="w-full h-9 px-3 rounded-lg border border-stone-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-medium text-zinc-600 block mb-1">
              Announcement Bar Text
            </label>
            <input
              type="text"
              value={form.announcementText}
              onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
              className="w-full h-9 px-3 rounded-lg border border-stone-300 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 sm:col-span-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.showAnnouncement}
              onChange={(e) => setForm({ ...form, showAnnouncement: e.target.checked })}
              className="accent-[#0F4C3A]"
            />
            Show announcement banner at top of storefront
          </label>
        </div>
      </div>

      <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4 text-xs">
        <h3 className="text-sm font-bold text-zinc-900">Delivery Fees & Tax</h3>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="font-medium text-zinc-600 block mb-1">
              Free Shipping Over ($)
            </label>
            <input
              type="number"
              value={form.freeShippingThreshold}
              onChange={(e) =>
                setForm({ ...form, freeShippingThreshold: Number(e.target.value) })
              }
              className="w-full h-9 px-3 rounded-lg border border-stone-300 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="font-medium text-zinc-600 block mb-1">
              Standard Fee ($)
            </label>
            <input
              type="number"
              value={form.standardShippingFee}
              onChange={(e) =>
                setForm({ ...form, standardShippingFee: Number(e.target.value) })
              }
              className="w-full h-9 px-3 rounded-lg border border-stone-300 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="font-medium text-zinc-600 block mb-1">Tax Rate (%)</label>
            <input
              type="number"
              step="0.5"
              value={form.taxRatePercent}
              onChange={(e) =>
                setForm({ ...form, taxRatePercent: Number(e.target.value) })
              }
              className="w-full h-9 px-3 rounded-lg border border-stone-300 text-sm tabular-nums"
            />
          </div>
        </div>
      </div>

      <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4 text-xs">
        <h3 className="text-sm font-bold text-zinc-900">Payment Methods & Instructions</h3>
        <div className="flex flex-wrap gap-5">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.mobileMoneyEnabled}
              onChange={(e) => setForm({ ...form, mobileMoneyEnabled: e.target.checked })}
              className="accent-[#0F4C3A]"
            />
            Mobile Money
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.bankTransferEnabled}
              onChange={(e) =>
                setForm({ ...form, bankTransferEnabled: e.target.checked })
              }
              className="accent-[#0F4C3A]"
            />
            Bank Transfer
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.codEnabled}
              onChange={(e) => setForm({ ...form, codEnabled: e.target.checked })}
              className="accent-[#0F4C3A]"
            />
            Cash on Delivery
          </label>
        </div>
        <div>
          <label className="font-medium text-zinc-600 block mb-1">
            Mobile Money Instructions (Merchant Details Shown at Checkout)
          </label>
          <textarea
            rows={2}
            value={form.mobileMoneyInstructions}
            onChange={(e) =>
              setForm({ ...form, mobileMoneyInstructions: e.target.value })
            }
            placeholder="Enter your real merchant number, account name, and payment steps for customers."
            className="w-full p-2.5 rounded-lg border border-stone-300 text-xs"
          />
        </div>
        <div>
          <label className="font-medium text-zinc-600 block mb-1">
            Bank Transfer Account Information
          </label>
          <textarea
            rows={2}
            value={form.bankAccountInfo}
            onChange={(e) => setForm({ ...form, bankAccountInfo: e.target.value })}
            placeholder="Enter your bank name, account holder name, and account number."
            className="w-full p-2.5 rounded-lg border border-stone-300 text-xs"
          />
        </div>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 text-xs text-rose-700">{error}</div>}
      <button
        type="submit"
        disabled={saving}
        className="h-11 px-6 rounded-lg bg-[#0F4C3A] text-white text-sm font-semibold hover:bg-[#14634C] disabled:opacity-50"
      >
        {saving ? 'Saving...' : 'Save Store Settings'}
      </button>
    </form>
  );
};
