"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  ShoppingCart,
  User,
  Menu,
  X,
  ChevronDown,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { getAllServices } from "@/lib/service-helpers";

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [services, setServices] = useState([]);
  const [desktopServicesOpen, setDesktopServicesOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const dropdownRef = useRef(null);

  const { user } = useAuth();
  const { cartCount, isLoaded } = useCart();

  const getProfileLink = () => {
    if (!user) return "/login";
    return "/profile";
  };

  useEffect(() => {
    const loadServices = async () => {
      const { services: list, error } = await getAllServices();
      if (!error && Array.isArray(list)) {
        setServices(list);
      }
    };

    loadServices();
    window.addEventListener("services-updated", loadServices);
    return () => window.removeEventListener("services-updated", loadServices);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDesktopServicesOpen(false);
      }
    };

    window.addEventListener("scroll", handleScroll);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <header
      className={`fixed top-0 w-full z-50 transition-all duration-300 ${scrolled
          ? "bg-white shadow-sm"
          : "bg-white/95"
        }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 md:h-20">

          <div className="flex-shrink-0">
            <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group">
              <div className="relative w-9 h-9 md:w-11 md:h-11 shrink-0 flex items-center justify-center">
                <Image
                  src="/home-image/original-logo.png"
                  alt="The Stone Origin Logo"
                  width={48}
                  height={48}
                  priority
                  className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <span className="font-cursive text-2xl sm:text-3xl md:text-4xl font-normal bg-gradient-to-r from-amber-400 via-amber-500 to-amber-700 bg-clip-text text-transparent drop-shadow-sm pb-1 tracking-wide">
                The Stone Origin
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex flex-wrap items-center space-x-5 lg:space-x-7">
            <Link href="/" className="text-[14px] lg:text-[15px] font-medium text-stone-700 hover:text-amber-600 transition-colors">
              Home
            </Link>
            <Link href="/about" className="text-[14px] lg:text-[15px] font-medium text-stone-700 hover:text-amber-600 transition-colors">
              Our Story
            </Link>
            <Link href="/categories" className="text-[14px] lg:text-[15px] font-medium text-stone-700 hover:text-amber-600 transition-colors">
              Categories
            </Link>
            <Link href="/shop" className="text-[14px] lg:text-[15px] font-medium text-stone-700 hover:text-amber-600 transition-colors">
              Shop
            </Link>

            {/* Services Dropdown */}
            <div
              ref={dropdownRef}
              className="relative"
              onMouseEnter={() => setDesktopServicesOpen(true)}
              onMouseLeave={() => setDesktopServicesOpen(false)}
            >
              <div className="flex items-center gap-1">
                <Link
                  href="/services"
                  onClick={() => setDesktopServicesOpen(false)}
                  className="text-[14px] lg:text-[15px] font-medium text-stone-700 hover:text-amber-600 transition-colors py-2"
                >
                  Services
                </Link>
                <button
                  type="button"
                  onClick={() => setDesktopServicesOpen((prev) => !prev)}
                  aria-label="Toggle Services Menu"
                  className="text-stone-500 hover:text-amber-600 transition-colors p-0.5 cursor-pointer"
                >
                  <ChevronDown
                    size={15}
                    className={`transition-transform duration-200 ${desktopServicesOpen ? "rotate-180 text-amber-600" : ""
                      }`}
                  />
                </button>
              </div>

              <AnimatePresence>
                {desktopServicesOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.18 }}
                    className="absolute left-0 top-full pt-2 w-72 z-50"
                  >
                    <div className="bg-white rounded-2xl shadow-xl shadow-stone-900/10 border border-stone-100 py-2 overflow-hidden">
                      {services.length > 0 ? (
                        <div className="max-h-72 overflow-y-auto divide-y divide-stone-50">
                          {services.map((service) => (
                            <Link
                              key={service.id}
                              href={`/services#${service.slug || service.id}`}
                              onClick={() => setDesktopServicesOpen(false)}
                              className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-amber-50/70 transition-colors group"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-stone-800 group-hover:text-amber-700 truncate">
                                  {service.heading}
                                </p>
                                {service.tagline && (
                                  <p className="text-[11px] text-stone-400 truncate">
                                    {service.tagline}
                                  </p>
                                )}
                              </div>
                              <ArrowRight
                                size={14}
                                className="text-stone-300 group-hover:text-amber-600 group-hover:translate-x-0.5 transition-all shrink-0"
                              />
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <div className="px-4 py-3 text-xs text-stone-400 flex items-center gap-2">
                          <Sparkles size={14} className="text-amber-500" />
                          <span>Explore our bespoke services</span>
                        </div>
                      )}

                      <div className="border-t border-stone-100 mt-1 pt-1 px-2 space-y-1">
                        <Link
                          href="/services#customisation-enquiry"
                          onClick={() => setDesktopServicesOpen(false)}
                          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-600 text-amber-800 hover:text-white text-xs font-semibold uppercase tracking-wider transition-colors"
                        >
                          <span>Custom Work Enquiry</span>
                          <Sparkles size={14} />
                        </Link>
                        <Link
                          href="/services"
                          onClick={() => setDesktopServicesOpen(false)}
                          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-stone-50 hover:bg-stone-900 text-stone-700 hover:text-white text-xs font-semibold uppercase tracking-wider transition-colors"
                        >
                          <span>View All Services</span>
                          <ArrowRight size={14} />
                        </Link>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link href="/vlogs" className="text-[14px] lg:text-[15px] font-medium text-stone-700 hover:text-amber-600 transition-colors">
              Vlogs
            </Link>
            <Link href="/contact" className="text-[14px] lg:text-[15px] font-medium text-stone-700 hover:text-amber-600 transition-colors">
              Contact Us
            </Link>
          </nav>

          {/* Icons */}
          <div className="hidden md:flex items-center space-x-6">
            <Link href="/search" className="text-stone-700 hover:text-amber-600 transition-colors">
              <Search size={22} strokeWidth={1.5} />
            </Link>
            <Link href={getProfileLink()} className="text-stone-700 hover:text-amber-600 transition-colors">
              <User size={22} strokeWidth={1.5} />
            </Link>
            <Link href="/cart" className="text-stone-700 hover:text-amber-600 transition-colors relative">
              <ShoppingCart size={22} strokeWidth={1.5} />
              {isLoaded && cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-amber-600 text-white text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-stone-700"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-t border-stone-100 shadow-xl overflow-hidden"
          >
            <div className="px-4 py-4 space-y-1 max-h-[70vh] overflow-y-auto">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-3 rounded-lg text-base font-medium text-stone-700 hover:bg-stone-50 hover:text-amber-600 transition-colors"
              >
                Home
              </Link>
              <Link
                href="/about"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-3 rounded-lg text-base font-medium text-stone-700 hover:bg-stone-50 hover:text-amber-600 transition-colors"
              >
                Our Story
              </Link>
              <Link
                href="/categories"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-3 rounded-lg text-base font-medium text-stone-700 hover:bg-stone-50 hover:text-amber-600 transition-colors"
              >
                Categories
              </Link>
              <Link
                href="/shop"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-3 rounded-lg text-base font-medium text-stone-700 hover:bg-stone-50 hover:text-amber-600 transition-colors"
              >
                Shop
              </Link>

              {/* Mobile Services Accordion */}
              <div>
                <button
                  type="button"
                  onClick={() => setMobileServicesOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between px-3 py-3 rounded-lg text-base font-medium text-stone-700 hover:bg-stone-50 hover:text-amber-600 transition-colors"
                >
                  <span>Services</span>
                  <ChevronDown
                    size={18}
                    className={`transition-transform duration-200 ${mobileServicesOpen ? "rotate-180 text-amber-600" : "text-stone-400"
                      }`}
                  />
                </button>

                <AnimatePresence>
                  {mobileServicesOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden pl-4 pr-2 space-y-1 pb-2"
                    >
                      {services.map((service) => (
                        <Link
                          key={service.id}
                          href={`/services#${service.slug || service.id}`}
                          onClick={() => {
                            setMobileServicesOpen(false);
                            setMobileMenuOpen(false);
                          }}
                          className="block px-3 py-2 rounded-lg text-sm font-medium text-stone-600 hover:bg-amber-50 hover:text-amber-700 transition-colors border-l-2 border-stone-200 hover:border-amber-500"
                        >
                          {service.heading}
                        </Link>
                      ))}
                      <Link
                        href="/services#customisation-enquiry"
                        onClick={() => {
                          setMobileServicesOpen(false);
                          setMobileMenuOpen(false);
                        }}
                        className="block px-3 py-2 rounded-lg text-sm font-semibold text-amber-700 hover:bg-amber-50 transition-colors"
                      >
                        ✨ Custom Work Enquiry
                      </Link>
                      <Link
                        href="/services"
                        onClick={() => {
                          setMobileServicesOpen(false);
                          setMobileMenuOpen(false);
                        }}
                        className="block px-3 py-2 rounded-lg text-sm font-semibold text-stone-700 hover:bg-stone-100 transition-colors"
                      >
                        View All Services →
                      </Link>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <Link
                href="/vlogs"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-3 rounded-lg text-base font-medium text-stone-700 hover:bg-stone-50 hover:text-amber-600 transition-colors"
              >
                Vlogs
              </Link>
              <Link
                href="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-3 rounded-lg text-base font-medium text-stone-700 hover:bg-stone-50 hover:text-amber-600 transition-colors"
              >
                Contact Us
              </Link>
              <Link
                href={getProfileLink()}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-3 rounded-lg text-base font-medium text-amber-700 hover:bg-stone-50 hover:text-amber-600 transition-colors border-t border-stone-100 mt-2 pt-4"
              >
                {user ? "My Profile" : "Sign In / Register"}
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
