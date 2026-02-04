import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function LabflowTestsTemplatesPage() {
    const navigate = useNavigate();

    return (
        <div className="p-6">
            {/* Header */}
            <div className="mb-6">
                <h1 className="text-xl font-semibold">Tests & Templates</h1>
                <p className="text-sm text-muted-foreground mt-1">
                    Manage tests catalog and reporting templates used across LabFlow360.
                </p>
            </div>

            {/* Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Radiology Templates */}
                <Card className="p-6 flex flex-col justify-between">
                    <div>
                        <h2 className="text-lg font-medium mb-2">
                            Radiology Templates
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Create and manage radiology report templates for labs.
                        </p>
                    </div>

                    <div className="mt-6">
                        <Button
                            onClick={() =>
                                navigate("/labflow_admin/tests-templates/radiology")
                            }
                        >
                            View Templates
                        </Button>
                    </div>
                </Card>

                {/* Tests Catalog */}
                <Card className="p-6 flex flex-col justify-between opacity-70">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <h2 className="text-lg font-medium">Tests Catalog</h2>
                            <Badge variant="secondary">Coming Soon</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Centralized test definitions to be synced with templates and labs.
                        </p>
                    </div>

                    <div className="mt-6">
                        <Button disabled variant="outline">
                            Manage Tests
                        </Button>
                    </div>
                </Card>
            </div>
        </div>
    );
}
