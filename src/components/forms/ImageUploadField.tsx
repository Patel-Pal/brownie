"use client";

import { useRef, useState } from "react";
import { Button, CircularProgress, Stack, TextField } from "@mui/material";
import { ImagePlus } from "lucide-react";
import { apiRequest, ApiError } from "@/lib/api-client";
import { useUiStore } from "@/stores/ui.store";
import type { UploadSignature } from "@/lib/cloudinary";

interface ImageUploadFieldProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  error?: string;
}

/**
 * Image input that supports both a signed direct upload to Cloudinary and a pasted URL.
 * The API secret never reaches the browser: only a short-lived signature is requested.
 */
export function ImageUploadField({ value, onChange, label = "Image", error }: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const showToast = useUiStore((s) => s.showToast);

  async function handleFile(file: File) {
    if (file.size > 5 * 1024 * 1024) {
      showToast("Image must be 5 MB or smaller.", "error");
      return;
    }
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      showToast("Only JPG, PNG or WebP images are allowed.", "error");
      return;
    }

    setUploading(true);
    try {
      const { data: sig } = await apiRequest<UploadSignature>("/api/uploads/signature", {
        method: "POST",
      });

      const form = new FormData();
      form.append("file", file);
      form.append("api_key", sig.apiKey);
      form.append("timestamp", String(sig.timestamp));
      form.append("signature", sig.signature);
      form.append("folder", sig.folder);
      form.append("allowed_formats", sig.allowedFormats);

      const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, {
        method: "POST",
        body: form,
      });
      const json = (await res.json()) as { secure_url?: string; error?: { message?: string } };
      if (!res.ok || !json.secure_url) {
        throw new Error(json.error?.message || "Upload failed. Try again or paste a URL.");
      }

      onChange(json.secure_url);
      showToast("Image uploaded.", "success");
    } catch (err) {
      const message =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Upload failed. Paste an image URL instead.";
      showToast(message, "error");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <Stack spacing={1.25}>
      <TextField
        label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        error={Boolean(error)}
        helperText={error || "Paste an https image URL, or upload a JPG, PNG or WebP up to 5 MB."}
        fullWidth
        size="small"
        placeholder="https://res.cloudinary.com/..."
        slotProps={{
          input: {
            endAdornment: uploading ? <CircularProgress size={18} /> : undefined,
          },
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />
        <Button
          variant="outlined"
          size="small"
          disabled={uploading}
          startIcon={<ImagePlus className="h-4 w-4" />}
          onClick={() => inputRef.current?.click()}
          sx={{ borderColor: "#D9C4AE", color: "#3B2117" }}
        >
          {uploading ? "Uploading..." : "Upload image"}
        </Button>
        {value ? (
          <Button size="small" color="inherit" onClick={() => onChange("")}>
            Remove
          </Button>
        ) : null}
      </div>
    </Stack>
  );
}
