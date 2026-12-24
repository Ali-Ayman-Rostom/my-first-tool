"use client";

import { ImagePlus, Loader2, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { uploadEventCoverAction } from "@/app/admin/actions";

interface CoverImageDropzoneProps {
  value: string | null;
  onChange: (url: string | null) => void;
  inputName?: string;
}

export function CoverImageDropzone({
  value,
  onChange,
  inputName = "image_url",
}: CoverImageDropzoneProps) {
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, startUpload] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  function processFile(file: File | undefined) {
    if (!file) return;
    setError(null);

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Please upload a PNG, JPG, or WebP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5MB or smaller.");
      return;
    }

    const formData = new FormData();
    formData.append("cover", file);

    startUpload(async () => {
      const result = await uploadEventCoverAction(formData);
      if (result.error) {
        setError(result.error);
      } else if (result.publicUrl) {
        onChange(result.publicUrl);
      }
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    });
  }

  return (
    <div>
      <span className="block text-sm font-medium text-slate-200">
        Cover Image <span className="text-xs text-slate-500">(optional)</span>
      </span>
      <input type="hidden" name={inputName} value={value ?? ""} />

      {value ? (
        <div className="relative mt-2 overflow-hidden rounded-2xl border border-white/15 bg-[#040814]">
          <div className="aspect-video w-full overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt="Event cover preview"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-[#070d1f]/90 px-3.5 py-2.5">
            <span className="truncate text-xs text-slate-400">
              Cover image ready
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={isUploading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-white/10 disabled:opacity-50"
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
          className={`mt-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-8 text-center transition ${
            isDragging
              ? "border-cyan-400 bg-cyan-500/10"
              : "border-white/15 bg-[#040814]/70 hover:border-cyan-400/40 hover:bg-[#08122b]"
          }`}
        >
          {isUploading ? (
            <>
              <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
              <p className="mt-2.5 text-sm font-medium text-slate-200">
                Uploading cover image...
              </p>
            </>
          ) : (
            <>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300">
                <UploadCloud className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-200">
                Drop a 16:9 workshop cover here, or click to browse
              </p>
              <p className="mt-1 text-xs text-slate-500">
                PNG, JPG, or WebP &bull; Max 5MB
              </p>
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
