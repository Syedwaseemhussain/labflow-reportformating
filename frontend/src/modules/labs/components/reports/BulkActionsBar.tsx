import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Download, Printer } from "lucide-react";

interface BulkActionsBarProps {
    selectedCount: number;
    totalCount?: number;
    onDownload: () => void | Promise<void>;
    onPrint: () => void | Promise<void>;
    isLoading: boolean;
    progress: number;
    currentStage: string;
}

export function BulkActionsBar({
    selectedCount,
    onDownload,
    onPrint,
    isLoading,
    progress,
    currentStage,
}: BulkActionsBarProps) {
    return (
        <>
            {/* FIXED ACTION BAR */}
            <div
                className="
          fixed bottom-0 left-0 right-0 z-40
          bg-card
          border-t border-border
          shadow-lg
        "
            >
                <div className="container mx-auto px-4 py-3 flex items-center justify-between">
                    <div className="flex flex-col">
                        <span className="font-semibold text-sm text-foreground">
                            {selectedCount} report{selectedCount > 1 ? "s" : ""} selected
                        </span>

                        {isLoading && (
                            <span className="text-xs text-muted-foreground">
                                {currentStage || "Processing…"} ({Math.round(progress)}%)
                            </span>
                        )}
                    </div>

                    <div className="flex gap-2">
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={onPrint}
                            disabled={isLoading}
                            className="hover:bg-muted"
                        >
                            <Printer className="h-4 w-4 mr-1" />
                            Print
                        </Button>

                        <Button
                            size="sm"
                            onClick={onDownload}
                            disabled={isLoading}
                        >
                            <Download className="h-4 w-4 mr-1" />
                            Download
                        </Button>
                    </div>
                </div>
            </div>

            {/* Spacer so content is not hidden */}
            <div className="h-20" />

            {/* FULLSCREEN LOADER */}
            {isLoading && (
                <div className="
          fixed inset-0 z-50
          bg-black/60 dark:bg-black/70
          backdrop-blur-sm
          flex items-center justify-center
        ">
                    <div className="
            bg-card
            p-8 rounded-2xl
            shadow-2xl
            w-full max-w-md
            border border-border
          ">
                        <div className="flex flex-col items-center">
                            <div className="
                w-16 h-16
                border-4
                border-primary/30
                border-t-primary
                rounded-full
                animate-spin
                mb-6
              " />

                            <h3 className="text-xl font-bold mb-2 text-foreground">
                                Processing Reports
                            </h3>

                            <p className="text-muted-foreground mb-6 text-center">
                                {currentStage || "Preparing your documents..."}
                            </p>

                            <Progress value={progress} className="h-3 w-full" />
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

