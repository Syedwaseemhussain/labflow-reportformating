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
    currentStage
}: BulkActionsBarProps) {
    return (
        <>
            {/* ✅ FIXED ACTION BAR (ALWAYS VISIBLE) */}
            <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t shadow-lg">
                <div className="container mx-auto px-4 py-3 flex items-center justify-between">

                    <div className="flex flex-col">
                        <span className="font-semibold text-sm">
                            {selectedCount} report{selectedCount > 1 ? "s" : ""} selected
                        </span>

                        {isLoading && (
                            <span className="text-xs text-gray-500">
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
            <div className="h-20"></div>

            {/* ✅ EXISTING FULLSCREEN LOADER */}
            {isLoading && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm">
                    <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md">
                        <div className="flex flex-col items-center">
                            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-6" />
                            <h3 className="text-xl font-bold mb-2">Processing Reports</h3>
                            <p className="text-gray-600 mb-6 text-center">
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
