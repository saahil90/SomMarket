import React, { useMemo, useState } from 'react';
import { Check, Heart, Scale, ShoppingBag, SlidersHorizontal, Star } from 'lucide-react';
import { Product } from '../../types';
import { useStore } from '../../context/StoreContext';
import { formatCurrency } from '../../lib/validation';
import { getColorHex, isLightColor } from '../../lib/colors';
import { ProductImage } from '../ui/ProductImage';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const {
    navigate,
    addToCart,
    toggleWishlist,
    isInWishlist,
    compareIds,
    toggleCompare,
    storeSettings,
  } = useStore();
  const [adding, setAdding] = useState(false);

  const wishlisted = isInWishlist(product.id);
  const compared = compareIds.includes(product.id);
  const hasMultipleVariations = (product.variations?.length || 0) > 1;

  const uniqueColors = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const v of product.variations || []) {
      const c = v.color?.trim();
      if (c && !seen.has(c.toLowerCase())) {
        seen.add(c.toLowerCase());
        list.push(c);
      }
    }
    return list;
  }, [product.variations]);

  const { minPrice, hasPriceRange } = useMemo(() => {
    const vars = product.variations || [];
    if (vars.length <= 1) return { minPrice: product.price, hasPriceRange: false };
    const prices = vars.map((v) => v.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return { minPrice: min, hasPriceRange: min !== max };
  }, [product.price, product.variations]);

  const hasDiscount =
    product.compareAtPrice > 0 && product.compareAtPrice > minPrice;
  const discountPercent = hasDiscount
    ? Math.round(((product.compareAtPrice - minPrice) / product.compareAtPrice) * 100)
    : 0;

  const totalAvailableStock = useMemo(() => {
    if (product.variations && product.variations.length > 0) {
      return product.variations
        .filter((v) => v.isAvailable !== false)
        .reduce((sum, v) => sum + Math.max(0, v.stock), 0);
    }
    return product.stock;
  }, [product.stock, product.variations]);

  const outOfStock = totalAvailableStock <= 0;

  const handleAction = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (outOfStock || adding) return;
    if (hasMultipleVariations) {
      navigate({ page: 'product', productId: product.id });
      return;
    }
    setAdding(true);
    try {
      const defaultVariation = product.variations?.find(
        (v) => v.isAvailable !== false && v.stock > 0
      );
      await addToCart(
        product,
        1,
        defaultVariation?.label || product.variants?.[0] || '',
        defaultVariation
      );
    } finally {
      setTimeout(() => setAdding(false), 350);
    }
  };

  return (
    <article
      onClick={() => navigate({ page: 'product', productId: product.id })}
      className="group cursor-pointer flex flex-col bg-white border border-stone-200/80 rounded-xl overflow-hidden transition-all duration-200 hover:border-stone-300 hover:shadow-[0_12px_32px_rgba(24,24,27,0.06)]"
    >
      {/* Image */}
      <div className="relative aspect-[4/4] bg-[#F4F3F0] overflow-hidden">
        <ProductImage
          src={product.imageUrl}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />

        {/* Minimal discount or sold-out tag (no noisy pill soup) */}
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1">
          {outOfStock ? (
            <span className="bg-zinc-900/90 text-white text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded">
              Out of stock
            </span>
          ) : hasDiscount ? (
            <span className="bg-[#0F4C3A] text-white text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded tabular-nums">
              -{discountPercent}%
            </span>
          ) : product.isNewArrival ? (
            <span className="bg-white/95 text-zinc-900 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded border border-stone-200">
              New
            </span>
          ) : null}
        </div>

        {/* Action buttons: wishlist + compare */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void toggleWishlist(product);
            }}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors border ${
              wishlisted
                ? 'bg-[#0F4C3A] border-[#0F4C3A] text-white'
                : 'bg-white/92 border-stone-200 text-zinc-700 hover:text-zinc-900 hover:bg-white'
            }`}
          >
            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleCompare(product.id);
            }}
            aria-label={compared ? 'Remove from comparison' : 'Compare product'}
            title={compared ? 'Remove from comparison' : 'Compare product'}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors border ${
              compared
                ? 'bg-zinc-900 border-zinc-900 text-white'
                : 'bg-white/92 border-stone-200 text-zinc-600 hover:text-zinc-900 hover:bg-white'
            }`}
          >
            {compared ? <Check className="w-3.5 h-3.5" /> : <Scale className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Details */}
      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500">
          <span className="uppercase tracking-wider truncate">
            {product.brand || product.categoryName}
          </span>
          {product.reviewCount > 0 ? (
            <span className="flex items-center gap-1 shrink-0 text-zinc-700 font-medium tabular-nums">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              {product.rating.toFixed(1)}
              <span className="text-zinc-400 font-normal">({product.reviewCount})</span>
            </span>
          ) : (
            <span className="shrink-0 text-zinc-400">
              {product.subcategory || product.categoryName}
            </span>
          )}
        </div>

        <h3 className="mt-1.5 text-sm font-semibold text-zinc-900 leading-snug line-clamp-2 group-hover:text-[#0F4C3A] transition-colors">
          {product.name}
        </h3>

        {uniqueColors.length > 1 ? (
          <div className="mt-2 flex items-center gap-1.5" title={`Colors: ${uniqueColors.join(', ')}`}>
            {uniqueColors.slice(0, 5).map((color) => {
              const hex = getColorHex(color);
              return (
                <span
                  key={color}
                  className={`w-3.5 h-3.5 rounded-full shrink-0 ${
                    isLightColor(hex) ? 'border border-stone-300' : 'border border-black/10'
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={color}
                />
              );
            })}
            {uniqueColors.length > 5 && (
              <span className="text-[10px] text-zinc-500 tabular-nums">
                +{uniqueColors.length - 5}
              </span>
            )}
          </div>
        ) : hasMultipleVariations ? (
          <p className="mt-1 text-[11px] text-zinc-500">
            {product.variations!.length} options available
          </p>
        ) : null}

        <div className="mt-auto pt-3 flex items-center justify-between gap-2">
          <div>
            <div className="text-base font-bold text-zinc-900 tabular-nums">
              {hasPriceRange && (
                <span className="text-[11px] font-normal text-zinc-500 mr-1">From</span>
              )}
              {formatCurrency(minPrice, storeSettings.currencySymbol)}
            </div>
            {hasDiscount && (
              <div className="text-xs text-zinc-400 line-through tabular-nums">
                {formatCurrency(product.compareAtPrice, storeSettings.currencySymbol)}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock || adding}
            onClick={handleAction}
            className={`h-9 px-3 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5 disabled:opacity-45 shrink-0 ${
              hasMultipleVariations && !outOfStock
                ? 'bg-stone-100 text-zinc-900 border border-stone-200 hover:bg-[#0F4C3A] hover:text-white hover:border-[#0F4C3A]'
                : 'bg-zinc-900 text-white hover:bg-[#0F4C3A] disabled:hover:bg-zinc-900'
            }`}
          >
            {hasMultipleVariations && !outOfStock ? (
              <>
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Select</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{outOfStock ? 'Sold Out' : adding ? 'Added' : 'Add'}</span>
              </>
            )}
          </button>
        </div>

        {totalAvailableStock > 0 && totalAvailableStock <= product.lowStockThreshold && (
          <p className="mt-2 text-[11px] font-medium text-amber-700 tabular-nums">
            Only {totalAvailableStock} left in stock
          </p>
        )}
      </div>
    </article>
  );
};
