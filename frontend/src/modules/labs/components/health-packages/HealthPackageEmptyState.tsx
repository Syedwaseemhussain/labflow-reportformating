import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { Button } from "@/components/ui/button";
import { PackagePlus, PlusCircle } from "lucide-react";

export default function HealthPackageEmptyState({
    onCreate,
}: {
    onCreate: () => void;
}) {
    return (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border p-12 text-center bg-muted/20">
            <PackagePlus className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold">
                No health packages yet
            </h3>
            <p className="text-sm text-muted-foreground max-w-sm mt-1">
                Create custom health packages by combining multiple lab tests
                and offering discounted pricing.
            </p>
            <IfHasPermission permission="add_health_pack">
                <Button className="mt-4" onClick={onCreate}>
                    <PlusCircle className="h-4 w-4 mr-1" />
                    Create your first package
                </Button>
            </IfHasPermission>
        </div>
    );
}
