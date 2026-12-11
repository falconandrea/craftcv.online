"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ReplaceDraftDialogProps {
  open: boolean;
  /** Label of the confirm button, e.g. CHOOSE_FILE or IMPORT */
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Asks before an import replaces the CV saved in this browser. The draft is
 * the user's only copy (no account), so the replacement cannot be undone.
 */
export function ReplaceDraftDialog({
  open,
  confirmLabel,
  onConfirm,
  onCancel,
}: ReplaceDraftDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
    >
      <AlertDialogContent className="bg-[#0a0a12] border-zinc-700/50 text-white">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-[#ff00aa] font-mono">⚠ REPLACE_CURRENT_CV</AlertDialogTitle>
          <AlertDialogDescription className="text-zinc-400 font-mono text-xs">
            Importing replaces the sections found in the file with the CV currently saved in this
            browser. The previous content cannot be recovered. Save a JSON backup from the editor
            first if you want to keep it.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="bg-transparent border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white font-mono text-xs">
            CANCEL
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-[#ff00aa]/20 hover:bg-[#ff00aa]/30 text-[#ff00aa] border border-[#ff00aa]/30 font-mono text-xs"
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
