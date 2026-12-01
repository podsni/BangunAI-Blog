import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ImgHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@/lib/utils";

export type ArticleMediaItem = {
  src: string;
  alt: string;
  caption?: string;
  credit?: string;
  type?: "image" | "video";
  poster?: string;
};

type LightboxState = {
  items: ArticleMediaItem[];
  index: number;
};

type MediaContextValue = {
  open: (items: ArticleMediaItem[], index?: number) => void;
  close: () => void;
  state: LightboxState | null;
};

const MediaContext = createContext<MediaContextValue | null>(null);
const InsideFigureContext = createContext(false);
const GalleryItemsContext = createContext<ArticleMediaItem[] | null>(null);

export function ArticleMediaProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LightboxState | null>(null);
  const open = useCallback((items: ArticleMediaItem[], index = 0) => {
    if (!items.length) return;
    setState({ items, index: Math.min(Math.max(index, 0), items.length - 1) });
  }, []);
  const close = useCallback(() => setState(null), []);
  const value = useMemo(() => ({ open, close, state }), [open, close, state]);

  return (
    <MediaContext.Provider value={value}>
      {children}
      <MediaLightbox />
    </MediaContext.Provider>
  );
}

function useMedia() {
  return useContext(MediaContext);
}

export type FigureProps = {
  src: string;
  alt: string;
  caption?: string;
  credit?: string;
  title?: string;
  poster?: string;
  type?: "image" | "video";
  lightbox?: boolean;
  className?: string;
  width?: number | string;
  height?: number | string;
};

function isVideoSrc(src: string, type?: "image" | "video") {
  if (type) return type === "video";
  return /\.(mp4|webm|ogg)(\?|$)/i.test(src);
}

export function Figure({
  src,
  alt,
  caption,
  credit,
  title,
  poster,
  type,
  lightbox = true,
  className,
  width,
  height,
}: FigureProps) {
  const media = useMedia();
  const galleryItems = useContext(GalleryItemsContext);
  const resolvedCaption = caption || title;
  const video = isVideoSrc(src, type);
  const item: ArticleMediaItem = {
    src,
    alt,
    caption: resolvedCaption,
    credit,
    type: video ? "video" : "image",
    poster,
  };

  const openLightbox = () => {
    if (!lightbox || !src) return;
    if (galleryItems && galleryItems.length) {
      const index = galleryItems.findIndex((entry) => entry.src === src && entry.alt === alt);
      media?.open(galleryItems, index >= 0 ? index : 0);
      return;
    }
    media?.open([item], 0);
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openLightbox();
    }
  };

  return (
    <InsideFigureContext.Provider value={true}>
      <figure
        className={cn(
          "article-figure my-8 overflow-hidden rounded-2xl border border-border bg-muted/40 dark:bg-muted/20",
          className,
        )}
      >
        {lightbox ? (
          <button
            type="button"
            onClick={openLightbox}
            onKeyDown={onKeyDown}
            className="group relative block w-full cursor-zoom-in border-0 bg-transparent p-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            aria-label={alt ? `Perbesar gambar: ${alt}` : "Perbesar gambar"}
          >
            <MediaVisual
              src={src}
              alt={alt}
              poster={poster}
              video={video}
              width={width}
              height={height}
            />
            <span className="pointer-events-none absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/85 text-foreground shadow-sm opacity-90 ring-1 ring-border transition group-hover:opacity-100">
              <ZoomIn className="h-4 w-4" aria-hidden />
            </span>
          </button>
        ) : (
          <MediaVisual
            src={src}
            alt={alt}
            poster={poster}
            video={video}
            width={width}
            height={height}
            controls={video}
          />
        )}
        {(resolvedCaption || credit) && (
          <figcaption className="space-y-1 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
            {resolvedCaption && <p className="m-0 text-foreground/85">{resolvedCaption}</p>}
            {credit && <p className="m-0 text-xs text-muted-foreground/90">Sumber: {credit}</p>}
          </figcaption>
        )}
      </figure>
    </InsideFigureContext.Provider>
  );
}

