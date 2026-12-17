"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, ImageIcon, Plus, X } from "lucide-react";
import { brand, hero } from "@/config/site";
import { BRIEF_STORAGE_KEY, setPendingUploads, uid } from "@/lib/studio/assistant";
import { PHOTO_MAX_BYTES, PHOTO_MAX_COUNT, PHOTO_MIME_TYPES, type LocalUpload, type PhotoMimeType } from "@/lib/studio/types";
import { Sparkle } from "./Logo";

/** Yazılıp silinen örnek brief metni (kaynak sitedeki daktilo efekti). */
function useTypewriter(lines: readonly string[]) {
  const [text, setText] = useState("");
  useEffect(() => {
    let line = 0;
    let i = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const full = lines[line];
      if (!deleting) {
        i++;
        setText(full.slice(0, i));
        if (i === full.length) {
          deleting = true;
          timer = setTimeout(tick, 2200);
          return;
        }
        timer = setTimeout(tick, 45);
      } else {
        i -= 3;
        if (i <= 0) {
          i = 0;
          deleting = false;
          line = (line + 1) % lines.length;
        }
        setText(full.slice(0, Math.max(i, 0)));
        timer = setTimeout(tick, 18);
      }
    };
    timer = setTimeout(tick, 600);
    return () => clearTimeout(timer);
  }, [lines]);
  return text;
}

export function Hero() {
  const placeholder = useTypewriter(hero.prompts);
  const [value, setValue] = useState("");
  const [photos, setPhotos] = useState<LocalUpload[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef(photos);
  const router = useRouter();

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => {
    return () => {
      photosRef.current.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, []);

  const addFiles = (files: FileList) => {
    const valid: LocalUpload[] = [];
    let rejected = false;
    let capped = false;
    const remaining = Math.max(0, PHOTO_MAX_COUNT - photosRef.current.length);
    for (const f of Array.from(files)) {
      if (!PHOTO_MIME_TYPES.includes(f.type as PhotoMimeType) || f.size > PHOTO_MAX_BYTES) {
        rejected = true;
        continue;
      }
      if (valid.length >= remaining) {
        capped = true;
        continue;
      }
      valid.push({ id: uid(), url: URL.createObjectURL(f), name: f.name, file: f });
    }
    setPhotoError(
      rejected
        ? "Yalnızca JPG, PNG veya WEBP (en fazla 10 MB) ekleyebilirsiniz."
        : capped
          ? `Tek videoda en fazla ${PHOTO_MAX_COUNT} fotoğraf kullanabilirsiniz.`
          : null,
    );
    if (valid.length > 0) setPhotos((prev) => [...prev, ...valid]);
  };

  const removePhoto = (id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((p) => p.id !== id);
    });
  };

  const start = () => {
    const brief = value.trim();
    if (brief) sessionStorage.setItem(BRIEF_STORAGE_KEY, brief);
    if (photos.length > 0) setPendingUploads(photos.map((p) => p.file));
    router.push("/app");
  };

  return (
    <section id="baslat" className="px-4 pt-16 text-center sm:pt-20">
      <h1 className="mx-auto max-w-[960px] text-[44px] font-normal leading-[1.1] tracking-[-0.02em] text-[#333] sm:text-[60px] lg:text-[72px]">
        {hero.titleStart} <span className="text-brand-gradient font-medium">{hero.titleHighlight}</span> {hero.titleEnd}
      </h1>
      <p className="mx-auto mt-6 max-w-[780px] text-[17px] leading-relaxed text-black sm:text-[20px]">
        <span className="font-[family-name:var(--font-logo)] font-semibold text-brand-gradient">{brand.name}</span>
        <Sparkle className="mx-1 -mt-1 h-5 w-5" /> {hero.subtitle}
        <br />
        {hero.subtitleEnd}
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          start();
        }}
        className="glass mx-auto mt-10 max-w-[960px] rounded-[20px] p-4 sm:p-8"
      >
        <div className="flex flex-col rounded-2xl bg-white p-4 text-left shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
          <label htmlFor="brief" className="sr-only">İşletmenizi anlatın</label>
          <textarea
            id="brief"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={placeholder}
            rows={5}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                start();
              }
            }}
            className="w-full resize-none bg-transparent text-[16px] text-black outline-none placeholder:text-black/50"
          />
          {photos.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {photos.map((p) => (
                <div key={p.id} className="group relative h-16 w-16 overflow-hidden rounded-xl border border-black/10">
                  {/* eslint-disable-next-line @next/next/no-img-element -- yerel önizleme (blob URL) */}
                  <img src={p.url} alt={p.name} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    aria-label={`${p.name} kaldır`}
                    onClick={() => removePhoto(p.id)}
                    className="absolute right-1 top-1 rounded-full bg-black/65 p-0.5 text-white opacity-90 transition hover:bg-black hover:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
          {photoError && <p className="mt-2 text-xs text-red-600">{photoError}</p>}
          <div className="mt-3 flex items-center justify-between">
            <input
              ref={fileRef}
              type="file"
              accept={PHOTO_MIME_TYPES.join(",")}
              multiple
              hidden
              onChange={(e) => {
                if (e.target.files?.length) addFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-2 whitespace-nowrap rounded-full border border-dashed border-[#e1306c]/50 px-3 py-2 text-[12px] sm:px-4 sm:text-[13px] font-medium text-black/80 transition hover:bg-[#e1306c]/5"
            >
              <Plus className="h-4 w-4 text-[#e1306c]" />
              <span className="sm:hidden">Fotoğraf ekle</span>
              <span className="hidden sm:inline">{hero.photoButton}</span>
              <ImageIcon className="h-4 w-4" />
            </button>
            <button
              type="submit"
              aria-label="Gönder"
              className="btn-brand flex h-11 w-11 items-center justify-center rounded-xl"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
