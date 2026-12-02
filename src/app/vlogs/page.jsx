"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import {
  Camera,
  X,
  Calendar,
  Loader2,
  Sparkles,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Maximize2,
} from "lucide-react";
import { getAllVlogs } from "@/lib/vlog-helpers";

const getVlogImages = (vlog) => {
  if (Array.isArray(vlog?.images) && vlog.images.length > 0) {
    return vlog.images;
  }
  if (vlog?.imageUrl) return [vlog.imageUrl];
  if (vlog?.thumbnailUrl) return [vlog.thumbnailUrl];
  return [];
};

export default function VlogsPage() {
  const [vlogs, setVlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [activeVlog, setActiveVlog] = useState(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    const loadVlogs = async () => {
      setLoading(true);
      const { vlogs: list } = await getAllVlogs();
      setVlogs(list || []);
      setLoading(false);
    };
    loadVlogs();
  }, []);

  const openModal = (vlog, startIdx = 0) => {
    setActiveVlog(vlog);
    setActiveImageIdx(startIdx);
  };

  const categories = [
    "All",
    ...Array.from(new Set(vlogs.map((v) => v.category).filter(Boolean))),
  ];

  const filteredVlogs =
    selectedCategory === "All"
      ? vlogs
      : vlogs.filter((v) => v.category === selectedCategory);

  const featuredVlog = filteredVlogs[0] || null;
  const gridVlogs = filteredVlogs.slice(1);

  const formatDate = (ts) => {
    if (!ts) return "";
    const ms = ts.toMillis ? ts.toMillis() : ts.seconds ? ts.seconds * 1000 : 0;
    if (!ms) return "";
    return format(new Date(ms), "dd MMM yyyy");
  };

  const modalImages = activeVlog ? getVlogImages(activeVlog) : [];

  return (
    <div className="min-h-screen bg-stone-50 pt-28 sm:pt-32 pb-24">
      {/* Hero Header */}
      <section className="px-4 sm:px-6 lg:px-8 mb-12 sm:mb-16">
        <div className="max-w-5xl mx-auto text-center">
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 text-amber-600 font-medium tracking-[0.28em] uppercase text-xs sm:text-sm mb-4"
          >
            <Camera size={14} /> Behind The Chisel
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl sm:text-6xl lg:text-7xl font-serif font-bold text-stone-900 mb-5 leading-tight"
          >
            Studio{" "}
            <span className="font-cursive text-5xl sm:text-7xl lg:text-8xl text-amber-600 font-normal">
              Vlogs
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-stone-500 font-light max-w-2xl mx-auto text-base sm:text-lg leading-relaxed"
          >
            Step inside our Makrana workshop — witness raw marble turning into divine murtis, artisan craftsmanship stories, and temple installations across India.
          </motion.p>

          {/* Category Filter Pills */}
          {!loading && categories.length > 1 && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium border transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? "bg-stone-900 text-white border-stone-900 shadow-sm"
                      : "bg-white text-stone-700 border-stone-200 hover:border-amber-500 hover:text-amber-700"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Main Content */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {loading ? (
            <div className="py-24 flex flex-col items-center justify-center gap-4 text-stone-400">
              <Loader2 className="w-10 h-10 animate-spin text-amber-600" />
              <p className="text-sm font-light tracking-wide">
                Loading studio vlogs...
              </p>
            </div>
          ) : filteredVlogs.length === 0 ? (
            <div className="max-w-2xl mx-auto bg-white rounded-[2rem] p-10 sm:p-14 text-center border border-stone-200/80 shadow-xl shadow-stone-200/40">
              <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-6">
                <Camera size={28} strokeWidth={1.5} />
              </div>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 mb-3">
                Workshop Stories Coming Soon
              </h2>
              <p className="text-stone-500 font-light leading-relaxed mb-8">
                Our master artisans are documenting their behind-the-scenes stone carving journeys. Meanwhile, explore our ready idols or request a custom sculpture.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  href="/shop"
                  className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-stone-900 hover:bg-amber-600 text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Explore Idols</span>
                  <ArrowRight size={16} />
                </Link>
                <Link
                  href="/services#customisation-enquiry"
                  className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-medium text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Sparkles size={15} />
                  <span>Custom Statue Enquiry</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-12">
              {/* Featured Latest Vlog */}
              {featuredVlog && (() => {
                const featImages = getVlogImages(featuredVlog);
                const cover = featImages[0];
                return (
                  <div className="bg-white rounded-[2rem] sm:rounded-[2.5rem] border border-stone-200/80 shadow-xl shadow-stone-200/40 overflow-hidden">
                    <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                      <div
                        onClick={() => openModal(featuredVlog, 0)}
                        className="lg:col-span-7 relative min-h-[280px] sm:min-h-[380px] lg:min-h-[430px] bg-stone-200 overflow-hidden group cursor-pointer"
                      >
                        {cover ? (
                          <img
                            src={cover}
                            alt={featuredVlog.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-stone-400">
                            <ImageIcon size={48} />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/40 via-transparent to-transparent" />
                        <div className="absolute bottom-4 right-4 bg-white/95 backdrop-blur-md text-stone-900 text-xs font-semibold px-3.5 py-2 rounded-full shadow flex items-center gap-1.5">
                          <Maximize2 size={13} className="text-amber-600" />
                          <span>
                            View Gallery{featImages.length > 1 ? ` (${featImages.length} photos)` : ""}
                          </span>
                        </div>
                      </div>

                      <div className="lg:col-span-5 p-7 sm:p-10 flex flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2.5 mb-4">
                            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold uppercase tracking-widest">
                              Latest Story
                            </span>
                            {featuredVlog.category && (
                              <span className="px-3 py-1 rounded-full bg-stone-100 text-stone-600 text-[11px] font-medium">
                                {featuredVlog.category}
                              </span>
                            )}
                          </div>

                          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 mb-4 leading-snug">
                            {featuredVlog.title}
                          </h2>

                          <p className="text-stone-600 font-light text-sm sm:text-base leading-relaxed whitespace-pre-line">
                            {featuredVlog.description}
                          </p>

                          {featImages.length > 1 && (
                            <div className="flex gap-2 mt-5 overflow-x-auto pb-1">
                              {featImages.map((imgUrl, i) => (
                                <button
                                  key={i}
                                  type="button"
                                  onClick={() => openModal(featuredVlog, i)}
                                  className="w-16 h-16 rounded-xl overflow-hidden border border-stone-200 hover:border-amber-500 shrink-0 cursor-pointer"
                                >
                                  <img
                                    src={imgUrl}
                                    alt={`${featuredVlog.title} ${i + 1}`}
                                    className="w-full h-full object-cover"
                                  />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="mt-8 pt-5 border-t border-stone-100 flex items-center justify-between text-xs text-stone-400">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar size={14} className="text-amber-600" />
                            {formatDate(featuredVlog.createdAt) || "Recent"}
                          </span>

                          <button
                            type="button"
                            onClick={() => openModal(featuredVlog, 0)}
                            className="text-amber-700 hover:text-amber-900 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>Open Full Story</span>
                            <ArrowRight size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Grid of Remaining Vlogs (Up to 20 total) */}
              {gridVlogs.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
                      More From Our Workshop
                    </h2>
                    <span className="text-xs text-stone-500">
                      Showing {filteredVlogs.length} latest{" "}
                      {filteredVlogs.length === 1 ? "vlog" : "vlogs"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {gridVlogs.map((vlog) => {
                      const imgs = getVlogImages(vlog);
                      const cover = imgs[0];

                      return (
                        <article
                          key={vlog.id}
                          onClick={() => openModal(vlog, 0)}
                          className="group bg-white rounded-3xl border border-stone-200/80 shadow-sm hover:shadow-xl hover:border-amber-300/70 transition-all duration-300 overflow-hidden cursor-pointer flex flex-col"
                        >
                          <div className="relative aspect-[4/3] bg-stone-200 overflow-hidden">
                            {cover ? (
                              <img
                                src={cover}
                                alt={vlog.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-stone-400">
                                <ImageIcon size={36} />
                              </div>
                            )}

                            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/50 via-transparent to-transparent" />

                            {vlog.category && (
                              <span className="absolute top-3 left-3 bg-stone-950/75 backdrop-blur-md text-white text-[10px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full">
                                {vlog.category}
                              </span>
                            )}

                            {imgs.length > 1 && (
                              <span className="absolute bottom-3 right-3 bg-white/90 text-stone-900 text-[10px] font-bold px-2.5 py-1 rounded-full shadow">
                                {imgs.length} Photos
                              </span>
                            )}
                          </div>

                          <div className="p-5 flex-1 flex flex-col justify-between">
                            <div>
                              <h3 className="text-lg font-serif font-bold text-stone-900 group-hover:text-amber-700 transition-colors line-clamp-2 mb-2">
                                {vlog.title}
                              </h3>
                              <p className="text-stone-500 text-sm font-light line-clamp-3 leading-relaxed">
                                {vlog.description}
                              </p>
                            </div>

                            <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-400">
                              <span className="inline-flex items-center gap-1.5">
                                <Calendar size={13} className="text-amber-600" />
                                {formatDate(vlog.createdAt) || "Recent"}
                              </span>
                              <span className="text-amber-700 font-semibold group-hover:translate-x-0.5 transition-transform">
                                Read & View →
                              </span>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Photo Story Lightbox Modal */}
      <AnimatePresence>
        {activeVlog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveVlog(null)}
            className="fixed inset-0 z-50 bg-stone-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl overflow-hidden max-w-4xl w-full shadow-2xl border border-stone-200 max-h-[90vh] flex flex-col"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 shrink-0">
                <div className="min-w-0 pr-4">
                  {activeVlog.category && (
                    <span className="text-[10px] font-bold uppercase tracking-widest text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">
                      {activeVlog.category}
                    </span>
                  )}
                  <h3 className="text-lg sm:text-xl font-serif font-bold text-stone-900 truncate mt-1">
                    {activeVlog.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveVlog(null)}
                  className="w-9 h-9 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center shrink-0 cursor-pointer"
                  aria-label="Close modal"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Main Image Gallery */}
              <div className="relative bg-stone-950 aspect-video max-h-[55vh] flex items-center justify-center overflow-hidden shrink-0">
                {modalImages[activeImageIdx] && (
                  <img
                    src={modalImages[activeImageIdx]}
                    alt={`${activeVlog.title} ${activeImageIdx + 1}`}
                    className="w-full h-full object-contain"
                  />
                )}

                {modalImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveImageIdx(
                          (prev) =>
                            (prev - 1 + modalImages.length) % modalImages.length
                        )
                      }
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-stone-900 flex items-center justify-center shadow-lg cursor-pointer"
                      aria-label="Previous image"
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveImageIdx(
                          (prev) => (prev + 1) % modalImages.length
                        )
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-stone-900 flex items-center justify-center shadow-lg cursor-pointer"
                      aria-label="Next image"
                    >
                      <ChevronRight size={20} />
                    </button>
                    <span className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/70 text-white text-xs px-3 py-1 rounded-full">
                      {activeImageIdx + 1} / {modalImages.length}
                    </span>
                  </>
                )}
              </div>

              <div className="p-6 overflow-y-auto">
                <p className="text-stone-600 text-sm sm:text-base leading-relaxed whitespace-pre-line">
                  {activeVlog.description}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
