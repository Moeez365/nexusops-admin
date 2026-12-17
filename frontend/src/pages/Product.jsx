import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import PageActions from "../components/PageActions";
import {
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from "../api/products";
import { getCollections } from "../api/collections";
import { useNavigate, useSearchParams } from "react-router-dom";
import ListFilterToolbar, {
  ToolbarSelect,
} from "../components/ListFilterToolbar";
import {
  ShimmerImage,
  ConfirmModal,
  StatusBadge,
} from "../components/common";
import { formatCurrency } from "../utils";

function Product() {
  const [products, setProducts] = useState([]);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [statusTab, setStatusTab] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [categoriesList, setCategoriesList] = useState([]);
  const [sortBy, setSortBy] = useState("newest");
  const [tabCounts, setTabCounts] = useState({
    all: 0,
    active: 0,
    low_stock: 0,
    out_of_stock: 0,
    draft: 0,
  });
  const [openMenuId, setOpenMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const [productToDelete, setProductToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [busyProductId, setBusyProductId] = useState(null);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCollectionId = searchParams.get("collection") || "";

  // Debounce search query input by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch collections once for dropdown and collection badges
  useEffect(() => {
    let ignore = false;
    async function fetchCollectionsList() {
      try {
        const collectionsRes = await getCollections().catch(() => ({ data: [] }));
        if (!ignore) {
          setCollections(collectionsRes.data || []);
        }
      } catch (error) {
        console.error("Failed to fetch collections:", error);
      }
    }
    fetchCollectionsList();
    return () => {
      ignore = true;
    };
  }, []);

  // Fetch filtered products from backend whenever filters/sorting/search changes
  useEffect(() => {
    let ignore = false;
    async function fetchProducts() {
      setLoading(true);
      try {
        const productsRes = await getProducts({
          search: debouncedSearchQuery,
          status: statusTab,
          category: selectedCategory,
          collection: selectedCollectionId,
          sortBy,
        });

        if (!ignore) {
          setProducts(productsRes.data || []);
          if (productsRes.tabCounts) {
            setTabCounts(productsRes.tabCounts);
          }
          if (productsRes.categories && productsRes.categories.length > 0) {
            setCategoriesList(productsRes.categories);
          }
        }
      } catch (error) {
        console.error("Failed to fetch products:", error);
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchProducts();
    return () => {
      ignore = true;
    };
  }, [
    debouncedSearchQuery,
    statusTab,
    selectedCategory,
    selectedCollectionId,
    sortBy,
  ]);

  useEffect(() => {
    if (!openMenuId) return undefined;

    const handleCloseMenu = () => setOpenMenuId(null);
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpenMenuId(null);
    };

    window.addEventListener("click", handleCloseMenu);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleCloseMenu, true);
    window.addEventListener("resize", handleCloseMenu);
    return () => {
      window.removeEventListener("click", handleCloseMenu);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleCloseMenu, true);
      window.removeEventListener("resize", handleCloseMenu);
    };
  }, [openMenuId]);

  const handleCollectionFilterChange = (collectionId) => {
    const nextParams = new URLSearchParams(searchParams);
    if (collectionId) {
      nextParams.set("collection", collectionId);
    } else {
      nextParams.delete("collection");
    }
    setSearchParams(nextParams);
  };

  const productCollectionsMap = useMemo(() => {
    const map = new Map();
    collections.forEach((col) => {
      if (!Array.isArray(col.products)) return;
      col.products.forEach((item) => {
        const productId = typeof item === "object" ? item?._id : item;
        if (!productId) return;
        const list = map.get(productId) || [];
        list.push(col);
        map.set(productId, list);
      });
    });
    return map;
  }, [collections]);

  const productTabs = useMemo(
    () => [
      { id: "all", label: "All", count: tabCounts.all },
      { id: "active", label: "Active", count: tabCounts.active },
      {
        id: "out_of_stock",
        label: "Out of stock",
        count: tabCounts.out_of_stock,
      },
      { id: "draft", label: "Draft", count: tabCounts.draft },
    ],
    [tabCounts],
  );

  const categoryOptions = useMemo(() => {
    const set = new Set(categoriesList);
    products.forEach((p) => {
      if (p.category && p.category.trim()) {
        set.add(p.category.trim());
      }
    });
    return [
      { value: "", label: "All categories" },
      ...Array.from(set)
        .sort()
        .map((cat) => ({ value: cat, label: cat })),
    ];
  }, [categoriesList, products]);

  const collectionOptions = useMemo(() => {
    return [
      { value: "", label: "All collections" },
      ...collections.map((c) => ({ value: c._id, label: c.name })),
    ];
  }, [collections]);

  const sortOptions = [
    { value: "newest", label: "Newest first" },
    { value: "stock_asc", label: "Stock: low to high" },
    { value: "stock_desc", label: "Stock: high to low" },
    { value: "price_asc", label: "Price: low to high" },
    { value: "price_desc", label: "Price: high to low" },
    { value: "name_asc", label: "Name: A to Z" },
  ];

  const hasActiveFilters =
    statusTab !== "all" ||
    Boolean(searchQuery.trim()) ||
    Boolean(selectedCollectionId) ||
    Boolean(selectedCategory) ||
    sortBy !== "newest";

  const handleResetFilters = () => {
    setStatusTab("all");
    setSearchQuery("");
    setSelectedCategory("");
    setSortBy("newest");
    handleCollectionFilterChange("");
  };

  // Products are already filtered and sorted by backend
  const filteredProducts = products;

  const handleProductClick = (id) => {
    navigate(`/admin/products/add-product?id=${encodeURIComponent(id)}`);
  };

  const handleToggleFeatured = async (product) => {
    if (!product?._id || busyProductId) return;
    setOpenMenuId(null);

    try {
      setBusyProductId(product._id);
      const nextFeatured = !product.isFeatured;
      await updateProduct(product._id, { isFeatured: nextFeatured });
      setProducts((prev) =>
        prev.map((item) =>
          item._id === product._id
            ? { ...item, isFeatured: nextFeatured }
            : item,
        ),
      );
    } catch (error) {
      console.error("Failed to update product:", error);
    } finally {
      setBusyProductId(null);
    }
  };

  const handleDuplicateProduct = async (product) => {
    if (!product?._id || busyProductId) return;
    setOpenMenuId(null);

    try {
      setBusyProductId(product._id);
      const baseSlug = (product.slug || product.name || "product")
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-");

      const payload = {
        name: `${product.name} (Copy)`,
        slug: `${baseSlug}-copy-${Date.now().toString().slice(-4)}`,
        description: product.description || "Duplicated product",
        price: Number(product.price) || 0,
        comparePrice: Number(product.comparePrice) || 0,
        category: product.category || "General",
        brand: product.brand || "",
        stock: Number(product.stock) || 0,
        images: Array.isArray(product.images)
          ? product.images.map((img) => img?._id || img).filter(Boolean)
          : [],
        isFeatured: Boolean(product.isFeatured),
        isActive: product.isActive ?? true,
        tags: Array.isArray(product.tags) ? product.tags : [],
      };

      const res = await createProduct(payload);
      if (res?.data) {
        setProducts((prev) => [res.data, ...prev]);
        setTabCounts((prev) => ({
          ...prev,
          all: prev.all + 1,
          ...(res.data.isActive === false
            ? { draft: prev.draft + 1 }
            : Number(res.data.stock) <= 0
            ? { out_of_stock: prev.out_of_stock + 1 }
            : { active: prev.active + 1 }),
        }));
      }
    } catch (error) {
      console.error("Failed to duplicate product:", error);
    } finally {
      setBusyProductId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!productToDelete?._id || isDeleting) return;

    try {
      setIsDeleting(true);
      setDeleteError("");
      await deleteProduct(productToDelete._id);
      setProducts((prev) =>
        prev.filter((item) => item._id !== productToDelete._id),
      );
      setTabCounts((prev) => ({
        ...prev,
        all: Math.max(0, prev.all - 1),
        ...(productToDelete.isActive === false
          ? { draft: Math.max(0, prev.draft - 1) }
          : Number(productToDelete.stock) <= 0
          ? { out_of_stock: Math.max(0, prev.out_of_stock - 1) }
          : { active: Math.max(0, prev.active - 1) }),
      }));
      setProductToDelete(null);
    } catch (error) {
      setDeleteError(
        error.response?.data?.message ||
          error.message ||
          "Failed to delete product. Please try again.",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <main className="min-h-screen bg-background pb-24 text-on-surface md:pb-6">
        <div className="mx-auto max-width px-4 py-6 md:px-8 md:py-8">
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:flex-wrap md:items-end md:justify-between">
            <div>
              <span className="font-label-mono text-label-mono uppercase tracking-[0.25em] text-primary">
                Product catalog
              </span>
              <h1 className="mt-2 font-headline-lg text-headline-lg">
                Products
              </h1>
              <p className="mt-1 font-body-base text-body-base text-on-surface-variant">
                Manage your product catalog, pricing, and inventory.
              </p>
            </div>
            <div className="flex flex-col items-start gap-3 md:items-end">
              <div className="flex items-center gap-2 font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant">
                <span className="h-2 w-2 rounded-full bg-primary" />
                {tabCounts.all} total products
              </div>
              <PageActions buttonLabel="Add Product" buttonTo="/admin/products/add-product" />
            </div>
          </div>

          <ListFilterToolbar
            tabs={productTabs}
            activeTab={statusTab}
            onTabChange={setStatusTab}
            searchPlaceholder="Search by product name, category, or brand..."
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            totalFilteredCount={products.length}
            totalCount={tabCounts.all}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={handleResetFilters}
            className="mb-8"
          >
            <ToolbarSelect
              ariaLabel="Filter by category"
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={categoryOptions}
            />
            <ToolbarSelect
              ariaLabel="Filter by collection"
              value={selectedCollectionId}
              onChange={handleCollectionFilterChange}
              options={collectionOptions}
            />
            <ToolbarSelect
              ariaLabel="Sort products"
              value={sortBy}
              onChange={setSortBy}
              options={sortOptions}
            />
          </ListFilterToolbar>

          {loading ? (
            <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-outline-variant/60 bg-surface-container/70 text-on-surface-variant shadow-[0_16px_45px_rgba(50,35,75,0.10)]">
              <span className="material-symbols-outlined animate-spin text-3xl text-primary">
                progress_activity
              </span>
              <p className="mt-3 font-label-mono text-[10px] uppercase tracking-widest">
                Loading products
              </p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-outline-variant/60 bg-surface-container/40 p-12 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-container-high text-on-surface-variant">
                <span className="material-symbols-outlined text-3xl">
                  inventory_2
                </span>
              </div>
              <h3 className="mt-4 font-headline-lg text-lg font-semibold text-on-surface">
                No products match your filters
              </h3>
              <p className="mt-1 text-sm text-on-surface-variant">
                Try adjusting your search query, status tab, or collection filters.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-label-mono text-xs uppercase tracking-wider text-on-primary transition-all hover:bg-primary/90 active:scale-95"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    filter_alt_off
                  </span>
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface-container-lowest">
              <div
                className="overflow-x-auto"
                role="region"
                aria-label="Product inventory table"
                tabIndex={0}
              >
                <table className="w-full min-w-[1000px] text-left text-sm">
                  <caption className="sr-only">
                    Product catalog with pricing, categories, tags, stock, and actions
                  </caption>
                  <thead className="border-b border-outline-variant/60 bg-surface-container-low font-label-mono text-[10px] uppercase tracking-wider text-on-surface-variant">
                    <tr>
                      <th scope="col" className="px-5 py-4">Product name</th>
                      <th scope="col" className="px-4 py-4 text-right">Price</th>
                      <th scope="col" className="px-4 py-4">Category / Collections</th>
                      <th scope="col" className="px-4 py-4">Tags</th>
                      <th scope="col" className="px-4 py-4 text-right">Stock</th>
                      <th scope="col" className="px-4 py-4">Status</th>
                      <th scope="col" className="px-4 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/40">
                    {filteredProducts.map((product) => {
                      const isMenuOpen = openMenuId === product._id;
                      const assignedCols = productCollectionsMap.get(product._id) || [];
                      const tags = Array.isArray(product.tags) ? product.tags : [];
                      const status = product.isActive === false
                        ? "draft"
                        : Number(product.stock) <= 0
                          ? "out_of_stock"
                          : Number(product.stock) <= 10
                            ? "low_stock"
                            : "active";

                      return (
                        <tr key={product._id} onClick={() => handleProductClick(product._id)} className="transition-colors hover:bg-primary/5 cursor-pointer">
                          <th scope="row" className="px-5 py-3 font-normal">
                            <div className="flex items-center gap-3">
                              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-outline-variant/40 bg-surface-container-low">
                                <ShimmerImage
                                  key={product.images?.[0]?.url || "no-image"}
                                  src={product.images?.[0]?.url}
                                  alt={product.name}
                                  className="h-full w-full object-contain"
                                />
                              </div>
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => handleProductClick(product._id)}
                                  title={product.name}
                                  className="line-clamp-2 max-w-72 cursor-pointer text-left text-sm font-medium text-primary hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-primary"
                                >
                                  {product.name}
                                </button>
                                <div className="mt-1 flex flex-wrap items-center gap-2">
                                  {product.isFeatured && (
                                    <span className="inline-flex items-center gap-1 text-[10px] text-primary">
                                      <span aria-hidden="true" className="material-symbols-outlined text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                                      Featured
                                    </span>
                                  )}
                                  {product.badge && (
                                    <span className={`rounded px-1.5 py-0.5 text-[10px] ${product.badgeClass || "bg-primary-container text-on-primary-container"}`}>
                                      {product.badge}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </th>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                            {formatCurrency(product.price)}
                          </td>
                          <td className="px-4 py-3 text-on-surface-variant">
                            <p className="max-w-44 truncate" title={product.category}>{product.category || "Uncategorized"}</p>
                            {assignedCols.length > 0 && (
                              <p className="mt-1 max-w-44 truncate text-xs text-outline" title={assignedCols.map((col) => col.name).join(", ")}>
                                {assignedCols.map((col) => col.name).join(", ")}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex max-w-52 flex-wrap gap-1">
                              {tags.length > 0 ? tags.map((tag, index) => (
                                <span key={`${tag}-${index}`} className="max-w-36 truncate rounded bg-surface-container-high px-2 py-0.5 text-[10px] uppercase text-on-surface-variant" title={tag}>
                                  {tag}
                                </span>
                              )) : <span className="text-outline">?</span>}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                            {product.stock} <span className="text-xs text-outline">units</span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <StatusBadge status={status} label={status.replaceAll("_", " ")} size="sm" pulse={false} />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end">
                              <div
                                className="relative shrink-0"
                                onClick={(event) => event.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  aria-label={`Actions for ${product.name}`}
                                  aria-expanded={isMenuOpen}
                                  onClick={(event) => {
                                    const rect = event.currentTarget.getBoundingClientRect();
                                    setMenuPosition({
                                      top: Math.max(8, Math.min(rect.bottom + 6, window.innerHeight - 240)),
                                      left: Math.max(8, Math.min(rect.right - 192, window.innerWidth - 200)),
                                    });
                                    setOpenMenuId((current) =>
                                      current === product._id ? null : product._id,
                                    );
                                  }}
                                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-primary/10 hover:text-primary"
                                >
                                  <span className="material-symbols-outlined">
                                    more_vert
                                  </span>
                                </button>

                                {isMenuOpen && createPortal(
                                  <div
                                    role="menu"
                                    aria-label={`${product.name} options`}
                                    style={menuPosition}
                                    className="fixed z-300 w-48 overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-1.5 shadow-[0_16px_45px_rgba(50,35,75,0.18)] backdrop-blur-xl"
                                  >
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        handleProductClick(product._id);
                                      }}
                                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-on-surface transition-colors hover:bg-primary/10 hover:text-primary"
                                    >
                                      <span className="material-symbols-outlined text-[18px]">
                                        edit
                                      </span>
                                      Edit product
                                    </button>

                                    <button
                                      type="button"
                                      role="menuitem"
                                      disabled={busyProductId === product._id}
                                      onClick={() => handleToggleFeatured(product)}
                                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-on-surface transition-colors hover:bg-primary/10 hover:text-primary disabled:opacity-50"
                                    >
                                      <span
                                        className="material-symbols-outlined text-[18px]"
                                        style={
                                          product.isFeatured
                                            ? { fontVariationSettings: "'FILL' 1" }
                                            : undefined
                                        }
                                      >
                                        star
                                      </span>
                                      {product.isFeatured
                                        ? "Remove featured"
                                        : "Mark as featured"}
                                    </button>

                                    <button
                                      type="button"
                                      role="menuitem"
                                      disabled={busyProductId === product._id}
                                      onClick={() => handleDuplicateProduct(product)}
                                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-on-surface transition-colors hover:bg-primary/10 hover:text-primary disabled:opacity-50"
                                    >
                                      <span className="material-symbols-outlined text-[18px]">
                                        content_copy
                                      </span>
                                      Duplicate
                                    </button>

                                    <div className="my-1 border-t border-outline-variant/40" />

                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        setDeleteError("");
                                        setProductToDelete(product);
                                      }}
                                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-error transition-colors hover:bg-error-container/60"
                                    >
                                      <span className="material-symbols-outlined text-[18px]">
                                        delete
                                      </span>
                                      Delete product
                                    </button>
                                  </div>,
                                  document.body,
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-outline-variant/40 px-5 py-3 text-xs text-on-surface-variant" aria-live="polite">
                Showing {filteredProducts.length} of {tabCounts.all} products
              </div>
            </div>
          )}
        </div>
      </main>

      <ConfirmModal
        isOpen={Boolean(productToDelete)}
        onClose={() => setProductToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete this product?"
        subtitle="Confirm deletion"
        message="This action will permanently remove this item from your catalog."
        itemName={productToDelete?.name}
        itemImage={productToDelete?.images?.[0]?.url}
        confirmLabel="Delete"
        confirmingLabel="Deleting..."
        isLoading={isDeleting}
        error={deleteError}
      />
    </>
  );
}

export default Product;
