"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Media } from "@/data/media";

export interface GalleryItem extends Media {
  alt: string;
  caption?: string;
}

export interface GalleryGroup {
  title?: string;
  grid?: boolean;
  items: GalleryItem[];
}

/** Looping, muted video that only plays while on screen (replaces heavy GIFs). */
function LazyVideo({ item, className }: { item: GalleryItem; className: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!video.src) video.src = item.display;
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [item.display]);

  return (
    <video
      ref={ref}
      className={className}
      poster={item.poster}
      muted
      loop
      playsInline
      preload="none"
      aria-label={item.alt}
    />
  );
}

function Lightbox({
  items,
  index,
  onClose,
  onNavigate,
}: {
  items: GalleryItem[];
  index: number;
  onClose: () => void;
  onNavigate: (index: number) => void;
}) {
  const item = items[index];
  const count = items.length;
  const [fullLoaded, setFullLoaded] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const go = useCallback(
    (step: number) => onNavigate((index + step + count) % count),
    [index, count, onNavigate]
  );

  useEffect(() => setFullLoaded(false), [index]);

  // Keyboard controls + lock page scroll while open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [go, onClose]);

  // Preload the neighbouring large images so clicking forward feels instant
  useEffect(() => {
    [items[(index + 1) % count], items[(index - 1 + count) % count]].forEach((n) => {
      if (n && !n.video) new Image().src = n.full;
    });
  }, [index, items, count]);

  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={item.alt}
      onClick={onClose}
      onTouchStart={(e) => (touchStartX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchStartX.current;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        touchStartX.current = null;
      }}
    >
      <button className="lightbox__close" onClick={onClose} aria-label="Close">
        Close
      </button>

      {count > 1 && (
        <button
          className="lightbox__arrow lightbox__arrow--prev"
          onClick={(e) => {
            e.stopPropagation();
            go(-1);
          }}
          aria-label="Previous image"
        >
          ←
        </button>
      )}

      <figure className="lightbox__figure" onClick={(e) => e.stopPropagation()}>
        <div className="lightbox__media">
          {item.video ? (
            <video
              key={item.full}
              src={item.full}
              poster={item.poster}
              autoPlay
              muted
              loop
              playsInline
            />
          ) : (
            <>
              {/* small version shows instantly; sharp version fades in once loaded */}
              <img src={item.display} alt="" aria-hidden="true" />
              <img
                key={item.full}
                src={item.full}
                alt={item.alt}
                onLoad={() => setFullLoaded(true)}
                className={fullLoaded ? "is-loaded" : ""}
              />
            </>
          )}
        </div>
        <figcaption className="lightbox__caption">
          {item.caption && <span>{item.caption}</span>}
          {count > 1 && (
            <span className="lightbox__counter">
              {index + 1} / {count}
            </span>
          )}
        </figcaption>
      </figure>

      {count > 1 && (
        <button
          className="lightbox__arrow lightbox__arrow--next"
          onClick={(e) => {
            e.stopPropagation();
            go(1);
          }}
          aria-label="Next image"
        >
          →
        </button>
      )}
    </div>
  );
}

export default function ProjectGallery({ groups }: { groups: GalleryGroup[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const allItems = groups.flatMap((g) => g.items);
  let runningIndex = 0;

  const renderFigure = (item: GalleryItem) => {
    const flatIndex = runningIndex++;
    return (
      <figure key={flatIndex} className="project-detail__figure">
        <button
          type="button"
          className="project-detail__image-wrap project-detail__zoom"
          onClick={() => setOpenIndex(flatIndex)}
          aria-label={`Enlarge ${item.alt}`}
        >
          {item.video ? (
            <LazyVideo item={item} className="project-detail__image" />
          ) : (
            <img
              src={item.display}
              alt={item.alt}
              loading="lazy"
              decoding="async"
              className="project-detail__image"
            />
          )}
        </button>
        {item.caption && (
          <figcaption className="project-detail__figcaption">{item.caption}</figcaption>
        )}
      </figure>
    );
  };

  const hasTitledGroups = groups.some((g) => g.title);

  return (
    <>
      {hasTitledGroups ? (
        <div className="project-detail__image-groups">
          {groups.map((group, gi) => (
            <section key={gi} className="project-detail__image-group">
              <div
                className={`project-detail__images${group.grid ? " project-detail__images--grid-2x2" : ""}`}
              >
                {group.items.map(renderFigure)}
              </div>
              {group.title && (
                <h2 className="project-detail__image-group-title">{group.title}</h2>
              )}
            </section>
          ))}
        </div>
      ) : (
        <div className="project-detail__images">{allItems.map(renderFigure)}</div>
      )}

      {mounted &&
        openIndex !== null &&
        createPortal(
          <Lightbox
            items={allItems}
            index={openIndex}
            onClose={() => setOpenIndex(null)}
            onNavigate={setOpenIndex}
          />,
          document.body
        )}
    </>
  );
}
