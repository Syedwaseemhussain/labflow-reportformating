// BulkActionsBar.tsx - Reusable component
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Loader2, Download, Printer } from "lucide-react";

interface BulkActionsBarProps {
    selectedCount: number;
    totalCount: number;
    onDownload: () => Promise<void>;
    onPrint: () => Promise<void>;
    isLoading: boolean;
    progress: number;
    currentStage: string;
}

export function BulkActionsBar({
    selectedCount,
    totalCount,
    onDownload,
    onPrint,
    isLoading,
    progress,
    currentStage
}: BulkActionsBarProps) {
    // console.log("🟢 BulkActionsBar RENDERING with:", {
    //     selectedCount, totalCount, isLoading, progress, currentStage
    // });

    return (
        <>
           

            {/* Spacer for fixed bar */}
            <div className="h-16"></div>

            {isLoading && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm">
                    <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md">
                        <div className="flex flex-col items-center">
                            <div className="relative mb-6">
                                <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
                            </div>

                            <h3 className="text-xl font-bold text-gray-900 mb-2">
                                Processing Reports
                            </h3>
                            <p className="text-gray-600 text-center mb-6">
                                {currentStage || "Preparing your documents..."}
                            </p>

                            <div className="w-full space-y-3">
                                <Progress value={progress} className="h-3" />
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600">
                                        {Math.round(progress)}% Complete
                                    </span>
                                    <span className="font-medium text-blue-600">
                                        {selectedCount} reports
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}