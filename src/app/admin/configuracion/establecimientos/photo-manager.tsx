"use client";

import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";

import { locationPhotoPublicUrl } from "@/lib/storage";
import { uploadLocationPhoto, removeLocationPhoto } from "./actions";

export function PhotoManager({ locationId, photos }: { locationId: string; photos: string[] }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, startUpload] = useTransition();
  const [removingPath, setRemovingPath] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);
    startUpload(async () => {
      const result = await uploadLocationPhoto(locationId, formData);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Foto subida.");
    });
  }

  function handleRemove(path: string) {
    setRemovingPath(path);
    startUpload(async () => {
      const result = await removeLocationPhoto(locationId, path);
      if (!result.ok) {
        toast.error(result.error);
      }
      setRemovingPath(null);
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {photos.map((path) => (
          <div key={path} className="group relative size-24 overflow-hidden rounded-lg border border-border">
            <Image
              src={locationPhotoPublicUrl(path)}
              alt=""
              fill
              sizes="96px"
              className="object-cover"
              unoptimized
            />
            <button
              type="button"
              onClick={() => handleRemove(path)}
              disabled={uploading}
              className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100 disabled:opacity-100"
              aria-label="Borrar foto"
            >
              {removingPath === path ? (
                <Loader2 className="size-5 animate-spin text-white" />
              ) : (
                <Trash2 className="size-5 text-white" />
              )}
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex size-24 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-muted-foreground transition-colors hover:bg-muted/40 disabled:opacity-50"
        >
          {uploading && removingPath === null ? (
            <Loader2 className="size-5 animate-spin" />
          ) : (
            <>
              <Plus className="size-5" />
              <span className="text-xs">Añadir</span>
            </>
          )}
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      <p className="text-xs text-muted-foreground">JPG, PNG o WebP, hasta 8 MB.</p>
    </div>
  );
}
