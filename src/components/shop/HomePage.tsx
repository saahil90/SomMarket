import React from 'react';
import {
  ArrowRight,
  Clock,
  Headphones,
  MessageCircle,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { POPULAR_BRANDS, STUDIO_IMAGES } from '../../lib/seedData';
import { ProductCard } from './ProductCard';
import { ProductImage } from '../ui/ProductImage';

export const HomePage: React.FC = () => {
  const {
    categories,
    products,
    recentlyViewedIds,
    navigate,
    storeSettings,
    loadingCatalog,
    catalogResetState,
  } = useStore();

  const activeProducts = products.filter((p) => p.isActive);
  const activeCategories = categories.filter((c) => c.isActive);

  const featuredProducts = activeProducts.filter((p) => p.isFeatured).slice(0, 4);
  const bestSellers = activeProducts.filter((p) => p.isBestSeller).slice(0, 4);
  const newArrivals = activeProducts.filter((p) => p.isNewArrival).slice(0, 4);
  const specialOffers = activeProducts
    .filter((p) => p.compareAtPrice > p.price)
    .sort(
      (a, b) =>
        (b.compareAtPrice - b.price) / b.compareAtPrice -
        (a.compareAtPrice - a.price) / a.compareAtPrice
    )
    .slice(0, 4);

  const recentlyViewed = recentlyViewedIds
    .map((id) => activeProducts.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 4);

  // Recommended: active items not already dominating featured/recently viewed
  const recommendedProducts = activeProducts
    .filter((p) => !recentlyViewedIds.includes(p.id) && p.stock > 0)
    .slice(0, 4);

  const whatsappHref = `https://wa.me/${storeSettings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    `Hello ${storeSettings.storeName}, I need assistance with a product or order.`
  )}`;

  return (
    <div className="bg-[#FAFAF9]">
      {catalogResetState.running && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="rounded-xl bg-[#0F4C3A] text-white px-4 py-3 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-medium">
              <span>{catalogResetState.step || 'Updating catalog in Firestore...'}</span>
              <span className="tabular-nums font-bold">{catalogResetState.progress}%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full bg-[#A7F3D0] transition-all duration-300"
                style={{ width: `${catalogResetState.progress}%` }}
              />
            </div>
          </div>
        </div>
      )}
      {/* Hero Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
        <div className="grid lg:grid-cols-12 rounded-2xl overflow-hidden bg-[#18181B] text-white min-h-[420px] lg:min-h-[480px]">
          <div className="lg:col-span-6 p-8 sm:p-12 lg:p-14 flex flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A7F3D0]">
              Curated Electronics, Fashion & Fragrance
            </p>
            <h1 className="mt-4 font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08]">
              Flagship tech, refined fashion, and fine oud.
            </h1>
            <p className="mt-4 text-sm sm:text-base text-stone-300 max-w-md leading-relaxed">
              Shop unlocked Apple, Samsung, and Google smartphones, pro laptops, wireless audio, curated apparel, and authentic fragrances—delivered fast with transparent tracking.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate({ page: 'shop', filter: 'all' })}
                className="h-11 px-6 rounded-lg bg-[#0F4C3A] text-white text-sm font-semibold hover:bg-[#14634C] transition-colors inline-flex items-center gap-2"
              >
                Shop Collection
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'shop', filter: 'offers' })}
                className="h-11 px-6 rounded-lg bg-white/10 text-white text-sm font-semibold hover:bg-white/15 transition-colors border border-white/15"
              >
                Special Offers
              </button>
            </div>
            <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-3 gap-4 text-xs text-stone-300">
              <div>
                <div className="font-semibold text-white">Free Delivery</div>
                <div className="mt-0.5 tabular-nums">Orders over ${storeSettings.freeShippingThreshold}</div>
              </div>
              <div>
                <div className="font-semibold text-white">Official Warranty</div>
                <div className="mt-0.5">Verified suppliers</div>
              </div>
              <div>
                <div className="font-semibold text-white">Easy Tracking</div>
                <div className="mt-0.5">6-step status timeline</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-full bg-zinc-900">
            <ProductImage
              src={STUDIO_IMAGES.hero}
              alt="SomMarket curated flagship electronics, watch, and fragrance collection"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Shop by Category */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-end justify-between mb-6 gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
              Shop by Category
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Browse curated departments and jump directly to subcategories.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'shop' })}
            className="text-sm font-medium text-[#0F4C3A] hover:underline inline-flex items-center gap-1 shrink-0"
          >
            View All <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loadingCatalog ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="aspect-[4/3] rounded-xl bg-stone-200/70 animate-pulse" />
            ))}
          </div>
        ) : activeCategories.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-xl p-10 text-center text-sm text-zinc-500">
            No categories are published yet. An administrator can populate the store catalog from the Admin Dashboard.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
            {activeCategories.map((cat) => (
              <div
                key={cat.id}
                onClick={() => navigate({ page: 'shop', category: cat.id })}
                className="group cursor-pointer rounded-xl overflow-hidden bg-white border border-stone-200/80 hover:border-stone-300 hover:shadow-[0_10px_28px_rgba(24,24,27,0.06)] transition-all flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#F4F3F0] overflow-hidden">
                  <ProductImage
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-3.5 flex-1 flex flex-col">
                  <h3 className="text-sm font-semibold text-zinc-900 group-hover:text-[#0F4C3A] transition-colors">
                    {cat.name}
                  </h3>
                  {cat.subcategories && cat.subcategories.length > 0 && (
                    <p className="mt-1 text-[11px] text-zinc-500 line-clamp-2 leading-relaxed">
                      {cat.subcategories.slice(0, 3).join(' · ')}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-end justify-between mb-6 gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
              Featured Products
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Hand-picked flagships across phones, laptops, fashion, and scent.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'shop', filter: 'featured' })}
            className="text-sm font-medium text-[#0F4C3A] hover:underline inline-flex items-center gap-1 shrink-0"
          >
            See Featured <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        {loadingCatalog ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="aspect-[3/4] rounded-xl bg-stone-200/70 animate-pulse" />
            ))}
          </div>
        ) : featuredProducts.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-xl p-10 text-center">
            <h3 className="text-sm font-semibold text-zinc-900">
              {activeProducts.length === 0
                ? 'Store catalog is currently empty'
                : 'No featured products selected yet'}
            </h3>
            <p className="mt-1 text-xs text-zinc-500">
              {activeProducts.length === 0
                ? 'Once an administrator resets and populates the catalog in the Admin Dashboard, all products will appear here live from Firestore.'
                : 'Browse all available products in the shop catalog.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Special Offers Banner + Products */}
      {specialOffers.length > 0 && (
        <section className="bg-white border-y border-stone-200/80 py-12 my-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0F4C3A]">
                  Limited Markdowns
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
                  Special Offers
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Selected price reductions on in-stock items while quantities last.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate({ page: 'shop', filter: 'offers' })}
                className="text-sm font-medium text-[#0F4C3A] hover:underline inline-flex items-center gap-1 shrink-0"
              >
                All Deals <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {specialOffers.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Best Sellers */}
      {bestSellers.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-end justify-between mb-6 gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
                Best Sellers
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                Customer favorites selected for performance and daily durability.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'shop', filter: 'bestseller' })}
              className="text-sm font-medium text-[#0F4C3A] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              View All <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Popular Brands Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white border border-stone-200/80 rounded-2xl p-6 sm:p-8">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-lg font-bold text-zinc-900">
              Popular Brands
            </h2>
            <button
              type="button"
              onClick={() => navigate({ page: 'shop' })}
              className="text-xs font-medium text-[#0F4C3A] hover:underline"
            >
              Explore catalog
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
            {POPULAR_BRANDS.map((brand) => (
              <button
                key={brand}
                type="button"
                onClick={() => navigate({ page: 'shop', brand })}
                className="h-11 px-3 rounded-lg border border-stone-200 text-xs font-semibold text-zinc-700 hover:border-[#0F4C3A] hover:text-[#0F4C3A] hover:bg-[#0F4C3A]/5 transition-colors truncate"
              >
                {brand}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* New Arrivals */}
      {newArrivals.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-end justify-between mb-6 gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
                New Arrivals
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                Fresh stock across flagship smartphones, laptops, and seasonal apparel.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'shop', filter: 'new' })}
              className="text-sm font-medium text-[#0F4C3A] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              See New <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-end justify-between mb-5">
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">
              Recently Viewed
            </h2>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {recentlyViewed.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Recommended for You */}
      {recommendedProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-end justify-between mb-5">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">
                Recommended For You
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                In-stock essentials ready for dispatch.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {recommendedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Trust Strip & Customer Support Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 grid sm:grid-cols-3 gap-4">
            <div className="bg-white border border-stone-200/80 rounded-xl p-5">
              <Truck className="w-5 h-5 text-[#0F4C3A]" />
              <h3 className="mt-3 text-sm font-semibold text-zinc-900">Fast Delivery</h3>
              <p className="mt-1 text-xs text-zinc-500 leading-relaxed">
                Door-to-door courier dispatch with live tracking notes from our staff.
              </p>
            </div>
            <div className="bg-white border border-stone-200/80 rounded-xl p-5">
              <ShieldCheck className="w-5 h-5 text-[#0F4C3A]" />
              <h3 className="mt-3 text-sm font-semibold text-zinc-900">Genuine Products</h3>
              <p className="mt-1 text-xs text-zinc-500 leading-relaxed">
                Manufacturer warranties and clear inspection before every order ships.
              </p>
            </div>
            <div className="bg-white border border-stone-200/80 rounded-xl p-5">
              <Clock className="w-5 h-5 text-[#0F4C3A]" />
              <h3 className="mt-3 text-sm font-semibold text-zinc-900">Business Hours</h3>
              <p className="mt-1 text-xs text-zinc-500 leading-relaxed">
                {storeSettings.businessHours}
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#0F4C3A] text-white rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-[#A7F3D0] text-xs font-semibold uppercase tracking-wider">
                <Headphones className="w-4 h-4" />
                Customer Support
              </div>
              <h3 className="mt-2 font-display text-xl font-bold">
                Need help picking a device or checking an order?
              </h3>
              <p className="mt-2 text-sm text-emerald-100/90 leading-relaxed">
                Reach our team directly via the contact form, email ({storeSettings.supportEmail}), or WhatsApp.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate({ page: 'contact' })}
                className="h-10 px-4 rounded-lg bg-white text-[#0F4C3A] text-sm font-semibold hover:bg-stone-100 transition-colors"
              >
                Contact Us
              </button>
              {storeSettings.whatsappNumber.replace(/[^0-9]/g, '') && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-4 rounded-lg bg-white/15 border border-white/25 text-white text-sm font-semibold hover:bg-white/25 transition-colors inline-flex items-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Support
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
