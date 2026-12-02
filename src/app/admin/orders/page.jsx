"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  ShoppingCart,
  Loader2,
  Package,
  Search,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Banknote,
  CheckCircle2,
  Clock,
  Truck,
  MapPin,
  Phone,
  Mail,
  MessageCircle,
  Copy,
  Check,
  FileDown,
  FileSpreadsheet,
  RefreshCw,
  Calendar,
  SlidersHorizontal,
  Save,
  X,
  Ban,
} from "lucide-react";
import {
  getAllOrders,
  updateOrderStatus,
  updateOrderDetails,
} from "@/lib/order-helpers";
import { getStoreInfo } from "@/lib/product-helpers";

const PAGE_SIZE = 5;

const getTimestampMs = (ts) => {
  if (!ts) return 0;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  if (ts.seconds) return ts.seconds * 1000;
  const parsed = new Date(ts).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
};

const isOnlineOrder = (order) => {
  const pm = (order?.paymentMethod || "").toLowerCase();
  return pm === "razorpay" || pm === "online";
};

const formatWaDigits = (raw = "") => {
  const digits = String(raw).replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  return digits;
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [storeInfo, setStoreInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters & sorting
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all"); // 'all' | 'online' | 'cod'
  const [dateFilter, setDateFilter] = useState("all"); // 'all' | 'today' | '7d' | '30d' | 'custom'
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [sortBy, setSortBy] = useState("newest"); // 'newest' | 'oldest' | 'amount_desc' | 'amount_asc'

  // Pagination: strictly Top 5 initially
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Per-order interactive state
  const [updatingId, setUpdatingId] = useState(null);
  const [expandedIds, setExpandedIds] = useState({});
  const [copiedKey, setCopiedKey] = useState("");
  const [trackingEdits, setTrackingEdits] = useState({});
  const [savingDetailsId, setSavingDetailsId] = useState(null);
  const [savedNoticeId, setSavedNoticeId] = useState(null);
  const [exportingExcel, setExportingExcel] = useState(false);

  const fetchOrders = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);

    const [ordersRes, storeRes] = await Promise.all([
      getAllOrders(),
      getStoreInfo(),
    ]);

    if (!ordersRes.error && ordersRes.orders) {
      const sorted = [...ordersRes.orders].sort(
        (a, b) => getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt)
      );
      setOrders(sorted);

      const initialEdits = {};
      sorted.forEach((o) => {
        initialEdits[o.id] = {
          courierName: o.courierName || "",
          trackingNumber: o.trackingNumber || "",
          adminNote: o.adminNote || "",
        };
      });
      setTrackingEdits(initialEdits);
    }

    if (!storeRes.error && storeRes.storeInfo) {
      setStoreInfo(storeRes.storeInfo);
    }

    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    fetchOrders(false);
  }, []);

  // Reset pagination back to Top 5 whenever any filter/sort changes
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [search, activeTab, paymentFilter, dateFilter, customStartDate, customEndDate, sortBy]);

  const handleStatusChange = async (orderId, newStatus) => {
    setUpdatingId(orderId);
    const { error } = await updateOrderStatus(orderId, newStatus);
    if (!error) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, status: newStatus } : o
        )
      );
    } else {
      alert("Failed to update status: " + error);
    }
    setUpdatingId(null);
  };

  const handleSaveDetails = async (orderId) => {
    const edits = trackingEdits[orderId] || {};
    setSavingDetailsId(orderId);
    const { error } = await updateOrderDetails(orderId, {
      courierName: (edits.courierName || "").trim(),
      trackingNumber: (edits.trackingNumber || "").trim(),
      adminNote: (edits.adminNote || "").trim(),
    });

    if (!error) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                courierName: (edits.courierName || "").trim(),
                trackingNumber: (edits.trackingNumber || "").trim(),
                adminNote: (edits.adminNote || "").trim(),
              }
            : o
        )
      );
      setSavedNoticeId(orderId);
      setTimeout(() => setSavedNoticeId(null), 2500);
    } else {
      alert("Failed to save shipping/note details: " + error);
    }
    setSavingDetailsId(null);
  };

  const toggleExpand = (orderId) => {
    setExpandedIds((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  };

  const handleCopy = (key, text) => {
    if (!text || typeof navigator === "undefined") return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 1800);
  };

  const resetAllFilters = () => {
    setSearch("");
    setActiveTab("all");
    setPaymentFilter("all");
    setDateFilter("all");
    setCustomStartDate("");
    setCustomEndDate("");
    setSortBy("newest");
  };

  const hasActiveFilters =
    search.trim() !== "" ||
    activeTab !== "all" ||
    paymentFilter !== "all" ||
    dateFilter !== "all" ||
    sortBy !== "newest";

  // 100% Real-Time Financial & Payment Breakdown from Firestore orders
  let totalRevenueRealized = 0;
  let onlineRevenue = 0;
  let onlineOrdersCount = 0;
  let codOrdersCount = 0;
  let codCollectedRevenue = 0;
  let codCollectedCount = 0;
  let totalPendingCOD = 0;
  let pendingCodCount = 0;
  let cancelledCount = 0;

  orders.forEach((o) => {
    const amt = Number(o.totalAmount || 0);
    const online = isOnlineOrder(o);
    const status = (o.status || "pending").toLowerCase();

    if (status === "cancelled") {
      cancelledCount++;
    }

    if (online) {
      onlineOrdersCount++;
      if (status !== "cancelled" && status !== "failed") {
        totalRevenueRealized += amt;
        onlineRevenue += amt;
      }
    } else {
      codOrdersCount++;
      if (status === "delivered") {
        totalRevenueRealized += amt;
        codCollectedRevenue += amt;
        codCollectedCount++;
      } else if (status !== "cancelled") {
        totalPendingCOD += amt;
        pendingCodCount++;
      }
    }
  });

  // Apply Search, Payment Mode, Status Tab, Date Range, and Sorting
  const filteredOrders = orders
    .filter((o) => {
      const online = isOnlineOrder(o);
      const status = (o.status || "pending").toLowerCase();

      if (paymentFilter === "online" && !online) return false;
      if (paymentFilter === "cod" && online) return false;

      if (activeTab !== "all" && status !== activeTab) return false;

      // Date filtering
      if (dateFilter !== "all") {
        const orderMs = getTimestampMs(o.createdAt);
        if (!orderMs) return false;
        const now = new Date();
        if (dateFilter === "today") {
          const startOfDay = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
          ).getTime();
          if (orderMs < startOfDay) return false;
        } else if (dateFilter === "7d") {
          if (orderMs < Date.now() - 7 * 24 * 60 * 60 * 1000) return false;
        } else if (dateFilter === "30d") {
          if (orderMs < Date.now() - 30 * 24 * 60 * 60 * 1000) return false;
        } else if (dateFilter === "custom") {
          if (customStartDate) {
            const startMs = new Date(customStartDate + "T00:00:00").getTime();
            if (orderMs < startMs) return false;
          }
          if (customEndDate) {
            const endMs = new Date(customEndDate + "T23:59:59").getTime();
            if (orderMs > endMs) return false;
          }
        }
      }

      // Search filtering (Order ID, Name, Phone, Email, City, PIN, Payment Ref, Item Title)
      const q = search.toLowerCase().replace("#", "").trim();
      if (!q) return true;

      const fullName = `${o.customer?.firstName || ""} ${
        o.customer?.lastName || ""
      }`.toLowerCase();
      const itemMatch = Array.isArray(o.items)
        ? o.items.some((it) => (it.title || "").toLowerCase().includes(q))
        : false;

      return (
        (o.orderId || o.id || "").toLowerCase().includes(q) ||
        fullName.includes(q) ||
        (o.customer?.email || "").toLowerCase().includes(q) ||
        (o.customer?.phone || "").includes(q) ||
        (o.customer?.city || "").toLowerCase().includes(q) ||
        (o.customer?.state || "").toLowerCase().includes(q) ||
        (o.customer?.pincode || "").includes(q) ||
        (o.paymentId || "").toLowerCase().includes(q) ||
        (o.trackingNumber || "").toLowerCase().includes(q) ||
        itemMatch
      );
    })
    .sort((a, b) => {
      if (sortBy === "oldest") {
        return getTimestampMs(a.createdAt) - getTimestampMs(b.createdAt);
      }
      if (sortBy === "amount_desc") {
        return Number(b.totalAmount || 0) - Number(a.totalAmount || 0);
      }
      if (sortBy === "amount_asc") {
        return Number(a.totalAmount || 0) - Number(b.totalAmount || 0);
      }
      return getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt);
    });

  const visibleOrders = filteredOrders.slice(0, visibleCount);
  const remainingOrdersCount = Math.max(0, filteredOrders.length - visibleCount);

  const tabs = [
    { id: "all", label: "All Statuses" },
    { id: "pending", label: "Pending" },
    { id: "paid", label: "Paid (Online)" },
    { id: "processing", label: "Processing" },
    { id: "shipped", label: "Shipped" },
    { id: "delivered", label: "Delivered" },
    { id: "cancelled", label: "Cancelled" },
  ];

  const getStatusBadgeStyle = (status) => {
    switch (status?.toLowerCase()) {
      case "paid":
        return "text-blue-700 bg-blue-50 border-blue-200";
      case "pending":
        return "text-yellow-700 bg-yellow-50 border-yellow-200";
      case "processing":
        return "text-orange-700 bg-orange-50 border-orange-200";
      case "shipped":
        return "text-indigo-700 bg-indigo-50 border-indigo-200";
      case "delivered":
        return "text-green-700 bg-green-50 border-green-200";
      case "cancelled":
        return "text-red-700 bg-red-50 border-red-200";
      default:
        return "text-stone-700 bg-stone-50 border-stone-200";
    }
  };

  const handleDownloadInvoice = async (order) => {
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([
      import("jspdf"),
      import("jspdf-autotable"),
    ]);

    const doc = new jsPDF();
    const orderCode = order.orderId || order.id.substring(0, 8).toUpperCase();
    const online = isOnlineOrder(order);
    const placedText = order.createdAt?.seconds
      ? format(new Date(order.createdAt.seconds * 1000), "dd MMM yyyy, hh:mm a")
      : "—";

    doc.setFontSize(20);
    doc.setTextColor(28, 25, 23);
    doc.text("The Stone Origin", 14, 20);

    doc.setFontSize(10);
    doc.setTextColor(120, 113, 108);
    if (storeInfo?.address) {
      doc.text(String(storeInfo.address).replace(/\n/g, ", "), 14, 27, {
        maxWidth: 110,
      });
    }
    if (storeInfo?.phone || storeInfo?.email) {
      doc.text(
        [storeInfo.phone, storeInfo.email].filter(Boolean).join(" | "),
        14,
        36
      );
    }

    doc.setFontSize(14);
    doc.setTextColor(180, 83, 9);
    doc.text("ORDER INVOICE", 196, 20, { align: "right" });
    doc.setFontSize(10);
    doc.setTextColor(28, 25, 23);
    doc.text(`Order #: ${orderCode}`, 196, 27, { align: "right" });
    doc.text(`Date: ${placedText}`, 196, 33, { align: "right" });
    doc.text(
      `Payment: ${online ? "Online (Razorpay)" : "Offline (COD)"}`,
      196,
      39,
      { align: "right" }
    );
    if (order.paymentId) {
      doc.text(`Txn Ref: ${order.paymentId}`, 196, 45, { align: "right" });
    }

    doc.setDrawColor(231, 229, 228);
    doc.line(14, 50, 196, 50);

    doc.setFontSize(11);
    doc.setTextColor(28, 25, 23);
    doc.text("Bill / Ship To:", 14, 58);
    doc.setFontSize(10);
    doc.setTextColor(68, 64, 60);
    const customerName = `${order.customer?.firstName || ""} ${
      order.customer?.lastName || ""
    }`.trim();
    doc.text(customerName || "Customer", 14, 64);
    doc.text(`Phone: ${order.customer?.phone || "—"}`, 14, 70);
    if (order.customer?.email) {
      doc.text(`Email: ${order.customer.email}`, 14, 76);
    }
    const addrLine = [
      order.customer?.address,
      order.customer?.city,
      order.customer?.state,
      order.customer?.pincode,
    ]
      .filter(Boolean)
      .join(", ");
    doc.text(addrLine || "—", 14, 82, { maxWidth: 180 });

    const tableRows = (order.items || []).map((item, idx) => [
      idx + 1,
      item.title || "Item",
      item.quantity || 1,
      `INR ${Number(item.price || 0).toLocaleString("en-IN")}`,
      `INR ${(
        Number(item.price || 0) * Number(item.quantity || 1)
      ).toLocaleString("en-IN")}`,
    ]);

    autoTable(doc, {
      startY: 96,
      head: [["#", "Item", "Qty", "Unit Price", "Total"]],
      body: tableRows,
      theme: "striped",
      headStyles: { fillColor: [28, 25, 23], textColor: [255, 255, 255] },
      styles: { fontSize: 9.5, cellPadding: 3.5 },
    });

    const finalY = (doc.lastAutoTable?.finalY || 130) + 10;
    doc.setFontSize(12);
    doc.setTextColor(28, 25, 23);
    doc.text(
      `Grand Total: INR ${Number(order.totalAmount || 0).toLocaleString(
        "en-IN"
      )}`,
      196,
      finalY,
      { align: "right" }
    );
    doc.setFontSize(9);
    doc.setTextColor(120, 113, 108);
    doc.text(
      `Order Status: ${(order.status || "pending").toUpperCase()}`,
      14,
      finalY
    );

    doc.save(`Invoice-${orderCode}.pdf`);
  };

  const handleExportExcel = async () => {
    if (filteredOrders.length === 0) return;
    setExportingExcel(true);
    try {
      const XLSX = await import("xlsx");
      const rows = filteredOrders.map((o) => {
        const online = isOnlineOrder(o);
        const ms = getTimestampMs(o.createdAt);
        return {
          "Order ID": o.orderId || o.id,
          Date: ms ? format(new Date(ms), "dd-MM-yyyy hh:mm a") : "",
          "Payment Mode": online ? "Online (Razorpay)" : "Offline (COD)",
          "Payment Ref": o.paymentId || "",
          Status: (o.status || "pending").toUpperCase(),
          "Amount (INR)": Number(o.totalAmount || 0),
          Customer: `${o.customer?.firstName || ""} ${
            o.customer?.lastName || ""
          }`.trim(),
          Phone: o.customer?.phone || "",
          Email: o.customer?.email || "",
          City: o.customer?.city || "",
          State: o.customer?.state || "",
          "PIN Code": o.customer?.pincode || "",
          Address: o.customer?.address || "",
          Items: (o.items || [])
            .map((it) => `${it.title} x${it.quantity}`)
            .join(" | "),
          Courier: o.courierName || "",
          "Tracking No": o.trackingNumber || "",
        };
      });

      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Orders");
      XLSX.writeFile(
        workbook,
        `stone-origin-orders-${format(new Date(), "yyyy-MM-dd")}.xlsx`
      );
    } finally {
      setExportingExcel(false);
    }
  };

  const openWhatsAppCustomerUpdate = (order) => {
    const waDigits = formatWaDigits(order.customer?.phone);
    if (!waDigits) {
      alert("Customer phone number is missing.");
      return;
    }

    const orderCode = order.orderId || order.id.substring(0, 8).toUpperCase();
    const customerName = order.customer?.firstName || "Valued Customer";
    const trackingLine = order.trackingNumber
      ? `\n• Tracking ID: ${order.trackingNumber}${
          order.courierName ? ` (${order.courierName})` : ""
        }`
      : "";

    const msg = `Namaste ${customerName}! Update for your order *#${orderCode}* at *The Stone Origin*:\n\n• Current Status: *${(
      order.status || "pending"
    ).toUpperCase()}*\n• Total Amount: ₹${Number(
      order.totalAmount || 0
    ).toLocaleString("en-IN")} (${
      isOnlineOrder(order) ? "Online Paid" : "Cash on Delivery"
    })${trackingLine}\n\nThank you for choosing The Stone Origin!`;

    window.open(
      `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
  };

  const getTimelineSteps = (order) => {
    const status = (order.status || "pending").toLowerCase();
    const online = isOnlineOrder(order);
    if (status === "cancelled") {
      return { isCancelled: true, activeStep: 0 };
    }
    if (status === "delivered") return { isCancelled: false, activeStep: 3 };
    if (status === "shipped") return { isCancelled: false, activeStep: 2 };
    if (status === "processing") return { isCancelled: false, activeStep: 1 };
    // pending or paid
    return { isCancelled: false, activeStep: 0, online };
  };

  return (
    <div className="max-w-7xl pb-20">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3">
            <ShoppingCart size={28} className="text-amber-600" />
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
              Orders Management
            </h2>
          </div>
          <p className="text-stone-500 font-light text-xs sm:text-sm mt-1">
            Real-time customer orders, Online (Razorpay) vs Offline (COD) payment verification, tracking & invoices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchOrders(true)}
            disabled={refreshing}
            className="px-3.5 py-2.5 bg-white border border-stone-200 hover:border-amber-500 rounded-xl text-xs font-semibold text-stone-700 hover:text-amber-700 inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={exportingExcel || filteredOrders.length === 0}
            className="px-4 py-2.5 bg-stone-900 hover:bg-amber-600 disabled:opacity-50 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            {exportingExcel ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <FileSpreadsheet size={14} />
            )}
            <span>Export Excel ({filteredOrders.length})</span>
          </button>
        </div>
      </div>

      {/* Real-Time Financial & Online vs Offline Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
          <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-1">
            Total Realized Revenue
          </p>
          <p className="text-2xl font-bold text-stone-900 font-serif">
            ₹{totalRevenueRealized.toLocaleString("en-IN")}
          </p>
          <p className="text-[11px] text-green-700 font-medium mt-1.5">
            Online ₹{onlineRevenue.toLocaleString("en-IN")} + Delivered COD ₹
            {codCollectedRevenue.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-blue-200/70 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <p className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">
              Online Payments (Razorpay)
            </p>
            <CreditCard size={16} className="text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-stone-900 font-serif">
            ₹{onlineRevenue.toLocaleString("en-IN")}
          </p>
          <p className="text-[11px] text-blue-700 font-medium mt-1.5">
            {onlineOrdersCount} Online {onlineOrdersCount === 1 ? "order" : "orders"} received
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-amber-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <p className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">
              Offline / COD Cash Flow
            </p>
            <Banknote size={16} className="text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-amber-700 font-serif">
            ₹{totalPendingCOD.toLocaleString("en-IN")}{" "}
            <span className="text-xs font-sans font-medium text-stone-500">
              pending
            </span>
          </p>
          <p className="text-[11px] text-stone-600 font-medium mt-1.5">
            {codCollectedCount} collected • {pendingCodCount} awaiting delivery
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
          <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-1">
            Total Store Orders
          </p>
          <p className="text-2xl font-bold text-stone-900 font-serif">
            {orders.length}
          </p>
          <p className="text-[11px] text-stone-500 font-medium mt-1.5">
            {orders.length - cancelledCount} active • {cancelledCount} cancelled
          </p>
        </div>
      </div>

      {/* Advanced Search & Filters Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-sm mb-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
              size={17}
            />
            <input
              type="text"
              placeholder="Search Order ID, Customer Name, Phone, Email, City, PIN, Product, or Payment Ref..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* Payment Mode Pills */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-stone-500 flex items-center gap-1 mr-1">
              <SlidersHorizontal size={13} /> Payment:
            </span>
            <button
              type="button"
              onClick={() => setPaymentFilter("all")}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                paymentFilter === "all"
                  ? "bg-stone-900 text-white"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              All ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setPaymentFilter("online")}
              className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                paymentFilter === "online"
                  ? "bg-blue-600 text-white"
                  : "bg-blue-50 text-blue-700 hover:bg-blue-100"
              }`}
            >
              <CreditCard size={13} />
              <span>Online ({onlineOrdersCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setPaymentFilter("cod")}
              className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                paymentFilter === "cod"
                  ? "bg-amber-600 text-white"
                  : "bg-amber-50 text-amber-800 hover:bg-amber-100"
              }`}
            >
              <Banknote size={13} />
              <span>Offline / COD ({codOrdersCount})</span>
            </button>
          </div>
        </div>

        {/* Second Row: Date Filter, Custom Dates, Sort & Reset */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <Calendar size={14} className="text-stone-400" />
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="bg-stone-50 border border-stone-200 rounded-xl py-1.5 px-3 text-xs font-medium text-stone-900 focus:outline-none focus:border-amber-500"
              >
                <option value="all">All Dates</option>
                <option value="today">Today</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="custom">Custom Date Range</option>
              </select>
            </div>

            {dateFilter === "custom" && (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="bg-stone-50 border border-stone-200 rounded-xl py-1.5 px-2.5 text-xs text-stone-900 focus:outline-none focus:border-amber-500"
                />
                <span className="text-xs text-stone-400">to</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="bg-stone-50 border border-stone-200 rounded-xl py-1.5 px-2.5 text-xs text-stone-900 focus:outline-none focus:border-amber-500"
                />
              </div>
            )}

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-stone-50 border border-stone-200 rounded-xl py-1.5 px-3 text-xs font-medium text-stone-900 focus:outline-none focus:border-amber-500"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="amount_desc">Sort: Highest Amount</option>
              <option value="amount_asc">Sort: Lowest Amount</option>
            </select>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-stone-500">
              Showing{" "}
              <strong className="text-stone-900">{visibleOrders.length}</strong>{" "}
              of <strong className="text-stone-900">{filteredOrders.length}</strong>{" "}
              matching orders
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-amber-700 hover:text-amber-900 underline cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex overflow-x-auto no-scrollbar mb-6 border-b border-stone-200">
        {tabs.map((tab) => {
          const tabCount =
            tab.id === "all"
              ? orders.length
              : orders.filter(
                  (o) => (o.status?.toLowerCase() || "pending") === tab.id
                ).length;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`whitespace-nowrap py-3 px-4 sm:px-5 text-xs sm:text-sm font-semibold transition-colors relative cursor-pointer ${
                activeTab === tab.id
                  ? "text-amber-700"
                  : "text-stone-500 hover:text-stone-900"
              }`}
            >
              {tab.label}
              <span
                className={`ml-2 px-2 py-0.5 rounded-full text-[11px] ${
                  activeTab === tab.id
                    ? "bg-amber-100 text-amber-800"
                    : "bg-stone-100 text-stone-600"
                }`}
              >
                {tabCount}
              </span>
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-0 w-full h-0.5 bg-amber-600" />
              )}
            </button>
          );
        })}
      </div>

      {/* Orders List (Top 5 by default + Show More) */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-stone-400">
          <Loader2 className="w-8 h-8 animate-spin text-amber-600 mb-4" />
          <p className="font-serif text-stone-600">Loading real-time orders...</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl shadow-sm border border-stone-200 text-center">
          <Package className="w-12 h-12 text-stone-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-stone-900 mb-2">
            No orders match your filter
          </h3>
          <p className="text-stone-500 text-sm mb-5">
            Try clearing search text, date filters, or status tabs to see orders.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="px-5 py-2.5 bg-stone-900 text-white rounded-full text-xs font-semibold hover:bg-amber-600 transition-colors cursor-pointer"
            >
              Reset All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {visibleOrders.map((order) => {
            const online = isOnlineOrder(order);
            const status = (order.status || "pending").toLowerCase();
            const orderCode =
              order.orderId || order.id.substring(0, 8).toUpperCase();
            const placedMs = getTimestampMs(order.createdAt);
            const updatedMs = getTimestampMs(order.updatedAt);
            const isExpanded = Boolean(expandedIds[order.id]);
            const timeline = getTimelineSteps(order);
            const edits = trackingEdits[order.id] || {
              courierName: order.courierName || "",
              trackingNumber: order.trackingNumber || "",
              adminNote: order.adminNote || "",
            };
            const fullAddress = [
              order.customer?.address,
              order.customer?.city,
              order.customer?.state,
              order.customer?.pincode,
            ]
              .filter(Boolean)
              .join(", ");

            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden"
              >
                {/* Order Header */}
                <div className="bg-stone-50/90 p-4 sm:p-6 border-b border-stone-200 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono font-bold text-stone-900 text-base sm:text-lg">
                        #{orderCode}
                      </span>

                      {/* Crystal-clear Online vs Offline Payment Badge */}
                      {online ? (
                        <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full border border-blue-200 bg-blue-50 text-blue-800 font-bold">
                          <CreditCard size={13} />
                          <span>
                            ONLINE • RAZORPAY{" "}
                            {status === "cancelled" ? "(CANCELLED)" : "PAID"}
                          </span>
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full border font-bold ${
                            status === "delivered"
                              ? "bg-green-50 text-green-800 border-green-200"
                              : status === "cancelled"
                              ? "bg-red-50 text-red-700 border-red-200"
                              : "bg-amber-50 text-amber-900 border-amber-200"
                          }`}
                        >
                          <Banknote size={13} />
                          <span>
                            {status === "delivered"
                              ? "OFFLINE • COD (CASH COLLECTED)"
                              : status === "cancelled"
                              ? "OFFLINE • COD (CANCELLED)"
                              : "OFFLINE • CASH ON DELIVERY"}
                          </span>
                        </span>
                      )}

                      {order.trackingNumber && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-0.5 rounded-full">
                          <Truck size={12} />
                          {order.courierName ? `${order.courierName}: ` : ""}
                          {order.trackingNumber}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={12} />
                        Placed:{" "}
                        {placedMs
                          ? format(new Date(placedMs), "dd MMM yyyy, hh:mm a")
                          : "—"}
                      </span>

                      {updatedMs > 0 && updatedMs !== placedMs && (
                        <span className="text-stone-400">
                          Updated: {format(new Date(updatedMs), "dd MMM, hh:mm a")}
                        </span>
                      )}

                      {order.paymentId && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(`pay-${order.id}`, order.paymentId)
                          }
                          className="font-mono text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 bg-blue-50/70 px-2 py-0.5 rounded border border-blue-100 cursor-pointer"
                          title="Copy Razorpay Transaction ID"
                        >
                          <span>Txn: {order.paymentId}</span>
                          {copiedKey === `pay-${order.id}` ? (
                            <Check size={11} className="text-green-600" />
                          ) : (
                            <Copy size={11} />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Right Actions: Total, Status Pipeline, Quick Buttons */}
                  <div className="flex flex-wrap items-center gap-4 sm:gap-5">
                    <div className="text-left sm:text-right">
                      <p className="text-[11px] text-stone-400 uppercase tracking-wider font-semibold">
                        Order Total
                      </p>
                      <p className="text-xl font-bold text-amber-700 font-serif">
                        ₹{Number(order.totalAmount || 0).toLocaleString("en-IN")}
                      </p>
                    </div>

                    {/* Status Dropdown Pipeline */}
                    <div className="relative border-l border-stone-200 pl-4 sm:pl-5">
                      <p className="text-[10px] text-stone-500 uppercase tracking-wider mb-1 font-semibold">
                        Order Status
                      </p>
                      <div className="relative">
                        <select
                          value={status}
                          onChange={(e) =>
                            handleStatusChange(order.id, e.target.value)
                          }
                          disabled={updatingId === order.id}
                          className={`appearance-none font-bold text-xs sm:text-sm pl-3 pr-8 py-2 rounded-xl border cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-colors shadow-sm ${getStatusBadgeStyle(
                            status
                          )} ${updatingId === order.id ? "opacity-50" : ""}`}
                        >
                          <option value="pending">Pending</option>
                          <option value="paid">Paid (Online)</option>
                          <option value="processing">Processing</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">
                            Delivered (Cash Collected)
                          </option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                        {updatingId === order.id ? (
                          <Loader2
                            size={14}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 animate-spin text-stone-500"
                          />
                        ) : (
                          <ChevronDown
                            size={14}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-500 pointer-events-none"
                          />
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownloadInvoice(order)}
                        className="p-2.5 rounded-xl bg-white border border-stone-200 hover:border-amber-500 text-stone-700 hover:text-amber-700 transition-colors shadow-sm cursor-pointer"
                        title="Download PDF Invoice"
                      >
                        <FileDown size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() => openWhatsAppCustomerUpdate(order)}
                        className="p-2.5 rounded-xl bg-[#25D366] hover:bg-[#1DA851] text-white transition-colors shadow-sm cursor-pointer"
                        title="Send Status Update on WhatsApp"
                      >
                        <MessageCircle size={16} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Visual Order Fulfillment Timeline */}
                <div className="px-4 sm:px-6 py-3 bg-white border-b border-stone-100">
                  {timeline.isCancelled ? (
                    <div className="flex items-center gap-2 text-xs font-semibold text-red-700">
                      <Ban size={14} />
                      <span>This order was marked as Cancelled.</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-2 text-[11px]">
                      {[
                        online ? "Paid Online" : "Order Placed",
                        "Processing",
                        "Shipped",
                        "Delivered",
                      ].map((label, stepIdx) => {
                        const done = stepIdx <= timeline.activeStep;
                        return (
                          <div key={label} className="flex flex-col gap-1">
                            <div
                              className={`h-1.5 rounded-full transition-colors ${
                                done ? "bg-amber-600" : "bg-stone-200"
                              }`}
                            />
                            <span
                              className={`font-medium truncate ${
                                done ? "text-stone-900" : "text-stone-400"
                              }`}
                            >
                              {done ? "✓ " : ""}
                              {label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Order Details Body */}
                <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Customer & Shipping Info */}
                  <div className="lg:col-span-1 space-y-4 bg-stone-50/70 p-4 rounded-xl border border-stone-100">
                    <div>
                      <h4 className="text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-2">
                        Customer Details
                      </h4>
                      <p className="text-sm font-bold text-stone-900">
                        {order.customer?.firstName} {order.customer?.lastName}
                      </p>
                      {order.customer?.phone && (
                        <a
                          href={`tel:${order.customer.phone}`}
                          className="text-xs sm:text-sm text-stone-600 hover:text-amber-700 mt-1 flex items-center gap-1.5"
                        >
                          <Phone size={13} className="text-amber-600 shrink-0" />
                          <span>{order.customer.phone}</span>
                        </a>
                      )}
                      {order.customer?.email && (
                        <a
                          href={`mailto:${order.customer.email}`}
                          className="text-xs sm:text-sm text-stone-600 hover:text-amber-700 mt-1 flex items-center gap-1.5 break-all"
                        >
                          <Mail size={13} className="text-amber-600 shrink-0" />
                          <span>{order.customer.email}</span>
                        </a>
                      )}
                    </div>

                    <div className="pt-3 border-t border-stone-200/70">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-[11px] font-bold text-stone-400 uppercase tracking-wider flex items-center gap-1">
                          <MapPin size={12} className="text-amber-600" />
                          Shipping Destination
                        </h4>
                        {fullAddress && (
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(`addr-${order.id}`, fullAddress)
                            }
                            className="text-[11px] text-amber-700 hover:text-amber-900 font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedKey === `addr-${order.id}` ? (
                              <>
                                <Check size={11} /> Copied
                              </>
                            ) : (
                              <>
                                <Copy size={11} /> Copy
                              </>
                            )}
                          </button>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                        {order.customer?.address}
                        <br />
                        {order.customer?.city}, {order.customer?.state} -{" "}
                        <span className="font-bold text-stone-900">
                          {order.customer?.pincode}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleExpand(order.id)}
                      className="w-full py-2 px-3 rounded-xl bg-white border border-stone-200 hover:border-amber-500 text-xs font-semibold text-stone-700 hover:text-amber-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Truck size={14} />
                      <span>
                        {isExpanded
                          ? "Hide Tracking & Admin Notes"
                          : "Manage Tracking, Courier & Notes"}
                      </span>
                      {isExpanded ? (
                        <ChevronUp size={14} />
                      ) : (
                        <ChevronDown size={14} />
                      )}
                    </button>
                  </div>

                  {/* Ordered Items */}
                  <div className="lg:col-span-2 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
                          Ordered Idols & Statues ({order.items?.length || 0}{" "}
                          {order.items?.length === 1 ? "item" : "items"})
                        </h4>
                        <span className="text-xs text-stone-500">
                          Total Units:{" "}
                          <strong className="text-stone-900">
                            {(order.items || []).reduce(
                              (sum, it) => sum + (Number(it.quantity) || 1),
                              0
                            )}
                          </strong>
                        </span>
                      </div>

                      <div className="space-y-3">
                        {order.items?.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-4 bg-stone-50 p-3 rounded-xl border border-stone-100"
                          >
                            <div className="w-14 h-14 rounded-lg overflow-hidden bg-white shrink-0 border border-stone-200 flex items-center justify-center">
                              {item.imageUrl ? (
                                <img
                                  src={item.imageUrl}
                                  alt={item.title || "Product"}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Package size={20} className="text-stone-300" />
                              )}
                            </div>
                            <div className="flex-grow min-w-0">
                              {item.productId ? (
                                <Link
                                  href={`/product/${item.productId}`}
                                  target="_blank"
                                  className="text-sm font-bold text-stone-900 hover:text-amber-700 truncate block"
                                >
                                  {item.title}
                                </Link>
                              ) : (
                                <h4 className="text-sm font-bold text-stone-900 truncate">
                                  {item.title}
                                </h4>
                              )}
                              <p className="text-xs text-stone-500 mt-0.5">
                                Qty:{" "}
                                <span className="font-bold text-stone-800">
                                  {item.quantity}
                                </span>{" "}
                                × ₹
                                {Number(item.price || 0).toLocaleString("en-IN")}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-sm font-bold text-stone-900">
                                ₹
                                {(
                                  Number(item.price || 0) *
                                  Number(item.quantity || 1)
                                ).toLocaleString("en-IN")}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Expandable Tracking / Courier / Internal Admin Note Panel */}
                    {isExpanded && (
                      <div className="mt-5 p-4 bg-amber-50/40 border border-amber-200/70 rounded-xl space-y-3">
                        <div className="flex items-center justify-between">
                          <h5 className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                            <Truck size={14} className="text-amber-600" />
                            Dispatch Tracking & Internal Note
                          </h5>
                          {savedNoticeId === order.id && (
                            <span className="text-xs font-semibold text-green-700 flex items-center gap-1">
                              <CheckCircle2 size={13} /> Saved to order
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                              Courier / Transport Partner
                            </label>
                            <input
                              type="text"
                              value={edits.courierName}
                              onChange={(e) =>
                                setTrackingEdits((prev) => ({
                                  ...prev,
                                  [order.id]: {
                                    ...edits,
                                    courierName: e.target.value,
                                  },
                                }))
                              }
                              placeholder="e.g. Delhivery, BlueDart, VRL Logistics"
                              className="w-full bg-white border border-stone-200 rounded-lg py-2 px-3 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-amber-500"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                              Tracking / LR / AWB Number
                            </label>
                            <input
                              type="text"
                              value={edits.trackingNumber}
                              onChange={(e) =>
                                setTrackingEdits((prev) => ({
                                  ...prev,
                                  [order.id]: {
                                    ...edits,
                                    trackingNumber: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Enter AWB or LR number"
                              className="w-full bg-white border border-stone-200 rounded-lg py-2 px-3 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-amber-500"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                              Admin Dispatch Note (Private)
                            </label>
                            <input
                              type="text"
                              value={edits.adminNote}
                              onChange={(e) =>
                                setTrackingEdits((prev) => ({
                                  ...prev,
                                  [order.id]: {
                                    ...edits,
                                    adminNote: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Wooden crate packed, dispatched from Makrana workshop, etc."
                              className="w-full bg-white border border-stone-200 rounded-lg py-2 px-3 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-amber-500"
                            />
                          </div>
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleSaveDetails(order.id)}
                            disabled={savingDetailsId === order.id}
                            className="px-4 py-2 rounded-lg bg-stone-900 hover:bg-amber-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
                          >
                            {savingDetailsId === order.id ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <Save size={13} />
                            )}
                            <span>Save Tracking & Note</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Show More / Show Less Pagination Controls */}
          {filteredOrders.length > PAGE_SIZE && (
            <div className="pt-4 pb-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              {remainingOrdersCount > 0 && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="px-8 py-3.5 bg-stone-900 hover:bg-amber-600 text-white rounded-full text-sm font-bold transition-all shadow-md cursor-pointer inline-flex items-center gap-2"
                >
                  <span>
                    Show More Orders (
                    {Math.min(PAGE_SIZE, remainingOrdersCount)} more of{" "}
                    {remainingOrdersCount} remaining)
                  </span>
                  <ChevronDown size={16} />
                </button>
              )}

              {visibleCount > PAGE_SIZE && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(PAGE_SIZE)}
                  className="px-6 py-3 bg-white border border-stone-200 hover:border-stone-400 text-stone-700 rounded-full text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5"
                >
                  <span>Show Top 5 Only</span>
                  <ChevronUp size={15} />
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
