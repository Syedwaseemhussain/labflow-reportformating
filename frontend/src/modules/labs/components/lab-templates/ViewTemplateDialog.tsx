// ViewTemplateDialog.tsx
import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Loader2, Download, Copy, X, CheckCircle } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Badge } from "@/components/ui/badge";

type TemplateDetail = {
    _id: string;
    name: string;
    modality: string;
    status: string;
    contentHtml: any;
    suggestedTestNames: string[];
    updatedAt: string;
};

interface ViewTemplateDialogProps {
    open: boolean;
    onClose: () => void;
    templateId: string | null;
    source: "global" | "lab";
    onImported?: () => void;
}

export default function ViewTemplateDialog({
    open,
    onClose,
    templateId,
    source,
    onImported,
}: ViewTemplateDialogProps) {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [importing, setImporting] = useState(false);
    const [template, setTemplate] = useState<TemplateDetail | null>(null);

    useEffect(() => {
        if (open && templateId) {
            fetchTemplate();
        } else {
            setTemplate(null);
        }
    }, [open, templateId]);

    const fetchTemplate = async () => {
        if (!templateId) return;

        setLoading(true);
        try {
            const endpoint = source === "global"
                ? `/lab-templates/global/${templateId}`
                : `/lab-templates/my/${templateId}`;

            const res = await apiClient.get(endpoint);
            setTemplate(res.data?.template || null);
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to load template details",
                variant: "destructive",
            });
            onClose();
        } finally {
            setLoading(false);
        }
    };

    const handleImport = async () => {
        if (!templateId || !template) return;

        setImporting(true);
        try {
            const response = await apiClient.post(`/lab-templates/import/${templateId}`);

            toast({
                title: "✅ Template Imported",
                description: `"${template.name}" has been added to your lab templates.`,
                duration: 3000,
            });

            onImported?.();
            onClose();

        } catch (error: any) {
            const errorMessage = error.response?.data?.message ||
                error.message ||
                "Failed to import template";

            toast({
                title: "❌ Import Failed",
                description: errorMessage,
                variant: "destructive",
                duration: 5000,
            });
        } finally {
            setImporting(false);
        }
    };

    const handleCopyContent = () => {
        if (!template?.contentHtml) return;

        navigator.clipboard.writeText(
            template.contentHtml.replace(/<[^>]*>/g, '') // Remove HTML tags
        );
        toast({
            title: "Copied",
            description: "Template content copied to clipboard",
        });
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
                {loading ? (
                    <div className="flex items-center justify-center h-64">
                        <Loader2 className="h-8 w-8 animate-spin mr-2" />
                        <span>Loading template...</span>
                    </div>
                ) : template ? (
                    <>
                        <DialogHeader>
                            <DialogTitle className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <span>{template.name}</span>
                                    <Badge variant={source === "global" ? "outline" : "secondary"}>
                                        {source === "global" ? "Global Template" : "My Template"}
                                    </Badge>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={onClose}
                                    className="h-8 w-8 p-0"
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            </DialogTitle>
                        </DialogHeader>

                        <div className="space-y-4">
                            {/* Template Info */}
                            <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                                <div className="flex items-center gap-1">
                                    <span className="font-medium">Modality:</span>
                                    <Badge variant="outline" className="ml-1">
                                        {template.modality}
                                    </Badge>
                                </div>
                                <div className="flex items-center gap-1">
                                    <span className="font-medium">Status:</span>
                                    <span className="ml-1 capitalize">{template.status.toLowerCase()}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <span className="font-medium">Updated:</span>
                                    <span className="ml-1">
                                        {new Date(template.updatedAt).toLocaleDateString()}
                                    </span>
                                </div>
                            </div>

                            {/* Template Content Preview */}
                            <div className="border rounded-lg overflow-hidden">
                                <div className="bg-gray-50 px-4 py-2 border-b flex justify-between items-center">
                                    <span className="font-medium">Template Preview</span>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={handleCopyContent}
                                    >
                                        <Copy className="h-4 w-4 mr-1" />
                                        Copy Text
                                    </Button>
                                </div>
                                <div
                                    className="p-6 min-h-[300px] bg-white"
                                    dangerouslySetInnerHTML={{
                                        __html: template.contentHtml || "<p>No content available</p>"
                                    }}
                                />
                            </div>

                            {/* Suggested Test Names */}
                            {template.suggestedTestNames && template.suggestedTestNames.length > 0 && (
                                <div className="border rounded-lg p-4">
                                    <h4 className="font-medium mb-2">Suggested Test Names:</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {template.suggestedTestNames.map((test, index) => (
                                            <Badge key={index} variant="secondary">
                                                {test}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <DialogFooter className="flex justify-between items-center">
                            <div className="text-sm text-gray-500">
                                {source === "global"
                                    ? "Import this template to customize for your lab"
                                    : "This is your lab template"
                                }
                            </div>
                            <div className="flex gap-2">
                                <Button variant="outline" onClick={onClose}>
                                    Close
                                </Button>
                                {source === "global" && (
                                    <Button
                                        onClick={handleImport}
                                        disabled={importing}
                                        className="gap-2"
                                    >
                                        {importing ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <Download className="h-4 w-4" />
                                        )}
                                        Import Template
                                    </Button>
                                )}
                            </div>
                        </DialogFooter>
                    </>
                ) : (
                    <div className="text-center py-8">
                        <p className="text-gray-500">Template not found</p>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}