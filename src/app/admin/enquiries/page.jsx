"use client";

import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import {
  Search,
  Loader2,
  MessageCircle,
  ExternalLink,
  CheckCircle2,
  Clock,
  FileText,
  User,
  MapPin,
  Layers,
  Calendar,
  Save,
  RefreshCw,
  Image as ImageIcon,
  Lock,
} from "lucide-react";
import {
  getAllCustomEnquiries,
  updateCustomEnquiry,
  ENQUIRY_STATUSES,
  QUOTATION_STATUSES,
  formatWhatsAppDigits,
} from "@/lib/enquiry-helpers";

const FILE_LABELS = {
  mainImage: "Main Reference",
  frontView: "Front View",
  sideView: "Side View",
  backView: "Back View",
  additionalDesignRef: "Additional Design Ref",
  existingSitePhoto: "Existing Statue / Site",
  colourReferenceImage: "Custom Colour Ref",
};

const getStatusBadgeCls = (status) => {
  switch (status) {
    case "New":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "Under Review":
    case "Requirement Discussion":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "Contacted":
    case "Quotation Sent":
    case "Awaiting Approval":
      return "bg-purple-50 text-purple-700 border-purple-200";
    case "Advance Received":
    case "In Production":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    case "Completed":
    case "Delivered":
      return "bg-green-50 text-green-700 border-green-200";
    case "Cancelled":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-stone-100 text-stone-700 border-stone-200";
  }
};

