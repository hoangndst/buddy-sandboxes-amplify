"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import Cropper, { type Area } from "react-easy-crop"
import { CameraIcon, Spinner, TrashIcon } from "@phosphor-icons/react"

import {
  beginProfileImageUpload,
  completeProfileImageUpload,
  deleteProfileImage,
} from "@/app/actions/profile-images"
import {
  maxProfileImageBytes,
  maxProfileImageInputBytes,
  type ProfileImageTarget,
} from "@/lib/profile-image-shared"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { toast } from "@/components/ui/toast"

type SelectedImage = { file: File; url: string }

async function cropToWebp(file: File, crop: Area): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  try {
    if (bitmap.width * bitmap.height > 40_000_000) {
      throw new Error("This image has too many pixels to edit safely.")
    }
    const canvas = document.createElement("canvas")
    const context = canvas.getContext("2d")
    if (!context) throw new Error("Your browser could not process this image.")

    for (const dimension of [512, 448, 384, 320]) {
      canvas.width = dimension
      canvas.height = dimension
      context.clearRect(0, 0, dimension, dimension)
      context.drawImage(
        bitmap,
        crop.x,
        crop.y,
        crop.width,
        crop.height,
        0,
        0,
        dimension,
        dimension
      )
      for (const quality of [0.88, 0.84, 0.8, 0.76]) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/webp", quality)
        )
        if (!blob || blob.type !== "image/webp") {
          throw new Error("Your browser could not encode a WebP image.")
        }
        if (blob.size <= maxProfileImageBytes) return blob
      }
    }
    throw new Error("This crop is too detailed to fit under 300 KB.")
  } finally {
    bitmap.close()
  }
}

export function ProfileImageEditor({
  target,
  imageUrl,
  name,
  className,
}: {
  target: ProfileImageTarget
  imageUrl: string | null
  name: string
  className?: string
}) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [currentImage, setCurrentImage] = useState(imageUrl)
  const [selectedImage, setSelectedImage] = useState<SelectedImage | null>(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [cropPixels, setCropPixels] = useState<Area | null>(null)
  const [busy, setBusy] = useState(false)
  const fallback = name.trim().slice(0, 1).toUpperCase() || "?"

  useEffect(
    () => () => {
      if (selectedImage) URL.revokeObjectURL(selectedImage.url)
    },
    [selectedImage]
  )

  function chooseFile(file?: File) {
    if (!file) return
    if (file.size > maxProfileImageInputBytes) {
      toast.add({
        title: "Image is too large",
        description: "Choose an image under 5 MB.",
        type: "error",
      })
      if (inputRef.current) inputRef.current.value = ""
      return
    }
    if (!file.type.startsWith("image/")) {
      toast.add({ title: "Choose an image file", type: "error" })
      return
    }
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCropPixels(null)
    setSelectedImage({ file, url: URL.createObjectURL(file) })
  }

  async function saveCrop() {
    if (!selectedImage || !cropPixels) return
    setBusy(true)
    try {
      const optimized = await cropToWebp(selectedImage.file, cropPixels)
      const prepared = await beginProfileImageUpload(target, optimized.size)
      if ("error" in prepared) throw new Error(prepared.error)

      const response = await fetch(prepared.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": "image/webp" },
        body: optimized,
        credentials: "omit",
      })
      if (!response.ok) throw new Error("The image could not be uploaded.")

      const saved = await completeProfileImageUpload(target, prepared.uploadKey)
      if ("error" in saved) throw new Error(saved.error)
      setCurrentImage(saved.imageUrl || null)
      setSelectedImage(null)
      router.refresh()
      toast.add({ title: "Profile image updated", type: "success" })
    } catch (error) {
      toast.add({
        title: "Could not update profile image",
        description:
          error instanceof Error ? error.message : "Please try again.",
        type: "error",
      })
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  async function remove() {
    setBusy(true)
    try {
      const result = await deleteProfileImage(target)
      if ("error" in result) throw new Error(result.error)
      setCurrentImage(null)
      router.refresh()
      toast.add({ title: "Profile image removed", type: "success" })
    } catch (error) {
      toast.add({
        title: "Could not remove profile image",
        description:
          error instanceof Error ? error.message : "Please try again.",
        type: "error",
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={className}>
      <Input
        ref={inputRef}
        type="file"
        accept="image/*"
        aria-label={`Choose a profile photo for ${name}`}
        className="sr-only"
        disabled={busy}
        onChange={(event) => chooseFile(event.currentTarget.files?.[0])}
      />
      <div className="group/profile relative size-fit">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={
            busy
              ? "Uploading profile photo"
              : `${currentImage ? "Change" : "Add"} profile photo for ${name}`
          }
          title="Change profile photo (up to 5 MB)"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="relative size-fit rounded-full p-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Avatar size="lg" className="size-12 sm:size-14">
            <AvatarImage src={currentImage ?? undefined} alt={name} />
            <AvatarFallback>{fallback}</AvatarFallback>
          </Avatar>
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-full bg-foreground/45 text-background opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within/profile:opacity-100 sm:group-hover/profile:opacity-100">
            {busy ? (
              <Spinner aria-hidden="true" />
            ) : (
              <CameraIcon aria-hidden="true" />
            )}
          </span>
        </Button>
        {currentImage ? (
          <Button
            type="button"
            size="icon-sm"
            variant="secondary"
            aria-label={`Remove profile photo for ${name}`}
            title="Remove profile photo"
            disabled={busy}
            onClick={() => void remove()}
            className="absolute -right-1 -bottom-1 rounded-full opacity-100 sm:opacity-0 sm:group-focus-within/profile:opacity-100 sm:group-hover/profile:opacity-100"
          >
            <TrashIcon aria-hidden="true" />
          </Button>
        ) : null}
      </div>

      <Dialog
        open={Boolean(selectedImage)}
        onOpenChange={(open) => {
          if (!open && !busy) setSelectedImage(null)
        }}
      >
        <DialogContent className="sm:max-w-md" showCloseButton={!busy}>
          <DialogHeader>
            <DialogTitle>Adjust profile photo</DialogTitle>
          </DialogHeader>
          {selectedImage ? (
            <>
              <div className="relative aspect-square w-full overflow-hidden bg-muted">
                <Cropper
                  image={selectedImage.url}
                  crop={crop}
                  zoom={zoom}
                  minZoom={0.25}
                  maxZoom={4}
                  aspect={1}
                  cropShape="round"
                  showGrid={false}
                  restrictPosition
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={(_, areaPixels) => setCropPixels(areaPixels)}
                />
              </div>
              <label className="grid gap-3 text-sm">
                <span className="flex justify-between gap-3">
                  <span>Zoom</span>
                  <span className="text-muted-foreground">
                    {zoom.toFixed(1)}×
                  </span>
                </span>
                <Slider
                  min={0.25}
                  max={4}
                  step={0.05}
                  value={[zoom]}
                  onValueChange={(value) =>
                    setZoom(Array.isArray(value) ? Number(value[0] ?? 1) : 1)
                  }
                  aria-label="Zoom profile photo"
                />
              </label>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setSelectedImage(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={busy || !cropPixels}
                  onClick={() => void saveCrop()}
                >
                  {busy ? (
                    <Spinner data-icon="inline-start" aria-hidden="true" />
                  ) : null}
                  Save photo
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
