"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ExternalLink, Maximize2, X } from "lucide-react";

export interface ImageLightboxProps {
  src: string;
  alt: string;
  title?: string;
  caption?: string;
  /** CSS classes applied to the inline preview `<img>`. */
  imgClassName?: string;
  /** CSS classes applied to the clickable trigger wrapper button. */
  triggerClassName?: string;
  /** Show an "Open original" link in the lightbox header (auto-hidden for blob: URLs). */
  allowOpenOriginal?: boolean;
  onLoad?: React.ReactEventHandler<HTMLImageElement>;
  onError?: React.ReactEventHandler<HTMLImageElement>;
}

/**
 * Accessible thumbnail-to-lightbox viewer built on Radix Dialog.
 * Supports keyboard focus trapping, Escape dismissal, and full uncropped viewing.
 */
export function ImageLightbox({
  src,
  alt,
  title,
  caption,
  imgClassName = "w-full object-cover",
  triggerClassName = "",
  allowOpenOriginal = true,
  onLoad,
  onError,
}: ImageLightboxProps) {
  const [open, setOpen] = React.useState(false);
  const canOpenOriginal =
    allowOpenOriginal && !src.startsWith("blob:") && !src.startsWith("data:");

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label={`View full-size image: ${alt}`}
          className={`group relative block w-full cursor-zoom-in overflow-hidden rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary ${triggerClassName}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            onLoad={onLoad}
            onError={onError}
            className={imgClassName}
          />
          <span
            aria-hidden
            className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-md bg-bg-chrome/85 px-2.5 py-1 text-xs font-medium text-text-on-chrome opacity-90 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Expand</span>
          </span>
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0F172A]/80 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[92vh] w-[calc(100%-1.5rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-border-default bg-bg-surface shadow-lg sm:w-[calc(100%-3rem)]">
          <div className="flex items-start justify-between gap-3 border-b border-border-default px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <Dialog.Title className="truncate font-display text-base font-semibold text-text-primary">
                {title ?? alt}
              </Dialog.Title>
              {caption && (
                <Dialog.Description className="mt-0.5 truncate text-xs text-text-secondary">
                  {caption}
                </Dialog.Description>
              )}
              {!caption && (
                <Dialog.Description className="sr-only">
                  Full-size preview of {alt}. Press Escape to close.
                </Dialog.Description>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {canOpenOriginal && (
                <a
                  href={src}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border-default px-3 text-xs font-medium text-text-primary transition-colors hover:bg-bg-subtle md:min-h-[36px]"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  <span className="hidden sm:inline">Open original</span>
                </a>
              )}
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close image preview"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-bg-subtle hover:text-text-primary cursor-pointer md:h-9 md:w-9"
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </Dialog.Close>
            </div>
          </div>

          <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-bg-page p-3 sm:p-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt}
              className="max-h-[75vh] w-auto max-w-full rounded-md object-contain"
            />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
