import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { LayoutTemplate, Printer, Sparkles, FileText } from "lucide-react";

export function PrintModeDialog({ open, onClose, onSelect }) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent
        className="
          max-w-[95vw] w-full sm:max-w-md
          p-0 rounded-xl
          bg-card
          border border-border
          shadow-2xl
        "
        style={{ minWidth: 0 }}
      >
        <DialogHeader className="pt-5 pb-2">
          <div className="flex flex-col items-center">
            <div
              className="
                w-12 h-12 rounded-full
                bg-primary/10
                flex items-center justify-center
              "
            >
              <FileText className="h-6 w-6 text-primary" />
            </div>

            <DialogTitle
              className="
                mt-3 text-center text-lg sm:text-xl
                font-bold text-foreground
              "
            >
              Choose Print Format
            </DialogTitle>

            <p className="mt-1 text-center text-xs sm:text-sm text-muted-foreground max-w-xs">
              Pick the best format for your printout.
            </p>
          </div>
        </DialogHeader>

        <div className="flex flex-col gap-3 px-3 pb-3">
          {/* LabFlow Design */}
          <button
            onClick={() => {
              onSelect("letterhead");
              onClose();
            }}
            className="
              group w-full flex items-center gap-3 p-3 rounded-xl
              border border-border
              bg-muted/40 hover:bg-muted/70
              transition-all duration-200
              focus:outline-none focus:ring-2 focus:ring-primary
              active:scale-[0.98]
            "
          >
            <div
              className="
                w-10 h-10 sm:w-12 sm:h-12 rounded-lg
                bg-primary
                flex items-center justify-center
              "
            >
              <LayoutTemplate className="h-6 w-6 text-primary-foreground" />
            </div>

            <div className="flex flex-col flex-1 items-start min-w-0">
              <div className="flex gap-2 items-center">
                <span className="font-bold text-foreground text-base sm:text-lg">
                  LabFlow Design
                </span>

                <span
                  className="
                    flex items-center gap-1 px-2 py-0.5
                    rounded-full text-xs font-semibold
                    bg-emerald-500/15 text-emerald-600
                    dark:text-emerald-400
                  "
                >
                  <Sparkles className="h-3 w-3" />
                  Recommended
                </span>
              </div>

              <span className="text-xs sm:text-sm text-muted-foreground truncate max-w-[270px]">
                Modern PDF with lab branding, logo and footer.
              </span>
            </div>
          </button>

          {/* Letterhead */}
          <button
            onClick={() => {
              onSelect("plain");
              onClose();
            }}
            className="
              group w-full flex items-center gap-3 p-3 rounded-xl
              border border-border
              bg-background hover:bg-muted
              transition-all duration-200
              focus:outline-none focus:ring-2 focus:ring-primary
              active:scale-[0.98]
            "
          >
            <div
              className="
                w-10 h-10 sm:w-12 sm:h-12 rounded-lg
                bg-muted
                flex items-center justify-center
              "
            >
              <Printer className="h-6 w-6 text-muted-foreground" />
            </div>

            <div className="flex flex-col flex-1 items-start min-w-0">
              <span className="font-bold text-foreground text-base sm:text-lg">
                Lab&apos;s Letter Head
              </span>

              <span className="text-xs sm:text-sm text-muted-foreground truncate max-w-[270px]">
                No branding. Use for pre-printed official lab paper.
              </span>
            </div>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
