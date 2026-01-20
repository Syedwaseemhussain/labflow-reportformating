import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LayoutTemplate, Printer, Sparkles, FileText, Ruler } from "lucide-react";

export function PrintModeDialog({ open, onClose, onSelect }) {
  const [selectedMode, setSelectedMode] = useState<"plain" | null>(null);
  const [topSpace, setTopSpace] = useState(135); // Changed default to match image
  const [bottomSpace, setBottomSpace] = useState(10); // Changed default to match image

    // ✅ RESET WHEN DIALOG OPENS/CLOSES
  useEffect(() => {
    if (open) {
      // Dialog open hone par reset karo
      setSelectedMode(null);
      setTopSpace(135);
      setBottomSpace(10);
    }
  }, [open]);

  const handlePlainModeSelect = () => {
    onSelect({
      mode: "plain",
      spacing: {
        topSpace: Math.max(0, topSpace),
        bottomSpace: Math.max(0, bottomSpace),
      },
    });
    onClose();
  };

  const handleNormalModeSelect = () => {
    onSelect({
      mode: "letterhead",
    });
    onClose();
  };


  const handleLetterheadToggle = () => {
    setSelectedMode(selectedMode === "plain" ? null : "plain");
  };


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
          {/* Mode 1: LabFlow Design (was Normal Mode) */}
          <button
            onClick={handleNormalModeSelect}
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

          {/* Mode 2: Letterhead Mode */}
          <div className="border border-border rounded-xl overflow-hidden">
            <button
              onClick={handleLetterheadToggle}
              className="
                group w-full flex items-center gap-3 p-3
                bg-background hover:bg-muted
                transition-all duration-200
                focus:outline-none focus:ring-2 focus:ring-primary
                border-b border-border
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
                  Letterhead Mode
                </span>

                <span className="text-xs sm:text-sm text-muted-foreground truncate max-w-[270px]">
                  No branding. Custom spacing for pre-printed paper.
                </span>
              </div>
            </button>

            {/* Spacing Inputs - Only show when Letterhead is selected */}
            {selectedMode === "plain" && (
              <div className="p-4 bg-muted/30 space-y-4">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Ruler className="h-4 w-4" />
                  Custom Spacing for Letterhead
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="topSpace" className="text-xs">
                      Top Space (px)
                    </Label>
                    <Input
                      id="topSpace"
                      type="number"
                      value={topSpace}
                      onChange={(e) => setTopSpace(Number(e.target.value))}
                      className="h-9 text-sm"
                      placeholder="e.g., 150"
                    />
                    <p className="text-xs text-muted-foreground">
                      Space from top edge
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bottomSpace" className="text-xs">
                      Bottom Space (px)
                    </Label>
                    <Input
                      id="bottomSpace"
                      type="number"
                      value={bottomSpace}
                      onChange={(e) => setBottomSpace(Number(e.target.value))}
                      className="h-9 text-sm"
                      placeholder="e.g., 100"
                    />
                    <p className="text-xs text-muted-foreground">
                      Space from bottom edge
                    </p>
                  </div>
                </div>

                {/* Preview */}
                <div className="text-xs text-muted-foreground bg-background p-3 rounded border">
                  <p className="font-medium mb-1">Preview:</p>
                  <p>• Top empty space: <strong>{topSpace}px</strong></p>
                  <p>• Bottom empty space: <strong>{bottomSpace}px</strong></p>
                  <p className="mt-2">
                    Adjust to fit your letterhead paper perfectly.
                  </p>
                </div>

                {/* Print Button */}
                <Button onClick={handlePlainModeSelect} className="w-full">
                  <Printer className="mr-2 h-4 w-4" />
                  Print with {topSpace}px Top, {bottomSpace}px Bottom
                </Button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}