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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

type SelectedImage = { file: File; url: string }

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
  const [deleteOpen, setDeleteOpen] = useState(false)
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
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCropPixels(null)
    setSelectedImage({ file, url: URL.createObjectURL(file) })
  }

  async function saveCrop() {
    if (!selectedImage || !cropPixels) return
    setBusy(true)
    try {
      const prepared = await beginProfileImageUpload(
        target,
        selectedImage.file.size
      )
      if ("error" in prepared) throw new Error(prepared.error)

      const response = await fetch(prepared.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": "application/octet-stream" },
        body: selectedImage.file,
        credentials: "omit",
      })
      if (!response.ok) throw new Error("The image could not be uploaded.")

      const saved = await completeProfileImageUpload(
        target,
        prepared.uploadKey,
        cropPixels
      )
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
      setDeleteOpen(false)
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
          <span className="pointer-events-none absolute inset-0 hidden items-center justify-center rounded-full bg-foreground/45 text-background opacity-0 transition-opacity sm:flex sm:group-focus-within/profile:opacity-100 sm:group-hover/profile:opacity-100">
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
            onClick={() => setDeleteOpen(true)}
            className="absolute -right-1 -bottom-1 hidden rounded-full opacity-0 sm:inline-flex sm:group-focus-within/profile:opacity-100 sm:group-hover/profile:opacity-100"
          >
            <TrashIcon aria-hidden="true" />
          </Button>
        ) : null}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 sm:hidden">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          <CameraIcon data-icon="inline-start" aria-hidden="true" />
          {currentImage ? "Change photo" : "Add photo"}
        </Button>
        {currentImage ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => setDeleteOpen(true)}
          >
            Remove
          </Button>
        ) : null}
      </div>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove profile photo?</AlertDialogTitle>
            <AlertDialogDescription>
              Your profile will return to its default avatar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={busy}
              onClick={() => void remove()}
            >
              {busy ? (
                <Spinner data-icon="inline-start" aria-hidden="true" />
              ) : null}
              Remove photo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
