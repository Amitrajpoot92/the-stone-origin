"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  Image as ImageIcon,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  CheckCircle2,
  X,
  Upload,
  ExternalLink,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
} from "lucide-react";
import {
  getAllVlogs,
  addVlog,
  updateVlog,
  deleteVlog,
  MAX_VLOGS,
  VLOG_CATEGORIES,
} from "@/lib/vlog-helpers";

const INITIAL_FORM = {
  title: "",
  category: "Carving Process",
  description: "",
};

export default function AdminVlogsPage() {
  const [vlogs, setVlogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editingVlog, setEditingVlog] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  // Each item: { url?: string, file?: File, previewUrl: string }
  const [imageItems, setImageItems] = useState([]);

  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [error, setError] = useState("");

  const formCardRef = useRef(null);
  const titleInputRef = useRef(null);

  const fetchVlogs = async () => {
    setLoading(true);
    const { vlogs: list, error: fetchErr } = await getAllVlogs();
    if (fetchErr) {
      setError("Failed to load vlogs: " + fetchErr);
    } else {
      setVlogs(list);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchVlogs();
  }, []);

  const resetForm = () => {
    setEditingVlog(null);
    setFormData(INITIAL_FORM);
    setImageItems([]);
    setError("");
    setSubmitStatus("");
  };

  const handleEditClick = (vlog) => {
    const existingUrls =
      Array.isArray(vlog.images) && vlog.images.length > 0
        ? vlog.images
        : vlog.imageUrl
        ? [vlog.imageUrl]
        : vlog.thumbnailUrl
        ? [vlog.thumbnailUrl]
        : [];

    setEditingVlog(vlog);
    setFormData({
      title: vlog.title || "",
      category: vlog.category || "Carving Process",
      description: vlog.description || "",
    });
    setImageItems(
      existingUrls.map((url) => ({
        url,
        previewUrl: url,
      }))
    );
    setError("");
    setSuccessMsg("");

    if (formCardRef.current) {
      formCardRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    setTimeout(() => {
      titleInputRef.current?.focus();
    }, 350);
  };

  const handleDelete = async (vlog) => {
    if (!window.confirm(`Are you sure you want to delete "${vlog.title}"?`)) {
      return;
    }
    setDeletingId(vlog.id);
    setError("");
    const { error: delErr } = await deleteVlog(vlog.id);
    if (delErr) {
      setError("Failed to delete vlog: " + delErr);
    } else {
      if (editingVlog?.id === vlog.id) resetForm();
      setSuccessMsg("Vlog deleted successfully!");
      await fetchVlogs();
      setTimeout(() => setSuccessMsg(""), 3000);
    }
    setDeletingId(null);
  };

  const handleImagesSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validImages = files.filter((f) => f.type.startsWith("image/"));
    if (validImages.length === 0) {
      setError("Please select valid image files (JPG, PNG, WEBP).");
      return;
    }

    const newItems = validImages.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setImageItems((prev) => [...prev, ...newItems]);
    setError("");
    e.target.value = "";
  };

  const removeImageItem = (index) => {
    setImageItems((prev) => prev.filter((_, i) => i !== index));
  };

  const moveImage = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= imageItems.length) return;
    setImageItems((prev) => {
      const next = [...prev];
      const temp = next[target];
      next[target] = next[index];
      next[index] = temp;
      return next;
    });
  };

  const uploadSingleImage = async (file) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || "Image upload failed.");
    }
    const data = await res.json();
    return data.url;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccessMsg("");

    const trimmedTitle = formData.title.trim();
    const trimmedDesc = formData.description.trim();

    if (!trimmedTitle) {
      setError("Vlog Title is required.");
      setSubmitting(false);
      return;
    }

    if (imageItems.length === 0) {
      setError("Please upload at least one image for this vlog.");
      setSubmitting(false);
      return;
    }

    if (!trimmedDesc) {
      setError("Vlog Description is required.");
      setSubmitting(false);
      return;
    }

    try {
      const uploadedUrls = [];
      let uploadIndex = 0;
      const newFilesCount = imageItems.filter((item) => item.file).length;

      for (const item of imageItems) {
        if (item.file) {
          uploadIndex++;
          setSubmitStatus(`Uploading image ${uploadIndex} of ${newFilesCount}...`);
          const url = await uploadSingleImage(item.file);
          uploadedUrls.push(url);
        } else if (item.url) {
          uploadedUrls.push(item.url);
        }
      }

      const payload = {
        title: trimmedTitle,
        category: formData.category,
        description: trimmedDesc,
        imageUrl: uploadedUrls[0],
        images: uploadedUrls,
      };

      setSubmitStatus(editingVlog ? "Updating vlog..." : "Publishing vlog...");

      if (editingVlog) {
        const { error: updErr } = await updateVlog(editingVlog.id, payload);
        if (updErr) throw new Error(updErr);
        setSuccessMsg("Vlog updated successfully!");
      } else {
        const { deletedCount, error: addErr } = await addVlog(payload);
        if (addErr) throw new Error(addErr);
        setSuccessMsg(
          deletedCount > 0
            ? `Vlog published! Oldest ${deletedCount} vlog automatically deleted to keep latest ${MAX_VLOGS}.`
            : "Vlog published successfully!"
        );
      }

      resetForm();
      await fetchVlogs();
      setTimeout(() => setSuccessMsg(""), 4500);
    } catch (err) {
      setError(err.message || "Could not save vlog.");
    } finally {
      setSubmitting(false);
      setSubmitStatus("");
    }
  };

  const formatDate = (ts) => {
    if (!ts) return "Just now";
    const ms = ts.toMillis ? ts.toMillis() : ts.seconds ? ts.seconds * 1000 : 0;
    if (!ms) return "Just now";
    return format(new Date(ms), "dd MMM yyyy, hh:mm a");
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
            Manage Studio Vlogs
          </h1>
          <p className="text-stone-500 text-sm mt-1">
            Photo-based studio stories! Maximum <strong>{MAX_VLOGS} vlogs</strong> live rehte hain — 20 ke baad naya upload karne par sabse purana (#1) vlog automatically delete ho jayega.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span
            className={`px-4 py-2 rounded-xl text-xs font-bold border ${
              vlogs.length >= MAX_VLOGS
                ? "bg-amber-50 text-amber-800 border-amber-300"
                : "bg-white text-stone-700 border-stone-200"
            }`}
          >
            {vlogs.length} / {MAX_VLOGS} Vlogs Active
          </span>

          <Link
            href="/vlogs"
            target="_blank"
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-stone-200 hover:border-amber-500 text-stone-700 hover:text-amber-700 rounded-xl text-xs sm:text-sm font-medium transition-colors shadow-sm"
          >
            <span>View Public Vlogs</span>
            <ExternalLink size={14} />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Create / Edit Vlog Form */}
        <div className="lg:col-span-5 scroll-mt-24" ref={formCardRef}>
          <div
            className={`bg-white p-6 rounded-2xl shadow-sm border sticky top-24 transition-colors ${
              editingVlog
                ? "border-amber-500 ring-2 ring-amber-500/10"
                : "border-stone-200"
            }`}
          >
            <div className="flex items-center justify-between mb-6 border-b border-stone-100 pb-4">
              <h2 className="text-xl font-serif font-bold text-stone-900">
                {editingVlog ? "Edit Vlog" : "Upload New Vlog"}
              </h2>
              {editingVlog && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 px-2.5 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                >
                  <X size={14} /> Cancel
                </button>
              )}
            </div>

            {!editingVlog && vlogs.length >= MAX_VLOGS && (
              <div className="mb-5 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs flex items-start gap-2.5">
                <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                <span>
                  20/20 vlog limit full hai. Naya vlog upload karne par sabse purana vlog automatically delete ho jayega aur naye 20 hi rahenge.
                </span>
              </div>
            )}

            {successMsg && (
              <div className="mb-5 p-4 bg-green-50 text-green-700 rounded-xl flex items-center gap-3 border border-green-100 text-sm">
                <CheckCircle2 size={18} className="shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {error && (
              <div className="mb-5 p-4 bg-red-50 text-red-600 rounded-xl border border-red-100 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="text-sm font-medium text-stone-700 block mb-1.5">
                  Vlog Title *
                </label>
                <input
                  ref={titleInputRef}
                  type="text"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, title: e.target.value }))
                  }
                  placeholder="e.g. Carving a 5ft Makrana Ganesha Idol"
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl py-2.5 px-4 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-stone-700 block mb-1.5">
                  Category Tag
                </label>
                <select
                  value={formData.category}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, category: e.target.value }))
                  }
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl py-2.5 px-4 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                >
                  {VLOG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Images Upload */}
              <div>
                <label className="text-sm font-medium text-stone-700 block mb-2">
                  Vlog Images * <span className="text-stone-400 font-normal">(1 or multiple photos)</span>
                </label>

                <div className="flex flex-wrap gap-3 mb-2">
                  {imageItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="relative w-24 h-24 rounded-xl overflow-hidden bg-stone-100 border border-stone-200 group shrink-0"
                    >
                      <img
                        src={item.previewUrl}
                        alt={`Vlog image ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      {idx === 0 && (
                        <span className="absolute top-1 left-1 bg-amber-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                          Cover
                        </span>
                      )}
                      <div className="absolute inset-0 bg-stone-900/45 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-1.5">
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => removeImageItem(idx)}
                            className="bg-white/90 text-red-600 rounded-full p-1 hover:bg-red-50 cursor-pointer"
                          >
                            <X size={12} />
                          </button>
                        </div>
                        <div className="flex justify-between">
                          <button
                            type="button"
                            onClick={() => moveImage(idx, -1)}
                            disabled={idx === 0}
                            className="bg-white/90 text-stone-700 rounded-full p-1 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowLeft size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveImage(idx, 1)}
                            disabled={idx === imageItems.length - 1}
                            className="bg-white/90 text-stone-700 rounded-full p-1 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowRight size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  <label className="w-24 h-24 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/40 hover:bg-amber-50 flex flex-col items-center justify-center cursor-pointer transition-colors text-center p-2 shrink-0">
                    <Upload size={20} className="text-amber-600 mb-1" />
                    <span className="text-[11px] font-medium text-amber-800 leading-tight">
                      Add Photos
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImagesSelect}
                      className="hidden"
                    />
                  </label>
                </div>
                <p className="text-[11px] text-stone-400">
                  First image is shown as the main cover photo. Use arrows on hover to reorder.
                </p>
              </div>

              <div>
                <label className="text-sm font-medium text-stone-700 block mb-1.5">
                  Story / Description *
                </label>
                <textarea
                  rows={4}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Share the story, stone quality, carving progress, or workshop highlights..."
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl py-2.5 px-4 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-stone-900 hover:bg-amber-600 text-white rounded-xl py-3.5 font-medium flex items-center justify-center gap-2 transition-colors shadow-lg shadow-stone-900/10 disabled:opacity-70 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>{submitStatus || "Saving..."}</span>
                  </>
                ) : editingVlog ? (
                  <>
                    <CheckCircle2 size={18} />
                    <span>Update Vlog</span>
                  </>
                ) : (
                  <>
                    <Plus size={18} />
                    <span>Publish Vlog</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Published Vlogs List */}
        <div className="lg:col-span-7">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200">
            <div className="flex items-center justify-between mb-6 border-b border-stone-100 pb-4">
              <div className="flex items-center gap-2.5">
                <Camera size={20} className="text-amber-600" />
                <h2 className="text-xl font-serif font-bold text-stone-900">
                  Published Vlogs ({vlogs.length}/{MAX_VLOGS})
                </h2>
              </div>
              <span className="text-xs text-stone-400">Newest First</span>
            </div>

            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-stone-400">
                <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
                <p className="text-sm">Loading vlogs...</p>
              </div>
            ) : vlogs.length === 0 ? (
              <div className="py-16 text-center bg-stone-50 rounded-2xl border border-dashed border-stone-200 px-6">
                <ImageIcon className="w-10 h-10 text-stone-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-stone-800 mb-1">
                  No Vlogs Uploaded Yet
                </h3>
                <p className="text-sm text-stone-500 max-w-sm mx-auto">
                  Left form se apna pehla workshop/carving photo vlog upload karein. Website par latest 20 vlogs showcase honge.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {vlogs.map((vlog, index) => {
                  const isOldestNextToDelete =
                    vlogs.length >= MAX_VLOGS && index === vlogs.length - 1;
                  const isEditingThis = editingVlog?.id === vlog.id;
                  const coverUrl =
                    vlog.imageUrl ||
                    (Array.isArray(vlog.images) && vlog.images[0]) ||
                    vlog.thumbnailUrl ||
                    "";
                  const photoCount = Array.isArray(vlog.images)
                    ? vlog.images.length
                    : coverUrl
                    ? 1
                    : 0;

                  return (
                    <div
                      key={vlog.id}
                      className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row gap-4 ${
                        isEditingThis
                          ? "border-amber-500 bg-amber-50/30"
                          : "border-stone-200 bg-stone-50/50 hover:bg-white hover:shadow-md"
                      }`}
                    >
                      <div className="w-full sm:w-44 h-36 sm:h-28 rounded-xl overflow-hidden bg-stone-200 relative shrink-0 border border-stone-200 flex items-center justify-center">
                        {coverUrl ? (
                          <img
                            src={coverUrl}
                            alt={vlog.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="text-stone-400 w-7 h-7" />
                        )}

                        <span className="absolute top-2 left-2 bg-stone-900/85 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                          #{index + 1}
                        </span>

                        {photoCount > 1 && (
                          <span className="absolute bottom-2 right-2 bg-black/75 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">
                            {photoCount} photos
                          </span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span className="text-[10px] font-semibold uppercase tracking-widest text-amber-700 bg-amber-100/80 px-2.5 py-0.5 rounded-full">
                              {vlog.category || "Studio Vlog"}
                            </span>
                            {isOldestNextToDelete && (
                              <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">
                                Oldest (Auto-deletes next)
                              </span>
                            )}
                          </div>

                          <h3 className="text-base sm:text-lg font-serif font-bold text-stone-900 truncate">
                            {vlog.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-stone-600 line-clamp-2 mt-1">
                            {vlog.description}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-stone-200/70">
                          <span className="text-[11px] text-stone-400">
                            {formatDate(vlog.createdAt)}
                          </span>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleEditClick(vlog)}
                              className="px-3 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-amber-500 text-stone-700 hover:text-amber-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Pencil size={13} />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDelete(vlog)}
                              disabled={deletingId === vlog.id}
                              className="px-3 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-red-300 hover:bg-red-50 text-red-600 text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                            >
                              {deletingId === vlog.id ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <Trash2 size={13} />
                              )}
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
