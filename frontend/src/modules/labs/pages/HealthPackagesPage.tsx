import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";
import CustomHealthPackageDialog from "../components/health-packages/custom-health-package";
import { deleteHealthPackage, fetchHealthPackages, toggleHealthPackageStatus } from "../api/healthPackageApi";
import { useAuth } from "@/contexts/AuthContext";
import HealthPackageCard from "../components/health-packages/HealthPackageCard";
import { IfHasPermission } from "@/components/secure/IfHasPermission";

export default function HealthPackagesPage() {
    const [openCreate, setOpenCreate] = useState(false);
    const [loading, setLoading] = useState(true);
    const [packages, setPackages] = useState<any[]>([]);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [mode, setMode] = useState<"create" | "edit" | "view">("create");
    const [selectedPkg, setSelectedPkg] = useState<any | null>(null);


    const loadPackages = async () => {
        try {
            setLoading(true);
            const res = await fetchHealthPackages();
            setPackages(res);
        } finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        loadPackages();
    }, []);

    return (
        <div className="p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Health Packages</h1>
                    <p className="text-muted-foreground">
                        Create and manage custom health packages.
                    </p>
                </div>
                <IfHasPermission permission="add_health_pack">
                    <Button onClick={() => setOpenCreate(true)}>
                        <PlusCircle className="h-4 w-4 mr-1" />
                        Create Package
                    </Button>
                </IfHasPermission>
            </div>

            {/* Content */}
            {loading ? (
                <p>Loading packages...</p>
            ) : packages.length === 0 ? (
                <p className="text-muted-foreground">No health packages found.</p>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {packages.map(pkg => (
                        <HealthPackageCard
                            key={pkg._id}
                            data={pkg}
                            onView={(p) => {
                                setSelectedPkg(p);
                                setMode("view");
                                setDialogOpen(true);
                            }}
                            onEdit={(p) => {
                                setSelectedPkg(p);
                                setMode("edit");
                                setDialogOpen(true);
                            }}
                            onToggleActive={async (p) => {
                                await toggleHealthPackageStatus(p._id, !p.isActive);
                                loadPackages();
                            }}
                            onDelete={async (p) => {
                                await deleteHealthPackage(p._id);
                                loadPackages();
                            }}
                        />
                    ))}
                </div>
            )}

            {/* Dialog */}
            <CustomHealthPackageDialog
                open={openCreate}
                mode="create"
                onOpenChange={setOpenCreate}
                onSuccess={loadPackages} // ✅ THIS IS IMPORTANT
            />

            {/* VIEW / EDIT */}
            <CustomHealthPackageDialog
                open={dialogOpen}
                mode={mode}
                data={selectedPkg}
                onOpenChange={(open) => {
                    setDialogOpen(open);
                    if (!open) {
                        setSelectedPkg(null);
                        setMode("create");
                    }
                }}
                onSuccess={loadPackages}
            />
        </div>
    );
}
