export type SessionType = "lab" | "superadmin";

export interface NormalizedUser {
    _id: string;
    name: string;
    email: string;
    labId: string | null;
    role: {
        name: string;
        permissions: string[];
    };
    mobile?: string;
    jobTitle?: string;
    department?: string;
    themePreference?: "light" | "dark" | "system";
    sessionType: SessionType;
}

export function normalizeUser(raw: any): NormalizedUser {
    const roleObj =
        typeof raw.role === "object"
            ? raw.role
            : { name: raw.role, permissions: raw.permissions ?? [] };

    const isSuperAdmin = roleObj?.name === "superadmin";

    return {
        _id: raw._id,
        name: raw.name,
        email: raw.email,
        mobile: raw.mobile ?? "",
        jobTitle: raw.jobTitle ?? "",
        department: raw.department ?? "",
        
        labId: isSuperAdmin
            ? null
            : typeof raw.lab === "object"
                ? raw.lab?._id
                : raw.lab ?? raw.labId ?? null,
        role: {
            name: roleObj.name,
            permissions: Array.isArray(roleObj.permissions)
                ? roleObj.permissions
                : [],
        },
        themePreference: raw.themePreference ?? "light",
        sessionType: isSuperAdmin ? "superadmin" : "lab",
    };
}
