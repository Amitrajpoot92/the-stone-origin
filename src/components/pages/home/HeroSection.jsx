"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion } from "framer-motion";

const HERO_IMAGES = [
  {
    src: "/hero-image/image.png",
    alt: "The Stone Origin - Handcrafted Bonsai & Stone Artistry",
  },
  {
    src: "/hero-image/image copy.png",
    alt: "The Stone Origin - Signature Stone Craft",
  },
  {
    src: "/hero-image/image copy 2.png",
    alt: "The Stone Origin - Classical Sculpted Statue",
  },
  {
    src: "/hero-image/image copy 3.png",
    alt: "The Stone Origin - Divine Black Stone Ganesha Idol",
  },
];

const SLIDE_INTERVAL_MS = 4500;

export default function HeroSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const timerRef = useRef(null);

  const startAutoPlay = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_IMAGES.length);
    }, SLIDE_INTERVAL_MS);
  }, []);

  useEffect(() => {
    startAutoPlay();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleSelectSlide = (index) => {
    setActiveIndex(index);
    startAutoPlay();
  };

  return (
    <div className="relative w-full bg-stone-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-0">
        <div className="relative w-full aspect-[1690/930] bg-black rounded-[1.5rem] sm:rounded-[2rem] overflow-hidden mt-4 sm:mt-8 shadow-sm">
          {HERO_IMAGES.map((img, index) => {
            const isActive = index === activeIndex;
            return (
              <motion.img
                key={img.src}
                src={encodeURI(img.src)}
                alt={img.alt}
                loading="eager"
                decoding="async"
                initial={false}
                animate={{
                  opacity: isActive ? 1 : 0,
                  scale: isActive ? 1 : 1.02,
                }}
                transition={{
                  opacity: { duration: 1.2, ease: [0.4, 0, 0.2, 1] },
                  scale: { duration: 4.5, ease: "easeOut" },
                }}
                style={{ zIndex: isActive ? 2 : 1 }}
                className="absolute inset-0 w-full h-full object-cover will-change-[opacity,transform]"
              />
            );
          })}

          {/* Subtle Slide Indicator Dots */}
          <div
            className="absolute bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/35 backdrop-blur-sm"
            aria-label="Hero slide indicators"
          >
            {HERO_IMAGES.map((img, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={img.src}
                  type="button"
                  onClick={() => handleSelectSlide(index)}
                  aria-label={`Show slide ${index + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-500 cursor-pointer ${
                    isActive
                      ? "w-6 bg-amber-400"
                      : "w-1.5 bg-white/50 hover:bg-white/80"
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
