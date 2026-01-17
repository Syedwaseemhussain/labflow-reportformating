import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import RichTextEditor from "@/components/RichTextEditor";
import QuillContentView from "@/components/RichTextEditor/QuillContentView";

type TemplateStatus = "ACTIVE" | "INACTIVE";
type RadiologyModality =
    | "XRAY"
    | "USG"
    | "CT"
    | "MRI"
    | "MAMMOGRAPHY"
    | "DEXA"
    | "FLUOROSCOPY"
    | "NUCLEAR_MEDICINE"
    | "PET_CT";

type RadiologyTemplate = {
    _id: string;
    name: string;
    modality: RadiologyModality;
    suggestedTestNames: string[];
    contentHtml: string;
    status: TemplateStatus;
};

const MODALITIES: RadiologyModality[] = [
    "XRAY",
    "USG",
    "CT",
    "MRI",
    "MAMMOGRAPHY",
    "DEXA",
    "FLUOROSCOPY",
    "NUCLEAR_MEDICINE",
    "PET_CT"
];

const MODALITY_LABELS: Record<RadiologyModality, string> = {
    "XRAY": "X-Ray",
    "USG": "Ultrasound (USG)",
    "CT": "CT Scan",
    "MRI": "MRI",
    "MAMMOGRAPHY": "Mammography",
    "DEXA": "DEXA Scan",
    "FLUOROSCOPY": "Fluoroscopy",
    "NUCLEAR_MEDICINE": "Nuclear Medicine",
    "PET_CT": "PET-CT"
};

