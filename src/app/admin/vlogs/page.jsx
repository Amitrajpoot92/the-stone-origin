"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  Video,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  CheckCircle2,
  X,
  Upload,
  Link2,
  ExternalLink,
  AlertTriangle,
  Image as ImageIcon,
  Play,
} from "lucide-react";
import {
  getAllVlogs,
  addVlog,
  updateVlog,
  deleteVlog,
  extractYouTubeId,
  getYouTubeThumbnail,
  MAX_VLOGS,
  VLOG_CATEGORIES,
} from "@/lib/vlog-helpers";

const INITIAL_FORM = {
  title: "",
  category: "Carving Process",
  description: "",
  videoSource: "upload", // "upload" | "url"
  videoUrl: "",
  thumbnailUrl: "",
};

export default function AdminVlogsPage() {
  const [vlogs, setVlogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editingVlog, setEditingVlog] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState("");
  const [thumbFile, setThumbFile] = useState(null);
  const [thumbPreviewUrl, setThumbPreviewUrl] = useState("");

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
    setVideoFile(null);
    setVideoPreviewUrl("");
    setThumbFile(null);
    setThumbPreviewUrl("");
    setError("");
    setSubmitStatus("");
  };

  const handleEditClick = (vlog) => {
    const isYtOrExternal =
      vlog.videoSource === "url" || Boolean(extractYouTubeId(vlog.videoUrl));

    setEditingVlog(vlog);
    setFormData({
      title: vlog.title || "",
      category: vlog.category || "Carving Process",
      description: vlog.description || "",
      videoSource: isYtOrExternal ? "url" : "upload",
      videoUrl: vlog.videoUrl || "",
      thumbnailUrl: vlog.thumbnailUrl || "",
    });
    setVideoFile(null);
    setVideoPreviewUrl(vlog.videoUrl || "");
    setThumbFile(null);
    setThumbPreviewUrl(vlog.thumbnailUrl || "");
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

  const handleVideoFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      setError("Please select a valid video file (MP4, WebM, MOV).");
      return;
    }
    setVideoFile(file);
    setVideoPreviewUrl(URL.createObjectURL(file));
    setError("");
  };

  const handleThumbSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file for the thumbnail.");
      return;
    }
    setThumbFile(file);
    setThumbPreviewUrl(URL.createObjectURL(file));
    setError("");
  };

  const uploadMediaFile = async (file) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || "File upload failed.");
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

    if (!trimmedDesc) {
      setError("Vlog Description is required.");
      setSubmitting(false);
      return;
    }

    if (formData.videoSource === "upload" && !videoFile && !formData.videoUrl) {
      setError("Please upload a video file.");
      setSubmitting(false);
      return;
    }

    if (formData.videoSource === "url" && !formData.videoUrl.trim()) {
      setError("Please enter a YouTube or video URL.");
      setSubmitting(false);
      return;
    }

    try {
      let finalVideoUrl = formData.videoUrl.trim();
      let finalThumbUrl = formData.thumbnailUrl.trim();

      if (formData.videoSource === "upload" && videoFile) {
        setSubmitStatus("Uploading video...");
        finalVideoUrl = await uploadMediaFile(videoFile);
      }

      if (thumbFile) {
        setSubmitStatus("Uploading cover thumbnail...");
        finalThumbUrl = await uploadMediaFile(thumbFile);
      } else if (!finalThumbUrl && formData.videoSource === "url") {
        finalThumbUrl = getYouTubeThumbnail(finalVideoUrl);
      }

      const ytId = extractYouTubeId(finalVideoUrl);
      const payload = {
        title: trimmedTitle,
        category: formData.category,
        description: trimmedDesc,
        videoSource: formData.videoSource,
        videoType: ytId ? "youtube" : "video",
        videoUrl: finalVideoUrl,
        thumbnailUrl: finalThumbUrl,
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

  const ytPreviewId =
    formData.videoSource === "url" ? extractYouTubeId(formData.videoUrl) : null;

  return (
    <div className="max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
            Manage Studio Vlogs
          </h1>
          <p className="text-stone-500 text-sm mt-1">
            Maximum <strong>{MAX_VLOGS} vlogs</strong> live rehte hain. 20 ke baad naya vlog upload karne par sabse purana (#1) vlog automatically delete ho jayega.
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

              {/* Video Source Switch */}
              <div>
                <label className="text-sm font-medium text-stone-700 block mb-2">
                  Video Source *
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-stone-100 rounded-xl mb-3">
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((p) => ({ ...p, videoSource: "upload" }))
                    }
                    className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      formData.videoSource === "upload"
                        ? "bg-white text-stone-900 shadow-sm"
                        : "text-stone-500 hover:text-stone-800"
                    }`}
                  >
                    <Upload size={14} /> Upload File
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((p) => ({ ...p, videoSource: "url" }))
                    }
                    className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      formData.videoSource === "url"
                        ? "bg-white text-stone-900 shadow-sm"
                        : "text-stone-500 hover:text-stone-800"
                    }`}
                  >
                    <Link2 size={14} /> YouTube / URL
                  </button>
                </div>

                {formData.videoSource === "upload" ? (
                  <div className="space-y-3">
                    <label className="block border-2 border-dashed border-stone-300 hover:border-amber-500 rounded-xl p-4 text-center cursor-pointer bg-stone-50/50 hover:bg-amber-50/30 transition-colors">
                      <Video size={22} className="text-amber-600 mx-auto mb-1.5" />
                      <span className="text-xs font-medium text-stone-700 block">
                        {videoFile
                          ? videoFile.name
                          : editingVlog
                          ? "Choose new video (optional to replace)"
                          : "Choose Video File (MP4, WebM, MOV)"}
                      </span>
                      <input
                        type="file"
                        accept="video/*"
                        onChange={handleVideoFileSelect}
                        className="hidden"
                      />
                    </label>

                    {videoPreviewUrl && (
                      <div className="rounded-xl overflow-hidden bg-black border border-stone-200 aspect-video">
                        <video
                          src={videoPreviewUrl}
                          controls
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <input
                      type="url"
                      value={formData.videoUrl}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, videoUrl: e.target.value }))
                      }
                      placeholder="https://youtube.com/watch?v=... or direct .mp4 URL"
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl py-2.5 px-4 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                    />

                    {ytPreviewId && (
                      <div className="rounded-xl overflow-hidden bg-black border border-stone-200 aspect-video">
                        <iframe
                          src={`https://www.youtube.com/embed/${ytPreviewId}`}
                          title="YouTube Preview"
                          allowFullScreen
                          className="w-full h-full"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Cover Thumbnail */}
              <div>
                <label className="text-sm font-medium text-stone-700 block mb-1.5">
                  Cover Thumbnail <span className="text-stone-400 font-normal">(Optional)</span>
                </label>
                <div className="flex items-center gap-4">
                  <div className="w-24 h-16 bg-stone-100 rounded-xl border border-stone-200 flex items-center justify-center overflow-hidden relative shrink-0">
                    {thumbPreviewUrl ||
                    (formData.videoSource === "url" &&
                      getYouTubeThumbnail(formData.videoUrl)) ? (
                      <img
                        src={
                          thumbPreviewUrl ||
                          getYouTubeThumbnail(formData.videoUrl)
                        }
                        alt="Thumbnail preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="text-stone-300 w-6 h-6" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleThumbSelect}
                      className="w-full text-xs text-stone-500 file:mr-3 file:py-2 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-amber-50 file:text-amber-700 hover:file:bg-amber-100 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-stone-700 block mb-1.5">
                  Description *
                </label>
                <textarea
                  rows={4}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Share the story, stone quality, carving technique, or temple highlights shown in this vlog..."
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
                <Video size={20} className="text-amber-600" />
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
                <Video className="w-10 h-10 text-stone-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-stone-800 mb-1">
                  No Vlogs Uploaded Yet
                </h3>
                <p className="text-sm text-stone-500 max-w-sm mx-auto">
                  Left form se apna pehla workshop/carving vlog upload karein. Website par latest 20 vlogs showcase honge.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {vlogs.map((vlog, index) => {
                  const isOldestNextToDelete =
                    vlogs.length >= MAX_VLOGS && index === vlogs.length - 1;
                  const isEditingThis = editingVlog?.id === vlog.id;
                  const previewThumb =
                    vlog.thumbnailUrl || getYouTubeThumbnail(vlog.videoUrl);

                  return (
                    <div
                      key={vlog.id}
                      className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row gap-4 ${
                        isEditingThis
                          ? "border-amber-500 bg-amber-50/30"
                          : "border-stone-200 bg-stone-50/50 hover:bg-white hover:shadow-md"
                      }`}
                    >
                      <div className="w-full sm:w-44 h-36 sm:h-28 rounded-xl overflow-hidden bg-stone-900 relative shrink-0 border border-stone-200 flex items-center justify-center">
                        {previewThumb ? (
                          <img
                            src={previewThumb}
                            alt={vlog.title}
                            className="w-full h-full object-cover opacity-85"
                          />
                        ) : vlog.videoUrl && vlog.videoType !== "youtube" ? (
                          <video
                            src={vlog.videoUrl}
                            className="w-full h-full object-cover opacity-80"
                            muted
                          />
                        ) : null}

                        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                          <div className="w-9 h-9 rounded-full bg-white/90 text-stone-900 flex items-center justify-center shadow">
                            <Play size={15} className="ml-0.5" />
                          </div>
                        </div>

                        <span className="absolute top-2 left-2 bg-stone-900/85 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                          #{index + 1}
                        </span>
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
