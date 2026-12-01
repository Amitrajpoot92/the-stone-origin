"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  getAllServices,
  addService,
  updateService,
  deleteService,
  slugifyServiceHeading,
} from "@/lib/service-helpers";
import {
  Loader2,
  Plus,
  CheckCircle2,
  Image as ImageIcon,
  Pencil,
  Trash2,
  X,
  ExternalLink,
  Sparkles,
} from "lucide-react";

const INITIAL_FORM = {
  heading: "",
  tagline: "",
  description: "",
};

export default function AdminServicesPage() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [existingImageUrl, setExistingImageUrl] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [error, setError] = useState(null);

  const fetchServices = async () => {
    setLoading(true);
    const { services: data, error: fetchError } = await getAllServices();
    if (fetchError) {
      setError("Failed to load services: " + fetchError);
    } else {
      setServices(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
      setError(null);
    }
  };

  const resetForm = () => {
    setFormData(INITIAL_FORM);
    setEditingId(null);
    setExistingImageUrl("");
    setImageFile(null);
    setImagePreview(null);
    setError(null);
  };

  const handleEdit = (service) => {
    setEditingId(service.id);
    setFormData({
      heading: service.heading || "",
      tagline: service.tagline || "",
      description: service.description || "",
    });
    setExistingImageUrl(service.imageUrl || "");
    setImagePreview(service.imageUrl || null);
    setImageFile(null);
    setError(null);
    setSuccessMsg("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (service) => {
    if (!window.confirm(`Are you sure you want to delete "${service.heading}"?`)) {
      return;
    }
    setDeletingId(service.id);
    setError(null);
    const { error: delError } = await deleteService(service.id);
    if (delError) {
      setError("Failed to delete service: " + delError);
    } else {
      if (editingId === service.id) {
        resetForm();
      }
      setSuccessMsg("Service deleted successfully!");
      await fetchServices();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("services-updated"));
      }
      setTimeout(() => setSuccessMsg(""), 3000);
    }
    setDeletingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setSuccessMsg("");

    const trimmedHeading = formData.heading.trim();
    const trimmedDesc = formData.description.trim();

    if (!trimmedHeading) {
      setError("Service Heading is required.");
      setIsSubmitting(false);
      return;
    }

    if (!trimmedDesc) {
      setError("Service Description is required.");
      setIsSubmitting(false);
      return;
    }

    if (!editingId && !imageFile) {
      setError("Please upload a photo for this service.");
      setIsSubmitting(false);
      return;
    }

    try {
      let imageUrl = existingImageUrl;

      // Upload new photo to ImageKit if selected
      if (imageFile) {
        const uploadData = new FormData();
        uploadData.append("file", imageFile);

        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: uploadData,
        });

        if (!uploadRes.ok) {
          throw new Error("Failed to upload service photo.");
        }

        const resData = await uploadRes.json();
        imageUrl = resData.url;
      }

      const payload = {
        heading: trimmedHeading,
        tagline: formData.tagline.trim(),
        description: trimmedDesc,
        imageUrl,
        slug: slugifyServiceHeading(trimmedHeading),
      };

      if (editingId) {
        const { error: updateErr } = await updateService(editingId, payload);
        if (updateErr) throw new Error(updateErr);
        setSuccessMsg("Service updated! Changes are live in Navbar & Services page.");
      } else {
        const { error: addErr } = await addService(payload);
        if (addErr) throw new Error(addErr);
        setSuccessMsg("New service added! Heading is now live in Navbar dropdown.");
      }

      resetForm();
      await fetchServices();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("services-updated"));
      }
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    }

    setIsSubmitting(false);
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
            Manage Services
          </h1>
          <p className="text-stone-500 text-sm mt-1">
            Jo bhi services aap yahan add karenge, unki heading automatically Navbar ke Services dropdown aur Services page sections me dikhegi.
          </p>
        </div>
        <Link
          href="/services"
          target="_blank"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-stone-200 hover:border-amber-500 text-stone-700 hover:text-amber-700 rounded-xl text-sm font-medium transition-colors shadow-sm shrink-0"
        >
          <span>View Live Services Page</span>
          <ExternalLink size={15} />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Add / Edit Service Form */}
        <div className="lg:col-span-5">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200 sticky top-24">
            <div className="flex items-center justify-between mb-6 border-b border-stone-100 pb-4">
              <h2 className="text-xl font-serif font-bold text-stone-900">
                {editingId ? "Edit Service" : "Add New Service"}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-stone-500 hover:text-stone-900 flex items-center gap-1 bg-stone-100 px-2.5 py-1 rounded-lg"
                >
                  <X size={14} /> Cancel Edit
                </button>
              )}
            </div>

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
              <div className="space-y-2">
                <label className="text-sm font-medium text-stone-700 block">
                  Service Heading (Dropdown Title) *
                </label>
                <input
                  type="text"
                  name="heading"
                  value={formData.heading}
                  onChange={handleChange}
                  placeholder="e.g. Custom Idol Carving"
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl py-2.5 px-4 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
                />
                {formData.heading.trim() && (
                  <p className="text-[11px] text-stone-400">
                    Section Link: <span className="font-mono text-amber-700">/services#{slugifyServiceHeading(formData.heading)}</span>
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-stone-700 block">
                  Short Tagline / Badge <span className="text-stone-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  name="tagline"
                  value={formData.tagline}
                  onChange={handleChange}
                  placeholder="e.g. Bespoke Craftsmanship"
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl py-2.5 px-4 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-stone-700 block">
                  Service Photo {editingId ? "(Optional to replace)" : "*"}
                </label>
                <div className="flex items-center gap-4">
                  <div className="w-24 h-24 bg-stone-100 rounded-xl border border-stone-200 flex items-center justify-center overflow-hidden relative shrink-0">
                    {imagePreview ? (
                      <Image src={imagePreview} alt="Service Preview" fill className="object-cover" />
                    ) : (
                      <ImageIcon className="text-stone-300 w-7 h-7" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="w-full text-xs sm:text-sm text-stone-500 file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-amber-50 file:text-amber-700 hover:file:bg-amber-100 transition-colors cursor-pointer"
                    />
                    <p className="text-[11px] text-stone-400 mt-1.5">
                      High-resolution horizontal or square image recommended.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-stone-700 block">
                  Service Description *
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={5}
                  placeholder="Explain what this service includes, stone options, timelines, and how customers benefit..."
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl py-3 px-4 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-stone-900 hover:bg-amber-600 text-white rounded-xl py-3.5 font-medium flex items-center justify-center gap-2 transition-colors shadow-lg shadow-stone-900/10 disabled:opacity-70"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>{editingId ? "Updating Service..." : "Saving Service..."}</span>
                  </>
                ) : (
                  <>
                    {editingId ? <CheckCircle2 size={18} /> : <Plus size={18} />}
                    <span>{editingId ? "Update Service" : "Publish Service"}</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Services List */}
        <div className="lg:col-span-7">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200">
            <div className="flex items-center justify-between mb-6 border-b border-stone-100 pb-4">
              <div className="flex items-center gap-2.5">
                <Sparkles size={20} className="text-amber-600" />
                <h2 className="text-xl font-serif font-bold text-stone-900">
                  Active Services ({services.length})
                </h2>
              </div>
              <span className="text-xs text-stone-400">Synced with Navbar Dropdown</span>
            </div>

            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-stone-400">
                <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
                <p className="text-sm">Loading services...</p>
              </div>
            ) : services.length === 0 ? (
              <div className="py-16 text-center bg-stone-50 rounded-2xl border border-dashed border-stone-200 px-6">
                <Sparkles className="w-10 h-10 text-stone-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-stone-800 mb-1">No Services Added Yet</h3>
                <p className="text-sm text-stone-500 max-w-sm mx-auto">
                  Left side form se apni pehli service add karein. Add hote hi wo Navbar ke Services dropdown aur Services page par dikhne lagegi.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {services.map((service, index) => (
                  <div
                    key={service.id}
                    className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row gap-4 ${
                      editingId === service.id
                        ? "border-amber-500 bg-amber-50/30"
                        : "border-stone-200 bg-stone-50/50 hover:bg-white hover:shadow-md"
                    }`}
                  >
                    <div className="w-full sm:w-32 h-40 sm:h-28 rounded-xl overflow-hidden bg-stone-200 relative shrink-0 border border-stone-200">
                      {service.imageUrl ? (
                        <Image
                          src={service.imageUrl}
                          alt={service.heading}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-stone-400">
                          <ImageIcon size={24} />
                        </div>
                      )}
                      <span className="absolute top-2 left-2 bg-stone-900/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                        #{index + 1}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        {service.tagline && (
                          <span className="inline-block text-[10px] font-semibold uppercase tracking-widest text-amber-700 bg-amber-100/80 px-2.5 py-0.5 rounded-full mb-1.5">
                            {service.tagline}
                          </span>
                        )}
                        <h3 className="text-lg font-serif font-bold text-stone-900 truncate">
                          {service.heading}
                        </h3>
                        <p className="text-sm text-stone-600 line-clamp-2 mt-1 leading-relaxed">
                          {service.description}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-stone-200/70">
                        <Link
                          href={`/services#${service.slug || service.id}`}
                          target="_blank"
                          className="text-xs font-medium text-amber-700 hover:text-amber-800 inline-flex items-center gap-1"
                        >
                          <span>Preview Section</span>
                          <ExternalLink size={12} />
                        </Link>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleEdit(service)}
                            className="px-3 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-amber-500 text-stone-700 hover:text-amber-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                          >
                            <Pencil size={13} />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(service)}
                            disabled={deletingId === service.id}
                            className="px-3 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-red-300 hover:bg-red-50 text-red-600 text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                          >
                            {deletingId === service.id ? (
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
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