export default function AdminCustomEnquiriesPage() {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedId, setSelectedId] = useState(null);

  // Editable admin fields for currently selected enquiry
  const [editState, setEditState] = useState({
    status: "New",
    internalNotes: "",
    estimatedCost: "",
    approvedQuote: "",
    validity: "",
    quotationStatus: "Not Sent",
    nextFollowUpDate: "",
    assignedPerson: "",
  });
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState("");

  const fetchEnquiries = async () => {
    setLoading(true);
    setError("");
    const { enquiries: list, error: fetchErr } = await getAllCustomEnquiries();
    if (fetchErr) {
      setError("Could not load custom enquiries: " + fetchErr);
    } else {
      setEnquiries(list);
      if (list.length > 0 && !selectedId) {
        selectEnquiry(list[0]);
      } else if (selectedId) {
        const refreshed = list.find((item) => item.id === selectedId);
        if (refreshed) selectEnquiry(refreshed);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchEnquiries();
  }, []);

  const selectEnquiry = (item) => {
    setSelectedId(item.id);
    setSaveSuccess("");
    setEditState({
      status: item.status || "New",
      internalNotes: item.internalNotes || "",
      estimatedCost: item.quotationDetails?.estimatedCost || "",
      approvedQuote: item.quotationDetails?.approvedQuote || "",
      validity: item.quotationDetails?.validity || "",
      quotationStatus: item.quotationDetails?.quotationStatus || "Not Sent",
      nextFollowUpDate: item.followUp?.nextFollowUpDate || "",
      assignedPerson: item.followUp?.assignedPerson || "",
    });
  };

  const handleSaveAdminUpdates = async (e) => {
    e.preventDefault();
    if (!selectedId) return;

    setSaving(true);
    setSaveSuccess("");
    setError("");

    const payload = {
      status: editState.status,
      internalNotes: editState.internalNotes,
      quotationDetails: {
        estimatedCost: editState.estimatedCost,
        approvedQuote: editState.approvedQuote,
        validity: editState.validity,
        quotationStatus: editState.quotationStatus,
      },
      followUp: {
        nextFollowUpDate: editState.nextFollowUpDate,
        assignedPerson: editState.assignedPerson,
      },
    };

    const { error: updateErr } = await updateCustomEnquiry(selectedId, payload);
    if (updateErr) {
      setError("Failed to save updates: " + updateErr);
    } else {
      setEnquiries((prev) =>
        prev.map((item) =>
          item.id === selectedId ? { ...item, ...payload } : item
        )
      );
      setSaveSuccess("Enquiry record updated successfully!");
      setTimeout(() => setSaveSuccess(""), 3000);
    }
    setSaving(false);
  };

  const formatTimestamp = (ts) => {
    if (!ts) return "Just now";
    const ms = ts.toMillis ? ts.toMillis() : ts.seconds ? ts.seconds * 1000 : 0;
    if (!ms) return "Just now";
    return format(new Date(ms), "dd MMM yyyy, hh:mm a");
  };

  const openWhatsAppFirstReply = (enquiry) => {
    const waDigits = formatWhatsAppDigits(
      enquiry.customerProfile?.whatsappNumber ||
        enquiry.customerProfile?.mobileNumber
    );
    if (!waDigits) {
      alert("Customer WhatsApp number is missing.");
      return;
    }

    const name = enquiry.customerProfile?.fullName || "Customer";
    const enqId = enquiry.enquiryId || enquiry.id;
    const reply = `Hello ${name}, thank you for contacting The Stone Origin. We have received your custom statue enquiry (${enqId}). Our team will review your requirements and reference images. We may contact you on WhatsApp if we need any clarification, and will share the quotation and estimated timeline after reviewing the details.`;

    window.open(
      `https://wa.me/${waDigits}?text=${encodeURIComponent(reply)}`,
      "_blank"
    );
  };

  const openWhatsAppSendQuote = (enquiry) => {
    const waDigits = formatWhatsAppDigits(
      enquiry.customerProfile?.whatsappNumber ||
        enquiry.customerProfile?.mobileNumber
    );
    if (!waDigits) {
      alert("Customer WhatsApp number is missing.");
      return;
    }

    const name = enquiry.customerProfile?.fullName || "Customer";
    const enqId = enquiry.enquiryId || enquiry.id;
    const cost = editState.approvedQuote || editState.estimatedCost;
    const validityText = editState.validity
      ? `\n• Quotation Validity: ${editState.validity}`
      : "";

    const msg = `Namaste ${name}! Regarding your custom statue enquiry *${enqId}* at *The Stone Origin*:\n\n• Category: ${
      enquiry.requirementSummary?.statueCategory || "-"
    }\n• Subject: ${
      enquiry.requirementSummary?.subjectName || "-"
    }\n• Estimated / Approved Quote: ₹${cost || "To be discussed"}${validityText}\n\nPlease confirm if you would like to proceed so we can share delivery terms and advance payment details.`;

    window.open(
      `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
  };

  const filtered = enquiries.filter((item) => {
    if (statusFilter !== "All" && (item.status || "New") !== statusFilter) {
      return false;
    }
    const q = search.toLowerCase().trim();
    if (!q) return true;

    return (
      (item.enquiryId || "").toLowerCase().includes(q) ||
      (item.customerProfile?.fullName || "").toLowerCase().includes(q) ||
      (item.customerProfile?.mobileNumber || "").includes(q) ||
      (item.customerProfile?.whatsappNumber || "").includes(q) ||
      (item.customerProfile?.city || "").toLowerCase().includes(q) ||
      (item.requirementSummary?.statueCategory || "").toLowerCase().includes(q) ||
      (item.requirementSummary?.subjectName || "").toLowerCase().includes(q)
    );
  });

  const selectedEnquiry = enquiries.find((e) => e.id === selectedId) || null;

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
            Custom Statue Enquiries
          </h1>
          <p className="text-stone-500 text-xs sm:text-sm mt-1">
            Review customer reference images, prepare quotations, manage follow-ups, and respond on WhatsApp Business.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-72">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, name, phone, city..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 shadow-sm"
            />
          </div>

          <button
            type="button"
            onClick={fetchEnquiries}
            className="p-2.5 bg-white border border-stone-200 hover:border-amber-500 rounded-xl text-stone-700 hover:text-amber-700 transition-colors shadow-sm cursor-pointer"
            title="Refresh enquiries"
          >
            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Status Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 no-scrollbar">
        {["All", ...ENQUIRY_STATUSES].map((st) => {
          const count =
            st === "All"
              ? enquiries.length
              : enquiries.filter((e) => (e.status || "New") === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-all cursor-pointer ${
                statusFilter === st
                  ? "bg-stone-900 text-white border-stone-900"
                  : "bg-white text-stone-600 border-stone-200 hover:border-amber-400"
              }`}
            >
              {st} ({count})
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3 text-stone-400">
          <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
          <p className="text-sm">Loading custom enquiries...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-14 text-center">
          <FileText className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-stone-800 mb-1">
            No Custom Enquiries Found
          </h3>
          <p className="text-sm text-stone-500">
            Customer enquiries submitted from the Services page will appear here with all uploaded reference files.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Enquiry List */}
          <div className="lg:col-span-4 space-y-3 max-h-[78vh] overflow-y-auto pr-1">
            {filtered.map((item) => {
              const isSelected = selectedEnquiry?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectEnquiry(item)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? "bg-amber-50/60 border-amber-500 shadow-md"
                      : "bg-white border-stone-200 hover:border-stone-300 shadow-sm"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-xs font-bold text-stone-900 bg-stone-100 px-2.5 py-0.5 rounded-md">
                      {item.enquiryId || item.id.slice(0, 8)}
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${getStatusBadgeCls(
                        item.status || "New"
                      )}`}
                    >
                      {item.status || "New"}
                    </span>
                  </div>

                  <p className="font-serif font-bold text-stone-900 text-base truncate">
                    {item.customerProfile?.fullName || "Unnamed Customer"}
                  </p>
                  <p className="text-xs text-amber-700 font-medium truncate mt-0.5">
                    {item.requirementSummary?.statueCategory}
                    {item.requirementSummary?.subjectName
                      ? ` • ${item.requirementSummary.subjectName}`
                      : ""}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-stone-400 mt-3 pt-2 border-t border-stone-100">
                    <span>
                      {item.customerProfile?.city}, {item.customerProfile?.state}
                    </span>
                    <span>{formatTimestamp(item.createdAt)}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Column: Full Enquiry Details & CRM Controls */}
          {selectedEnquiry && (
            <div className="lg:col-span-8 bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
              {/* Top Action Header */}
              <div className="p-6 border-b border-stone-100 bg-stone-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-amber-800 bg-amber-100 px-3 py-1 rounded-lg">
                      {selectedEnquiry.enquiryId || selectedEnquiry.id}
                    </span>
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full border ${getStatusBadgeCls(
                        selectedEnquiry.status || "New"
                      )}`}
                    >
                      {selectedEnquiry.status || "New"}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 mt-2 flex items-center gap-1.5">
                    <Clock size={13} />
                    Submitted on {formatTimestamp(selectedEnquiry.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openWhatsAppFirstReply(selectedEnquiry)}
                    className="px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1DA851] text-white text-xs font-semibold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                  >
                    <MessageCircle size={15} />
                    <span>WhatsApp First Reply</span>
                  </button>

                  {(editState.estimatedCost || editState.approvedQuote) && (
                    <button
                      type="button"
                      onClick={() => openWhatsAppSendQuote(selectedEnquiry)}
                      className="px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-amber-600 text-white text-xs font-semibold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                    >
                      <MessageCircle size={15} />
                      <span>Send Quote on WhatsApp</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="p-6 space-y-8">
                {/* 1. Customer Profile */}
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-stone-500 mb-3 flex items-center gap-2">
                    <User size={15} className="text-amber-600" /> Customer Profile
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 bg-stone-50 p-4 rounded-xl border border-stone-100 text-sm">
                    <div>
                      <span className="text-[11px] text-stone-400 block">Full Name</span>
                      <span className="font-semibold text-stone-900">
                        {selectedEnquiry.customerProfile?.fullName}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-stone-400 block">Mobile</span>
                      <span className="font-semibold text-stone-900">
                        {selectedEnquiry.customerProfile?.mobileNumber}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-stone-400 block">WhatsApp</span>
                      <span className="font-semibold text-green-700">
                        {selectedEnquiry.customerProfile?.whatsappNumber}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-stone-400 block">Email</span>
                      <span className="text-stone-800 break-all">
                        {selectedEnquiry.customerProfile?.email || "Not provided"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-stone-400 block">Customer City / PIN</span>
                      <span className="text-stone-800">
                        {selectedEnquiry.customerProfile?.city},{" "}
                        {selectedEnquiry.customerProfile?.state} -{" "}
                        {selectedEnquiry.customerProfile?.pincode}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-stone-400 block">Contact Preference</span>
                      <span className="text-stone-800">
                        {selectedEnquiry.requirementSummary?.preferredContactMethod}
                        {selectedEnquiry.requirementSummary?.preferredContactTime
                          ? ` (${selectedEnquiry.requirementSummary.preferredContactTime})`
                          : ""}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2. Reference Files */}
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-stone-500 mb-3 flex items-center gap-2">
                    <ImageIcon size={15} className="text-amber-600" /> Reference Images & Files
                  </h3>
                  {Object.entries(selectedEnquiry.referenceFiles || {}).filter(([, url]) => Boolean(url)).length === 0 ? (
                    <p className="text-xs text-stone-400 italic">No reference files attached.</p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {Object.entries(selectedEnquiry.referenceFiles || {})
                        .filter(([, url]) => Boolean(url))
                        .map(([key, url]) => (
                          <a
                            key={key}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group relative rounded-xl overflow-hidden border border-stone-200 bg-stone-100 block"
                          >
                            <img
                              src={url}
                              alt={FILE_LABELS[key] || key}
                              className="w-full h-28 object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="p-2 bg-white border-t border-stone-100 flex items-center justify-between text-[11px] font-medium text-stone-700">
                              <span className="truncate">{FILE_LABELS[key] || key}</span>
                              <ExternalLink size={12} className="text-amber-600 shrink-0" />
                            </div>
                          </a>
                        ))}
                    </div>
                  )}
                </div>

                {/* 3. Full Requirement Summary */}
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-stone-500 mb-3 flex items-center gap-2">
                    <Layers size={15} className="text-amber-600" /> Requirement Summary
                  </h3>
                  <div className="bg-stone-50 p-4 rounded-xl border border-stone-100 space-y-4 text-sm">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      <div>
                        <span className="text-[11px] text-stone-400 block">Category</span>
                        <span className="font-semibold text-stone-900">
                          {selectedEnquiry.requirementSummary?.statueCategory}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-stone-400 block">Subject Name</span>
                        <span className="font-semibold text-stone-900">
                          {selectedEnquiry.requirementSummary?.subjectName || "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-stone-400 block">Placement</span>
                        <span className="text-stone-800">
                          {selectedEnquiry.requirementSummary?.placement || "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-stone-400 block">Height / Width / Depth</span>
                        <span className="text-stone-800 font-medium">
                          H: {selectedEnquiry.requirementSummary?.height} (
                          {selectedEnquiry.requirementSummary?.heightUnit}) | W:{" "}
                          {selectedEnquiry.requirementSummary?.width || "-"} | D:{" "}
                          {selectedEnquiry.requirementSummary?.depth || "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-stone-400 block">Pose / Detail / Base</span>
                        <span className="text-stone-800">
                          {selectedEnquiry.requirementSummary?.pose || "-"} /{" "}
                          {selectedEnquiry.requirementSummary?.designDetailLevel || "-"} / Base:{" "}
                          {selectedEnquiry.requirementSummary?.basePedestal || "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-stone-400 block">Quantity</span>
                        <span className="font-semibold text-stone-900">
                          {selectedEnquiry.requirementSummary?.quantity}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-stone-400 block">Material & Quality</span>
                        <span className="text-stone-800 font-medium">
                          {selectedEnquiry.requirementSummary?.preferredMaterial}
                          {selectedEnquiry.requirementSummary?.stonePreference
                            ? ` (${selectedEnquiry.requirementSummary.stonePreference})`
                            : ""}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-stone-400 block">Finish & Colour</span>
                        <span className="text-stone-800">
                          {selectedEnquiry.requirementSummary?.surfaceFinish || "-"} /{" "}
                          {selectedEnquiry.requirementSummary?.colourTreatment || "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-stone-400 block">Estimated Budget</span>
                        <span className="font-semibold text-amber-700">
                          {selectedEnquiry.requirementSummary?.estimatedBudget || "Not specified"}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-stone-400 block">Timeline / Target Date</span>
                        <span className="text-stone-800">
                          {selectedEnquiry.requirementSummary?.urgency || "-"}
                          {selectedEnquiry.requirementSummary?.requiredDeliveryDate
                            ? ` (${selectedEnquiry.requirementSummary.requiredDeliveryDate})`
                            : ""}
                        </span>
                      </div>
                      <div className="col-span-2">
                        <span className="text-[11px] text-stone-400 block flex items-center gap-1">
                          <MapPin size={11} /> Delivery Location & Installation
                        </span>
                        <span className="text-stone-800 font-medium">
                          {selectedEnquiry.requirementSummary?.deliveryCity},{" "}
                          {selectedEnquiry.requirementSummary?.deliveryState} -{" "}
                          {selectedEnquiry.requirementSummary?.deliveryPincode} (Install:{" "}
                          {selectedEnquiry.requirementSummary?.installationRequired || "Not specified"})
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-stone-200/70 space-y-2">
                      <div>
                        <span className="text-[11px] text-stone-400 block">Short Description</span>
                        <p className="text-stone-800 whitespace-pre-line">
                          {selectedEnquiry.requirementSummary?.shortDescription}
                        </p>
                      </div>
                      {selectedEnquiry.requirementSummary?.engravingRequired === "Yes" && (
                        <div>
                          <span className="text-[11px] text-stone-400 block">Engraving Text</span>
                          <p className="text-stone-900 font-medium bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200/60 inline-block mt-0.5">
                            {selectedEnquiry.requirementSummary.engravingText}
                          </p>
                        </div>
                      )}
                      {selectedEnquiry.requirementSummary?.specialElements && (
                        <div>
                          <span className="text-[11px] text-stone-400 block">Special Elements</span>
                          <p className="text-stone-800">
                            {selectedEnquiry.requirementSummary.specialElements}
                          </p>
                        </div>
                      )}
                      {selectedEnquiry.requirementSummary?.otherInstructions && (
                        <div>
                          <span className="text-[11px] text-stone-400 block">Other Instructions</span>
                          <p className="text-stone-800 whitespace-pre-line">
                            {selectedEnquiry.requirementSummary.otherInstructions}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 4. Internal Team Workflow: Status, Quotation, Follow-Up, Private Notes */}
                <form
                  onSubmit={handleSaveAdminUpdates}
                  className="bg-amber-50/30 border border-amber-200/70 rounded-2xl p-5 space-y-5"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-stone-800 flex items-center gap-2">
                      <Lock size={14} className="text-amber-600" /> Internal Workflow & Quotation
                    </h3>
                    {saveSuccess && (
                      <span className="text-xs font-semibold text-green-700 flex items-center gap-1">
                        <CheckCircle2 size={14} /> {saveSuccess}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Enquiry Status
                      </label>
                      <select
                        value={editState.status}
                        onChange={(e) =>
                          setEditState({ ...editState, status: e.target.value })
                        }
                        className="w-full bg-white border border-stone-200 rounded-xl py-2 px-3 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                      >
                        {ENQUIRY_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Estimated Cost (₹)
                      </label>
                      <input
                        type="text"
                        value={editState.estimatedCost}
                        onChange={(e) =>
                          setEditState({ ...editState, estimatedCost: e.target.value })
                        }
                        placeholder="e.g. 35,000"
                        className="w-full bg-white border border-stone-200 rounded-xl py-2 px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Approved Quote (₹)
                      </label>
                      <input
                        type="text"
                        value={editState.approvedQuote}
                        onChange={(e) =>
                          setEditState({ ...editState, approvedQuote: e.target.value })
                        }
                        placeholder="Final agreed quote"
                        className="w-full bg-white border border-stone-200 rounded-xl py-2 px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Quotation Status
                      </label>
                      <select
                        value={editState.quotationStatus}
                        onChange={(e) =>
                          setEditState({
                            ...editState,
                            quotationStatus: e.target.value,
                          })
                        }
                        className="w-full bg-white border border-stone-200 rounded-xl py-2 px-3 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                      >
                        {QUOTATION_STATUSES.map((qs) => (
                          <option key={qs} value={qs}>
                            {qs}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Quotation Validity
                      </label>
                      <input
                        type="text"
                        value={editState.validity}
                        onChange={(e) =>
                          setEditState({ ...editState, validity: e.target.value })
                        }
                        placeholder="e.g. 15 days / 20 Dec 2026"
                        className="w-full bg-white border border-stone-200 rounded-xl py-2 px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1 flex items-center gap-1">
                        <Calendar size={12} /> Next Follow-up Date
                      </label>
                      <input
                        type="date"
                        value={editState.nextFollowUpDate}
                        onChange={(e) =>
                          setEditState({
                            ...editState,
                            nextFollowUpDate: e.target.value,
                          })
                        }
                        className="w-full bg-white border border-stone-200 rounded-xl py-2 px-3 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                      />
                    </div>

                    <div className="sm:col-span-2 lg:col-span-3">
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Assigned Person
                      </label>
                      <input
                        type="text"
                        value={editState.assignedPerson}
                        onChange={(e) =>
                          setEditState({
                            ...editState,
                            assignedPerson: e.target.value,
                          })
                        }
                        placeholder="e.g. Amit / Master Sculptor Ramesh"
                        className="w-full bg-white border border-stone-200 rounded-xl py-2 px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                      />
                    </div>

                    <div className="sm:col-span-2 lg:col-span-3">
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Internal Team Notes (Private — Never Visible to Customer)
                      </label>
                      <textarea
                        rows={3}
                        value={editState.internalNotes}
                        onChange={(e) =>
                          setEditState({
                            ...editState,
                            internalNotes: e.target.value,
                          })
                        }
                        placeholder="Artisan material cost notes, carving hours estimate, discussion log..."
                        className="w-full bg-white border border-stone-200 rounded-xl py-2.5 px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 resize-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-6 py-2.5 rounded-xl bg-stone-900 hover:bg-amber-600 text-white text-sm font-medium flex items-center gap-2 transition-colors shadow-sm disabled:opacity-70 cursor-pointer"
                    >
                      {saving ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Save size={16} />
                      )}
                      <span>{saving ? "Saving..." : "Save Enquiry Changes"}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
