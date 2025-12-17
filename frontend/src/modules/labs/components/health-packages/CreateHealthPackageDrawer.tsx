import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import CustomHealthPackageDialog from "./custom-health-package";

interface LabTest {
    _id: string;
    testName: string;
    price: number;
}


export default function CreateHealthPackageDrawer({
    open,
    onOpenChange,
    labTests,
}: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    labTests: LabTest[];
}) {
    return (
        <>
            {/* Drawer optional – sirf layout */}
            <Sheet open={open} onOpenChange={onOpenChange}>
                <SheetContent side="right" className="w-full sm:max-w-xl">
                    <SheetHeader>
                        <SheetTitle>Create Health Package</SheetTitle>
                    </SheetHeader>
                </SheetContent>
            </Sheet>

            {/* Dialog is the real thing */}
            <CustomHealthPackageDialog
                open={open}
                onOpenChange={onOpenChange}
                labTests={labTests}
            />
        </>
    );
}
