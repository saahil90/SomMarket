import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Heart,
  Minus,
  Plus,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ProductVariation, Review } from '../../types';
import { formatCurrency, formatDate, reviewSchema } from '../../lib/validation';
import { getColorHex, isLightColor } from '../../lib/colors';
import { ProductImage } from '../ui/ProductImage';
import { ProductCard } from './ProductCard';

interface ProductDetailPageProps {
  productId: string;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ productId }) => {
  const {
    products,
    navigate,
    addToCart,
    toggleWishlist,
    isInWishlist,
    compareIds,
    toggleCompare,
    trackProductView,
    fetchProductReviews,
    submitProductReview,
    firebaseUser,
    storeSettings,
    setCartDrawerOpen,
  } = useStore();

  const product = products.find((p) => p.id === productId);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedVariation, setSelectedVariation] = useState<ProductVariation | undefined>();
  const [selectedVariantText, setSelectedVariantText] = useState('');
  const [selectionError, setSelectionError] = useState('');
  const [activeImage, setActiveImage] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const variations = useMemo(() => product?.variations || [], [product?.variations]);

  const uniqueColors = useMemo(() => {
    const seen = new Set<string>();
    const list: { color: string; imageUrl?: string }[] = [];
    for (const v of variations) {
      const c = v.color?.trim();
      if (c && !seen.has(c.toLowerCase())) {
        seen.add(c.toLowerCase());
        list.push({ color: c, imageUrl: v.imageUrl });
      }
    }
    return list;
  }, [variations]);

  const uniqueSizes = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const v of variations) {
      const s = v.storageOrSize?.trim();
      if (s && !seen.has(s.toLowerCase())) {
        seen.add(s.toLowerCase());
        list.push(s);
      }
    }
    return list;
  }, [variations]);

  const hasColorDimension = uniqueColors.length > 0;
  const hasSizeDimension = uniqueSizes.length > 0;
  const hasRichVariations = variations.length > 0;

  useEffect(() => {
    if (!product) return;
    trackProductView(product.id);
    const list = product.variations || [];
    const firstAvail = list.find((v) => v.isAvailable !== false && v.stock > 0) || list[0];
    setSelectedColor(firstAvail?.color?.trim() || '');
    setSelectedSize(firstAvail?.storageOrSize?.trim() || '');
    setSelectedVariation(firstAvail);
    setSelectedVariantText(firstAvail?.label || product.variants?.[0] || '');
    setActiveImage(firstAvail?.imageUrl || product.imageUrl);
    setSelectionError('');
    setQuantity(1);
    setJustAdded(false);

    fetchProductReviews(product.id)
      .then(setReviews)
      .catch(() => setReviews([]));
  }, [product?.id]);

  // Keep selectedVariation synced with chosen color/size
  useEffect(() => {
    if (!product || !hasRichVariations) return;
    const match = variations.find((v) => {
      const colorOk = !hasColorDimension || v.color.trim().toLowerCase() === selectedColor.toLowerCase();
      const sizeOk = !hasSizeDimension || v.storageOrSize.trim().toLowerCase() === selectedSize.toLowerCase();
      return colorOk && sizeOk;
    });
    setSelectedVariation(match);
    if (match) {
      setSelectedVariantText(match.label);
      if (match.imageUrl) setActiveImage(match.imageUrl);
      setQuantity((q) => Math.min(q, Math.max(1, match.stock)));
    } else if (selectedColor || selectedSize) {
      setSelectedVariantText([selectedColor, selectedSize].filter(Boolean).join(' · '));
    }
  }, [selectedColor, selectedSize, variations, hasColorDimension, hasSizeDimension, hasRichVariations, product]);

  const galleryImages = useMemo(() => {
    if (!product) return [];
    const list: string[] = [];
    const push = (url?: string) => {
      if (url && !list.includes(url)) list.push(url);
    };
    push(product.imageUrl);
    product.images?.forEach(push);
    product.variations?.forEach((v) => push(v.imageUrl));
    return list;
  }, [product]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-zinc-900">Product not found</h1>
        <p className="mt-2 text-sm text-zinc-500">
          This item may have been removed or moved.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop' })}
          className="mt-5 h-10 px-5 rounded-lg bg-[#0F4C3A] text-white text-sm font-semibold"
        >
          Back to Shop
        </button>
      </div>
    );
  }

  const sizeLabelHeading = (() => {
    const sub = `${product.categoryName} ${product.subcategory || ''}`.toLowerCase();
    if (sub.includes('smartphone')) return 'Storage';
    if (sub.includes('laptop') || sub.includes('computer')) return 'Configuration';
    if (sub.includes('perfume') || sub.includes('fragrance')) return 'Bottle Size';
    if (sub.includes('watch')) return 'Case / Size';
    if (sub.includes('sneaker') || sub.includes('shoe')) return 'Shoe Size';
    if (sub.includes('jeans')) return 'Waist Size';
    if (sub.includes('t-shirt') || sub.includes('shirt') || sub.includes('hoodie') || sub.includes('jacket')) return 'Size';
    if (sub.includes('playstation') || sub.includes('gaming')) return 'Edition / Switch';
    return 'Size / Option';
  })();

  const variationUnavailable = Boolean(
    selectedVariation && (selectedVariation.isAvailable === false || selectedVariation.stock <= 0)
  );
  const effectivePrice = selectedVariation?.price ?? product.price;
  const effectiveStock = selectedVariation?.stock ?? product.stock;
  const activeSku = selectedVariation?.sku || product.sku;
  const outOfStock = hasRichVariations
    ? !selectedVariation || variationUnavailable
    : product.stock <= 0;
  const hasDiscount = product.compareAtPrice > effectivePrice;
  const wishlisted = isInWishlist(product.id);
  const compared = compareIds.includes(product.id);

  const relatedProducts = products
    .filter((p) => p.isActive && p.id !== product.id && p.categoryId === product.categoryId)
    .slice(0, 4);

  const isColorAvailable = (color: string) =>
    variations.some(
      (v) =>
        v.color.trim().toLowerCase() === color.toLowerCase() &&
        v.isAvailable !== false &&
        v.stock > 0
    );

  const getSizeVariant = (size: string) =>
    variations.find((v) => {
      const colorOk =
        !hasColorDimension ||
        !selectedColor ||
        v.color.trim().toLowerCase() === selectedColor.toLowerCase();
      return colorOk && v.storageOrSize.trim().toLowerCase() === size.toLowerCase();
    });

  const handleSelectColor = (color: string, imageUrl?: string) => {
    setSelectedColor(color);
    setSelectionError('');
    setJustAdded(false);
    // Immediate visual switch when clicking color swatch
    const matchingForCurrentSize = variations.find(
      (v) =>
        v.color.trim().toLowerCase() === color.toLowerCase() &&
        (!hasSizeDimension || v.storageOrSize.trim().toLowerCase() === selectedSize.toLowerCase()) &&
        v.isAvailable !== false &&
        v.stock > 0
    );
    const firstForColor =
      matchingForCurrentSize ||
      variations.find(
        (v) =>
          v.color.trim().toLowerCase() === color.toLowerCase() &&
          v.isAvailable !== false &&
          v.stock > 0
      ) ||
      variations.find((v) => v.color.trim().toLowerCase() === color.toLowerCase());

    if (firstForColor) {
      if (hasSizeDimension && !matchingForCurrentSize) {
        setSelectedSize(firstForColor.storageOrSize.trim());
      }
      if (firstForColor.imageUrl) setActiveImage(firstForColor.imageUrl);
    } else if (imageUrl) {
      setActiveImage(imageUrl);
    }
  };

  const handleSelectSize = (size: string) => {
    setSelectedSize(size);
    setSelectionError('');
    setJustAdded(false);
  };

  const handleAddToCart = async () => {
    if (adding) return;
    if (hasRichVariations) {
      if (hasColorDimension && !selectedColor) {
        setSelectionError('Please select a color before adding this item to your cart.');
        return;
      }
      if (hasSizeDimension && !selectedSize) {
        setSelectionError(`Please select a ${sizeLabelHeading.toLowerCase()} before adding this item to your cart.`);
        return;
      }
      if (!selectedVariation || selectedVariation.isAvailable === false || selectedVariation.stock <= 0) {
        setSelectionError('This combination is currently unavailable. Please choose another available option.');
        return;
      }
    } else if (product.stock <= 0) {
      return;
    }

    setSelectionError('');
    setAdding(true);
    try {
      await addToCart(product, quantity, selectedVariantText, selectedVariation);
      setJustAdded(true);
    } finally {
      setAdding(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    const parsed = reviewSchema.safeParse({ rating: reviewRating, comment: reviewComment });
    if (!parsed.success) {
      setReviewError(parsed.error.issues[0]?.message || 'Invalid review');
      return;
    }
    setSubmittingReview(true);
    try {
      await submitProductReview(product.id, parsed.data.rating, parsed.data.comment);
      setReviewComment('');
      const updated = await fetchProductReviews(product.id);
      setReviews(updated);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Unable to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 mb-6">
        <button
          type="button"
          onClick={() => navigate({ page: 'shop' })}
          className="inline-flex items-center gap-1 hover:text-zinc-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Shop
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop', category: product.categoryId })}
          className="hover:text-zinc-900"
        >
          {product.categoryName}
        </button>
        {product.subcategory && (
          <>
            <span>/</span>
            <button
              type="button"
              onClick={() =>
                navigate({
                  page: 'shop',
                  category: product.categoryId,
                  subcategory: product.subcategory,
                })
              }
              className="hover:text-zinc-900"
            >
              {product.subcategory}
            </button>
          </>
        )}
        <span>/</span>
        <span className="text-zinc-900 font-medium truncate max-w-[200px]">
          {product.name}
        </span>
      </div>

      {/* Main Split */}
      <div className="grid lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="aspect-square rounded-2xl overflow-hidden bg-[#F4F3F0] border border-stone-200/80">
            <ProductImage
              src={activeImage || product.imageUrl}
              alt={`${product.name}${selectedColor ? ` - ${selectedColor}` : ''}`}
              className="w-full h-full object-cover"
            />
          </div>
          {galleryImages.length > 1 && (
            <div className="grid grid-cols-5 gap-2.5">
              {galleryImages.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  className={`aspect-square rounded-lg overflow-hidden border-2 transition-colors bg-[#F4F3F0] ${
                    (activeImage || product.imageUrl) === img
                      ? 'border-[#0F4C3A]'
                      : 'border-transparent hover:border-stone-300'
                  }`}
                >
                  <ProductImage
                    src={img}
                    alt={`${product.name} view ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info & Purchase */}
        <div className="lg:col-span-6 flex flex-col">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
            <span className="uppercase tracking-wider font-semibold text-[#0F4C3A]">
              {product.brand}
            </span>
            <span>·</span>
            <span className="font-mono">SKU: {activeSku}</span>
          </div>

          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
            {product.name}
          </h1>

          {/* Rating & Stock */}
          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
            {product.reviewCount > 0 ? (
              <span className="inline-flex items-center gap-1 font-medium text-zinc-800 tabular-nums">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {product.rating.toFixed(1)} ({product.reviewCount}{' '}
                {product.reviewCount === 1 ? 'review' : 'reviews'})
              </span>
            ) : (
              <span className="text-zinc-500">No customer reviews yet</span>
            )}
            <span
              className={`font-semibold tabular-nums ${
                variationUnavailable || (!hasRichVariations && product.stock <= 0)
                  ? 'text-rose-600'
                  : effectiveStock <= product.lowStockThreshold
                  ? 'text-amber-700'
                  : 'text-[#0F4C3A]'
              }`}
            >
              {hasRichVariations && !selectedVariation
                ? 'Choose available options'
                : variationUnavailable || (!hasRichVariations && product.stock <= 0)
                ? 'Out of stock'
                : effectiveStock <= product.lowStockThreshold
                ? `Low stock (${effectiveStock} left)`
                : `In stock (${effectiveStock} available)`}
            </span>
          </div>

          {/* Price */}
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-zinc-900 tabular-nums">
              {formatCurrency(effectivePrice, storeSettings.currencySymbol)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-base text-zinc-400 line-through tabular-nums">
                  {formatCurrency(product.compareAtPrice, storeSettings.currencySymbol)}
                </span>
                <span className="text-xs font-semibold text-[#0F4C3A] tabular-nums">
                  Save {formatCurrency(product.compareAtPrice - effectivePrice, storeSettings.currencySymbol)}
                </span>
              </>
            )}
          </div>

          <p className="mt-4 text-sm text-zinc-600 leading-relaxed">
            {product.description}
          </p>

          {/* Structured Color Swatches & Size / Storage / Model Selectors */}
          {hasRichVariations ? (
            <div className="mt-6 space-y-5">
              {hasColorDimension && (
                <div>
                  <div className="flex items-center justify-between text-xs mb-2.5">
                    <span className="font-semibold uppercase tracking-wider text-zinc-500">
                      Color
                    </span>
                    <span className="text-zinc-900 font-medium">
                      {selectedColor || 'Select a color'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {uniqueColors.map(({ color, imageUrl }) => {
                      const hex = getColorHex(color);
                      const light = isLightColor(hex);
                      const active = selectedColor.toLowerCase() === color.toLowerCase();
                      const avail = isColorAvailable(color);
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() => handleSelectColor(color, imageUrl)}
                          className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-all ${
                            active
                              ? 'border-[#0F4C3A] bg-[#0F4C3A]/5 text-zinc-900 ring-1 ring-[#0F4C3A]'
                              : avail
                              ? 'border-stone-200 bg-white text-zinc-700 hover:border-stone-400'
                              : 'border-stone-200 bg-stone-50 text-zinc-400 line-through opacity-75'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded-full shrink-0 ${
                              light ? 'border border-stone-300' : 'border border-black/15'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                          <span>{color}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {hasSizeDimension && (
                <div>
                  <div className="flex items-center justify-between text-xs mb-2.5">
                    <span className="font-semibold uppercase tracking-wider text-zinc-500">
                      {sizeLabelHeading}
                    </span>
                    <span className="text-zinc-900 font-medium">
                      {selectedSize || `Select ${sizeLabelHeading.toLowerCase()}`}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {uniqueSizes.map((size) => {
                      const v = getSizeVariant(size);
                      const active = selectedSize.toLowerCase() === size.toLowerCase();
                      const unavailable = !v || v.isAvailable === false || v.stock <= 0;
                      return (
                        <button
                          key={size}
                          type="button"
                          disabled={unavailable}
                          onClick={() => handleSelectSize(size)}
                          className={`min-w-[3.25rem] px-3.5 py-2 rounded-lg border text-xs font-semibold transition-all tabular-nums ${
                            active
                              ? 'border-[#0F4C3A] bg-[#0F4C3A] text-white'
                              : unavailable
                              ? 'border-stone-200 bg-stone-50 text-zinc-300 line-through cursor-not-allowed'
                              : 'border-stone-200 bg-white text-zinc-800 hover:border-[#0F4C3A]'
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {selectionError && (
                <div className="flex items-center gap-2 text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{selectionError}</span>
                </div>
              )}
            </div>
          ) : (
            product.variants &&
            product.variants.length > 0 && (
              <div className="mt-6">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                  Option
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setSelectedVariantText(v)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                        selectedVariantText === v
                          ? 'border-[#0F4C3A] bg-[#0F4C3A] text-white'
                          : 'border-stone-200 bg-white text-zinc-700 hover:border-stone-400'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            )
          )}

          {/* Quantity + Add to Cart */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center border border-stone-200 rounded-lg bg-white h-12">
              <button
                type="button"
                disabled={quantity <= 1 || outOfStock}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-10 h-full flex items-center justify-center text-zinc-600 hover:text-zinc-900 disabled:opacity-40"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                disabled={outOfStock || quantity >= effectiveStock}
                onClick={() => setQuantity((q) => Math.min(effectiveStock, q + 1))}
                className="w-10 h-full flex items-center justify-center text-zinc-600 hover:text-zinc-900 disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock || adding}
              onClick={handleAddToCart}
              className="flex-1 min-w-[180px] h-12 px-6 rounded-lg bg-[#0F4C3A] text-white text-sm font-semibold hover:bg-[#14634C] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-45"
            >
              <ShoppingBag className="w-4 h-4" />
              {outOfStock ? 'Unavailable' : adding ? 'Adding...' : 'Add to Cart'}
            </button>

            <button
              type="button"
              onClick={() => void toggleWishlist(product)}
              aria-label="Wishlist"
              className={`h-12 w-12 rounded-lg border flex items-center justify-center transition-colors ${
                wishlisted
                  ? 'border-[#0F4C3A] bg-[#0F4C3A]/10 text-[#0F4C3A]'
                  : 'border-stone-200 bg-white text-zinc-700 hover:border-stone-400'
              }`}
            >
              <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => toggleCompare(product.id)}
              aria-label="Compare"
              title="Add to comparison"
              className={`h-12 w-12 rounded-lg border flex items-center justify-center transition-colors ${
                compared
                  ? 'border-zinc-900 bg-zinc-900 text-white'
                  : 'border-stone-200 bg-white text-zinc-700 hover:border-stone-400'
              }`}
            >
              {compared ? <Check className="w-4 h-4" /> : <Scale className="w-4 h-4" />}
            </button>
          </div>

          {/* Explicit Continue Shopping / View Cart Confirmation */}
          {justAdded && (
            <div className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-[#0F4C3A] font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Added {quantity} × {product.name}
                  {selectedVariantText ? ` (${selectedVariantText})` : ''} to your cart.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'shop' })}
                  className="h-9 px-3 rounded-lg border border-emerald-300 bg-white text-xs font-semibold text-zinc-800 hover:bg-stone-50"
                >
                  Continue Shopping
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCartDrawerOpen(false);
                    navigate({ page: 'cart' });
                  }}
                  className="h-9 px-3 rounded-lg bg-[#0F4C3A] text-white text-xs font-semibold hover:bg-[#14634C]"
                >
                  View Cart
                </button>
              </div>
            </div>
          )}

          {/* Guarantees */}
          <div className="mt-7 pt-6 border-t border-stone-200 grid sm:grid-cols-2 gap-4 text-xs text-zinc-600">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-zinc-900">Warranty</div>
                <div className="mt-0.5">
                  {product.warranty || 'Standard SomMarket quality verification'}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-zinc-900">Delivery</div>
                <div className="mt-0.5">
                  Free over ${storeSettings.freeShippingThreshold}, otherwise{' '}
                  {formatCurrency(storeSettings.standardShippingFee, storeSettings.currencySymbol)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Specifications Table */}
      {product.specs && product.specs.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-xl font-bold text-zinc-900 mb-4">
            Technical Specifications
          </h2>
          <div className="bg-white border border-stone-200 rounded-xl overflow-hidden divide-y divide-stone-100">
            {product.specs.map((spec, idx) => (
              <div
                key={`${spec.label}-${idx}`}
                className="grid sm:grid-cols-3 px-5 py-3.5 text-sm"
              >
                <div className="font-medium text-zinc-500">{spec.label}</div>
                <div className="sm:col-span-2 text-zinc-900 font-medium mt-0.5 sm:mt-0">
                  {spec.value}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Customer Reviews */}
      <section className="mt-14 grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7">
          <h2 className="font-display text-xl font-bold text-zinc-900 mb-4">
            Customer Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-8 text-sm text-zinc-500">
              No reviews yet. Be the first verified customer to share your experience with this product.
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-white border border-stone-200 rounded-xl p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-semibold text-sm text-zinc-900">
                      {rev.authorName}
                    </div>
                    <div className="text-xs text-zinc-400">{formatDate(rev.createdAt)}</div>
                  </div>
                  <div className="mt-1 flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${
                          n <= rev.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-stone-200'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="mt-2.5 text-sm text-zinc-600 leading-relaxed">
                    {rev.comment}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="bg-white border border-stone-200 rounded-xl p-6">
            <h3 className="font-display text-base font-bold text-zinc-900">
              Write a Review
            </h3>
            {!firebaseUser ? (
              <div className="mt-3 text-sm text-zinc-500">
                Please sign in to post a review.
                <button
                  type="button"
                  onClick={() => navigate({ page: 'login' })}
                  className="block mt-3 h-9 px-4 rounded-lg bg-zinc-900 text-white text-xs font-semibold"
                >
                  Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="text-xs font-medium text-zinc-600 block mb-1.5">
                    Rating
                  </label>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setReviewRating(n)}
                        className="p-1"
                        aria-label={`${n} star`}
                      >
                        <Star
                          className={`w-5 h-5 ${
                            n <= reviewRating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-stone-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-600 block mb-1.5">
                    Your Experience
                  </label>
                  <textarea
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="What stood out about quality, sizing, or performance?"
                    className="w-full p-3 rounded-lg border border-stone-200 text-sm focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
                {reviewError && (
                  <p className="text-xs text-rose-600">{reviewError}</p>
                )}
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="h-10 px-5 rounded-lg bg-[#0F4C3A] text-white text-xs font-semibold hover:bg-[#14634C] disabled:opacity-50"
                >
                  {submittingReview ? 'Submitting...' : 'Post Review'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-14 pt-10 border-t border-stone-200">
          <h2 className="font-display text-xl font-bold text-zinc-900 mb-5">
            Related Products
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
