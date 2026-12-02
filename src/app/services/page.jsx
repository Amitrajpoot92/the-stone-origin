"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  MessageCircle,
  Sparkles,
  ArrowRight,
  Loader2,
  ShieldCheck,
  Hammer,
  Compass,
} from "lucide-react";
import { getAllServices } from "@/lib/service-helpers";
import { getStoreInfo } from "@/lib/product-helpers";
import CustomisationEnquiryForm from "@/components/pages/services/CustomisationEnquiryForm";

export default function ServicesPage() {
  const [services, setServices] = useState([]);
  const [storeInfo, setStoreInfo] = useState({ whatsapp: "", phone: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const [{ services: fetchedServices }, { storeInfo: info }] =
        await Promise.all([getAllServices(), getStoreInfo()]);

      setServices(fetchedServices || []);
      if (info) {
        setStoreInfo(info);
      }
      setLoading(false);
    };

    loadData();
  }, []);

  // Scroll smoothly to hash anchor after async services load & on hash changes
  useEffect(() => {
    if (loading || services.length === 0 || typeof window === "undefined") return;

    const scrollToHash = () => {
      const hash = window.location.hash?.replace("#", "");
      if (hash) {
        setTimeout(() => {
          const el = document.getElementById(hash);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }, 120);
      }
    };

    scrollToHash();
    window.addEventListener("hashchange", scrollToHash);
    return () => window.removeEventListener("hashchange", scrollToHash);
  }, [loading, services]);

  const getWhatsAppNumber = () => {
    const raw = storeInfo?.whatsapp || storeInfo?.phone || "";
    const digits = raw.replace(/\D/g, "");
    if (!digits) return "";
    if (digits.length === 10) return `91${digits}`;
    return digits;
  };

  const handleOrderOnWhatsApp = (service) => {
    const waNumber = getWhatsAppNumber();
    const message = encodeURIComponent(
      `Namaste The Stone Origin! I would like to book / order your service:\n\n*Service:* ${service.heading}\n\nPlease share pricing, timeline, and next steps.`
    );

    if (!waNumber) {
      alert(
        "WhatsApp number is not configured in Admin Settings yet. Redirecting you to our Contact page."
      );
      window.location.href = "/contact";
      return;
    }

    window.open(`https://wa.me/${waNumber}?text=${message}`, "_blank");
  };

  return (
    <div className="min-h-screen bg-stone-50 pt-28 sm:pt-32 pb-24">
      {/* Editorial Hero Header */}
      <section className="px-4 sm:px-6 lg:px-8 mb-14 sm:mb-20">
        <div className="max-w-5xl mx-auto text-center">
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 text-amber-600 font-medium tracking-[0.28em] uppercase text-xs sm:text-sm mb-4"
          >
            <Sparkles size={14} /> Sacred Craft & Solutions
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl sm:text-6xl lg:text-7xl font-serif font-bold text-stone-900 mb-6 leading-tight"
          >
            Our Specialized{" "}
            <span className="font-cursive text-5xl sm:text-7xl lg:text-8xl text-amber-600 font-normal block sm:inline">
              Services
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-stone-500 font-light max-w-2xl mx-auto text-base sm:text-lg leading-relaxed"
          >
            From custom temple architecture and bespoke marble idol carving to restoration and worldwide sacred installation — discover how our master artisans serve your vision.
          </motion.p>

          {/* Quick Section Jump Pills */}
          {!loading && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="mt-8 flex flex-wrap items-center justify-center gap-2.5"
            >
              {services.map((service) => {
                const anchor = service.slug || service.id;
                return (
                  <a
                    key={service.id}
                    href={`#${anchor}`}
                    className="px-4 py-2 rounded-full bg-white border border-stone-200 hover:border-amber-500 hover:bg-amber-50 text-stone-700 hover:text-amber-800 text-xs sm:text-sm font-medium transition-all shadow-sm"
                  >
                    {service.heading}
                  </a>
                );
              })}
              <a
                href="#customisation-enquiry"
                className="px-4 py-2 rounded-full bg-amber-600 hover:bg-stone-900 text-white text-xs sm:text-sm font-semibold transition-all shadow-sm inline-flex items-center gap-1.5"
              >
                <Sparkles size={13} />
                <span>Custom Work Enquiry</span>
              </a>
            </motion.div>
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
                Loading our services...
              </p>
            </div>
          ) : services.length === 0 ? (
            <div className="max-w-2xl mx-auto bg-white rounded-[2rem] p-10 sm:p-14 text-center border border-stone-200/80 shadow-xl shadow-stone-200/40">
              <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-6">
                <Hammer size={28} strokeWidth={1.5} />
              </div>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 mb-3">
                Bespoke Stone & Temple Services
              </h2>
              <p className="text-stone-500 font-light leading-relaxed mb-8">
                Our service showcase is currently being curated by our studio. Need custom stone carving, temple work, or consultation right away? Connect with us directly on WhatsApp.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() =>
                    handleOrderOnWhatsApp({ heading: "Custom Stone Service" })
                  }
                  className="w-full sm:w-auto px-8 py-4 rounded-full bg-[#25D366] hover:bg-[#1DA851] text-white font-semibold text-sm flex items-center justify-center gap-2.5 shadow-lg shadow-green-900/15 transition-all"
                >
                  <MessageCircle size={18} />
                  <span>Inquire on WhatsApp</span>
                </button>
                <Link
                  href="/shop"
                  className="w-full sm:w-auto px-8 py-4 rounded-full bg-stone-900 hover:bg-amber-600 text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Browse Idols</span>
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-12 sm:space-y-20">
              {services.map((service, index) => {
                const isReversed = index % 2 === 1;
                const anchor = service.slug || service.id;

                return (
                  <motion.article
                    key={service.id}
                    id={anchor}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.6 }}
                    className="scroll-mt-24 md:scroll-mt-28 bg-white rounded-[2rem] sm:rounded-[2.5rem] border border-stone-200/70 shadow-xl shadow-stone-200/40 overflow-hidden"
                  >
                    <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                      {/* Service Image */}
                      <div
                        className={`lg:col-span-6 relative min-h-[280px] sm:min-h-[380px] lg:min-h-[440px] bg-stone-100 overflow-hidden group ${
                          isReversed ? "lg:order-2" : "lg:order-1"
                        }`}
                      >
                        {service.imageUrl ? (
                          <Image
                            src={service.imageUrl}
                            alt={service.heading}
                            fill
                            sizes="(max-width: 1024px) 100vw, 50vw"
                            className="object-cover group-hover:scale-105 transition-transform duration-700"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-stone-200 text-stone-400">
                            <Sparkles size={48} strokeWidth={1.2} />
                          </div>
                        )}

                        {/* Gradient overlay & Service number badge */}
                        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/50 via-transparent to-transparent pointer-events-none" />
                        <div className="absolute top-5 left-5 bg-white/95 backdrop-blur-md text-stone-900 font-serif font-bold text-sm px-4 py-1.5 rounded-full shadow-md border border-stone-100">
                          Service {String(index + 1).padStart(2, "0")}
                        </div>
                      </div>

                      {/* Service Details & WhatsApp CTA */}
                      <div
                        className={`lg:col-span-6 p-7 sm:p-10 lg:p-14 flex flex-col justify-between ${
                          isReversed ? "lg:order-1" : "lg:order-2"
                        }`}
                      >
                        <div>
                          {service.tagline && (
                            <span className="inline-flex items-center gap-1.5 text-amber-700 bg-amber-50 border border-amber-200/70 px-3.5 py-1 rounded-full text-xs font-semibold uppercase tracking-widest mb-4">
                              <Compass size={13} />
                              {service.tagline}
                            </span>
                          )}

                          <h2 className="text-2xl sm:text-4xl font-serif font-bold text-stone-900 mb-5 leading-snug">
                            {service.heading}
                          </h2>

                          <div className="w-16 h-1 bg-gradient-to-r from-amber-500 to-amber-300 rounded-full mb-6" />

                          <p className="text-stone-600 font-light text-base sm:text-lg leading-relaxed whitespace-pre-line">
                            {service.description}
                          </p>
                        </div>

                        <div className="mt-8 pt-6 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-center gap-2 text-xs sm:text-sm text-stone-500">
                            <ShieldCheck
                              size={18}
                              className="text-amber-600 shrink-0"
                            />
                            <span>Direct Artisan Consultation & Quote</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleOrderOnWhatsApp(service)}
                            className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-[#25D366] hover:bg-[#1DA851] active:scale-[0.98] text-white font-semibold text-sm flex items-center justify-center gap-2.5 shadow-lg shadow-green-900/15 transition-all cursor-pointer"
                          >
                            <MessageCircle size={18} />
                            <span>Order via WhatsApp</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Customisation Work Enquiry Section */}
      <section
        id="customisation-enquiry"
        className="scroll-mt-24 md:scroll-mt-28 px-4 sm:px-6 lg:px-8 mt-20 sm:mt-24"
      >
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10 sm:mb-12">
            <span className="inline-flex items-center gap-1.5 text-amber-600 font-medium tracking-[0.28em] uppercase text-xs sm:text-sm mb-3">
              <Hammer size={14} /> Bespoke Commission
            </span>
            <h2 className="text-3xl sm:text-5xl font-serif font-bold text-stone-900 mb-4">
              Customisation{" "}
              <span className="font-cursive text-4xl sm:text-6xl text-amber-600 font-normal">
                Work Enquiry
              </span>
            </h2>
            <p className="text-stone-500 font-light max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
              Want a custom-made deity idol, human portrait, pet sculpture, memorial, or artistic piece? Share your requirements & reference images below — our team will review and contact you on WhatsApp Business with a tailored quotation.
            </p>
          </div>

          <CustomisationEnquiryForm storeInfo={storeInfo} />
        </div>
      </section>

      {/* Bottom Consultation CTA */}
      <section className="px-4 sm:px-6 lg:px-8 mt-20">
        <div className="max-w-7xl mx-auto bg-stone-900 rounded-[2rem] sm:rounded-[3rem] p-8 sm:p-14 text-white relative overflow-hidden shadow-2xl">
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-amber-600/20 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <span className="text-amber-400 text-xs font-semibold uppercase tracking-[0.25em] block mb-3">
                Custom Requirements
              </span>
              <h2 className="text-2xl sm:text-4xl font-serif font-bold mb-3">
                Have a Unique Stone Project in Mind?
              </h2>
              <p className="text-stone-300 font-light text-sm sm:text-base leading-relaxed">
                Share your temple layout, dimensions, or custom idol concept directly with our Makrana master sculptors and get a tailored estimate on WhatsApp.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto shrink-0">
              <button
                type="button"
                onClick={() =>
                  handleOrderOnWhatsApp({
                    heading: "Custom Stone Consultation",
                  })
                }
                className="px-7 py-4 rounded-full bg-[#25D366] hover:bg-[#1DA851] text-white font-semibold text-sm flex items-center justify-center gap-2.5 shadow-lg transition-all cursor-pointer"
              >
                <MessageCircle size={18} />
                <span>Chat on WhatsApp</span>
              </button>
              <Link
                href="/contact"
                className="px-7 py-4 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 font-medium text-sm flex items-center justify-center gap-2 transition-all"
              >
                <span>Contact Studio</span>
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
