import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
    Loader2,
    FileText,
    Download,
    Eye,
    Pencil,
    Search,
    Filter,
    Copy,
    CheckCircle,
    XCircle,
    Clock,
    Plus,
    Grid,
    List,
    BookOpen,
    Building
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ViewTemplateDialog from "./ViewTemplateDialog";
import { IfHasPermission } from "@/components/secure/IfHasPermission";


type Template = {
    _id: string;
    name: string;
    modality: string;
    status: "ACTIVE" | "DRAFT" | "INACTIVE";
    updatedAt: string;
    description?: string;
    isGlobal?: boolean;
    isImported?: boolean;
};

export default function LabTemplatesPage() {
    const navigate = useNavigate();
    const { toast } = useToast();

    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState<"my" | "global">("my");
    const [myTemplates, setMyTemplates] = useState<Template[]>([]);
    const [globalTemplates, setGlobalTemplates] = useState<Template[]>([]);
    const [search, setSearch] = useState("");
    const [modalityFilter, setModalityFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");

    const [viewOpen, setViewOpen] = useState(false);
    const [viewTemplateId, setViewTemplateId] = useState<string | null>(null);
    const [viewSource, setViewSource] = useState<"global" | "lab">("global");


    useEffect(() => {
        fetchMyTemplates();
    }, []);

    const fetchMyTemplates = async () => {
        setLoading(true);
        try {
            const res = await apiClient.get("/lab-templates/my");
            setMyTemplates(res.data?.templates || []);
        } catch {
            toast({
                title: "Error",
                description: "Failed to load your templates",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const fetchGlobalTemplates = async () => {
        setLoading(true);
        try {
            const res = await apiClient.get("/lab-templates/global");

            const templatesWithImportStatus = (res.data?.templates || []).map(t => ({
                ...t,
                isImported: false // Sab initially not imported
            }));
            setGlobalTemplates(templatesWithImportStatus);
        } catch {
            toast({
                title: "Error",
                description: "Failed to load global templates",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const handleImport = async (templateId: string, templateName: string) => {
        try {
            await apiClient.post(`/lab-templates/import/${templateId}`);
            toast({
                title: "Imported Successfully",
                description: `"${templateName}" added to your lab`,
            });

            setGlobalTemplates(prev => prev.map(t =>
                t._id === templateId
                    ? { ...t, isImported: true }
                    : t
            ));
            fetchMyTemplates();
            setActiveTab("my"); // Switch to "My Templates" tab after import
        } catch {
            toast({
                title: "Import failed",
                description: "Could not import template",
                variant: "destructive",
            });
        }
    };

    const handleCopyId = (id: string) => {
        navigator.clipboard.writeText(id);
        toast({
            title: "Copied",
            description: "Template ID copied to clipboard",
        });
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case "ACTIVE":
                return <Badge className="bg-green-100 text-green-800 hover:bg-green-200 gap-1"><CheckCircle className="h-3 w-3" /> Active</Badge>;
            case "INACTIVE":
                return <Badge variant="secondary" className="gap-1"><XCircle className="h-3 w-3" /> Inactive</Badge>;
            case "DRAFT":
                return <Badge variant="outline" className="gap-1"><Clock className="h-3 w-3" /> Draft</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    const filteredTemplates = (templates: Template[]) => {
        return templates.filter(t => {
            const matchesSearch = t.name.toLowerCase().includes(search.toLowerCase()) ||
                t.modality.toLowerCase().includes(search.toLowerCase()) ||
                t.description?.toLowerCase().includes(search.toLowerCase());
            const matchesModality = modalityFilter === "all" || t.modality === modalityFilter;
            const matchesStatus = statusFilter === "all" || t.status === statusFilter;
            return matchesSearch && matchesModality && matchesStatus;
        });
    };

    const filteredMyTemplates = filteredTemplates(myTemplates);
    const filteredGlobalTemplates = filteredTemplates(globalTemplates);

    return (
        <div className="space-y-6">
            {/* Header with Create Button */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">Report Templates</h1>
                    <p className="text-muted-foreground">
                        Create and manage radiology report templates for your lab
                    </p>
                </div>
                {/* <Button
                    onClick={() => navigate("/lab/templates/new")}
                    className="gap-2"
                >
                    <Plus className="h-4 w-4" />
                    Create Template
                </Button> */}
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">My Templates</p>
                            <p className="text-2xl font-bold">{myTemplates.length}</p>
                        </div>
                        <Building className="h-8 w-8 text-blue-500" />
                    </div>
                </Card>

                <Card className="p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">Active</p>
                            <p className="text-2xl font-bold text-green-600">
                                {myTemplates.filter(t => t.status === "ACTIVE").length}
                            </p>
                        </div>
                        <CheckCircle className="h-8 w-8 text-green-500" />
                    </div>
                </Card>

                <Card className="p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">Draft</p>
                            <p className="text-2xl font-bold text-yellow-600">
                                {myTemplates.filter(t => t.status === "DRAFT").length}
                            </p>
                        </div>
                        <Clock className="h-8 w-8 text-yellow-500" />
                    </div>
                </Card>

                <Card className="p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">Inactive</p>
                            <p className="text-2xl font-bold text-gray-600">
                                {myTemplates.filter(t => t.status === "INACTIVE").length}
                            </p>
                        </div>
                        <XCircle className="h-8 w-8 text-gray-500" />
                    </div>
                </Card>
            </div>

            {/* Search and Filters */}
            <Card className="p-4">
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                                placeholder="Search your templates..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <Select value={modalityFilter} onValueChange={setModalityFilter}>
                            <SelectTrigger className="w-[140px]">
                                <Filter className="h-4 w-4 mr-2" />
                                <SelectValue placeholder="Modality" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Modalities</SelectItem>
                                <SelectItem value="XRAY">X-Ray</SelectItem>
                                <SelectItem value="USG">Ultrasound</SelectItem>
                                <SelectItem value="CT">CT Scan</SelectItem>
                                <SelectItem value="MRI">MRI</SelectItem>
                            </SelectContent>
                        </Select>

                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-[140px]">
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="ACTIVE">Active</SelectItem>
                                <SelectItem value="INACTIVE">Inactive</SelectItem>
                                <SelectItem value="DRAFT">Draft</SelectItem>
                            </SelectContent>
                        </Select>

                        {(search || modalityFilter !== "all" || statusFilter !== "all") && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    setSearch("");
                                    setModalityFilter("all");
                                    setStatusFilter("all");
                                }}
                            >
                                Clear Filters
                            </Button>
                        )}
                    </div>
                </div>
            </Card>

            {/* Tabs for My Templates vs Global Library */}
            <Tabs value={activeTab} onValueChange={(val) => {
                setActiveTab(val as "my" | "global");
                if (val === "global" && globalTemplates.length === 0) {
                    fetchGlobalTemplates();
                }
            }}>
                <div className="flex items-center justify-between mb-6">
                    {/* Tabs */}
                    <Tabs
                        value={activeTab}
                        onValueChange={(val) => {
                            setActiveTab(val as "my" | "global");
                            if (val === "global" && globalTemplates.length === 0) {
                                fetchGlobalTemplates();
                            }
                        }}
                        className="w-full"
                    >
                        <div className="flex items-center justify-between">
                            <TabsList className="grid w-full max-w-md grid-cols-2">
                                <TabsTrigger value="my" className="gap-2">
                                    <Building className="h-4 w-4" />
                                    My Templates ({myTemplates.length})
                                </TabsTrigger>
                                <TabsTrigger value="global" className="gap-2">
                                    <BookOpen className="h-4 w-4" />
                                    Global Library
                                </TabsTrigger>
                            </TabsList>

                            {/* ✅ Create Button right side mein */}
                            <IfHasPermission permission="create_templates">
                                <Button
                                    onClick={() => navigate("/lab/templates/new")}
                                    className="gap-2 ml-4"
                                >
                                    <Plus className="h-4 w-4" />
                                    Create Template
                                </Button>
                            </IfHasPermission>
                        </div>

                        {/* ... Rest of your tabs content ... */}
                    </Tabs>
                </div>

                {/* MY TEMPLATES TAB */}
                <TabsContent value="my" className="space-y-4">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="h-6 w-6 animate-spin mr-2" />
                            <span>Loading your templates...</span>
                        </div>
                    ) : filteredMyTemplates.length === 0 ? (
                        <Card className="p-12 text-center">
                            <div className="max-w-md mx-auto">
                                <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-6" />
                                <h3 className="text-lg font-semibold mb-2">No templates yet</h3>
                                <p className="text-gray-500 mb-6">
                                    {search || modalityFilter !== "all" || statusFilter !== "all"
                                        ? "No templates match your filters"
                                        : "Create your first template or import from global library"
                                    }
                                </p>
                                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                                    <IfHasPermission permission="create_templates">
                                        <Button
                                            onClick={() => navigate("/lab/templates/new")}
                                            className="gap-2"
                                        >
                                            <Plus className="h-4 w-4" />
                                            Create Template
                                        </Button>
                                    </IfHasPermission>
                                    <Button
                                        variant="outline"
                                        onClick={() => setActiveTab("global")}
                                        className="gap-2"
                                    >
                                        <BookOpen className="h-4 w-4" />
                                        Browse Global Library
                                    </Button>
                                </div>
                            </div>
                        </Card>
                    ) : (
                        <Card className="overflow-hidden">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Template Name</TableHead>
                                        <TableHead>Modality</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Last Updated</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredMyTemplates.map((t) => (
                                        <TableRow key={t._id} className="hover:bg-muted">
                                            <TableCell className="font-medium">
                                                <div className="flex items-center gap-2">
                                                    <FileText className="h-4 w-4 text-primary" />
                                                    {t.name}
                                                    <Button
                                                        size="xs"
                                                        variant="ghost"
                                                        className="h-6 w-6 p-0"
                                                        onClick={() => handleCopyId(t._id)}
                                                        title="Copy ID"
                                                    >
                                                        <Copy className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                                {t.description && (
                                                    <p className="text-sm text-gray-500 mt-1 truncate max-w-md">
                                                        {t.description}
                                                    </p>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline">{t.modality}</Badge>
                                            </TableCell>
                                            <TableCell>
                                                {getStatusBadge(t.status)}
                                            </TableCell>
                                            <TableCell>
                                                <div className="text-sm text-gray-500">
                                                    {formatDate(t.updatedAt)}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-2">
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => {
                                                            setViewTemplateId(t._id);
                                                            setViewSource("lab");
                                                            setViewOpen(true);
                                                        }}
                                                        title="Preview"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </Button>
                                                    <IfHasPermission permission="edit_templates">
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => navigate(`/lab/templates/${t._id}`)}
                                                        >
                                                            <Pencil className="h-4 w-4 mr-1" />
                                                            Edit
                                                        </Button>
                                                    </IfHasPermission>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </Card>
                    )}
                </TabsContent>

                {/* GLOBAL LIBRARY TAB */}
                <TabsContent value="global" className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-lg font-semibold">Global Template Library</h3>
                            <p className="text-sm text-gray-500">
                                Pre-made templates from LabFlow. Import to customize for your lab.
                            </p>
                        </div>
                        <Badge variant="outline" className="px-3 py-1">
                            {filteredGlobalTemplates.length} available
                        </Badge>
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="h-6 w-6 animate-spin mr-2" />
                            <span>Loading global templates...</span>
                        </div>
                    ) : filteredGlobalTemplates.length === 0 ? (
                        <Card className="p-8 text-center">
                            <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                            <p className="text-muted-foreground">No global templates found</p>
                            {search && <p className="text-sm text-gray-400 mt-1">Try a different search term</p>}
                        </Card>
                    ) : (
                        <Card className="overflow-hidden">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Template Name</TableHead>
                                        <TableHead>Modality</TableHead>
                                        <TableHead>Description</TableHead>
                                        <TableHead className="text-right">Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredGlobalTemplates.map((t) => (
                                        <TableRow key={t._id} className="hover:bg-muted">
                                            <TableCell className="font-medium">
                                                <div className="flex items-center gap-2">
                                                    <BookOpen className="h-4 w-4 text-primary" />
                                                    {t.name}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline">{t.modality}</Badge>
                                            </TableCell>
                                            <TableCell>
                                                <p className="text-sm text-gray-500">
                                                    {t.description || "Standard template"}
                                                </p>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-2">
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => {
                                                            setViewTemplateId(t._id);
                                                            setViewSource("global");
                                                            setViewOpen(true);
                                                        }}
                                                        title="Preview"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </Button>
                                                    {t.isImported ? (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="bg-green-50 text-green-700 border-green-200"
                                                            disabled
                                                        >
                                                            ✓ Imported
                                                        </Button>
                                                    ) : (
                                                        <Button
                                                            size="sm"
                                                            variant="default"
                                                            onClick={() => handleImport(t._id, t.name)}
                                                        >
                                                            <Download className="h-4 w-4 mr-1" />
                                                            Import
                                                        </Button>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </Card>
                    )}
                </TabsContent>
            </Tabs>
            <ViewTemplateDialog
                open={viewOpen}
                onClose={() => setViewOpen(false)}
                templateId={viewTemplateId}
                source={viewSource}
                onImported={() => {
                    fetchMyTemplates();
                    setActiveTab("my");
                }}
            />

        </div>
    );
}