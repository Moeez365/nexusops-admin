import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import PageActions from "../components/PageActions";
import { getOrderById, updateOrder, updateOrderStatus } from "../api/orders";
import { getStoreSettings } from "../api/settings";
import { ShimmerImage } from "../components/common";
import { formatCurrency } from "../utils";

const cardClass =
  "rounded-2xl border border-outline-variant/60 bg-surface-container/70 p-6 shadow-[0_16px_45px_rgba(50,35,75,0.08)] backdrop-blur-xl";

const inputClass =
  "w-full rounded-xl border border-outline-variant/40 bg-surface-container-low px-4 py-2.5 text-body-base text-on-surface placeholder:text-on-surface-variant/50 transition-all focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary";

const inputWithIconClass =
  "w-full rounded-xl border border-outline-variant/40 bg-surface-container-low pl-10 pr-4 py-2.5 text-body-base text-on-surface placeholder:text-on-surface-variant/50 transition-all focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary";

const ORDER_STATUS_CHOICES = [
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

const STATUS_CONFIG = {
  pending: {
    dot: "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.4)]",
    pill: "bg-amber-50 border-amber-200 text-amber-700",
    btn: "border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100",
    activebtn: "border-amber-500 bg-amber-100 text-amber-800 ring-2 ring-amber-300/50",
  },
  processing: {
    dot: "bg-primary shadow-[0_0_8px_rgba(109,59,215,0.4)]",
    pill: "bg-primary/10 border-primary/30 text-primary",
    btn: "border-primary/30 bg-primary/5 text-primary hover:bg-primary/10",
    activebtn: "border-primary bg-primary/15 text-primary ring-2 ring-primary/30",
  },
  shipped: {
    dot: "bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.4)]",
    pill: "bg-blue-50 border-blue-200 text-blue-700",
    btn: "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100",
    activebtn: "border-blue-500 bg-blue-100 text-blue-800 ring-2 ring-blue-300/50",
  },
  delivered: {
    dot: "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]",
    pill: "bg-emerald-50 border-emerald-200 text-emerald-700",
    btn: "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
    activebtn: "border-emerald-500 bg-emerald-100 text-emerald-800 ring-2 ring-emerald-300/50",
  },
  cancelled: {
    dot: "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.4)]",
    pill: "bg-rose-50 border-rose-200 text-rose-700",
    btn: "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
    activebtn: "border-rose-500 bg-rose-100 text-rose-800 ring-2 ring-rose-300/50",
  },
};

function getStatusConfig(status) {
  const key = String(status || "").toLowerCase().trim();
  return (
    STATUS_CONFIG[key] || {
      dot: "bg-outline",
      pill: "bg-surface-container border-outline-variant text-on-surface-variant",
      btn: "border-outline-variant bg-surface-container text-on-surface-variant hover:bg-surface-container-high",
      activebtn: "border-outline bg-surface-container-high text-on-surface ring-2 ring-outline/30",
    }
  );
}

function EditOrder() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Client Details
  const [customer, setCustomer] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [clientTier, setClientTier] = useState("Standard Tier");

  // Currency & Store Settings Defaults
  const [currency, setCurrency] = useState("USD");
  const [availableCurrencies, setAvailableCurrencies] = useState(["EUR", "USD", "AED", "GBP"]);
  const [availablePaymentMethods, setAvailablePaymentMethods] = useState([
    "Credit Card",
    "Bank Transfer",
    "Cash on Delivery",
    "PayPal",
    "Crypto Escrow",
    "Invoice",
  ]);

  // Line Items
  const [items, setItems] = useState([]);

  // Shipping Address
  const [shippingAddress, setShippingAddress] = useState({
    street: "",
    city: "",
    state: "",
    postalCode: "",
    country: "",
  });

  // Notes
  const [notes, setNotes] = useState("");

  // Workflow / Status
  const [status, setStatus] = useState("Pending");
  const [paymentMethod, setPaymentMethod] = useState("Credit Card");
  const [paymentStatus, setPaymentStatus] = useState("Pending");

  // Financial Fees
  const [shippingFee, setShippingFee] = useState(0);
  const [tax, setTax] = useState(0);
  const [discount, setDiscount] = useState(0);

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStatusUpdating, setIsStatusUpdating] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [isLoadingSettings, setIsLoadingSettings] = useState(false);

  useEffect(() => {
    let ignore = false;
    async function initOrder() {
      try {
        const [orderRes, settingsRes] = await Promise.allSettled([
          getOrderById(id),
          getStoreSettings(),
        ]);

        if (ignore) return;

        if (orderRes.status === "fulfilled" && orderRes.value?.data) {
          const orderData = orderRes.value.data;
          setOrder(orderData);

          setCustomer(orderData.customer || "");
          setEmail(orderData.email || "");
          setPhone(orderData.phone || "");
          setStatus(orderData.status || "Pending");
          setPaymentMethod(orderData.paymentMethod || "Credit Card");
          setPaymentStatus(orderData.paymentStatus || "Pending");
          setNotes(orderData.notes || "");

          const itemsData = orderData.items || [];
          if (itemsData.length > 0) {
            setItems(itemsData);
          }

          const shipping = orderData.shippingAddress;
          if (shipping) {
            setShippingAddress({
              street: shipping.street || "",
              city: shipping.city || "",
              state: shipping.state || "",
              postalCode: shipping.postalCode || "",
              country: shipping.country || "",
            });
          }

          if (typeof orderData.total === "number" && orderData.total >= 0) {
            const rawTotal = Number(orderData.total);
            const rawSubtotal = Number(orderData.subtotal) || 0;
            const rawShipping = Number(orderData.shippingFee) || 0;
            const rawTax = Number(orderData.tax) || 0;
            const rawDiscount = Number(orderData.discount) || 0;

            if (rawTotal === rawSubtotal + rawShipping + rawTax - rawDiscount) {
              setShippingFee(rawShipping);
              setTax(rawTax);
              setDiscount(rawDiscount);
            }
          }

          if (orderData.currency) {
            setCurrency(orderData.currency);
          }
        }

        if (settingsRes.status === "fulfilled" && settingsRes.value?.data) {
          const { commerce, payments } = settingsRes.value.data;
          if (commerce?.defaultCurrency) {
            setCurrency(commerce.defaultCurrency);
          }
          if (commerce?.supportedCurrencies?.length) {
            const codes = commerce.supportedCurrencies
              .filter((c) => c.isActive !== false)
              .map((c) => c.code);
            if (codes.length > 0) setAvailableCurrencies(codes);
          }
          if (typeof commerce?.defaultShippingFee === "number") {
            setShippingFee(commerce.defaultShippingFee);
          }
          if (payments?.defaultMethod) {
            setPaymentMethod(payments.defaultMethod);
          }
          if (payments?.gateways) {
            const methods = ["Credit Card"];
            if (payments.gateways.bankTransfer?.enabled) methods.push("Bank Transfer");
            if (payments.gateways.paypal?.enabled) methods.push("PayPal");
            if (payments.gateways.cryptoEscrow?.enabled) methods.push("Crypto Escrow");
            if (payments.gateways.cashOnDelivery?.enabled) methods.push("Cash on Delivery");
            methods.push("Invoice");
            setAvailablePaymentMethods([...new Set(methods)]);
          }
        }
      } catch (err) {
        console.error("Failed to load order or settings:", err);
        setErrorMessage("Failed to load order details");
      } finally {
        if (!ignore) {
          setIsLoaded(true);
          setIsLoadingSettings(false);
        }
      }
    }
    initOrder();
    return () => {
      ignore = true;
    };
  }, [id]);

  const subtotal = useMemo(() => {
    return items.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1), 0);
  }, [items]);

  const totalAmount = useMemo(() => {
    const val = subtotal + Number(shippingFee || 0) + Number(tax || 0) - Number(discount || 0);
    return Math.max(0, val);
  }, [subtotal, shippingFee, tax, discount]);

  const totalQuantity = useMemo(() => {
    return items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
  }, [items]);

  const handleQuantityChange = (index, delta) => {
    setItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const nextQty = Math.max(1, (Number(item.quantity) || 1) + delta);
        return { ...item, quantity: nextQty };
      }),
    );
  };

  const handleSetQuantity = (index, value) => {
    const parsed = parseInt(value, 10);
    const qty = Number.isNaN(parsed) || parsed < 1 ? 1 : parsed;
    setItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, quantity: qty } : item)),
    );
  };

  const handleRemoveItem = (index) => {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleUpdateOrder = async () => {
    if (isSubmitting) return;

    setErrorMessage("");
    setSuccessMessage("");

    if (!customer.trim()) {
      setErrorMessage("Client Full Name is required.");
      return;
    }
    if (!email.trim()) {
      setErrorMessage("Client Email Address is required.");
      return;
    }
    if (items.length === 0) {
      setErrorMessage("Please add at least one item to the order.");
      return;
    }

    const payload = {
      customer: customer.trim(),
      email: email.trim(),
      phone: phone.trim(),
      status: status,
      paymentMethod,
      paymentStatus,
      currency,
      subtotal,
      shippingFee: Number(shippingFee) || 0,
      tax: Number(tax) || 0,
      discount: Number(discount) || 0,
      total: totalAmount,
      items: items.map((it) => ({
        product: it.product || null,
        name: it.name,
        price: Number(it.price) || 0,
        quantity: Number(it.quantity) || 1,
        image: it.image || "",
      })),
      shippingAddress: {
        street: shippingAddress.street.trim(),
        city: shippingAddress.city.trim(),
        state: shippingAddress.state.trim(),
        postalCode: shippingAddress.postalCode.trim(),
        country: shippingAddress.country.trim(),
      },
      notes: notes.trim(),
    };

    try {
      setIsSubmitting(true);
      const res = await updateOrder(id, payload);
      if (res?.data) {
        setSuccessMessage("Order updated successfully.");
        setTimeout(() => {
          navigate("/admin/orders");
        }, 1500);
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || err.message || "Failed to update order.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    if (newStatus === status || isStatusUpdating) return;

    try {
      setIsStatusUpdating(true);
      await updateOrderStatus(id, newStatus);
      setStatus(newStatus);
      setSuccessMessage(`Order status changed to ${newStatus}`);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || "Failed to update status.");
    } finally {
      setIsStatusUpdating(false);
    }
  };

  const filteredCatalogue = [];
  const catalogueProducts = [];

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <span className="material-symbols-outlined animate-spin text-4xl text-primary">
            progress_activity
          </span>
          <p className="text-on-surface-variant">Loading order...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-container-high text-on-surface-variant">
          <span className="material-symbols-outlined text-4xl">search_off</span>
        </div>
        <p className="mt-4 text-lg font-semibold text-on-surface">Order not found</p>
        <p className="mt-2 text-sm text-on-surface-variant">The order you're looking for doesn't exist.</p>
        <Link
          to="/admin/orders"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-title-md text-sm text-on-primary transition-all hover:bg-primary/90 active:scale-95"
        >
          <span className="material-symbols-outlined">arrow_back</span>
          Back to Orders
        </Link>
      </div>
    );
  }

  return (
    <>
      <main className="min-h-screen bg-background pb-24 text-on-surface md:pb-8">
        <div className="mx-auto max-width space-y-6 px-4 py-6 md:px-8 md:py-8">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <Link
                  to="/admin/orders"
                  className="font-label-mono text-[10px] uppercase tracking-widest text-primary transition-colors hover:underline"
                >
                  Atelier Operations
                </Link>
                <span className="text-outline text-xs">/</span>
                <span className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant">
                  Bespoke Protocol
                </span>
                <span className="text-outline text-xs">/</span>
                <span className="font-label-mono text-[10px] uppercase tracking-widest text-primary">
                  {order.orderNumber || order.id}
                </span>
              </div>
              <h1 className="font-headline-lg text-2xl tracking-tight text-on-surface md:text-headline-lg">
                Edit Order
              </h1>
            </div>
            <PageActions
              buttonLabel={isSubmitting ? "Saving..." : "Save Changes"}
              buttonIcon="save"
              buttonDisabled={isSubmitting}
              onButtonClick={handleUpdateOrder}
            />
          </div>

          {errorMessage && (
            <div className="flex items-center gap-3 rounded-2xl border border-error/30 bg-error-container/80 p-4 text-on-error-container">
              <span className="material-symbols-outlined text-[20px] text-error">error</span>
              <p className="text-sm font-medium">{errorMessage}</p>
            </div>
          )}

          {successMessage && (
            <div className="flex items-center gap-3 rounded-2xl border border-primary/30 bg-primary-container/80 p-4 text-on-primary-container">
              <span className="material-symbols-outlined text-[20px] text-primary">check_circle</span>
              <p className="text-sm font-medium">{successMessage}</p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <div className="space-y-6 lg:col-span-8">
              <section className={cardClass}>
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary-container text-on-secondary-container shadow-sm">
                      <span className="material-symbols-outlined text-[19px]">person</span>
                    </div>
                    <h2 className="font-title-md text-title-md font-semibold text-on-surface">
                      Client Information
                    </h2>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant">
                      Client Full Name <span className="text-error">*</span>
                    </label>
                    <input
                      className={inputClass}
                      type="text"
                      placeholder="Full name of client"
                      value={customer}
                      onChange={(e) => setCustomer(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant">
                      Email Address <span className="text-error">*</span>
                    </label>
                    <input
                      className={inputClass}
                      type="email"
                      placeholder="client@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant">
                      Phone Number
                    </label>
                    <input
                      className={inputClass}
                      type="text"
                      placeholder="+1 (555) 000-0000"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>
              </section>

              <section className={cardClass}>
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary-container text-on-secondary-container shadow-sm">
                      <span className="material-symbols-outlined text-[19px]">inventory_2</span>
                    </div>
                    <div>
                      <h2 className="font-title-md text-title-md font-semibold text-on-surface">
                        Catalogue Items
                      </h2>
                      <p className="text-xs text-on-surface-variant">
                        {items.length} {items.length === 1 ? "item" : "items"} selected
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  {items.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-outline-variant/60 bg-surface-container-low/50 p-8 text-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-container-high text-on-surface-variant">
                        <span className="material-symbols-outlined text-2xl">shopping_bag</span>
                      </div>
                      <p className="mt-3 font-semibold text-on-surface">
                        No items added to this order yet
                      </p>
                      <p className="mt-1 max-w-sm text-xs text-on-surface-variant">
                        Items will be displayed here once loaded from the server.
                      </p>
                    </div>
                  ) : (
                    items.map((item, index) => {
                      const itemTotal = (Number(item.price) || 0) * (Number(item.quantity) || 1);
                      return (
                        <div
                          key={item.id || index}
                          className="flex flex-col gap-4 rounded-xl border border-outline-variant/50 bg-surface-container-low/90 p-4 transition-all hover:border-primary/40 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-outline-variant/50 bg-surface-container-high">
                              {item.image ? (
                                <ShimmerImage
                                  src={item.image}
                                  alt={item.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-primary/40">
                                  <span className="material-symbols-outlined text-2xl">inventory_2</span>
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <h3 className="truncate font-title-md text-sm font-semibold text-on-surface">
                                {item.name}
                              </h3>
                              <p className="font-label-mono text-[10px] uppercase tracking-wider text-outline">
                                {item.sku || "SKU: BESPOKE"}
                              </p>
                              <p className="mt-0.5 text-xs text-on-surface-variant sm:hidden">
                                {formatCurrency(item.price, currency)} each
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-4 border-t border-outline-variant/30 pt-3 sm:border-t-0 sm:pt-0">
                            <div className="flex items-center rounded-xl border border-outline-variant/60 bg-surface-container">
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                onClick={() => handleQuantityChange(index, -1)}
                                className="flex h-8 w-8 cursor-pointer items-center justify-center text-on-surface-variant hover:text-primary active:scale-90"
                              >
                                <span className="material-symbols-outlined text-[16px]">remove</span>
                              </button>
                              <input
                                className="h-8 w-12 border-x border-outline-variant/60 bg-transparent text-center font-label-mono text-sm font-semibold text-on-surface focus:outline-none"
                                type="number"
                                min="1"
                                value={item.quantity}
                                onChange={(e) => handleSetQuantity(index, e.target.value)}
                              />
                              <button
                                type="button"
                                aria-label="Increase quantity"
                                onClick={() => handleQuantityChange(index, 1)}
                                className="flex h-8 w-8 cursor-pointer items-center justify-center text-on-surface-variant hover:text-primary active:scale-90"
                              >
                                <span className="material-symbols-outlined text-[16px]">add</span>
                              </button>
                            </div>

                            <div className="min-w-[100px] text-right">
                              <span className="font-label-mono text-sm font-semibold text-on-surface">
                                {formatCurrency(itemTotal, currency)}
                              </span>
                            </div>

                            <button
                              type="button"
                              aria-label={`Remove ${item.name}`}
                              onClick={() => handleRemoveItem(index)}
                              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-outline transition-colors hover:bg-error-container hover:text-error active:scale-90"
                            >
                              <span className="material-symbols-outlined text-[18px]">delete</span>
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              <section className={cardClass}>
                <div className="flex items-center gap-3 mb-5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary-container text-on-secondary-container shadow-sm">
                    <span className="material-symbols-outlined text-[19px]">local_shipping</span>
                  </div>
                  <h2 className="font-title-md text-title-md font-semibold text-on-surface">
                    Destination Address
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant">
                      Street Address
                    </label>
                    <input
                      className={inputClass}
                      type="text"
                      placeholder="Street address, suite, apartment..."
                      value={shippingAddress.street}
                      onChange={(e) =>
                        setShippingAddress((prev) => ({ ...prev, street: e.target.value }))
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant">
                      City
                    </label>
                    <input
                      className={inputClass}
                      type="text"
                      placeholder="City"
                      value={shippingAddress.city}
                      onChange={(e) =>
                        setShippingAddress((prev) => ({ ...prev, city: e.target.value }))
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant">
                      State / Region
                    </label>
                    <input
                      className={inputClass}
                      type="text"
                      placeholder="State / Province / Region"
                      value={shippingAddress.state}
                      onChange={(e) =>
                        setShippingAddress((prev) => ({ ...prev, state: e.target.value }))
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant">
                      Postal Code
                    </label>
                    <input
                      className={inputClass}
                      type="text"
                      placeholder="Postal / ZIP code"
                      value={shippingAddress.postalCode}
                      onChange={(e) =>
                        setShippingAddress((prev) => ({ ...prev, postalCode: e.target.value }))
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant">
                      Country
                    </label>
                    <input
                      className={inputClass}
                      type="text"
                      placeholder="Country"
                      value={shippingAddress.country}
                      onChange={(e) =>
                        setShippingAddress((prev) => ({ ...prev, country: e.target.value }))
                      }
                    />
                  </div>
                </div>
              </section>

              <section className={cardClass}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary-container text-on-secondary-container shadow-sm">
                    <span className="material-symbols-outlined text-[19px]">edit_note</span>
                  </div>
                  <h2 className="font-title-md text-title-md font-semibold text-on-surface">
                    Atelier Notes
                  </h2>
                </div>
                <textarea
                  className={`${inputClass} min-h-[96px] resize-y`}
                  rows="3"
                  placeholder="Special instructions, bespoke requests, or client packaging notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </section>
            </div>

            <div className="space-y-6 lg:col-span-4 lg:sticky lg:top-28">
              <section className={`${cardClass} space-y-4`}>
                <h2 className="font-title-md text-title-md font-semibold text-on-surface">
                  Order Workflow
                </h2>

                <div className="rounded-2xl border border-outline-variant/50 bg-surface-container p-4">
                  <p className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant mb-3">
                    Current Status
                  </p>
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className={`h-3 w-3 rounded-full shrink-0 ${getStatusConfig(status).dot}`}
                    />
                    <span className={`inline-flex items-center rounded-full border px-3 py-1.5 text-sm font-semibold tracking-wide ${getStatusConfig(status).pill}`}>
                      {status}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant">
                    Change Status
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {ORDER_STATUS_CHOICES.map((choice) => {
                      const choiceCfg = getStatusConfig(choice);
                      const isActive = status === choice;
                      return (
                        <button
                          key={choice}
                          type="button"
                          disabled={isActive || isStatusUpdating}
                          onClick={() => handleUpdateStatus(choice)}
                          className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition-all disabled:cursor-default active:scale-[0.98] ${
                            isActive ? choiceCfg.activebtn : choiceCfg.btn
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-2.5 w-2.5 rounded-full shrink-0 ${choiceCfg.dot}`}
                          />
                          <span className="flex-1 text-left">{choice}</span>
                          {isActive && (
                            <span className="material-symbols-outlined text-[16px]">check</span>
                          )}
                          {isStatusUpdating && (
                            <span className="material-symbols-outlined animate-spin text-[16px] text-primary">
                              progress_activity
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant">
                    Payment Method
                  </label>
                  <select
                    className={inputClass}
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    {availablePaymentMethods.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant">
                    Payment Status
                  </label>
                  <select
                    className={inputClass}
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value)}
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                    <option value="Refunded">Refunded</option>
                    <option value="Failed">Failed</option>
                  </select>
                </div>

                <div className="space-y-1.5 pt-1">
                  <label className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant">
                    Currency
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {availableCurrencies.map((curr) => (
                      <button
                        key={curr}
                        type="button"
                        onClick={() => setCurrency(curr)}
                        className={`flex-1 min-w-[60px] rounded-lg py-1.5 font-label-mono text-xs uppercase tracking-wider transition-all cursor-pointer ${
                          currency === curr
                            ? "bg-primary text-on-primary shadow-sm font-semibold"
                            : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                        }`}
                      >
                        {curr}
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              <section className={`${cardClass} space-y-4`}>
                <h2 className="font-title-md text-title-md font-semibold text-on-surface">
                  Financial Summary
                </h2>

                <div className="space-y-2.5 border-b border-outline-variant/40 pb-4 text-sm">
                  <div className="flex justify-between items-center text-on-surface-variant">
                    <span>
                      Subtotal ({totalQuantity} {totalQuantity === 1 ? "item" : "items"})
                    </span>
                    <span className="font-label-mono text-on-surface font-medium">
                      {formatCurrency(subtotal, currency)}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-on-surface-variant">
                    <span>Shipping (Courier)</span>
                    <div className="flex items-center gap-1">
                      <span className="font-label-mono text-xs text-outline">{currency === "EUR" ? "€" : "$"}</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={shippingFee}
                        onChange={(e) => setShippingFee(parseFloat(e.target.value) || 0)}
                        className="w-20 rounded-lg border border-outline-variant/40 bg-surface-container px-2 py-1 text-right font-label-mono text-xs text-on-surface focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-on-surface-variant">
                    <span>VAT / Tax</span>
                    <div className="flex items-center gap-1">
                      <span className="font-label-mono text-xs text-outline">{currency === "EUR" ? "€" : "$"}</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={tax}
                        onChange={(e) => setTax(parseFloat(e.target.value) || 0)}
                        className="w-20 rounded-lg border border-outline-variant/40 bg-surface-container px-2 py-1 text-right font-label-mono text-xs text-on-surface focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-on-surface-variant">
                    <span>Discount</span>
                    <div className="flex items-center gap-1">
                      <span className="font-label-mono text-xs text-outline">{currency === "EUR" ? "-€" : "-$"}</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={discount}
                        onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                        className="w-20 rounded-lg border border-outline-variant/40 bg-surface-container px-2 py-1 text-right font-label-mono text-xs text-on-surface focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-1">
                  <span className="font-title-md text-base font-semibold text-on-surface">
                    Total Amount
                  </span>
                  <span className="font-headline-md font-label-mono text-2xl font-bold text-primary">
                    {formatCurrency(totalAmount, currency)}
                  </span>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

export default EditOrder;
