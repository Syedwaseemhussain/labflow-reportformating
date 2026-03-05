export type ReportStatus =
    | "pending"
    | "in-progress"
    | "completed"
    | "approved"
    | "cancelled";

export interface ReportLike {
    status?: ReportStatus;
    patientTest?: {
        test?: {
            testType?: string;
        };
    };
}

/**
 * Detect test type
 */
export function getTestType(report: ReportLike) {
    return report?.patientTest?.test?.testType?.toLowerCase() ?? "";
}

/**
 * Check if report is final
 */
export function isReportFinal(report: ReportLike) {
    const testType = getTestType(report);

    // Radiology → completed is final
    if (testType === "radiology") {
        return report.status === "completed";
    }

    // Pathology → approved is final
    if (testType === "pathology") {
        return report.status === "approved";
    }

    return report.status === "completed" || report.status === "approved";
}

/**
 * Check if report can be viewed
 * Business rule:
 * - View should stay available once report reaches completed/approved.
 * - Approval requirement should not block view.
 */
export function canViewReport(
    report: ReportLike,
    requireReportApproval: boolean
) {
    void requireReportApproval;
    return report.status === "completed" || report.status === "approved";
}

/**
 * Check if report can be downloaded / printed / shared
 */
export function canAccessReport(
    report: ReportLike,
    requireReportApproval: boolean
) {
    const testType = getTestType(report);

    if (testType === "radiology") {
        return report.status === "completed";
    }

    if (testType === "pathology" && requireReportApproval) {
        return report.status === "approved";
    }

    return report.status === "completed" || report.status === "approved";
}

/**
 * Check if report can be edited
 */
export function canEditReport(
    report: ReportLike,
    allowEditingAfterApproval: boolean
) {
    const testType = getTestType(report);

    if (testType === "radiology") {
        if (!allowEditingAfterApproval) {
            return report.status !== "completed";
        }
        return true;
    }

    if (testType === "pathology") {
        if (!allowEditingAfterApproval) {
            return report.status !== "approved";
        }
        return true;
    }

    return true;
}
