import React, { useMemo } from 'react';
import { ArrowLeft, Scale, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatCurrency } from '../../lib/validation';
import { ProductImage } from '../ui/ProductImage';

export const ComparePage: React.FC = () => {
  const {
    products,
    compareIds,
    toggleCompare,
    clearCompare,
    addToCart,
    navigate,
    storeSettings,
  } = useStore();

  const items = useMemo(
    () =>
      compareIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [compareIds, products]
  );

  const allSpecLabels = useMemo(() => {
    const labels: string[] = [];
    items.forEach((p) => {
      p.specs?.forEach((s) => {
        if (!labels.includes(s.label)) labels.push(s.label);
      });
    });
    return labels;
  }, [items]);

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="w-12 h-12 rounded-full bg-stone-100 text-zinc-500 flex items-center justify-center mx-auto mb-4">
          <Scale className="w-6 h-6" />
        </div>
        <h1 className="font-display text-2xl font-bold text-zinc-900">
          No products selected to compare
        </h1>
        <p className="mt-2 text-sm text-zinc-500 max-w-md mx-auto">
          Tap the scale icon on up to 4 products while browsing to compare specifications, pricing, warranty, and stock side by side.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop' })}
          className="mt-6 h-11 px-6 rounded-lg bg-[#0F4C3A] text-white text-sm font-semibold hover:bg-[#14634C]"
        >
          Browse Catalog
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-stone-200">
        <div>
          <button
            type="button"
            onClick={() => navigate({ page: 'shop' })}
            className="text-xs text-zinc-500 hover:text-zinc-900 inline-flex items-center gap-1 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Continue browsing
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
            Compare Products ({items.length})
          </h1>
        </div>

        <button
          type="button"
          onClick={clearCompare}
          className="h-9 px-3.5 rounded-lg border border-stone-200 bg-white text-xs font-semibold text-zinc-700 hover:text-rose-600 hover:border-rose-200 inline-flex items-center gap-1.5"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear All
        </button>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[640px] bg-white border border-stone-200 rounded-xl overflow-hidden border-collapse">
          <thead>
            <tr className="border-b border-stone-200">
              <th className="w-44 text-left p-4 text-xs font-semibold uppercase tracking-wider text-zinc-500 bg-stone-50 align-top">
                Product
              </th>
              {items.map((item) => (
                <th key={item.id} className="p-4 text-left align-top border-l border-stone-100">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => toggleCompare(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 text-zinc-600 flex items-center justify-center absolute -top-1 -right-1"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <div
                      onClick={() => navigate({ page: 'product', productId: item.id })}
                      className="cursor-pointer aspect-[4/3] rounded-lg overflow-hidden bg-[#F4F3F0] mb-3"
                    >
                      <ProductImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'product', productId: item.id })}
                      className="text-sm font-semibold text-zinc-900 hover:text-[#0F4C3A] text-left leading-snug"
                    >
                      {item.name}
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 text-sm">
            <tr>
              <td className="p-4 text-xs font-semibold uppercase tracking-wider text-zinc-500 bg-stone-50">
                Price
              </td>
              {items.map((item) => (
                <td key={item.id} className="p-4 border-l border-stone-100 tabular-nums">
                  <span className="font-bold text-zinc-900">
                    {formatCurrency(item.price, storeSettings.currencySymbol)}
                  </span>
                  {item.compareAtPrice > item.price && (
                    <span className="ml-2 text-xs text-zinc-400 line-through">
                      {formatCurrency(item.compareAtPrice, storeSettings.currencySymbol)}
                    </span>
                  )}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 text-xs font-semibold uppercase tracking-wider text-zinc-500 bg-stone-50">
                Brand
              </td>
              {items.map((item) => (
                <td key={item.id} className="p-4 border-l border-stone-100 text-zinc-800">
                  {item.brand || '—'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 text-xs font-semibold uppercase tracking-wider text-zinc-500 bg-stone-50">
                Category
              </td>
              {items.map((item) => (
                <td key={item.id} className="p-4 border-l border-stone-100 text-zinc-800">
                  {item.categoryName}
                  {item.subcategory ? ` / ${item.subcategory}` : ''}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 text-xs font-semibold uppercase tracking-wider text-zinc-500 bg-stone-50">
                Availability
              </td>
              {items.map((item) => (
                <td
                  key={item.id}
                  className={`p-4 border-l border-stone-100 font-medium tabular-nums ${
                    item.stock <= 0 ? 'text-rose-600' : 'text-[#0F4C3A]'
                  }`}
                >
                  {item.stock <= 0 ? 'Out of stock' : `${item.stock} in stock`}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 text-xs font-semibold uppercase tracking-wider text-zinc-500 bg-stone-50">
                Warranty
              </td>
              {items.map((item) => (
                <td key={item.id} className="p-4 border-l border-stone-100 text-zinc-700 text-xs">
                  {item.warranty || '—'}
                </td>
              ))}
            </tr>
            {allSpecLabels.map((label) => (
              <tr key={label}>
                <td className="p-4 text-xs font-semibold uppercase tracking-wider text-zinc-500 bg-stone-50">
                  {label}
                </td>
                {items.map((item) => {
                  const found = item.specs?.find((s) => s.label === label);
                  return (
                    <td key={item.id} className="p-4 border-l border-stone-100 text-zinc-700 text-xs">
                      {found?.value || '—'}
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr>
              <td className="p-4 text-xs font-semibold uppercase tracking-wider text-zinc-500 bg-stone-50">
                Action
              </td>
              {items.map((item) => (
                <td key={item.id} className="p-4 border-l border-stone-100">
                  <button
                    type="button"
                    disabled={item.stock <= 0}
                    onClick={() =>
                      void addToCart(
                        item,
                        1,
                        item.variations?.[0]?.label || item.variants?.[0] || '',
                        item.variations?.[0]
                      )
                    }
                    className="h-9 px-4 rounded-lg bg-zinc-900 text-white text-xs font-semibold hover:bg-[#0F4C3A] transition-colors inline-flex items-center gap-1.5 disabled:opacity-40"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    {item.stock <= 0 ? 'Sold Out' : 'Add to Cart'}
                  </button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
