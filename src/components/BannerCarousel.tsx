import React, { useState, useEffect, useRef } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Gift, Percent, Compass } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { PromoBanner } from "../types";

interface BannerCarouselProps {
  banners: PromoBanner[];
}

export default function BannerCarousel({ banners }: BannerCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(0); // -1 for left, 1 for right
  const [isHovered, setIsHovered] = useState(false);
  const timerRef = useRef<number | null>(null);

  const startTimer = () => {
    stopTimer();
    timerRef.current = window.setInterval(() => {
      handleNext();
    }, 6000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    if (!isHovered) {
      startTimer();
    } else {
      stopTimer();
    }
    return () => stopTimer();
  }, [currentIndex, isHovered]);

  const handlePrev = () => {
    setDirection(-1);
    setCurrentIndex((prev) => (prev === 0 ? banners.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setDirection(1);
    setCurrentIndex((prev) => (prev === banners.length - 1 ? 0 : prev + 1));
  };

  const handleIndicatorClick = (index: number) => {
    setDirection(index > currentIndex ? 1 : -1);
    setCurrentIndex(index);
  };

  const currentBanner = banners[currentIndex];

  // Map banner visual decoration icons
  const getBannerIcon = (id: string) => {
    if (id === "banner-1") return <Percent className="w-5 h-5 text-amber-400" />;
    if (id === "banner-2") return <Gift className="w-5 h-5 text-emerald-400" />;
    return <Compass className="w-5 h-5 text-blue-400" />;
  };

  return (
    <div
      id="banner-carousel-container"
      className="relative w-full h-[320px] md:h-[400px] lg:h-[450px] rounded-2xl overflow-hidden shadow-xl border border-white/10 group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Slide Images & Content */}
      <div className="absolute inset-0 w-full h-full bg-slate-900">
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={currentIndex}
            custom={direction}
            initial={{ opacity: 0, x: direction * 150 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -direction * 150 }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
            className="absolute inset-0 w-full h-full"
          >
            {/* Background Image with Overlay */}
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-900/60 to-transparent z-10" />
            <img
              src={currentBanner.imageUrl}
              alt={currentBanner.title}
              className="w-full h-full object-cover object-center transform scale-102 transition-transform duration-[6000ms] ease-out group-hover:scale-105"
              referrerPolicy="no-referrer"
            />

            {/* Glossy Interactive Text Box Overlay */}
            <div className="absolute left-6 md:left-12 top-1/2 -translate-y-1/2 z-20 max-w-[90%] md:max-w-[70%] lg:max-w-[50%] flex flex-col items-start space-y-3 md:space-y-4">
              {currentBanner.badge && (
                <div className="flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-white/10 backdrop-blur-md border border-white/20 text-white shadow-sm">
                  {getBannerIcon(currentBanner.id)}
                  <span>{currentBanner.badge}</span>
                </div>
              )}

              <h2 className="text-2xl md:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-none drop-shadow-md">
                {currentBanner.title}
              </h2>
              
              <h3 className="text-base md:text-xl font-medium text-slate-200">
                {currentBanner.subtitle}
              </h3>

              <p className="text-xs md:text-sm text-slate-300 leading-relaxed max-w-sm drop-shadow-sm font-sans">
                {currentBanner.tagline}
              </p>

              <div className="pt-2 md:pt-4">
                <button
                  id={`cta-btn-${currentBanner.id}`}
                  className="group/btn relative px-6 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-sm tracking-wide shadow-lg shadow-orange-500/20 active:scale-95 transition-all duration-300 flex items-center gap-2 overflow-hidden cursor-pointer"
                >
                  <span className="relative z-10">{currentBanner.buttonText}</span>
                  <ArrowRight className="w-4 h-4 relative z-10 transform transition-transform duration-300 group-hover/btn:translate-x-1" />
                </button>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Prev / Next Buttons */}
      <button
        id="carousel-btn-prev"
        aria-label="Previous image"
        onClick={handlePrev}
        className="absolute left-4 top-1/2 -translate-y-1/2 z-30 w-10 md:w-12 h-10 md:h-12 rounded-full flex items-center justify-center bg-white/15 hover:bg-white/25 active:bg-white/40 border border-white/25 text-white backdrop-blur-md hover:scale-105 transition-all duration-300 opacity-0 group-hover:opacity-100 shadow-md cursor-pointer"
      >
        <ChevronLeft className="w-6 h-6" />
      </button>

      <button
        id="carousel-btn-next"
        aria-label="Next image"
        onClick={handleNext}
        className="absolute right-4 top-1/2 -translate-y-1/2 z-30 w-10 md:w-12 h-10 md:h-12 rounded-full flex items-center justify-center bg-white/15 hover:bg-white/25 active:bg-white/40 border border-white/25 text-white backdrop-blur-md hover:scale-105 transition-all duration-300 opacity-0 group-hover:opacity-100 shadow-md cursor-pointer"
      >
        <ChevronRight className="w-6 h-6" />
      </button>

      {/* Indicators/Dots */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-slate-900/40 backdrop-blur-md border border-white/10">
        {banners.map((_, i) => (
          <button
            key={i}
            id={`indicator-${i}`}
            aria-label={`Go to slide ${i+1}`}
            onClick={() => handleIndicatorClick(i)}
            className={`h-2 rounded-full transition-all duration-300 ${
              i === currentIndex
                ? "w-6 bg-white shadow-xl shadow-white/50"
                : "w-2 bg-white/40 hover:bg-white/80"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
