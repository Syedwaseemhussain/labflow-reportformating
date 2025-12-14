import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { LayoutTemplate, Printer, Sparkles, FileText } from "lucide-react";

export function PrintModeDialog({ open, onClose, onSelect }) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent
        className="max-w-[95vw] w-full sm:max-w-md p-0 rounded-xl border-0 shadow-2xl"
        style={{ minWidth: 0 }}
      >
        <DialogHeader className="space-y-0 pt-5 pb-1">
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
              <FileText className="h-6 w-6 text-white" />
            </div>
            <DialogTitle className="mt-3 text-center text-lg sm:text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Choose Print Format
            </DialogTitle>
            <p className="mt-1 text-center text-xs sm:text-sm text-muted-foreground max-w-xs">
              Pick the best format for your printout.
            </p>
          </div>
        </DialogHeader>

        <div className="flex flex-col gap-3 px-2 pb-1 sm:pb-2 pt-2">
          {/* LabFlow Design */}
          <button
            onClick={() => {
              onSelect("letterhead");
              onClose();
            }}
            className={`
              group w-full flex items-center gap-3 p-3 rounded-xl border border-blue-100
              bg-gradient-to-br from-blue-50 to-purple-50 hover:from-blue-100 hover:to-purple-100
              shadow hover:shadow-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-400
              active:scale-[0.98]
            `}
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <LayoutTemplate className="h-6 w-6 text-white" />
            </div>
            <div className="flex flex-col flex-1 items-start min-w-0">
              <div className="flex gap-2 items-center">
                <span className="font-bold text-blue-900 text-base sm:text-lg">LabFlow Design</span>
                <span className="flex items-center gap-1 px-2 py-0.5 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full text-white text-xs font-bold">
                  <Sparkles className="h-3 w-3" /> Recommended
                </span>
              </div>
              <span className="text-xs sm:text-sm text-muted-foreground truncate max-w-[210px] sm:max-w-[270px]">
                Modern PDF with lab branding, logo and footer. Best for digital sharing or plain paper.
              </span>
            </div>
          </button>
          {/* Letterhead */}
          <button
            onClick={() => {
              onSelect("plain");
              onClose();
            }}
            className={`
              group w-full flex items-center gap-3 p-3 rounded-xl border border-gray-200
              bg-white hover:bg-gray-50
              shadow transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-400
              active:scale-[0.98]
            `}
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-100 rounded-lg flex items-center justify-center">
              <Printer className="h-6 w-6 text-gray-600" />
            </div>
            <div className="flex flex-col flex-1 items-start min-w-0">
              <span className="font-bold text-gray-800 text-base sm:text-lg mb-0.5">Lab's Letter Head</span>
              <span className="text-xs sm:text-sm text-muted-foreground truncate max-w-[210px] sm:max-w-[270px]">
                No branding. Use for printing on official pre-printed lab paper.
              </span>
            </div>
          </button>
        </div>

        <DialogFooter className="pt-2 pb-3 px-2">

        </DialogFooter>
      </DialogContent>
    </Dialog >
  );
}
