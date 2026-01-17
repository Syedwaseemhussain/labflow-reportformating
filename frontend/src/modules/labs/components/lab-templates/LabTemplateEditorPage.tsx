// LabTemplateEditorPage.tsx
import { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Save, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";

// ✅ REUSABLE COMPONENTS
import RichTextEditor from "@/components/RichTextEditor";
import QuillContentView from "@/components/RichTextEditor/QuillContentView";

// Lab-specific types
type LabTemplateStatus = "ACTIVE" | "DRAFT" | "INACTIVE";
type LabModality = "XRAY" | "USG" | "CT" | "MRI" | "ECG";

const LAB_MODALITIES: LabModality[] = ["XRAY", "USG", "CT", "MRI", "ECG"];
const MODALITY_LABELS: Record<LabModality, string> = {
    "XRAY": "X-Ray",
    "USG": "Ultrasound",
    "CT": "CT Scan",
    "MRI": "MRI",
    "ECG": "ECG"
};

export default function LabTemplateEditorPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { toast } = useToast();

    const isEdit = Boolean(id);
    const isViewMode = new URLSearchParams(location.search).get('mode') === 'view';

    const [name, setName] = useState("");
    const [modality, setModality] = useState<LabModality>("USG");
    const [contentHtml, setContentHtml] = useState("");
    const [status, setStatus] = useState<LabTemplateStatus>("DRAFT");
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (isEdit) {
            fetchTemplate();
        }
    }, [id]);

    const fetchTemplate = async () => {
        setLoading(true);
        try {
            const res = await apiClient.get(`/lab-templates/my/${id}`);
            const template = res.data?.template;

            if (template) {
                setName(template.name);
                setModality(template.modality);
                setContentHtml(template.contentHtml || "");
                setStatus(template.status);
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to load template",
                variant: "destructive",
            });
            navigate("/lab/templates");
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!name.trim()) {
            toast({
                title: "Validation Error",
                description: "Template name is required",
                variant: "destructive",
            });
            return;
        }

        if (!contentHtml.trim()) {
            toast({
                title: "Validation Error",
                description: "Template content is required",
                variant: "destructive",
            });
            return;
        }

        setSaving(true);
        try {
            const payload = {
                name: name.trim(),
                modality,
                contentHtml,
                status,
            };

            if (isEdit) {
                await apiClient.patch(`/lab-templates/my/${id}`, payload);
                toast({
                    title: "Success",
                    description: "Template updated successfully",
                });
            } else {
                const res = await apiClient.post("/lab-templates/my", payload);
                toast({
                    title: "Success",
                    description: "Template created successfully",
                });
                navigate(`/lab/templates/${res.data?.template?._id}`);
            }
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.message || "Failed to save template",
                variant: "destructive",
            });
        } finally {
            setSaving(false);
        }
    };

    const handlePreview = () => {
        if (isEdit) {
            navigate(`/lab/templates/${id}?mode=view`);
        } else if (contentHtml.trim()) {
            // For new templates, show preview in dialog or new tab
            const newTab = window.open();
            if (newTab) {
                newTab.document.write(`
                    <!DOCTYPE html>
                    <html>
                    <head>
                        <title>Template Preview</title>
                        <style>
                            body { padding: 20px; font-family: Arial, sans-serif; }
                            .ql-editor { max-width: 800px; margin: 0 auto; }
                        </style>
                    </head>
                    <body>
                        <div class="ql-editor">${contentHtml}</div>
                    </body>
                    </html>
                `);
            }
        } else {
            toast({
                title: "No Content",
                description: "Add some content to preview",
                variant: "destructive",
            });
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p>Loading template...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto p-6 max-w-6xl">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        onClick={() => navigate("/lab-templates")}
                        className="gap-2"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold">
                            {isViewMode ? "View Template" : isEdit ? "Edit Template" : "Create New Template"}
                        </h1>
                        <p className="text-gray-500">
                            {isEdit ? "Modify your lab template" : "Create a new template for your lab"}
                        </p>
                        {isEdit && (
                            <div className="flex items-center gap-2 mt-2">
                                <Badge variant={status === "ACTIVE" ? "default" : "secondary"}>
                                    {status}
                                </Badge>
                                <span className="text-sm text-gray-500">ID: {id}</span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex gap-2">
                    {!isViewMode && (
                        <>
                            <Button
                                variant="outline"
                                onClick={handlePreview}
                                className="gap-2"
                            >
                                <Eye className="h-4 w-4" />
                                Preview
                            </Button>
                            <Button
                                onClick={handleSave}
                                disabled={saving}
                                className="gap-2"
                            >
                                {saving ? (
                                    <>
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                        Saving...
                                    </>
                                ) : (
                                    <>
                                        <Save className="h-4 w-4" />
                                        {isEdit ? "Update Template" : "Create Template"}
                                    </>
                                )}
                            </Button>
                        </>
                    )}
                    {isViewMode && (
                        <Button
                            onClick={() => navigate(`/lab/templates/${id}`)}
                            className="gap-2"
                        >
                            <Eye className="h-4 w-4" />
                            Edit Template
                        </Button>
                    )}
                </div>
            </div>

            {/* Form */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Basic Info */}
                <div className="lg:col-span-1 space-y-6">
                    <Card className="p-6">
                        <h2 className="text-lg font-semibold mb-4">Template Details</h2>

                        <div className="space-y-4">
                            <div>
                                <Label htmlFor="name">Template Name *</Label>
                                <Input
                                    id="name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="e.g., Ultrasound Abdomen Report"
                                    disabled={isViewMode}
                                    readOnly={isViewMode}
                                    className={isViewMode ? "bg-gray-50" : ""}
                                />
                            </div>

                            <div>
                                <Label htmlFor="modality">Modality *</Label>
                                <Select
                                    value={modality}
                                    onValueChange={(value: LabModality) => setModality(value)}
                                    disabled={isViewMode}
                                >
                                    <SelectTrigger className={isViewMode ? "bg-gray-50" : ""}>
                                        <SelectValue placeholder="Select modality" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {LAB_MODALITIES.map((m) => (
                                            <SelectItem key={m} value={m}>
                                                {MODALITY_LABELS[m]}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <Label htmlFor="status">Status</Label>
                                <Select
                                    value={status}
                                    onValueChange={(value: LabTemplateStatus) => setStatus(value)}
                                    disabled={isViewMode}
                                >
                                    <SelectTrigger className={isViewMode ? "bg-gray-50" : ""}>
                                        <SelectValue placeholder="Select status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="DRAFT">Draft</SelectItem>
                                        <SelectItem value="ACTIVE">Active</SelectItem>
                                        <SelectItem value="INACTIVE">Inactive</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            
                        </div>
                    </Card>

                    {/* Tips Card */}
                    {!isViewMode && (
                        <Card className="p-6 bg-blue-50 border-blue-200">
                            <h3 className="font-semibold text-blue-800 mb-2">💡 Tips</h3>
                            <ul className="text-sm text-blue-700 space-y-1 list-disc pl-4">
                                <li>Use placeholders like [Patient Name], [Date]</li>
                                <li>Add measurement fields as [___] cm or [___] mm</li>
                                <li>Save frequently during editing</li>
                                <li>Preview before finalizing</li>
                            </ul>
                        </Card>
                    )}
                </div>

                {/* Right Column - Editor */}
                <div className="lg:col-span-2">
                    <Card className="p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-semibold">Template Content</h2>
                            {!isViewMode && (
                                <div className="text-sm text-gray-500">
                                    Character count: {contentHtml.replace(/<[^>]*>/g, '').length}
                                </div>
                            )}
                        </div>

                        {isViewMode ? (
                            <div className="border rounded-md p-4 bg-gray-50 min-h-[500px]">
                                {contentHtml ? (
                                    <QuillContentView html={contentHtml} />
                                ) : (
                                    <div className="flex items-center justify-center h-64 text-gray-400">
                                        No content available
                                    </div>
                                )}
                            </div>
                        ) : (
                            <>
                                <RichTextEditor
                                    value={contentHtml}
                                    onChange={setContentHtml}
                                    placeholder="Start typing your template content here...
                                    
Examples:
• [Patient Name] underwent [Test Name]
• Findings: Normal size and echotexture
• Impression: No significant pathology seen"
                                    height="500px"
                                    showToolbar={true}
                                />

                                <div className="mt-4 text-sm text-gray-500 flex justify-between">
                                    <div>
                                        <span className="font-medium">Quick Formatting:</span>
                                        <span className="ml-2">
                                            Use <kbd className="px-1 py-0.5 bg-gray-100 rounded border">Ctrl+B</kbd> for Bold,
                                            <kbd className="px-1 py-0.5 bg-gray-100 rounded border mx-1">Ctrl+I</kbd> for Italic
                                        </span>
                                    </div>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => setContentHtml("")}
                                        className="text-red-500 hover:text-red-700"
                                    >
                                        Clear Content
                                    </Button>
                                </div>
                            </>
                        )}
                    </Card>

                    {/* Footer Actions */}
                    {!isViewMode && (
                        <div className="flex justify-between items-center mt-6">
                            <Button
                                variant="outline"
                                onClick={() => navigate("/lab/templates")}
                            >
                                Cancel
                            </Button>

                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        if (isEdit) {
                                            navigate(`/lab/templates/${id}?mode=view`);
                                        } else {
                                            handlePreview();
                                        }
                                    }}
                                    className="gap-2"
                                >
                                    <Eye className="h-4 w-4" />
                                    Full Preview
                                </Button>
                                <Button
                                    onClick={handleSave}
                                    disabled={saving || !name.trim() || !contentHtml.trim()}
                                    className="gap-2 bg-blue-600 hover:bg-blue-700"
                                >
                                    {saving ? (
                                        <>
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="h-4 w-4" />
                                            {isEdit ? "Update Template" : "Save Template"}
                                        </>
                                    )}
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}