export default function LabflowRadiologyTemplateEditorPage() {
    const { id } = useParams();
    const location = useLocation();
    const isEdit = Boolean(id);
    const isViewMode = new URLSearchParams(location.search).get('mode') === 'view';

    const navigate = useNavigate();
    const { toast } = useToast();

    const [loading, setLoading] = useState(false);

    const [name, setName] = useState("");
    const [modality, setModality] = useState<RadiologyModality>("USG");
    const [suggestedTestNames, setSuggestedTestNames] = useState("");
    const [contentHtml, setContentHtml] = useState("");
    const [status, setStatus] = useState<TemplateStatus>("ACTIVE");

    useEffect(() => {
        if (!isEdit) return;
        loadTemplate();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const loadTemplate = async () => {
        setLoading(true);
        try {
            const res = await apiClient.get(`/labflow/radiology-templates/${id}`);
            const t: RadiologyTemplate = res.data;

            setName(t.name);
            setModality(t.modality);
            setSuggestedTestNames((t.suggestedTestNames || []).join(", "));
            setContentHtml(t.contentHtml || "");
            setStatus(t.status);
        } catch {
            toast({
                title: "Error",
                description: "Failed to load template.",
                variant: "destructive",
            });
            navigate("/super-admin/tests-templates/radiology");
        } finally {
            setLoading(false);
        }
    };

    const buildPayload = () => ({
        name: name.trim(),
        modality,
        suggestedTestNames: suggestedTestNames
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        contentHtml,
        status,
    });

    const validate = () => {
        if (!name.trim()) return "Template name is required.";
        if (!contentHtml.trim()) return "Template content is required.";
        return null;
    };

    const save = async () => {
        const err = validate();
        if (err) {
            toast({ title: "Validation", description: err, variant: "destructive" });
            return;
        }

        setLoading(true);
        try {
            const payload = buildPayload();

            if (!isEdit) {
                // CREATE: Create new template
                await apiClient.post(`/labflow/radiology-templates`, payload);
                toast({
                    title: "Created",
                    description: status === "ACTIVE"
                        ? "Template published successfully."
                        : "Template created as inactive.",
                });
            } else {
                // UPDATE: Patch existing template
                await apiClient.patch(`/labflow/radiology-templates/${id}`, payload);
                toast({
                    title: "Updated",
                    description: status === "ACTIVE"
                        ? "Template updated and activated."
                        : "Template updated and deactivated.",
                });
            }

            navigate("/super-admin/tests-templates/radiology");
        } catch (e: any) {
            toast({
                title: "Error",
                description: e?.response?.data?.message || "Failed to save template.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const toggleStatus = () => {
        setStatus(prev => prev === "ACTIVE" ? "INACTIVE" : "ACTIVE");
    };



    return (
        <div className="p-6 max-w-5xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-xl font-semibold">
                        {isViewMode ? "View Template" : isEdit ? "Edit Template" : "Create Template"}
                    </h1>
                    <div className="mt-2 flex items-center gap-2">
                        <Badge variant={status === "ACTIVE" ? "default" : "secondary"}>
                            {status}
                        </Badge>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    {isViewMode && (
                        <Button
                            variant="outline"
                            onClick={() => navigate(`/super-admin/tests-templates/radiology/${id}`)}
                        >
                            Edit Template
                        </Button>
                    )}
                    <Button variant="outline" onClick={() => navigate("/super-admin/tests-templates/radiology")}>
                        Back to List
                    </Button>
                </div>
            </div>

            <Card className="p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="text-sm font-medium">Template Name</label>
                        <Input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. USG Abdomen"
                            disabled={isViewMode}
                            readOnly={isViewMode}
                            className={isViewMode ? "bg-gray-50" : ""}
                        />
                    </div>

                    <div>
                        <label className="text-sm font-medium">Modality</label>
                        <select
                            className={`w-full h-10 border rounded-md px-3 text-sm ${isViewMode ? 'bg-gray-50 text-gray-700 cursor-not-allowed' : ''}`}
                            value={modality}
                            onChange={(e) => setModality(e.target.value as RadiologyModality)}
                            disabled={isViewMode}
                        >
                            {MODALITIES.map((m) => (
                                <option key={m} value={m}>
                                    {MODALITY_LABELS[m]}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="text-sm font-medium">Suggested Test Names</label>
                        <Input
                            value={suggestedTestNames}
                            onChange={(e) => setSuggestedTestNames(e.target.value)}
                            placeholder="e.g. Ultrasound Abdomen, USG Abdomen"
                            disabled={isViewMode}
                            readOnly={isViewMode}
                            className={isViewMode ? "bg-gray-50" : ""}
                        />
                    </div>
                </div>

                {/* Status Toggle (only in edit mode, not in view mode) */}
                {!isViewMode && (
                    <div className="flex items-center space-x-2 pt-2">
                        <Switch
                            id="template-status"
                            checked={status === "ACTIVE"}
                            onCheckedChange={toggleStatus}
                            disabled={loading}
                        />
                        <Label htmlFor="template-status" className="text-sm font-medium">
                            {status === "ACTIVE" ? "Template is Active" : "Template is Inactive"}
                        </Label>
                        <div className="ml-2 text-xs text-gray-500">
                            {status === "ACTIVE"
                                ? "This template will be available for use."
                                : "This template will be hidden from users."}
                        </div>
                    </div>
                )}

                <div>
                    <label className="text-sm font-medium">Template Content</label>
                    <div className="mt-2">
                        {isViewMode ? (
                            <div className="border rounded-md p-4 bg-gray-50 min-h-[200px]">
                                <QuillContentView html={contentHtml} />
                            </div>
                        ) : (
                            <RichTextEditor
                                value={contentHtml}
                                onChange={setContentHtml}
                                placeholder="Write your template content here..."
                                height="400px"
                                showToolbar={true}
                            />
                        )}
                    </div>
                </div>

                {/* Conditionally show buttons based on mode */}
                {!isViewMode && (
                    <div className="flex justify-between items-center pt-6 border-t">
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                            {isEdit && (
                                <span>Editing template ID: {id}</span>
                            )}
                        </div>

                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                onClick={() => navigate("/super-admin/tests-templates/radiology")}
                                disabled={loading}
                            >
                                Cancel
                            </Button>
                            <Button
                                disabled={loading}
                                onClick={save}
                                className="bg-blue-600 hover:bg-blue-700"
                            >
                                {isEdit ? "Update" : "Create"}
                            </Button>
                        </div>
                    </div>
                )}
            </Card>

            {isViewMode && (
                <div className="text-sm text-gray-500 bg-blue-50 p-4 rounded-md border">
                    <p className="font-medium">View Mode</p>
                    <p>This template is in read-only mode. To make changes, click the "Edit Template" button above.</p>
                    <div className="mt-2 flex items-center">
                        <Badge
                            variant={
                                status === "ACTIVE"
                                    ? "default"
                                    : "secondary"
                            }
                        >
                            {status === "ACTIVE" ? "✓ Active" : "✗ Inactive"}
                        </Badge>
                        <span className="ml-2">
                            {status === "ACTIVE"
                                ? "This template is currently active and available for use."
                                : "This template is inactive and hidden from users."}
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}