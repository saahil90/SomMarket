import React, { useState } from 'react';
import { Image as ImageIcon, Plus, Star, Trash2, Upload, X } from 'lucide-react';
import {
  Category,
  Product,
  ProductSpec,
  ProductVariation,
} from '../../types';
import {
  categorySchema,
  productSchema,
  safeId,
  slugify,
} from '../../lib/validation';
import { ProductImage } from '../ui/ProductImage';

interface ProductModalProps {
  product: Product | null;
  categories: Category[];
  onClose: () => void;
  onSave: (prod: Omit<Product, 'createdAt' | 'updatedAt'>, isNew: boolean) => Promise<void>;
  onUploadImage: (file: File) => Promise<string>;
}

export const ProductEditorModal: React.FC<ProductModalProps> = ({
  product,
  categories,
  onClose,
  onSave,
  onUploadImage,
}) => {
  const isNew = !product;

  const [sku, setSku] = useState(product?.sku || '');
  const [name, setName] = useState(product?.name || '');
  const [categoryId, setCategoryId] = useState(product?.categoryId || '');
  const [subcategory, setSubcategory] = useState(product?.subcategory || '');
  const [brand, setBrand] = useState(product?.brand || '');
  const [shortDescription, setShortDescription] = useState(product?.shortDescription || '');
  const [description, setDescription] = useState(product?.description || '');
  const [warranty, setWarranty] = useState(product?.warranty || '');
  const [price, setPrice] = useState(product?.price ? String(product.price) : '');
  const [compareAtPrice, setCompareAtPrice] = useState(
    product?.compareAtPrice ? String(product.compareAtPrice) : ''
  );
  const [stock, setStock] = useState(product?.stock !== undefined ? String(product.stock) : '0');
  const [lowStockThreshold, setLowStockThreshold] = useState(
    product?.lowStockThreshold !== undefined ? String(product.lowStockThreshold) : '3'
  );

  // Multi-image gallery — starts COMPLETELY EMPTY for new products
  const [images, setImages] = useState<string[]>(() => {
    const arr: string[] = [];
    if (product?.imageUrl) arr.push(product.imageUrl);
    product?.images?.forEach((u) => {
      if (u && !arr.includes(u)) arr.push(u);
    });
    return arr;
  });
  const [mainImageUrl, setMainImageUrl] = useState<string>(product?.imageUrl || '');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  // Specs
  const [specs, setSpecs] = useState<ProductSpec[]>(product?.specs || []);

  // Variations (separate image, price, stock)
  const [variations, setVariations] = useState<ProductVariation[]>(product?.variations || []);

  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false);
  const [isBestSeller, setIsBestSeller] = useState(product?.isBestSeller ?? false);
  const [isNewArrival, setIsNewArrival] = useState(product?.isNewArrival ?? false);
  const [isActive, setIsActive] = useState(product?.isActive ?? true);

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const activeCategories = categories.filter((c) => c.isActive || c.id === categoryId);
  const selectedCategoryObj = categories.find((c) => c.id === categoryId);
  const subcategoryOptions = selectedCategoryObj?.subcategories || [];

  const handleAddImageUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    if (
      !trimmed.startsWith('https://') &&
      !trimmed.startsWith('http://') &&
      !trimmed.startsWith('/')
    ) {
      setError('Image URL must start with https://, http://, or /');
      return;
    }
    if (!images.includes(trimmed)) {
      setImages((prev) => [...prev, trimmed]);
    }
    if (!mainImageUrl) setMainImageUrl(trimmed);
    setNewImageUrl('');
    setError('');
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    setError('');
    try {
      for (const file of files) {
        const url = await onUploadImage(file);
        setImages((prev) => (prev.includes(url) ? prev : [...prev, url]));
        setMainImageUrl((prev) => prev || url);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Upload failed. Ensure Firebase Storage is enabled or paste an HTTPS URL.'
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleReplaceImage = async (
    oldUrl: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const nextUrl = await onUploadImage(file);
      setImages((prev) => prev.map((u) => (u === oldUrl ? nextUrl : u)));
      if (mainImageUrl === oldUrl) setMainImageUrl(nextUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to replace image.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleRemoveImage = (url: string) => {
    setImages((prev) => {
      const next = prev.filter((u) => u !== url);
      if (mainImageUrl === url) {
        setMainImageUrl(next[0] || '');
      }
      return next;
    });
  };

  const handleAddSpec = () => {
    setSpecs((prev) => [...prev, { label: '', value: '' }]);
  };

  const handleAddVariation = () => {
    setVariations((prev) => [
      ...prev,
      {
        id: safeId('var'),
        label: '',
        color: '',
        storageOrSize: '',
        sku: '',
        price: Number(price) || 0,
        stock: Number(stock) || 0,
        isAvailable: true,
        imageUrl: '',
      },
    ]);
  };

  const handleUploadVariationImage = async (
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const url = await onUploadImage(file);
      setVariations((prev) =>
        prev.map((item, i) => (i === index ? { ...item, imageUrl: url } : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Variation image upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!categoryId) {
      setError('Please select a category.');
      return;
    }

    const pendingUrl = newImageUrl.trim();
    const validPending =
      pendingUrl &&
      (pendingUrl.startsWith('https://') ||
        pendingUrl.startsWith('http://') ||
        pendingUrl.startsWith('/'));

    const mergedImages =
      validPending && !images.includes(pendingUrl) ? [...images, pendingUrl] : [...images];

    if (pendingUrl && !validPending) {
      setError('Image URL must start with https://, http://, or /');
      return;
    }

    const finalMainImage = mainImageUrl || mergedImages[0] || '';
    const finalImages = finalMainImage
      ? mergedImages.includes(finalMainImage)
        ? mergedImages
        : [finalMainImage, ...mergedImages]
      : [...mergedImages];

    const parsed = productSchema.safeParse({
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      slug: product?.slug || slugify(name),
      categoryId,
      subcategory: subcategory.trim(),
      brand: brand.trim(),
      shortDescription: shortDescription.trim(),
      description: description.trim(),
      warranty: warranty.trim(),
      price: Number(price),
      compareAtPrice: Number(compareAtPrice || 0),
      stock: Number(stock || 0),
      lowStockThreshold: Number(lowStockThreshold || 3),
      imageUrl: finalMainImage,
      isFeatured,
      isBestSeller,
      isNewArrival,
      isActive,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check product fields.');
      return;
    }

    const cleanSpecs = specs
      .filter((s) => s.label.trim() && s.value.trim())
      .map((s) => ({ label: s.label.trim(), value: s.value.trim() }));

    const cleanVariations = variations
      .map((v) => {
        const autoLabel =
          v.label.trim() ||
          [v.color.trim(), v.storageOrSize.trim()].filter(Boolean).join(' · ');
        return {
          id: v.id || safeId('var'),
          label: autoLabel,
          color: v.color.trim(),
          storageOrSize: v.storageOrSize.trim(),
          sku: (v.sku || '').trim().toUpperCase(),
          price: Math.max(0.01, Number(v.price || parsed.data.price)),
          stock: Math.max(0, Math.floor(Number(v.stock || 0))),
          isAvailable: v.isAvailable !== false,
          imageUrl: v.imageUrl.trim() || finalMainImage,
        };
      })
      .filter((v) => v.label.length > 0);

    const catName = selectedCategoryObj?.name || product?.categoryName || 'General';
    setSaving(true);
    try {
      await onSave(
        {
          id: product?.id || safeId('prod'),
          ...parsed.data,
          subcategory: parsed.data.subcategory || '',
          warranty: parsed.data.warranty || '',
          categoryName: catName,
          images: finalImages,
          specs: cleanSpecs,
          variants: cleanVariations.map((v) => v.label),
          variations: cleanVariations,
          rating: product?.rating ?? 0,
          reviewCount: product?.reviewCount ?? 0,
          salesCount: product?.salesCount ?? 0,
        },
        isNew
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 bg-zinc-950/50 backdrop-blur-xs overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-3xl bg-white rounded-2xl border border-stone-200 shadow-2xl my-6 overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-zinc-900">
            {isNew ? 'Add New Product' : `Edit Product: ${product.name}`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-stone-100 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Basic Info */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-zinc-600 block mb-1">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter product name"
                className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#0F4C3A]"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-600 block mb-1">SKU *</label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                placeholder="e.g. SM-PROD-001"
                className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm font-mono focus:outline-none focus:border-[#0F4C3A]"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-600 block mb-1">Brand</label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Enter brand name"
                className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#0F4C3A]"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-600 block mb-1">
                Category *
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setSubcategory('');
                }}
                className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#0F4C3A]"
              >
                <option value="">Select category</option>
                {activeCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-600 block mb-1">
                Subcategory
              </label>
              {subcategoryOptions.length > 0 ? (
                <select
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#0F4C3A]"
                >
                  <option value="">Select subcategory</option>
                  {subcategoryOptions.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  placeholder="Optional subcategory"
                  className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#0F4C3A]"
                />
              )}
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-600 block mb-1">
                Price (USD) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.00"
                className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm tabular-nums focus:outline-none focus:border-[#0F4C3A]"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-600 block mb-1">
                Compare-at Price (Optional)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
                placeholder="Leave blank if not on sale"
                className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm tabular-nums focus:outline-none focus:border-[#0F4C3A]"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-600 block mb-1">
                Stock Quantity *
              </label>
              <input
                type="number"
                min="0"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm tabular-nums focus:outline-none focus:border-[#0F4C3A]"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-600 block mb-1">
                Low Stock Threshold
              </label>
              <input
                type="number"
                min="0"
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm tabular-nums focus:outline-none focus:border-[#0F4C3A]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-zinc-600 block mb-1">
                Warranty
              </label>
              <input
                type="text"
                value={warranty}
                onChange={(e) => setWarranty(e.target.value)}
                placeholder="e.g. 1-Year Manufacturer Warranty"
                className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#0F4C3A]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-zinc-600 block mb-1">
                Short Summary
              </label>
              <input
                type="text"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="One-line highlight shown in search and listings"
                className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#0F4C3A]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-zinc-600 block mb-1">
                Full Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe features, materials, and what is included in the box"
                className="w-full p-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#0F4C3A]"
              />
            </div>
          </div>

          {/* Multi-Image Manager (No presets, no preselected sample image) */}
          <div className="pt-4 border-t border-stone-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Product Images
                </h3>
                <p className="text-[11px] text-zinc-400">
                  Upload 2–3 photos or paste external image URLs. Click the star to set the main image.
                </p>
              </div>
              <label className="h-8 px-3 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-zinc-700 hover:bg-stone-50 inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading...' : 'Upload Image(s)'}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleUploadFile}
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddImageUrl();
                  }
                }}
                placeholder="Paste image URL (https://...)"
                className="flex-1 h-9 px-3 rounded-lg border border-stone-300 text-xs focus:outline-none focus:border-[#0F4C3A]"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="h-9 px-3.5 rounded-lg bg-zinc-900 text-white text-xs font-semibold"
              >
                Add URL
              </button>
            </div>

            {images.length === 0 ? (
              <div className="border border-dashed border-stone-300 rounded-xl p-6 text-center text-xs text-zinc-500">
                <ImageIcon className="w-6 h-6 text-zinc-400 mx-auto mb-1.5" />
                No images added yet. Upload files from your computer or paste an image URL above.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {images.map((url) => {
                  const isMain = mainImageUrl === url;
                  return (
                    <div
                      key={url}
                      className={`group relative aspect-square rounded-lg overflow-hidden border-2 bg-[#F4F3F0] ${
                        isMain ? 'border-[#0F4C3A]' : 'border-stone-200'
                      }`}
                    >
                      <ProductImage src={url} alt="Product preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setMainImageUrl(url)}
                        title={isMain ? 'Main image' : 'Set as main image'}
                        className={`absolute top-1.5 left-1.5 px-1.5 h-6 rounded-full flex items-center gap-1 text-[10px] font-semibold ${
                          isMain
                            ? 'bg-[#0F4C3A] text-white'
                            : 'bg-white/95 text-zinc-700 hover:text-[#0F4C3A]'
                        }`}
                      >
                        <Star className={`w-3 h-3 ${isMain ? 'fill-current' : ''}`} />
                        {isMain && <span>Main</span>}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(url)}
                        title="Remove image"
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/95 text-zinc-600 hover:text-rose-600 flex items-center justify-center"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <label className="absolute inset-x-0 bottom-0 py-1 text-center text-[10px] font-medium bg-zinc-950/65 text-white cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
                        Replace
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleReplaceImage(url, e)}
                        />
                      </label>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Specifications */}
          <div className="pt-4 border-t border-stone-200 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Technical Specifications
              </h3>
              <button
                type="button"
                onClick={handleAddSpec}
                className="text-xs font-semibold text-[#0F4C3A] hover:underline inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Spec
              </button>
            </div>
            {specs.map((spec, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <input
                  type="text"
                  value={spec.label}
                  onChange={(e) =>
                    setSpecs((prev) =>
                      prev.map((s, i) => (i === idx ? { ...s, label: e.target.value } : s))
                    )
                  }
                  placeholder="Label (e.g. Display)"
                  className="w-1/3 h-9 px-3 rounded-lg border border-stone-300 text-xs"
                />
                <input
                  type="text"
                  value={spec.value}
                  onChange={(e) =>
                    setSpecs((prev) =>
                      prev.map((s, i) => (i === idx ? { ...s, value: e.target.value } : s))
                    )
                  }
                  placeholder="Value"
                  className="flex-1 h-9 px-3 rounded-lg border border-stone-300 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-2 text-zinc-400 hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Variations */}
          <div className="pt-4 border-t border-stone-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Product Variations (Color, Size / Storage, SKU, Price, Stock, Image)
              </h3>
              <button
                type="button"
                onClick={handleAddVariation}
                className="text-xs font-semibold text-[#0F4C3A] hover:underline inline-flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> Add Variation
              </button>
            </div>
            {variations.length === 0 && (
              <p className="text-xs text-zinc-400">
                No variations added. Add variations if this product comes in multiple colors, sizes, storage options, or editions.
              </p>
            )}
            {variations.map((v, idx) => (
              <div
                key={v.id}
                className="p-3.5 rounded-xl border border-stone-200 bg-stone-50 space-y-2.5"
              >
                <div className="grid sm:grid-cols-6 gap-2 items-center">
                  <input
                    type="text"
                    value={v.color}
                    onChange={(e) =>
                      setVariations((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, color: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Color (e.g. Black)"
                    className="h-8 px-2.5 rounded border border-stone-300 bg-white text-xs"
                  />
                  <input
                    type="text"
                    value={v.storageOrSize}
                    onChange={(e) =>
                      setVariations((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, storageOrSize: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Size / Storage (e.g. L, 256GB)"
                    className="h-8 px-2.5 rounded border border-stone-300 bg-white text-xs"
                  />
                  <input
                    type="text"
                    value={v.sku || ''}
                    onChange={(e) =>
                      setVariations((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, sku: e.target.value.toUpperCase() } : item
                        )
                      )
                    }
                    placeholder="Variation SKU"
                    className="h-8 px-2.5 rounded border border-stone-300 bg-white text-xs font-mono uppercase"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={v.price}
                    onChange={(e) =>
                      setVariations((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, price: Number(e.target.value) } : item
                        )
                      )
                    }
                    placeholder="Price"
                    className="h-8 px-2.5 rounded border border-stone-300 bg-white text-xs tabular-nums"
                  />
                  <input
                    type="number"
                    value={v.stock}
                    onChange={(e) =>
                      setVariations((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, stock: Number(e.target.value) } : item
                        )
                      )
                    }
                    placeholder="Stock"
                    className="h-8 px-2.5 rounded border border-stone-300 bg-white text-xs tabular-nums"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <label className="inline-flex items-center gap-1 text-[11px] text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={v.isAvailable !== false}
                        onChange={(e) =>
                          setVariations((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, isAvailable: e.target.checked } : item
                            )
                          )
                        }
                        className="accent-[#0F4C3A]"
                      />
                      Avail.
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setVariations((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove variation"
                      className="p-1.5 text-zinc-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid sm:grid-cols-6 gap-2 items-center">
                  <input
                    type="text"
                    value={v.label}
                    onChange={(e) =>
                      setVariations((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, label: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Display label (auto if blank)"
                    className="sm:col-span-2 h-8 px-2.5 rounded border border-stone-300 bg-white text-xs"
                  />
                  <div className="sm:col-span-4 flex items-center gap-2">
                    <div className="w-8 h-8 rounded border border-stone-200 bg-white overflow-hidden shrink-0">
                      {v.imageUrl ? (
                        <img
                          src={v.imageUrl}
                          alt={v.label || 'Variation preview'}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[9px] text-zinc-400">
                          —
                        </div>
                      )}
                    </div>
                    <input
                      type="text"
                      value={v.imageUrl}
                      onChange={(e) =>
                        setVariations((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, imageUrl: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Image URL (defaults to main image)"
                      className="flex-1 h-8 px-2.5 rounded border border-stone-300 bg-white text-xs"
                    />
                    {v.imageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setVariations((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, imageUrl: '' } : item
                            )
                          )
                        }
                        className="h-8 px-2 rounded border border-stone-200 bg-white text-[11px] text-zinc-500 hover:text-rose-600"
                        title="Clear variation image"
                      >
                        Clear
                      </button>
                    )}
                    <label className="h-8 px-2.5 rounded border border-stone-300 bg-white text-[11px] font-medium text-zinc-700 hover:bg-stone-100 inline-flex items-center gap-1 cursor-pointer shrink-0">
                      <Upload className="w-3 h-3" />
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleUploadVariationImage(idx, e)}
                      />
                    </label>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Toggles */}
          <div className="pt-4 border-t border-stone-200 flex flex-wrap gap-5 text-xs text-zinc-700">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-[#0F4C3A]"
              />
              Active Status (visible on store)
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="accent-[#0F4C3A]"
              />
              Featured
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isBestSeller}
                onChange={(e) => setIsBestSeller(e.target.checked)}
                className="accent-[#0F4C3A]"
              />
              Best Seller
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isNewArrival}
                onChange={(e) => setIsNewArrival(e.target.checked)}
                className="accent-[#0F4C3A]"
              />
              New Arrival
            </label>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-stone-200 bg-stone-50 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-zinc-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-10 px-5 rounded-lg bg-[#0F4C3A] text-white text-xs font-semibold hover:bg-[#14634C] disabled:opacity-50"
          >
            {saving ? 'Saving...' : isNew ? 'Create Product' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
};

interface CategoryModalProps {
  category: Category | null;
  onClose: () => void;
  onSave: (cat: Omit<Category, 'createdAt' | 'updatedAt'>, isNew: boolean) => Promise<void>;
  onUploadImage: (file: File) => Promise<string>;
}

export const CategoryEditorModal: React.FC<CategoryModalProps> = ({
  category,
  onClose,
  onSave,
  onUploadImage,
}) => {
  const isNew = !category;
  const [name, setName] = useState(category?.name || '');
  const [description, setDescription] = useState(category?.description || '');
  const [imageUrl, setImageUrl] = useState(category?.imageUrl || '');
  const [subcategoriesText, setSubcategoriesText] = useState(
    (category?.subcategories || []).join(', ')
  );
  const [displayOrder, setDisplayOrder] = useState(String(category?.displayOrder ?? 1));
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const url = await onUploadImage(file);
      setImageUrl(url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Upload failed. Ensure Firebase Storage is enabled or paste an HTTPS URL.'
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const subcategories = subcategoriesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const parsed = categorySchema.safeParse({
      name: name.trim(),
      slug: category?.slug || slugify(name),
      description: description.trim(),
      imageUrl: imageUrl.trim(),
      subcategories,
      displayOrder: Number(displayOrder || 1),
      isActive,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check category fields.');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          id: category?.id || safeId('cat'),
          ...parsed.data,
        },
        isNew
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/50 backdrop-blur-xs overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden my-6"
      >
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-zinc-900">
            {isNew ? 'Add Category' : `Edit Category: ${category.name}`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-stone-100 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="text-xs font-medium text-zinc-600 block mb-1">
              Category Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Watches"
              className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#0F4C3A]"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-zinc-600 block mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description of this category"
              className="w-full p-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#0F4C3A]"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-zinc-600 block mb-1">
              Subcategories (comma-separated)
            </label>
            <input
              type="text"
              value={subcategoriesText}
              onChange={(e) => setSubcategoriesText(e.target.value)}
              placeholder="e.g. Men's Watches, Women's Watches, Luxury Watches"
              className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#0F4C3A]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-zinc-600 block mb-1">
                Display Order
              </label>
              <input
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm tabular-nums"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-zinc-700 mt-6 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-[#0F4C3A]"
              />
              Active Status
            </label>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-stone-100">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-zinc-600">
                Image URL (Optional)
              </label>
              <label className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C3A] cursor-pointer hover:underline">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading...' : 'Upload Image'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleUpload}
                />
              </label>
            </div>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Paste image URL (https://...) or upload a file"
              className="w-full h-9 px-3 rounded-lg border border-stone-300 text-xs focus:outline-none focus:border-[#0F4C3A]"
            />

            {imageUrl ? (
              <div className="relative rounded-xl overflow-hidden border border-stone-200 aspect-[16/9] bg-[#F4F3F0]">
                <ProductImage
                  src={imageUrl}
                  alt={name || 'Category preview'}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-2 right-2 flex items-center gap-1.5">
                  <label className="h-7 px-2.5 rounded-lg bg-white/95 text-[11px] font-semibold text-zinc-800 hover:bg-white cursor-pointer inline-flex items-center shadow-xs">
                    Replace
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleUpload}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="h-7 px-2.5 rounded-lg bg-white/95 text-[11px] font-semibold text-rose-600 hover:bg-white shadow-xs"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-stone-300 py-5 px-4 text-center text-xs text-zinc-500">
                No image selected (optional). Upload a file or paste an HTTPS URL above.
              </div>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-stone-200 bg-stone-50 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-zinc-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-10 px-5 rounded-lg bg-[#0F4C3A] text-white text-xs font-semibold hover:bg-[#14634C] disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Category'}
          </button>
        </div>
      </form>
    </div>
  );
};