function MediaVisual({
  src,
  alt,
  poster,
  video,
  width,
  height,
  controls = false,
  className,
}: {
  src: string;
  alt: string;
  poster?: string;
  video: boolean;
  width?: number | string;
  height?: number | string;
  controls?: boolean;
  className?: string;
}) {
  if (video) {
    return (
      <video
        src={src}
        poster={poster}
        controls={controls}
        playsInline
        preload="metadata"
        className={cn("article-figure__media m-0 block h-auto w-full", className)}
        width={width}
        height={height}
      >
        {alt}
      </video>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      title={undefined}
      loading="lazy"
      decoding="async"
      width={width}
      height={height}
      className={cn("article-figure__media m-0 block h-auto w-full", className)}
    />
  );
}

/** Plain markdown images (`![alt](src "caption")`) render with the same chrome and lightbox. */
export function MarkdownImage(props: ImgHTMLAttributes<HTMLImageElement>) {
  const insideFigure = useContext(InsideFigureContext);
  const src = typeof props.src === "string" ? props.src : "";
  if (insideFigure) {
    return <img {...props} />;
  }
  if (!src) return null;
  const title = typeof props.title === "string" ? props.title : undefined;
  return (
    <Figure
      src={src}
      alt={props.alt ?? ""}
      caption={title}
      width={props.width}
      height={props.height}
      className={typeof props.className === "string" ? props.className : undefined}
    />
  );
}

export function Gallery({
  children,
  columns = 2,
  className,
}: {
  children: ReactNode;
  columns?: 2 | 3;
  className?: string;
}) {
  const items = useMemo(() => collectGalleryItems(children), [children]);
  return (
    <GalleryItemsContext.Provider value={items}>
      <div
        className={cn(
          "article-gallery my-8 grid grid-cols-1 gap-4",
          columns === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2",
          className,
        )}
      >
        {children}
      </div>
    </GalleryItemsContext.Provider>
  );
}

function collectGalleryItems(node: ReactNode): ArticleMediaItem[] {
  const items: ArticleMediaItem[] = [];
  const walk = (value: ReactNode) => {
    if (!value || typeof value === "boolean") return;
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    if (typeof value === "object" && "props" in value) {
      const props = (value as { props?: Record<string, unknown> }).props ?? {};
      if (typeof props.src === "string") {
        items.push({
          src: props.src,
          alt: typeof props.alt === "string" ? props.alt : "",
          caption: typeof props.caption === "string" ? props.caption : typeof props.title === "string" ? props.title : undefined,
          credit: typeof props.credit === "string" ? props.credit : undefined,
          type: isVideoSrc(props.src, props.type as FigureProps["type"]) ? "video" : "image",
          poster: typeof props.poster === "string" ? props.poster : undefined,
        });
      }
      if (props.children) walk(props.children as ReactNode);
    }
  };
  walk(node);
  return items;
}

function MediaLightbox() {
  const media = useMedia();
  const state = media?.state ?? null;
  const open = Boolean(state);
  const item = state ? state.items[state.index] : null;
  const [zoomed, setZoomed] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const labelId = useId();
  const descriptionId = useId();

  useEffect(() => {
    setZoomed(false);
  }, [state?.index, state?.items]);

  const go = useCallback(
    (direction: -1 | 1) => {
      if (!state || state.items.length < 2) return;
      const next = (state.index + direction + state.items.length) % state.items.length;
      media?.open(state.items, next);
    },
    [media, state],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        go(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        go(1);
      } else if (event.key === "+" || event.key === "=") {
        setZoomed(true);
      } else if (event.key === "-") {
        setZoomed(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go]);

  if (!media) return null;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && media.close()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/85 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-labelledby={labelId}
          aria-describedby={item?.caption || item?.credit ? descriptionId : undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            closeButtonRef.current?.focus();
          }}
          className="fixed inset-0 z-50 flex outline-none"
        >
          <DialogPrimitive.Title id={labelId} className="sr-only">
            {item?.alt || "Pratinjau gambar"}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description id={descriptionId} className="sr-only">
            {[item?.caption, item?.credit ? `Sumber: ${item.credit}` : ""]
              .filter(Boolean)
              .join(". ") || "Pratinjau media artikel. Tekan Escape untuk menutup."}
          </DialogPrimitive.Description>
          <div
            className="flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center p-3 sm:p-6"
            onClick={() => media.close()}
          >

            <div className="absolute right-3 top-3 z-10 flex gap-2 sm:right-5 sm:top-5">
              {item && item.type !== "video" && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setZoomed((value) => !value);
                  }}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-background/90 text-foreground shadow ring-1 ring-border hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={zoomed ? "Perkecil gambar" : "Perbesar gambar"}
                >
                  {zoomed ? <ZoomOut className="h-5 w-5" /> : <ZoomIn className="h-5 w-5" />}
                </button>
              )}
              <button
                ref={closeButtonRef}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  media.close();
                }}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-background/90 text-foreground shadow ring-1 ring-border hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Tutup pratinjau"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {state && state.items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    go(-1);
                  }}
                  className="absolute left-2 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 text-foreground shadow ring-1 ring-border hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
                  aria-label="Gambar sebelumnya"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    go(1);
                  }}
                  className="absolute right-2 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 text-foreground shadow ring-1 ring-border hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
                  aria-label="Gambar berikutnya"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}

            {item && (
              <figure
                className={cn(
                  "flex max-h-full min-h-0 w-full max-w-6xl flex-col",
                  zoomed ? "max-h-none overflow-auto" : "items-center",
                )}
                onClick={(event) => event.stopPropagation()}
              >
                {item.type === "video" ? (
                  <video
                    key={item.src}
                    src={item.src}
                    poster={item.poster}
                    controls
                    playsInline
                    autoPlay
                    className="max-h-[min(80vh,100%)] w-auto max-w-full rounded-lg bg-black"
                  />
                ) : (
                  <img
                    src={item.src}
                    alt={item.alt}
                    className={cn(
                      "rounded-lg",
                      zoomed
                        ? "max-w-none cursor-zoom-out"
                        : "max-h-[min(80vh,100%)] w-auto max-w-full cursor-zoom-in object-contain",
                    )}
                    style={zoomed ? { width: "min(200vw, 2000px)" } : undefined}
                    onClick={() => setZoomed((value) => !value)}
                  />
                )}
                {(item.caption || item.credit || (state && state.items.length > 1)) && (
                  <figcaption className="mt-3 max-w-3xl text-center text-sm text-white/90">
                    {state && state.items.length > 1 && (
                      <span className="mb-1 block text-xs text-white/60">
                        {state.index + 1} / {state.items.length}
                      </span>
                    )}
                    {item.caption && <span className="block">{item.caption}</span>}
                    {item.credit && <span className="mt-1 block text-xs text-white/70">Sumber: {item.credit}</span>}
                  </figcaption>
                )}
              </figure>
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
