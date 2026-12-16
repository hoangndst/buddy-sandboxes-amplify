"use client"
import { useState } from "react"
import Link from "next/link"
import { DotsThreeIcon } from "@phosphor-icons/react"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog"
import {
  discardMarketplaceDraftAction,
  withdrawMarketplaceListingAction,
} from "@/app/actions/marketplace"
import { SubmitButton } from "@/components/submit-button"

export function ListingMenu({
  id,
  name,
  revision,
  links,
  editing,
  live,
}: {
  id: string
  name: string
  revision: number
  links: { label: string; href: string }[]
  editing: boolean
  live: boolean
}) {
  const [confirm, setConfirm] = useState<"discard" | "withdraw" | null>(null)
  const discard = confirm === "discard"
  const label = discard ? "Discard draft" : "Withdraw listing"
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="icon"
              aria-label={"Actions for " + name}
            />
          }
        >
          <DotsThreeIcon weight="bold" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          {links.map((link) => (
            <DropdownMenuItem
              key={link.href}
              render={<Link href={link.href} />}
            >
              {link.label}
            </DropdownMenuItem>
          ))}
          {(editing || live) && <DropdownMenuSeparator />}
          {editing && (
            <DropdownMenuItem
              variant="destructive"
              onClick={() => setConfirm("discard")}
            >
              Discard draft
            </DropdownMenuItem>
          )}
          {live && (
            <DropdownMenuItem
              variant="destructive"
              onClick={() => setConfirm("withdraw")}
            >
              Withdraw listing
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog
        open={!!confirm}
        onOpenChange={(open) => {
          if (!open) setConfirm(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{label}?</AlertDialogTitle>
            <AlertDialogDescription>
              {discard
                ? "The draft for " +
                  name +
                  " will be deleted. Published versions stay unchanged."
                : "This hides " +
                  name +
                  " from the marketplace. Existing installations and drafts stay unchanged."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <form
              action={
                discard
                  ? discardMarketplaceDraftAction
                  : withdrawMarketplaceListingAction
              }
            >
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="revision" value={revision} />
              <SubmitButton variant="destructive">{label}</SubmitButton>
            </form>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
