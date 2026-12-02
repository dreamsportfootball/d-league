import React, { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { assetUrl } from '../services/seasonData';

const carouselImages = [
  { id: 1, src: assetUrl("assets/media/2026-27/matchday-2026-11-15-action-692541082.jpg"), alt: "L1/L2 第 2 輪" },
  { id: 2, src: assetUrl("assets/media/2026-27/m2627-016-report-landscape.jpg"), alt: "L3 第 2 輪" },
  { id: 3, src: assetUrl("assets/media/2026-27/m2627-002.jpg"), alt: "L1 第 1 輪｜KUROMI vs 阿蓮FC" },
  { id: 4, src: assetUrl("assets/media/2026-27/m2627-003.jpg"), alt: "L1 第 1 輪｜嘉義 235 FC vs 高雄黑騎士足球隊" },
  { id: 5, src: assetUrl("assets/media/2026-27/m2627-006.jpg"), alt: "L2 第 1 輪｜SOUTHBOYS FC vs 屏東野猿足球俱樂部" },
];

const PhotoCarousel: React.FC = () => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState(0);
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);
  const [loadedIndices, setLoadedIndices] = useState<Set<number>>(() => new Set([0]));

  const nextSlide = () => {
    setActiveIndex((prevIndex) => (prevIndex + 1) % carouselImages.length);
  };

  const prevSlide = () => {
    setActiveIndex((prevIndex) => (prevIndex - 1 + carouselImages.length) % carouselImages.length);
  };

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsNearViewport(entry.isIntersecting),
      { rootMargin: '240px 0px' },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isNearViewport) return;
    const nextIndex = (activeIndex + 1) % carouselImages.length;
    setLoadedIndices((current) => {
      if (current.has(activeIndex) && current.has(nextIndex)) return current;
      const next = new Set(current);
      next.add(activeIndex);
      next.add(nextIndex);
      return next;
    });
  }, [activeIndex, isNearViewport]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!isNearViewport || reducedMotion || isInteracting) return undefined;
    const interval = window.setInterval(nextSlide, 5000);
    return () => window.clearInterval(interval);
  }, [isNearViewport, reducedMotion, isInteracting]);

  const handleTouchEnd = (event: React.TouchEvent) => {
    const swipeDistance = event.changedTouches[0].clientX - touchStartX;
    if (touchStartX === 0) return;
    if (swipeDistance > 50) prevSlide();
    if (swipeDistance < -50) nextSlide();
    setTouchStartX(0);
  };

  return (
    <section ref={sectionRef} className="relative overflow-hidden bg-gradient-to-b from-white via-neutral-50 to-white py-12 md:py-20">
      <div className="pointer-events-none absolute left-1/2 top-10 -translate-x-1/2 select-none whitespace-nowrap font-display text-[10rem] font-black uppercase text-neutral-100 opacity-40">
        MOMENTS
      </div>

      <div className="container relative z-10 mx-auto px-4 md:px-6">
        <div className="mb-8 flex flex-col items-center md:mb-12">
          <div className="mb-2 flex items-center space-x-2">
            <Camera className="h-4 w-4 text-brand-blue" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-blue">Official Gallery</span>
          </div>
          <h2 className="text-center font-display text-3xl font-black uppercase tracking-tight text-brand-black md:text-4xl">
            賽事 <span className="bg-gradient-to-r from-brand-blue to-cyan-500 bg-clip-text text-transparent">精選圖集</span>
          </h2>
          <div className="mt-4 h-1 w-12 rounded-full bg-brand-blue" />
        </div>

        <div
          className="relative mx-auto w-full max-w-5xl"
          onMouseEnter={() => setIsInteracting(true)}
          onMouseLeave={() => setIsInteracting(false)}
          onFocusCapture={() => setIsInteracting(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setIsInteracting(false);
            }
          }}
        >
          <div
            className="group relative aspect-[16/10] overflow-hidden rounded-lg bg-neutral-950 shadow-2xl md:aspect-[16/7]"
            onTouchStart={(event) => setTouchStartX(event.touches[0].clientX)}
            onTouchEnd={handleTouchEnd}
          >
            {carouselImages.map((image, index) => (
              <div
                key={image.id}
                className={`absolute inset-0 transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none ${
                  index === activeIndex ? 'z-10 translate-x-0 opacity-100' : 'z-0 translate-x-3 opacity-0'
                }`}
              >
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-neutral-950 text-center text-white">
                  <span className="font-display text-3xl font-black uppercase tracking-[0.16em]">D LEAGUE</span>
                  <span className="mt-2 text-[10px] font-bold uppercase tracking-[0.24em] text-white/45">Official Gallery</span>
                </div>
                {loadedIndices.has(index) && (
                  <img
                    src={image.src}
                    alt={image.alt}
                    className="relative z-10 h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                    onError={(event) => {
                      event.currentTarget.style.display = 'none';
                    }}
                  />
                )}
                <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-black/20 via-transparent to-black/10" />
              </div>
            ))}
          </div>

          <div className="mt-4 flex justify-center gap-1">
            {carouselImages.map((image, index) => (
              <button
                key={image.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                className="flex h-11 min-w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                aria-label={`前往第 ${index + 1} 張圖片`}
                aria-current={index === activeIndex ? 'true' : undefined}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 rounded-full transition-[width,background-color] duration-300 motion-reduce:transition-none ${
                    index === activeIndex ? 'w-8 bg-brand-blue' : 'w-2 bg-neutral-300'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default PhotoCarousel;
