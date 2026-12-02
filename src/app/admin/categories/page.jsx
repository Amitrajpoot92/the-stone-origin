"use client";

import React, { useEffect, useState, useRef } from "react";
import Image from "next/image";
import {
  addCategory,
  updateCategory,
  getAllCategories,
} from "@/lib/product-helpers";
import {
  Loader2,
  Plus,
  CheckCircle2,
  Image as ImageIcon,
  Pencil,
  X,
} from "lucide-react";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [error, setError] = useState(null);

  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    type: "main",
    parentId: "",
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const formCardRef = useRef(null);
  const titleInputRef = useRef(null);

  const mainCategories = categories.filter((c) => c.type === "main" || !c.type);

  const fetchCategories = async () => {
    setLoading(true);
    const { categories: list, error: fetchError } = await getAllCategories();
    if (!fetchError) {
      setCategories(list);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
  };

  const resetForm = () => {
    setEditingCategory(null);
    setFormData({ title: "", type: "main", parentId: "" });
    setImageFile(null);
    setImagePreview(null);
    setError(null);
  };

  const handleEditClick = (cat) => {
    setEditingCategory(cat);
    setFormData({
      title: cat.title || "",
      type: cat.type === "sub" || cat.parentId ? "sub" : "main",
      parentId: cat.parentId || "",
    });
    setImageFile(null);
    setImagePreview(cat.image || null);
    setError(null);
    setSuccessMsg("");

    // Jump directly to the Create / Edit Category screen
    if (formCardRef.current) {
      formCardRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    setTimeout(() => {
      titleInputRef.current?.focus();
    }, 350);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setSuccessMsg("");

    const trimmedTitle = formData.title.trim();

    if (!trimmedTitle) {
      setError("Category Title is required.");
      setIsSubmitting(false);
      return;
    }

    if (formData.type === "sub" && !editingCategory && !imageFile) {
      setError("An Image File is required for Sub Categories.");
      setIsSubmitting(false);
      return;
    }

    if (formData.type === "sub" && !editingCategory?.image && !imageFile) {
      setError("An Image File is required for Sub Categories.");
      setIsSubmitting(false);
      return;
    }

    if (formData.type === "sub" && !formData.parentId) {
      setError("Please select a Parent Category for this Sub Category.");
      setIsSubmitting(false);
      return;
    }

    if (
      editingCategory &&
      formData.type === "sub" &&
      formData.parentId === editingCategory.id
    ) {
      setError("A category cannot be its own parent.");
      setIsSubmitting(false);
      return;
    }

    try {
      let url = editingCategory?.image || "";

      // 1. Upload Image (only if a new image file was selected)
      if (imageFile) {
        const uploadData = new FormData();
        uploadData.append("file", imageFile);

        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: uploadData,
        });

        if (!uploadRes.ok) {
          throw new Error("Failed to upload image.");
        }

        const resData = await uploadRes.json();
        url = resData.url;
      }

      if (editingCategory) {
        // 2a. Update existing category while keeping its existing id slug intact so products/subcats remain linked
        const updatedData = {
          title: trimmedTitle,
          type: formData.type,
          image: url,
          parentId: formData.type === "sub" ? formData.parentId : "",
        };

        const targetDocId = editingCategory.docId || editingCategory.id;
        const { error: updateErr } = await updateCategory(
          targetDocId,
          updatedData
        );

        if (updateErr) {
          setError(updateErr);
        } else {
          setSuccessMsg("Category updated successfully!");
          resetForm();
          await fetchCategories();
          setTimeout(() => setSuccessMsg(""), 3000);
        }
      } else {
        // 2b. Create new category with auto-generated slug
        const slugId = trimmedTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)+/g, "");

        const categoryDataToSave = {
          ...formData,
          title: trimmedTitle,
          id: slugId,
          image: url,
        };
        if (categoryDataToSave.type === "main") {
          delete categoryDataToSave.parentId;
        }

        const { error: dbError } = await addCategory(categoryDataToSave);

        if (dbError) {
          setError(dbError);
        } else {
          setSuccessMsg("Category added!");
          resetForm();
          await fetchCategories();
          setTimeout(() => setSuccessMsg(""), 3000);
        }
      }
    } catch (err) {
      setError(err.message);
    }

    setIsSubmitting(false);
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  return (
    <div className="max-w-6xl grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Left Column: Create / Edit Form */}
      <div className="lg:col-span-1 scroll-mt-24" ref={formCardRef}>
        <div
          className={`bg-white p-6 rounded-2xl shadow-sm border sticky top-24 transition-colors ${
            editingCategory ? "border-amber-500 ring-2 ring-amber-500/10" : "border-stone-200"
          }`}
        >
          <div className="flex items-center justify-between mb-6 border-b border-stone-100 pb-4">
            <h2 className="text-xl font-serif font-bold text-stone-900">
              {editingCategory ? "Edit Category" : "Create Category"}
            </h2>
            {editingCategory && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 px-2.5 py-1 rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <X size={14} /> Cancel
              </button>
            )}
          </div>

          {successMsg && (
            <div className="mb-6 p-4 bg-green-50 text-green-700 rounded-xl flex items-center gap-3 border border-green-100 text-sm">
              <CheckCircle2 size={16} />
              <span>{successMsg}</span>
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-xl border border-red-100 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="flex items-center gap-4 p-3 bg-stone-50 rounded-xl border border-stone-200">
              <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-stone-700">
                <input
                  type="radio"
                  name="type"
                  value="main"
                  checked={formData.type === "main"}
                  onChange={handleChange}
                  className="accent-amber-600"
                />
                Main Category
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-stone-700">
                <input
                  type="radio"
                  name="type"
                  value="sub"
                  checked={formData.type === "sub"}
                  onChange={handleChange}
                  className="accent-amber-600"
                />
                Sub Category
              </label>
            </div>

            {formData.type === "sub" && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-stone-700">
                  Parent Category *
                </label>
                <select
                  name="parentId"
                  value={formData.parentId}
                  onChange={handleChange}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl py-2.5 px-4 text-stone-900 focus:outline-none focus:ring-2 focus:border-amber-500 appearance-none"
                >
                  <option value="">Select Parent Category</option>
                  {mainCategories
                    .filter((cat) => cat.id !== editingCategory?.id)
                    .map((cat) => (
                      <option key={cat.docId || cat.id} value={cat.id}>
                        {cat.title}
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium text-stone-700">
                Category Title *
              </label>
              <input
                ref={titleInputRef}
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g. Makrana Marble"
                className="w-full bg-stone-50 border border-stone-200 rounded-xl py-2.5 px-4 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:border-amber-500"
              />
            </div>

            {(formData.type === "sub" || editingCategory) && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-stone-700">
                  Category Image{" "}
                  {formData.type === "main" || editingCategory
                    ? "(Optional)"
                    : "*"}
                </label>
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 bg-stone-100 rounded-xl border border-stone-200 flex items-center justify-center overflow-hidden relative shrink-0">
                    {imagePreview ? (
                      <Image
                        src={imagePreview}
                        alt="Preview"
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <ImageIcon className="text-stone-300 w-6 h-6" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="w-full text-sm text-stone-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-amber-50 file:text-amber-700 hover:file:bg-amber-100 transition-colors cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-stone-900 hover:bg-amber-600 text-white rounded-xl py-3 flex items-center justify-center gap-2 font-medium transition-colors shadow-lg shadow-stone-900/10 disabled:opacity-70 mt-2 cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : editingCategory ? (
                <>
                  <CheckCircle2 size={18} /> Update Category
                </>
              ) : (
                <>
                  <Plus size={18} /> Add Category
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Right Column: List */}
      <div className="lg:col-span-2">
        <h2 className="text-2xl font-serif font-bold text-stone-900 mb-6">
          Existing Categories
        </h2>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
          </div>
        ) : categories.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl border border-stone-200 text-center text-stone-500">
            No categories found. Create one to get started!
          </div>
        ) : (
          <div className="space-y-6">
            {mainCategories.map((mainCat) => {
              const subCats = categories.filter(
                (c) => c.parentId === mainCat.id
              );
              const isEditingMain =
                editingCategory &&
                (editingCategory.docId || editingCategory.id) ===
                  (mainCat.docId || mainCat.id);

              return (
                <div
                  key={mainCat.docId || mainCat.id}
                  className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm"
                >
                  {/* Main Category Header */}
                  <div
                    className={`flex items-center justify-between gap-4 p-4 border-b border-stone-100 ${
                      isEditingMain ? "bg-amber-50/70" : "bg-stone-50"
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-16 h-16 relative shrink-0 bg-stone-200 rounded-lg overflow-hidden">
                        {mainCat.image ? (
                          <Image
                            src={mainCat.image}
                            alt={mainCat.title}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <ImageIcon className="text-stone-400 w-6 h-6 m-auto absolute inset-0" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-bold uppercase tracking-wider text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full mb-1 inline-block">
                          Main
                        </span>
                        <h3 className="font-bold text-stone-900 text-lg leading-tight truncate">
                          {mainCat.title}
                        </h3>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleEditClick(mainCat)}
                      className="px-3.5 py-2 rounded-xl bg-white border border-stone-200 hover:border-amber-500 text-stone-700 hover:text-amber-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-sm shrink-0 cursor-pointer"
                    >
                      <Pencil size={13} />
                      <span>Edit</span>
                    </button>
                  </div>

                  {/* Sub Categories List */}
                  {subCats.length > 0 && (
                    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {subCats.map((subCat) => {
                        const isEditingSub =
                          editingCategory &&
                          (editingCategory.docId || editingCategory.id) ===
                            (subCat.docId || subCat.id);

                        return (
                          <div
                            key={subCat.docId || subCat.id}
                            className={`flex items-center justify-between gap-3 p-3 border rounded-xl transition-colors ${
                              isEditingSub
                                ? "border-amber-500 bg-amber-50/50"
                                : "border-stone-100 hover:border-stone-200"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-12 h-12 relative shrink-0 bg-stone-100 rounded-lg overflow-hidden flex items-center justify-center">
                                {subCat.image ? (
                                  <Image
                                    src={subCat.image}
                                    alt={subCat.title}
                                    fill
                                    className="object-cover"
                                  />
                                ) : (
                                  <ImageIcon className="text-stone-300 w-5 h-5" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <h4 className="font-semibold text-stone-800 text-sm truncate">
                                  {subCat.title}
                                </h4>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleEditClick(subCat)}
                              className="px-2.5 py-1.5 rounded-lg bg-stone-50 hover:bg-amber-50 border border-stone-200 hover:border-amber-400 text-stone-700 hover:text-amber-700 text-xs font-medium inline-flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
                            >
                              <Pencil size={12} />
                              <span>Edit</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {subCats.length === 0 && (
                    <div className="p-4 text-sm text-stone-400 italic text-center">
                      No sub-categories yet.
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
