import React, { useEffect, useMemo, useState } from 'react';
import { Filter, Scale, Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ProductCard } from './ProductCard';

interface ShopPageProps {
  initialCategory?: string;
  initialSubcategory?: string;
  initialBrand?: string;
  initialSearch?: string;
  initialFilter?: 'all' | 'featured' | 'bestseller' | 'new' | 'offers';
}

type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'newest' | 'name';

export const ShopPage: React.FC<ShopPageProps> = ({
  initialCategory,
  initialSubcategory,
  initialBrand,
  initialSearch,
  initialFilter,
}) => {
  const { categories, products, compareIds, navigate } = useStore();
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || 'all');
  const [selectedSubcategory, setSelectedSubcategory] = useState(initialSubcategory || 'all');
  const [selectedBrand, setSelectedBrand] = useState(initialBrand || 'all');
  const [searchQuery, setSearchQuery] = useState(initialSearch || '');
  const [collectionFilter, setCollectionFilter] = useState<
    'all' | 'featured' | 'bestseller' | 'new' | 'offers'
  >(initialFilter || 'all');
  const [maxPrice, setMaxPrice] = useState<number>(3000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSelectedCategory(initialCategory || 'all');
    setSelectedSubcategory(initialSubcategory || 'all');
    setSelectedBrand(initialBrand || 'all');
    setSearchQuery(initialSearch || '');
    setCollectionFilter(initialFilter || 'all');
  }, [initialCategory, initialSubcategory, initialBrand, initialSearch, initialFilter]);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive),
    [categories]
  );

  const activeCategoryObj = useMemo(
    () => activeCategories.find((c) => c.id === selectedCategory),
    [activeCategories, selectedCategory]
  );

  const availableBrands = useMemo(() => {
    const set = new Set<string>();
    products
      .filter((p) => p.isActive && p.brand)
      .forEach((p) => set.add(p.brand));
    return Array.from(set).sort();
  }, [products]);

  const highestPrice = useMemo(() => {
    const max = products.reduce((m, p) => Math.max(m, p.price), 0);
    return Math.max(2500, Math.ceil(max / 250) * 250);
  }, [products]);

  useEffect(() => {
    setMaxPrice((prev) => (prev < highestPrice && prev === 3000 ? highestPrice : prev));
  }, [highestPrice]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!p.isActive) return false;
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (
        selectedSubcategory !== 'all' &&
        (p.subcategory || '').toLowerCase() !== selectedSubcategory.toLowerCase()
      ) {
        return false;
      }
      if (
        selectedBrand !== 'all' &&
        (p.brand || '').toLowerCase() !== selectedBrand.toLowerCase()
      ) {
        return false;
      }
      if (collectionFilter === 'featured' && !p.isFeatured) return false;
      if (collectionFilter === 'bestseller' && !p.isBestSeller) return false;
      if (collectionFilter === 'new' && !p.isNewArrival) return false;
      if (collectionFilter === 'offers' && !(p.compareAtPrice > p.price)) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (p.price > maxPrice) return false;
      if (q) {
        const hay =
          `${p.name} ${p.brand} ${p.categoryName} ${p.subcategory || ''} ${p.shortDescription} ${p.sku}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'newest':
          return (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0);
        case 'name':
          return a.name.localeCompare(b.name);
        default:
          return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
      }
    });
  }, [
    products,
    selectedCategory,
    selectedSubcategory,
    selectedBrand,
    collectionFilter,
    inStockOnly,
    maxPrice,
    searchQuery,
    sortBy,
  ]);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedSubcategory('all');
    setSelectedBrand('all');
    setSearchQuery('');
    setCollectionFilter('all');
    setMaxPrice(highestPrice);
    setInStockOnly(false);
    setSortBy('featured');
  };

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    selectedSubcategory !== 'all' ||
    selectedBrand !== 'all' ||
    collectionFilter !== 'all' ||
    searchQuery.trim() !== '' ||
    inStockOnly ||
    maxPrice < highestPrice;

  const filterPanelContent = (
    <div className="space-y-6">
      {/* Search inside shop */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block mb-2">
          Search
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Name, brand, SKU..."
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-stone-200 bg-white text-sm focus:outline-none focus:border-[#0F4C3A]"
          />
        </div>
      </div>

      {/* Category */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block mb-2">
          Category
        </label>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSelectedSubcategory('all');
            }}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#0F4C3A] text-white font-medium'
                : 'text-zinc-700 hover:bg-stone-100'
            }`}
          >
            All Categories
          </button>
          {activeCategories.map((cat) => (
            <div key={cat.id}>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setSelectedSubcategory('all');
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                  selectedCategory === cat.id
                    ? 'bg-[#0F4C3A] text-white font-medium'
                    : 'text-zinc-700 hover:bg-stone-100'
                }`}
              >
                {cat.name}
              </button>
              {selectedCategory === cat.id &&
                cat.subcategories &&
                cat.subcategories.length > 0 && (
                  <div className="pl-3 mt-1 mb-2 space-y-0.5 border-l border-stone-200 ml-3">
                    <button
                      type="button"
                      onClick={() => setSelectedSubcategory('all')}
                      className={`w-full text-left px-2.5 py-1.5 rounded text-xs transition-colors ${
                        selectedSubcategory === 'all'
                          ? 'text-[#0F4C3A] font-semibold bg-[#0F4C3A]/8'
                          : 'text-zinc-500 hover:text-zinc-900'
                      }`}
                    >
                      All {cat.name}
                    </button>
                    {cat.subcategories.map((sub) => (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => setSelectedSubcategory(sub)}
                        className={`w-full text-left px-2.5 py-1.5 rounded text-xs transition-colors ${
                          selectedSubcategory === sub
                            ? 'text-[#0F4C3A] font-semibold bg-[#0F4C3A]/8'
                            : 'text-zinc-500 hover:text-zinc-900'
                        }`}
                      >
                        {sub}
                      </button>
                    ))}
                  </div>
                )}
            </div>
          ))}
        </div>
      </div>

      {/* Brand */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block mb-2">
          Brand
        </label>
        <select
          value={selectedBrand}
          onChange={(e) => setSelectedBrand(e.target.value)}
          className="w-full h-10 px-3 rounded-lg border border-stone-200 bg-white text-sm focus:outline-none focus:border-[#0F4C3A]"
        >
          <option value="all">All Brands</option>
          {availableBrands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      {/* Collection Filter */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block mb-2">
          Collection
        </label>
        <div className="space-y-1">
          {[
            { id: 'all', label: 'All Products' },
            { id: 'offers', label: 'Special Offers' },
            { id: 'featured', label: 'Featured' },
            { id: 'bestseller', label: 'Best Sellers' },
            { id: 'new', label: 'New Arrivals' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() =>
                setCollectionFilter(
                  opt.id as 'all' | 'featured' | 'bestseller' | 'new' | 'offers'
                )
              }
              className={`w-full text-left px-3 py-1.5 rounded-lg text-sm transition-colors ${
                collectionFilter === opt.id
                  ? 'bg-zinc-900 text-white font-medium'
                  : 'text-zinc-600 hover:bg-stone-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Price */}
      <div>
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-semibold uppercase tracking-wider text-zinc-500">
            Max Price
          </span>
          <span className="font-mono font-semibold text-zinc-900 tabular-nums">
            ${maxPrice.toLocaleString()}
          </span>
        </div>
        <input
          type="range"
          min={50}
          max={highestPrice}
          step={25}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#0F4C3A]"
        />
      </div>

      {/* Availability */}
      <label className="flex items-center gap-2.5 text-sm text-zinc-700 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => setInStockOnly(e.target.checked)}
          className="w-4 h-4 rounded accent-[#0F4C3A]"
        />
        In stock only
      </label>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetFilters}
          className="w-full h-9 rounded-lg border border-stone-200 text-xs font-semibold text-zinc-700 hover:bg-stone-100 transition-colors"
        >
          Reset all filters
        </button>
      )}
    </div>
  );

  const pageHeading = activeCategoryObj
    ? selectedSubcategory !== 'all'
      ? selectedSubcategory
      : activeCategoryObj.name
    : selectedBrand !== 'all'
    ? selectedBrand
    : collectionFilter === 'offers'
    ? 'Special Offers'
    : collectionFilter === 'featured'
    ? 'Featured Products'
    : collectionFilter === 'bestseller'
    ? 'Best Sellers'
    : collectionFilter === 'new'
    ? 'New Arrivals'
    : 'All Products';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200">
        <div>
          <p className="text-xs text-zinc-500">
            SomMarket / Shop
            {activeCategoryObj ? ` / ${activeCategoryObj.name}` : ''}
            {selectedSubcategory !== 'all' ? ` / ${selectedSubcategory}` : ''}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
            {pageHeading}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {compareIds.length > 0 && (
            <button
              type="button"
              onClick={() => navigate({ page: 'compare' })}
              className="h-10 px-3.5 rounded-lg bg-zinc-900 text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#0F4C3A] transition-colors"
            >
              <Scale className="w-3.5 h-3.5" />
              Compare ({compareIds.length})
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden h-10 px-3.5 rounded-lg border border-stone-200 bg-white text-xs font-semibold text-zinc-800 inline-flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            aria-label="Sort products"
            className="h-10 px-3 rounded-lg border border-stone-200 bg-white text-xs font-medium text-zinc-800 focus:outline-none focus:border-[#0F4C3A]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </div>
      </div>

      {/* Main Layout */}
      <div className="mt-8 grid lg:grid-cols-12 gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24 bg-white border border-stone-200/80 rounded-xl p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 mb-5">
              <Filter className="w-4 h-4 text-[#0F4C3A]" />
              Filter Catalog
            </div>
            {filterPanelContent}
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          <div className="flex items-center justify-between mb-4 text-xs text-zinc-500">
            <span className="tabular-nums">
              Showing {filteredProducts.length}{' '}
              {filteredProducts.length === 1 ? 'product' : 'products'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[#0F4C3A] font-medium hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-12 text-center">
              <h3 className="text-base font-semibold text-zinc-900">
                No matching products found
              </h3>
              <p className="mt-1 text-sm text-zinc-500">
                Try adjusting your search, category, brand, or maximum price filter.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 h-10 px-5 rounded-lg bg-[#0F4C3A] text-white text-sm font-semibold hover:bg-[#14634C] transition-colors"
              >
                Show All Products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-zinc-950/40"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative ml-auto w-full max-w-xs bg-[#FAFAF9] h-full overflow-y-auto p-5 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-base font-bold text-zinc-900">
                Filters
              </h3>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-stone-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {filterPanelContent}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-6 w-full h-11 rounded-lg bg-[#0F4C3A] text-white text-sm font-semibold"
            >
              View {filteredProducts.length} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
