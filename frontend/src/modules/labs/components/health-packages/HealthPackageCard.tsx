import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MoreVertical, CheckCircle2, Ban, FlaskConical, Eye } from "lucide-react";
import { useLabFormat } from "@/hooks/useLabFormat";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IfHasPermission } from "@/components/secure/IfHasPermission";

type DiscountType = "percent" | "flat";

type HealthPackage = {
    _id?: string;
    name: string;
    description?: string;
    testIds?: Array<{ _id?: string; name?: string } | string>;
    tests?: Array<{ _id?: string; name?: string }>; // if API sends expanded tests
    discountType?: DiscountType;
    discountValue?: number;
    totalPrice?: number;
    finalPrice?: number;
    isActive?: boolean;
    isPopular?: boolean;
};

type Props = {
    data: HealthPackage;
    onView?: (pkg: HealthPackage) => void;
    onEdit?: (pkg: HealthPackage) => void;
    //onDuplicate?: (pkg: HealthPackage) => void;
    onToggleActive?: (pkg: HealthPackage) => void;
    onDelete?: (pkg: HealthPackage) => void;
};

export default function HealthPackageCard({
    data,
    onView,
    onEdit,
    // onDuplicate,
    onToggleActive,
    onDelete,
}: Props) {
    if (!data) return null;

    const { formatCurrency } = useLabFormat();

    const isActive = data.isActive ?? true;
    const discountValue = Number(data.discountValue || 0);
    const totalPrice = Number(data.totalPrice || 0);
    const finalPrice = Number(data.finalPrice || totalPrice);

    // Support both `tests` (expanded) and `testIds` (maybe objects or ids)
    const tests =
        (data.tests || []).length > 0
            ? data.tests
            : (data.testIds || []).map((t) =>
                typeof t === "string" ? { _id: t, name: undefined } : t
            );

    const testsCount = tests.length;

    const discountLabel =
        discountValue > 0
            ? data.discountType === "percent"
                ? `${discountValue}% OFF`
                : `${formatCurrency(discountValue)} OFF`
            : null;

    const savings =
        totalPrice > 0 && finalPrice > 0 && totalPrice > finalPrice
            ? totalPrice - finalPrice
            : 0;

    const previewNames = tests
        .map((t) => t?.name)
        .filter(Boolean) as string[];

    const preview = previewNames.slice(0, 3);
    const remaining = Math.max(0, previewNames.length - preview.length);

    const handleCardClick = () => onView?.(data);

    return (
        <div
            className={[
                "group relative rounded-xl border border-border bg-card p-4 transition",
                "hover:shadow-sm hover:border-primary/30",
                "focus-within:ring-2 focus-within:ring-primary/30",
                !isActive ? "opacity-70" : "",
            ].join(" ")}
        >
            {/* TOP ROW */}
            <div className="flex items-start justify-between gap-3">
                <button
                    type="button"
                    onClick={handleCardClick}
                    className="text-left flex-1 outline-none"
                    aria-label={`View health package ${data.name}`}
                >
                    <div className="flex items-center gap-2">
                        <h3 className="font-semibold leading-tight line-clamp-1">
                            {data.name}
                        </h3>

                        {data.isPopular && (
                            <Badge className="h-5 px-2 text-[10px]">Popular</Badge>
                        )}

                        {!isActive && (
                            <Badge variant="outline" className="h-5 px-2 text-[10px]">
                                Inactive
                            </Badge>
                        )}
                    </div>

                    <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                            <FlaskConical className="h-3.5 w-3.5" />
                            {testsCount} test{testsCount !== 1 ? "s" : ""}
                        </span>

                        {/* status dot */}
                        <span className="inline-flex items-center gap-1">
                            {isActive ? (
                                <>
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Active
                                </>
                            ) : (
                                <>
                                    <Ban className="h-3.5 w-3.5" />
                                    Disabled
                                </>
                            )}
                        </span>
                    </div>

                    {/* Optional description */}
                    {data.description && (
                        <p className="mt-2 text-xs text-muted-foreground line-clamp-2">
                            {data.description}
                        </p>
                    )}

                    {/* Tests preview */}
                    {previewNames.length > 0 && (
                        <p className="mt-2 text-xs text-muted-foreground line-clamp-1">
                            {preview.join(", ")}
                            {remaining > 0 ? (
                                <span className="opacity-70">{` +${remaining} more`}</span>
                            ) : null}
                        </p>
                    )}
                </button>

                {/* ACTIONS */}
                <div className="shrink-0">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="opacity-100 md:opacity-0 md:group-hover:opacity-100 transition"
                                aria-label="Package actions"
                            >
                                <MoreVertical className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>

                        <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem onClick={() => onView?.(data)}>
                                <Eye className="mr-2 h-4 w-4" />
                                View
                            </DropdownMenuItem>

                            <IfHasPermission permission="edit_health_pack">
                                <DropdownMenuItem onClick={() => onEdit?.(data)}>
                                    Edit
                                </DropdownMenuItem>
                            </IfHasPermission>

                            {/* <DropdownMenuItem onClick={() => onDuplicate?.(data)}>
                                Duplicate
                            </DropdownMenuItem> */}

                            <DropdownMenuSeparator />
                            <IfHasPermission permission="toggle_health_pack">
                                <DropdownMenuItem onClick={() => onToggleActive?.(data)}>
                                    {isActive ? "Disable" : "Enable"}
                                </DropdownMenuItem>
                            </IfHasPermission>
                            <IfHasPermission permission="delete_health_pack">
                                <DropdownMenuItem
                                    className="text-destructive focus:text-destructive"
                                    onClick={() => onDelete?.(data)}
                                >
                                    Delete
                                </DropdownMenuItem>
                            </IfHasPermission>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            {/* FOOTER */}
            <div className="mt-4 flex items-end justify-between gap-3">
                <div className="flex flex-col gap-1">
                    {discountLabel && (
                        <Badge variant="secondary" className="w-fit">
                            {discountLabel}
                        </Badge>
                    )}

                    {savings > 0 && (
                        <span className="text-xs text-muted-foreground">
                            You save {formatCurrency(savings)}
                        </span>
                    )}
                </div>

                <div className="text-right">
                    {totalPrice > 0 && totalPrice !== finalPrice && (
                        <div className="text-xs text-muted-foreground line-through">
                            {formatCurrency(totalPrice)}
                        </div>
                    )}
                    <div className="text-lg font-semibold text-primary">
                        {formatCurrency(finalPrice)}
                    </div>
                </div>
            </div>


        </div>
    );
}
