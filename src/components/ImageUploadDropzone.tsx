"use client";

import { ImagePlus, Loader2, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { useToast } from "@/components/ToastProvider";

export interface ImageUploadActionResult {
  publicUrl: string | null;
  error: string | null;
}

interface ImageUploadDropzoneProps {
  label: string;
  helperText?: string;
  value: string | null;
  onChange: (url: string | null) => void;
  onUpload: (formData: FormData) => Promise<ImageUploadActionResult>;
  fieldName?: string;
  variant?: "banner" | "logo";
}

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

export function ImageUploadDropzone({
  label,
  helperText = "PNG, JPG, or WebP • Max 5MB",
  value,
  onChange,
  onUpload,
  fieldName = "file",
  variant = "banner",
}: ImageUploadDropzoneProps) {
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, startUpload] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  function processFile(file: File | undefined) {
    if (!file) return;
    setError(null);

    if (!ALLOWED_TYPES.includes(file.type)) {
      const msg = "Unsupported format. Please upload a PNG, JPG, or WebP image.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (file.size > MAX_BYTES) {
      const msg = "Image is too large. Maximum file size is 5MB.";
      setError(msg);
      toast.error(msg);
      return;
    }

    const formData = new FormData();
    formData.append(fieldName, file);

    startUpload(async () => {
      const result = await onUpload(formData);
      if (result.error) {
        setError(result.error);
        toast.error(result.error);
      } else if (result.publicUrl) {
        onChange(result.publicUrl);
        toast.success("Image uploaded successfully.");
      }
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    });
  }

  return (
    <div>
      <span className="block text-xs font-medium text-slate-300">
        {label} <span className="text-slate-500">(optional)</span>
      </span>

      {value ? (
        variant === "logo" ? (
          <div className="mt-2 flex items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#040814]/80 p-3.5">
            <div className="flex items-center gap-3.5">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-cyan-400/30 bg-[#070d1f] shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={value}
                  alt="Club logo preview"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-100">
                  Logo ready
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Displayed on club cards
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={isUploading}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10 disabled:opacity-50"
              >
                <ImagePlus className="h-3.5 w-3.5 text-cyan-400" />
                <span>Replace</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  onChange(null);
                }}
                disabled={isUploading}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-2 overflow-hidden rounded-2xl border border-white/15 bg-[#040814]">
            <div className="aspect-video w-full overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={value}
                alt="Uploaded preview"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-[#070d1f]/90 px-3.5 py-2.5">
              <span className="text-xs text-slate-400">Photo attached</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  disabled={isUploading}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-white/10 disabled:opacity-50"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Replace</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    onChange(null);
                  }}
                  disabled={isUploading}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          </div>
        )
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            processFile(e.dataTransfer.files?.[0]);
          }}
          onClick={() => !isUploading && inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !isUploading) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`mt-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-5 py-6 text-center transition ${
            isDragging
              ? "border-cyan-400 bg-cyan-500/10"
              : "border-white/15 bg-[#040814]/70 hover:border-cyan-400/40 hover:bg-[#08122b]"
          }`}
        >
          {isUploading ? (
            <>
              <Loader2 className="h-7 w-7 animate-spin text-cyan-400" />
              <p className="mt-2 text-xs font-medium text-slate-200">
                Uploading image...
              </p>
            </>
          ) : (
            <>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300">
                <UploadCloud className="h-5 w-5" />
              </div>
              <p className="mt-2.5 text-xs font-semibold text-slate-200">
                Drop an image here, or click to browse
              </p>
              <p className="mt-1 text-[11px] text-slate-500">{helperText}</p>
            </>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => processFile(e.target.files?.[0])}
        className="hidden"
      />

      {error && <p className="mt-1.5 text-xs text-rose-400">{error}</p>}
    </div>
  );
}
