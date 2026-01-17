import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiClient } from "@/lib/api";
import { Table } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Eye, 
  Pencil, 
  Plus, 
  Search, 
  Filter, 
  Download,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  FileText
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

export default function LabflowRadiologyTemplatesPage() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modalityFilter, setModalityFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get("/labflow/radiology-templates");
      setTemplates(res.data || []);
      setTotalPages(Math.ceil((res.data?.length || 0) / itemsPerPage));
    } catch (error) {
      toast.error("Failed to load templates");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name?.toLowerCase().includes(search.toLowerCase()) ||
                         template.modality?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || template.status === statusFilter;
    const matchesModality = modalityFilter === "all" || template.modality === modalityFilter;
    
    return matchesSearch && matchesStatus && matchesModality;
  });

  const paginatedTemplates = filteredTemplates.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleExport = () => {
    // Export logic here
    toast.success("Export started");
  };

  const handleRefresh = () => {
    fetchTemplates();
    toast.success("Refreshed templates");
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ACTIVE": return "bg-green-100 text-green-800 hover:bg-green-200";
      case "DRAFT": return "bg-yellow-100 text-yellow-800 hover:bg-yellow-200";
      case "INACTIVE": return "bg-gray-100 text-gray-800 hover:bg-gray-200";
      default: return "bg-blue-100 text-blue-800 hover:bg-blue-200";
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 rounded-lg">
              <FileText className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Radiology Templates
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                Manage and organize radiology report templates for your system
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            onClick={handleRefresh}
            className="gap-2"
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Download className="h-4 w-4" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={handleExport}>
                Export as CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExport}>
                Export as Excel
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          
          <Button
            onClick={() => navigate("/super-admin/tests-templates/radiology/new")}
            className="gap-2 bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Create Template
          </Button>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-xl border shadow-sm p-4 mb-6">
        <div className="flex flex-col lg:flex-row gap-4 items-end">
          <div className="flex-1">
            <label className="text-sm font-medium mb-2 block">Search templates</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search by name or modality..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-10"
              />
            </div>
          </div>
          
          <div>
            <label className="text-sm font-medium mb-2 block">Status</label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="All status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="INACTIVE">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <label className="text-sm font-medium mb-2 block">Modality</label>
            <Select value={modalityFilter} onValueChange={setModalityFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="All modalities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Modalities</SelectItem>
                <SelectItem value="CT">CT</SelectItem>
                <SelectItem value="MRI">MRI</SelectItem>
                <SelectItem value="X-Ray">X-Ray</SelectItem>
                <SelectItem value="Ultrasound">Ultrasound</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <Button
            variant="ghost"
            onClick={() => {
              setSearch("");
              setStatusFilter("all");
              setModalityFilter("all");
            }}
            className="shrink-0"
          >
            Clear filters
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl border p-4">
          <p className="text-sm text-gray-500">Total Templates</p>
          <p className="text-2xl font-bold mt-1">{templates.length}</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <p className="text-sm text-gray-500">Active</p>
          <p className="text-2xl font-bold mt-1 text-green-600">
            {templates.filter(t => t.status === "ACTIVE").length}
          </p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <p className="text-sm text-gray-500">Last Updated</p>
          <p className="text-lg font-semibold mt-1">
            {templates.length > 0 
              ? formatDate(templates[0].updatedAt)
              : "No templates"
            }
          </p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <thead>
              <tr className="bg-gray-50">
                <th className="py-3 px-4 text-left font-semibold text-gray-700">Template Name</th>
                <th className="py-3 px-4 text-left font-semibold text-gray-700">Modality</th>
                <th className="py-3 px-4 text-left font-semibold text-gray-700">Status</th>
                <th className="py-3 px-4 text-left font-semibold text-gray-700">Last Updated</th>
                <th className="py-3 px-4 text-left font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            
            <tbody>
              {loading ? (
                // Loading skeletons
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b hover:bg-gray-50">
                    {Array.from({ length: 5 }).map((_, j) => (
                      <td key={j} className="py-3 px-4">
                        <Skeleton className="h-6 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : paginatedTemplates.length > 0 ? (
                paginatedTemplates.map((t) => (
                  <tr key={t._id} className="border-b hover:bg-gray-50 transition-colors">
                    {/* Template */}
                    <td className="py-4 px-4">
                      <div>
                        <p className="font-medium text-gray-900">{t.name}</p>
                        {t.description && (
                          <p className="text-sm text-gray-500 mt-1 truncate max-w-md">
                            {t.description}
                          </p>
                        )}
                      </div>
                    </td>

                    {/* Modality */}
                    <td className="py-4 px-4">
                      <Badge variant="outline" className="font-normal">
                        {t.modality || "N/A"}
                      </Badge>
                    </td>

                    {/* Status */}
                    <td className="py-4 px-4">
                      <Badge
                        className={`rounded-full px-3 py-1 ${getStatusColor(t.status)}`}
                      >
                        {t.status}
                      </Badge>
                    </td>

                    {/* Updated */}
                    <td className="py-4 px-4">
                      <div className="text-sm">
                        <div className="text-gray-900">{formatDate(t.updatedAt)}</div>
                        <div className="text-gray-400">
                          by {t.lastUpdatedBy || "System"}
                        </div>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="gap-2"
                          onClick={() =>
                            navigate(
                              `/super-admin/tests-templates/radiology/${t._id}?mode=view`
                            )
                          }
                        >
                          <Eye className="h-4 w-4" />
                          {/* View */}
                        </Button>
                        
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-2"
                          onClick={() =>
                            navigate(
                              `/super-admin/tests-templates/radiology/${t._id}`
                            )
                          }
                        >
                          <Pencil className="h-4 w-4" />
                          {/* Edit */}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 font-medium">
                      No templates found
                    </p>
                    <p className="text-gray-400 text-sm mt-1">
                      {search || statusFilter !== "all" || modalityFilter !== "all"
                        ? "Try adjusting your filters"
                        : "Create your first template to get started"
                      }
                    </p>
                    {(search || statusFilter !== "all" || modalityFilter !== "all") && (
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setSearch("");
                          setStatusFilter("all");
                          setModalityFilter("all");
                        }}
                        className="mt-4"
                      >
                        Clear all filters
                      </Button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </div>
        
        {/* Pagination */}
        {filteredTemplates.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t bg-gray-50">
            <div className="text-sm text-gray-500">
              Showing {Math.min((currentPage - 1) * itemsPerPage + 1, filteredTemplates.length)} to{" "}
              {Math.min(currentPage * itemsPerPage, filteredTemplates.length)} of{" "}
              {filteredTemplates.length} templates
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(totalPages, 5) }).map((_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  
                  return (
                    <Button
                      key={pageNum}
                      variant={currentPage === pageNum ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCurrentPage(pageNum)}
                      className="w-8 h-8 p-0"
                    >
                      {pageNum}
                    </Button>
                  );
                })}
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}