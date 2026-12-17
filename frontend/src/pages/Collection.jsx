import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import PageActions from "../components/PageActions";
import { deleteCollection, getCollections } from "../api/collections";
import ListFilterToolbar, {
  ToolbarSelect,
} from "../components/ListFilterToolbar";
import { ConfirmModal, ShimmerImage, StatusBadge } from "../components/common";

function Collection() {
  const navigate = useNavigate();
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [statusTab, setStatusTab] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [tabCounts, setTabCounts] = useState({
    all: 0,
    active: 0,
    draft: 0,
    has_products: 0,
    empty: 0,
  });
  const [collectionToDelete, setCollectionToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [openMenuId, setOpenMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });

  // Debounce search query input by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch filtered collections from backend
  useEffect(() => {
    let ignore = false;
    async function fetchCollection() {
      try {
        setLoading(true);
        const res = await getCollections({
          search: debouncedSearchQuery,
          status: statusTab,
          sortBy,
        });
        if (!ignore) {
          setCollections(res.data ?? []);
          if (res.tabCounts) {
            setTabCounts(res.tabCounts);
          }
        }
      } catch (error) {
        console.error("Failed to fetch collections:", error);
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }
    fetchCollection();
    return () => {
      ignore = true;
    };
  }, [debouncedSearchQuery, statusTab, sortBy]);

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

  const collectionTabs = useMemo(
    () => [
      { id: "all", label: "All", count: tabCounts.all },
      { id: "active", label: "Active", count: tabCounts.active },
      { id: "draft", label: "Draft", count: tabCounts.draft },
      {
        id: "has_products",
        label: "With products",
        count: tabCounts.has_products,
      },
      { id: "empty", label: "Empty", count: tabCounts.empty },
    ],
    [tabCounts],
  );

  const sortOptions = [
    { value: "newest", label: "Newest first" },
    { value: "oldest", label: "Oldest first" },
    { value: "products_desc", label: "Products: high to low" },
    { value: "products_asc", label: "Products: low to high" },
    { value: "name_asc", label: "Name: A to Z" },
  ];

  const statusSelectOptions = [
    { value: "all", label: "All statuses" },
    { value: "active", label: "Active only" },
    { value: "draft", label: "Draft only" },
    { value: "has_products", label: "With products" },
    { value: "empty", label: "Empty" },
  ];

  const hasActiveFilters =
    statusTab !== "all" || Boolean(searchQuery.trim()) || sortBy !== "newest";

  const handleResetFilters = () => {
    setStatusTab("all");
    setSearchQuery("");
    setSortBy("newest");
  };

  // Collections are already filtered and sorted by backend
  const filteredCollections = collections;

  const handleEditCollection = (id) => {
    if (!id) return;
    navigate(`/admin/collections/add-collection?id=${encodeURIComponent(id)}`);
  };

  const handleViewProducts = (id) => {
    if (!id) return;
    navigate(`/admin/products?collection=${encodeURIComponent(id)}`);
  };

  const handleConfirmDelete = async () => {
    if (!collectionToDelete?._id || isDeleting) return;

    try {
      setIsDeleting(true);
      setDeleteError("");
      await deleteCollection(collectionToDelete._id);
      setCollections((prev) =>
        prev.filter((item) => item._id !== collectionToDelete._id),
      );
      setTabCounts((prev) => ({
        ...prev,
        all: Math.max(0, prev.all - 1),
        ...(collectionToDelete.isActive === false
          ? { draft: Math.max(0, prev.draft - 1) }
          : { active: Math.max(0, prev.active - 1) }),
      }));
      setCollectionToDelete(null);
    } catch (error) {
      setDeleteError(
        error.response?.data?.message ||
          error.message ||
          "Failed to delete collection. Please try again.",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <main className="min-h-screen bg-background pb-24 text-on-surface md:pb-8">
        <div className="mx-auto max-width space-y-8 px-4 py-6 md:px-8 md:py-8">
          <div className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-end md:justify-between">
            <div>
              <span className="font-label-mono text-label-mono uppercase tracking-[0.25em] text-primary">
                Product organization
              </span>
              <h1 className="mt-2 font-headline-lg text-headline-lg">
                Collections
              </h1>
              <p className="mt-1 font-body-base text-body-base text-on-surface-variant">
                Manage your luxury product collections and their inventory.
              </p>
            </div>
            <div className="flex flex-col items-start gap-3 md:items-end">
              <div className="flex items-center gap-2 font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant">
                <span className="h-2 w-2 rounded-full bg-primary" />
                {tabCounts.all} total collections
              </div>
              <PageActions
                buttonLabel="Add Collection"
                buttonTo="/admin/collections/add-collection"
              />
            </div>
          </div>

          <ListFilterToolbar
            tabs={collectionTabs}
            activeTab={statusTab}
            onTabChange={setStatusTab}
            searchPlaceholder="Search collections by name, description, or slug..."
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            totalFilteredCount={filteredCollections.length}
            totalCount={tabCounts.all}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={handleResetFilters}
          >
            <ToolbarSelect
              ariaLabel="Filter collection status"
              value={statusTab}
              onChange={setStatusTab}
              options={statusSelectOptions}
            />
            <ToolbarSelect
              ariaLabel="Sort collections"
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
                Loading collections
              </p>
            </div>
          ) : filteredCollections.length === 0 ? (
            <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-outline-variant/60 bg-surface-container/40 p-8 text-center">
              <span className="material-symbols-outlined text-4xl text-primary/50">
                collections_bookmark
              </span>
              <h3 className="mt-3 font-title-md text-title-md text-on-surface">
                {!hasActiveFilters
                  ? "No collections created yet"
                  : "No matching collections"}
              </h3>
              <p className="mt-1 text-body-base text-on-surface-variant">
                {!hasActiveFilters
                  ? "Create your first curated collection to organize your catalog."
                  : "Try adjusting your search query or status filter."}
              </p>
              {!hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => navigate("/admin/collections/add-collection")}
                  className="mt-4 flex cursor-pointer items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-title-md text-sm text-on-primary shadow-[0_6px_16px_rgba(109,59,215,0.16)] transition-all hover:bg-primary/90"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    add
                  </span>
                  Create Collection
                </button>
              )}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 cursor-pointer rounded-xl bg-primary px-4 py-2.5 text-sm text-on-primary hover:bg-primary/90"
                >
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface-container-lowest">
              <div className="overflow-x-auto" role="region" aria-label="Collections table" tabIndex={0}>
                <table className="w-full min-w-[800px] text-left text-sm">
                  <caption className="sr-only">
                    Collections with descriptions, product counts, status, and actions
                  </caption>
                  <thead className="border-b border-outline-variant/60 bg-surface-container-low font-label-mono text-[10px] uppercase tracking-wider text-on-surface-variant">
                    <tr>
                      <th scope="col" className="px-5 py-4">Collection name</th>
                      <th scope="col" className="px-4 py-4">Description</th>
                      <th scope="col" className="px-4 py-4 text-right">Products</th>
                      <th scope="col" className="px-4 py-4">Status</th>
                      <th scope="col" className="px-4 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/40">
                    {filteredCollections.map((collection) => {
                      const isMenuOpen = openMenuId === collection._id;
                      const itemCount = collection.itemCount ?? collection.products?.length ?? 0;
                      return (
                        <tr
                          key={collection._id ?? collection.name}
                          onClick={(event) => {
                            if (event.target.closest("button, a")) return;
                            handleEditCollection(collection._id);
                          }}
                          className="cursor-pointer transition-colors hover:bg-primary/5"
                        >
                          <th scope="row" className="px-5 py-3 font-normal">
                            <div className="flex items-center gap-3">
                              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-outline-variant/40 bg-surface-container-low">
                                <ShimmerImage
                                  key={collection.image?.url || "no-image"}
                                  src={collection.image?.url}
                                  alt={`${collection.name} collection`}
                                  fallbackIcon="collections_bookmark"
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  title={collection.name}
                                  onClick={() => handleEditCollection(collection._id)}
                                  className="line-clamp-2 max-w-64 cursor-pointer text-left text-sm font-medium text-primary hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-primary"
                                >
                                  {collection.name}
                                </button>
                                {collection.slug && (
                                  <p className="mt-1 max-w-64 truncate text-xs text-outline" title={collection.slug}>
                                    {collection.slug}
                                  </p>
                                )}
                              </div>
                            </div>
                          </th>
                          <td className="px-4 py-3 text-on-surface-variant">
                            <p className="line-clamp-2 max-w-80" title={collection.description}>
                              {collection.description || "?"}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            <button
                              type="button"
                              onClick={() => handleViewProducts(collection._id)}
                              aria-label={`View ${itemCount} products in ${collection.name}`}
                              className="cursor-pointer font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary"
                            >
                              {itemCount}
                            </button>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <StatusBadge
                              status={collection.isActive === false ? "draft" : "active"}
                              label={collection.isActive === false ? "Scheduled" : "Online"}
                              size="sm"
                              pulse={false}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end" onClick={(event) => event.stopPropagation()}>
                              <button
                                type="button"
                                aria-label={`Actions for ${collection.name}`}
                                aria-haspopup="menu"
                                aria-expanded={isMenuOpen}
                                onClick={(event) => {
                                  const rect = event.currentTarget.getBoundingClientRect();
                                  setMenuPosition({
                                    top: Math.max(8, Math.min(rect.bottom + 6, window.innerHeight - 180)),
                                    left: Math.max(8, Math.min(rect.right - 192, window.innerWidth - 200)),
                                  });
                                  setOpenMenuId((current) =>
                                    current === collection._id ? null : collection._id,
                                  );
                                }}
                                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-primary/10 hover:text-primary"
                              >
                                <span className="material-symbols-outlined" aria-hidden="true">more_vert</span>
                              </button>
                              {isMenuOpen && createPortal(
                                <div
                                  role="menu"
                                  aria-label={`${collection.name} options`}
                                  style={menuPosition}
                                  className="fixed z-300 w-48 overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-1.5 shadow-[0_16px_45px_rgba(50,35,75,0.18)] backdrop-blur-xl"
                                >
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      handleEditCollection(collection._id);
                                    }}
                                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-on-surface transition-colors hover:bg-primary/10 hover:text-primary"
                                  >
                                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
                                    Edit collection
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      handleViewProducts(collection._id);
                                    }}
                                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-on-surface transition-colors hover:bg-primary/10 hover:text-primary"
                                  >
                                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">inventory_2</span>
                                    View products
                                  </button>
                                  <div className="my-1 border-t border-outline-variant/40" />
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setDeleteError("");
                                      setCollectionToDelete(collection);
                                    }}
                                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-error transition-colors hover:bg-error-container/60"
                                  >
                                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
                                    Delete collection
                                  </button>
                                </div>,
                                document.body,
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-outline-variant/40 px-5 py-3 text-xs text-on-surface-variant" aria-live="polite">
                Showing {filteredCollections.length} of {tabCounts.all} collections
              </div>
            </div>
          )}
        </div>
      </main>

      <ConfirmModal
        isOpen={Boolean(collectionToDelete)}
        onClose={() => setCollectionToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete this collection?"
        subtitle="Confirm deletion"
        message={`This will permanently delete ${collectionToDelete?.name}. Assigned products will remain in your inventory.`}
        itemName={collectionToDelete?.name}
        confirmLabel="Delete"
        confirmingLabel="Deleting..."
        isLoading={isDeleting}
        error={deleteError}
      />
    </>
  );
}

export default Collection;
