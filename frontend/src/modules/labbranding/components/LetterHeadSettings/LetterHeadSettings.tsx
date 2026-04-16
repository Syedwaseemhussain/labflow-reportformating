// ============================================================
// LetterheadEditor.tsx — ENHANCED WITH FLEXIBLE ALIGNMENT & SPACING
// Split-panel: Settings (left) + Live Preview (right)
// Fully responsive — stacks on mobile, wraps in logo slots
// All features included + Urdu toggle for ALL formats + NGO/Welfare available for ALL formats
// Enhanced: MS Word-like alignment, spacing controls, html2canvas PDF export
// ============================================================

import React, { useState, useRef, useEffect } from "react";
import html2canvas from "html2canvas";
import {
    LetterheadConfig,
    LogoSlot,
    LogoType,
    LogoPosition,
    LogoPlacement,
    LogoSize,
    NameLayout,
    NameSizePreset,
    ContactTextSizePreset,
    HeaderLayout,
    ChipPosition,
    AddressFormat,
    LOGO_SIZE_MAP,
    MAX_HEADER_LOGOS,
    MAX_FOOTER_LOGOS,
    isAuthorityType,
    MAX_AUTHORITY_HEADER_LOGOS,
} from "../../utils/Letterheadconfig";
import { LetterheadPreview } from "./Letterheadpreview";
import { AUTHORITY_LOGOS, AuthorityLogoKey } from "@/constants/authorityLogos";

// ============================================================
// NEW: ENHANCED CONFIGURATION TYPES
// ============================================================

interface SpacingConfig {
    headerPadding: number;      // px
    headerMarginBottom: number; // px
    logoSpacing: number;        // px between logos
    nameSpacing: number;        // px between English/Urdu
    sectionSpacing: number;     // px between major sections
    footerPadding: number;      // px
    footerMarginTop: number;    // px
}

interface AlignmentConfig {
    headerAlignment: "left" | "center" | "right";
    nameAlignment: "left" | "center" | "right";
    contactAlignment: "left" | "center" | "right";
    footerAlignment: "left" | "center" | "right";
}

interface EnhancedLetterheadConfig extends LetterheadConfig {
    spacing: SpacingConfig;
    alignment: AlignmentConfig;
}

const DEFAULT_SPACING: SpacingConfig = {
    headerPadding: 12,
    headerMarginBottom: 8,
    logoSpacing: 8,
    nameSpacing: 4,
    sectionSpacing: 12,
    footerPadding: 8,
    footerMarginTop: 8,
};

const DEFAULT_ALIGNMENT: AlignmentConfig = {
    headerAlignment: "center",
    nameAlignment: "center",
    contactAlignment: "center",
    footerAlignment: "center",
};

// -----------------------------------------------------------
// AVAILABLE LOGO TYPE
// -----------------------------------------------------------
export interface AvailableLogo {
    id: string;
    url: string;
    label: string;
    suggestedType: LogoType;
    source: "uploaded" | "authority" | "custom";
}

// -----------------------------------------------------------
// ICONS
// -----------------------------------------------------------
const Icons = {
    Layout: () => (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
            <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
        </svg>
    ),
    Logos: () => (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
            <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
        </svg>
    ),
    Colors: () => (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
            <path fillRule="evenodd" d="M4 2a2 2 0 00-2 2v11a3 3 0 106 0V4a2 2 0 00-2-2H4zm1 14a1 1 0 100-2 1 1 0 000 2zm5-1.757l4.9-4.9a2 2 0 000-2.828L13.485 5.1a2 2 0 00-2.828 0L10 5.757v8.486z" clipRule="evenodd" />
        </svg>
    ),
    Footer: () => (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
            <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h6a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
        </svg>
    ),
    AlignLeft: () => (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
            <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h8a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h6a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
        </svg>
    ),
    AlignCenter: () => (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
            <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h8a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h6a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
        </svg>
    ),
    AlignRight: () => (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
            <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h8a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h6a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
        </svg>
    ),
    ChevDown: () => (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
            <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
        </svg>
    ),
    Check: () => (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
        </svg>
    ),
    Trash: () => (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
    ),
    Plus: () => (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
        </svg>
    ),
    Download: () => (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
            <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
        </svg>
    ),
    Spacing: () => (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
            <path d="M6 4a2 2 0 012-2h4a2 2 0 012 2v1h2a2 2 0 012 2v8a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2h2V4z" />
            <path fillRule="evenodd" d="M8 4h4v1H8V4z" clipRule="evenodd" />
        </svg>
    ),
};

// -----------------------------------------------------------
// PRIMITIVES
// -----------------------------------------------------------
const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => (
    <input
        {...props}
        className={`w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm
            bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
            placeholder:text-gray-300 dark:placeholder:text-gray-500 transition-all ${props.className ?? ""}`}
    />
);

const NumberInput: React.FC<{
    value: number;
    onChange: (v: number) => void;
    label: string;
    min?: number;
    max?: number;
    unit?: string;
}> = ({ value, onChange, label, min = 0, max = 100, unit = "px" }) => (
    <div>
        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">{label}</label>
        <div className="flex items-center gap-2">
            <input
                type="range"
                value={value}
                onChange={(e) => onChange(Number(e.target.value))}
                min={min}
                max={max}
                className="flex-1 h-2 rounded-lg appearance-none cursor-pointer bg-gray-200 dark:bg-gray-700"
            />
            <input
                type="number"
                value={value}
                onChange={(e) => onChange(Number(e.target.value))}
                min={min}
                max={max}
                className="w-16 border border-gray-200 dark:border-gray-600 rounded-lg px-2 py-1 text-sm text-center"
            />
            <span className="text-xs text-gray-400">{unit}</span>
        </div>
    </div>
);

const URDU_DEBUG_SAMPLE = "پرفیکٹ میڈیکل لیب فیضان عثمان";

function debugUrduName(stage: string, value: string, extra?: Record<string, unknown>) {
    if (!import.meta.env.DEV) return;
    console.debug("[letterhead-urdu]", {
        stage,
        value,
        length: value.length,
        exactSampleMatch: value === URDU_DEBUG_SAMPLE,
        ...extra,
    });
}

const Toggle: React.FC<{
    checked: boolean;
    onChange: (v: boolean) => void;
    label: string;
    hint?: string;
}> = ({ checked, onChange, label, hint }) => (
    <label className="flex items-start gap-3 cursor-pointer group select-none">
        <button
            type="button"
            onClick={() => onChange(!checked)}
            className={`relative mt-0.5 w-8 h-4.5 rounded-full transition-colors shrink-0 ${checked ? "bg-blue-500" : "bg-gray-200"
                }`}
            style={{ height: 18, minWidth: 32 }}
        >
            <span
                className={`absolute top-0.5 left-0.5 w-3.5 h-3.5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-3.5" : "translate-x-0"
                    }`}
                style={{ width: 14, height: 14 }}
            />
        </button>
        <div>
            <p className="text-sm text-gray-700 dark:text-gray-200 leading-tight">{label}</p>
            {hint && <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{hint}</p>}
        </div>
    </label>
);

const FieldRow: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
    <div>
        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">{label}</label>
        {children}
    </div>
);

const Divider = () => <div className="border-t border-gray-100 dark:border-gray-700 my-1" />;

const SectionHeader: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 px-3 pt-4 pb-1">
        {children}
    </p>
);

// -----------------------------------------------------------
// ALIGNMENT PICKER COMPONENT
// -----------------------------------------------------------
const AlignmentPicker: React.FC<{
    value: "left" | "center" | "right";
    onChange: (v: "left" | "center" | "right") => void;
}> = ({ value, onChange }) => (
    <div className="flex gap-1">
        {[
            { value: "left", icon: Icons.AlignLeft, label: "Left" },
            { value: "center", icon: Icons.AlignCenter, label: "Center" },
            { value: "right", icon: Icons.AlignRight, label: "Right" },
        ].map((option) => (
            <button
                key={option.value}
                onClick={() => onChange(option.value as any)}
                className={`flex-1 flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all
                    ${value === option.value
                        ? "bg-blue-500 text-white shadow-sm"
                        : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                    }`}
            >
                <option.icon />
                <span>{option.label}</span>
            </button>
        ))}
    </div>
);

// -----------------------------------------------------------
// LAYOUT VISUAL PICKER
// -----------------------------------------------------------
type LayoutOption = { value: HeaderLayout; label: string; desc: string };

const LAYOUT_OPTIONS: LayoutOption[] = [
    { value: "logo-left-name-right", label: "Labflow format", desc: "Logo left, name + strip right" },
    { value: "name-center-logos-sides", label: "Traditional", desc: "3-column, logo centered" },
    { value: "logo-center-stacked", label: "Welfare / NGO", desc: "Centered stacked with lines" },
    { value: "split-three-col", label: "Split (Future)", desc: "Custom 3-col split" },
];

const LayoutThumb: React.FC<{ layout: HeaderLayout; active: boolean }> = ({ layout, active }) => {
    const c = active ? "#3b82f6" : "#cbd5e1";
    const bg = active ? "#eff6ff" : "#f8fafc";

    const thumbs: Record<HeaderLayout, React.ReactNode> = {
        "logo-left-name-right": (
            <svg viewBox="0 0 72 36" className="w-full h-full">
                <rect width="72" height="36" rx="3" fill={bg} />
                <rect x="4" y="4" width="14" height="14" rx="2" fill={c} opacity=".5" />
                <rect x="23" y="5" width="26" height="4" rx="1.5" fill={c} opacity=".8" />
                <rect x="23" y="11" width="16" height="3" rx="1.5" fill={c} opacity=".4" />
                <rect x="23" y="16" width="36" height="2" rx="1" fill={c} opacity=".6" />
                <rect x="23" y="19" width="12" height="2" rx="1" fill={c} opacity=".25" />
                <rect x="0" y="33" width="72" height="2" rx="1" fill={c} opacity=".25" />
            </svg>
        ),
        "name-center-logos-sides": (
            <svg viewBox="0 0 72 36" className="w-full h-full">
                <rect width="72" height="36" rx="3" fill={bg} />
                <rect x="3" y="5" width="14" height="4" rx="1.5" fill={c} opacity=".8" />
                <rect x="3" y="12" width="10" height="2.5" rx="1" fill={c} opacity=".4" />
                <rect x="3" y="16" width="12" height="2.5" rx="1" fill={c} opacity=".3" />
                <rect x="26" y="4" width="20" height="14" rx="2" fill={c} opacity=".45" />
                <rect x="52" y="6" width="16" height="10" rx="2" fill={c} opacity=".35" />
                <rect x="0" y="33" width="72" height="2" rx="1" fill={c} opacity=".25" />
            </svg>
        ),
        "logo-center-stacked": (
            <svg viewBox="0 0 72 36" className="w-full h-full">
                <rect width="72" height="36" rx="3" fill={bg} />
                <rect x="26" y="3" width="20" height="14" rx="2" fill={c} opacity=".45" />
                <rect x="6" y="21" width="18" height="2" rx="1" fill={c} opacity=".45" />
                <rect x="28" y="21" width="16" height="2" rx="1" fill={c} opacity=".9" />
                <rect x="48" y="21" width="18" height="2" rx="1" fill={c} opacity=".45" />
                <rect x="18" y="26" width="36" height="2.5" rx="1" fill={c} opacity=".3" />
                <rect x="0" y="33" width="72" height="3" rx="1" fill={c} opacity=".5" />
            </svg>
        ),
        "split-three-col": (
            <svg viewBox="0 0 72 36" className="w-full h-full">
                <rect width="72" height="36" rx="3" fill={bg} />
                <rect x="3" y="5" width="14" height="4" rx="1.5" fill={c} opacity=".8" />
                <rect x="3" y="12" width="10" height="2.5" rx="1" fill={c} opacity=".4" />
                <rect x="26" y="4" width="20" height="14" rx="2" fill={c} opacity=".45" />
                <rect x="52" y="6" width="16" height="10" rx="2" fill={c} opacity=".35" />
            </svg>
        ),
    };
    return <div className="w-full" style={{ height: 48 }}>{thumbs[layout]}</div>;
};

// -----------------------------------------------------------
// LOGO SLOT — FULLY RESPONSIVE
// -----------------------------------------------------------
const TYPE_LABELS: Record<LogoType, string> = {
    primary: "Lab Logo",
    affiliated: "Affiliated",
    ngo: "NGO / Trust",
    accreditation: "Accreditation",
    government: "Government",
    authority: "Authority",
    custom: "Custom",
};

const TYPE_COLORS: Record<LogoType, string> = {
    primary: "bg-blue-100 text-blue-700",
    affiliated: "bg-green-100 text-green-700",
    ngo: "bg-purple-100 text-purple-700",
    accreditation: "bg-amber-100 text-amber-700",
    government: "bg-red-100 text-red-700",
    authority: "bg-indigo-100 text-indigo-700",
    custom: "bg-gray-100 text-gray-600",
};

// ============================================================
// LogoSlotRow Component with Proper Dropdown
// ============================================================

const LogoSlotRow: React.FC<{
    slot: LogoSlot;
    availableLogos: AvailableLogo[];
    allSlots: LogoSlot[];
    onChange: (s: LogoSlot) => void;
    onRemove: () => void;
}> = ({ slot, availableLogos = [], allSlots, onChange, onRemove }) => {
    const [open, setOpen] = useState(false);
    const set = <K extends keyof LogoSlot>(k: K, v: LogoSlot[K]) => onChange({ ...slot, [k]: v });

    // Group logos by source for better UX
    const uploadedLogos = availableLogos.filter(l => l.source === 'uploaded');
    const authorityLogos = availableLogos.filter(l => l.source === 'authority');

    // Count authority-family logos in header (excluding current slot)
    const headerAuthorityCount = allSlots.filter(
        (s) => s.id !== slot.id && isAuthorityType(s.type) && (s.placement ?? "header") === "header"
    ).length;
    const authorityLimitReached = headerAuthorityCount >= MAX_AUTHORITY_HEADER_LOGOS;

    return (
        <div className="border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 relative">
            <div className="flex flex-wrap items-center gap-2 p-3">
                {/* Logo thumb */}
                <div className="w-10 h-10 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 flex items-center justify-center shrink-0 overflow-hidden">
                    {slot.url ? (
                        <img
                            src={slot.url}
                            alt=""
                            className="w-full h-full object-contain"
                            onError={(e) => {
                                (e.target as HTMLImageElement).style.display = "none";
                            }}
                        />
                    ) : (
                        <span className="text-gray-300 text-lg">?</span>
                    )}
                </div>

                {/* Logo picker dropdown */}
                <div className="flex-1 min-w-[200px] relative">
                    <button
                        type="button"
                        onClick={() => setOpen(!open)}
                        className="w-full flex items-center justify-between gap-2 border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm text-left hover:border-gray-300 dark:hover:border-gray-500 transition-colors bg-white dark:bg-gray-800"
                    >
                        <span className={slot.url ? "text-gray-700 dark:text-gray-200 truncate" : "text-gray-300 dark:text-gray-500"}>
                            {slot.label ??
                                availableLogos.find((l) => l.url === slot.url)?.label ??
                                (slot.url ? "Custom logo" : "Select logo…")}
                        </span>
                        <Icons.ChevDown />
                    </button>

                    {open && (
                        <>
                            {/* Backdrop to close dropdown when clicking outside */}
                            <div
                                className="fixed inset-0 z-40"
                                onClick={() => setOpen(false)}
                            />

                            {/* Dropdown menu */}
                            <div className="absolute top-full left-0 mt-1 w-[400px] max-w-[90vw] z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl shadow-xl max-h-[400px] overflow-y-auto">
                                {availableLogos.length === 0 ? (
                                    <p className="text-xs text-gray-400 p-4 text-center">
                                        No logos available
                                    </p>
                                ) : (
                                    <div className="p-2">
                                        {/* Uploaded Logos Section */}
                                        {uploadedLogos.length > 0 && (
                                            <>
                                                <div className="px-3 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-700/50">
                                                    Your Uploaded Logos
                                                </div>
                                                {uploadedLogos.map((logo) => {
                                                    const isAuth = isAuthorityType(logo.suggestedType);
                                                    const blocked = isAuth && authorityLimitReached && (slot.placement ?? "header") === "header";
                                                    return (
                                                        <button
                                                            type="button"
                                                            key={logo.id}
                                                            disabled={blocked}
                                                            onClick={() => {
                                                                if (blocked) return;
                                                                onChange({
                                                                    ...slot,
                                                                    url: logo.url,
                                                                    type: logo.suggestedType,
                                                                    label: logo.label,
                                                                });
                                                                setOpen(false);
                                                            }}
                                                            className={`w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 rounded-lg transition-colors text-left ${blocked ? "opacity-40 cursor-not-allowed" : ""}`}
                                                        >
                                                            <img
                                                                src={logo.url}
                                                                alt=""
                                                                className="w-8 h-8 object-contain rounded border border-gray-100 bg-white shrink-0"
                                                                onError={(e) => {
                                                                    const img = e.target as HTMLImageElement;
                                                                    img.src = "/images/logo-placeholder.png";
                                                                }}
                                                            />
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm text-gray-700 truncate">{logo.label}</p>
                                                                <p className={`text-[10px] px-1.5 py-0.5 rounded-full inline-block mt-0.5 ${TYPE_COLORS[logo.suggestedType]}`}>
                                                                    {TYPE_LABELS[logo.suggestedType]}
                                                                </p>
                                                            </div>
                                                            {slot.url === logo.url && <Icons.Check />}
                                                        </button>
                                                    );
                                                })}
                                            </>
                                        )}

                                        {/* Authority Logos Section */}
                                        {authorityLogos.length > 0 && (
                                            <>
                                                <div className="px-3 py-2 text-xs font-semibold text-gray-500 bg-gray-50 mt-2">
                                                    Regulatory Authorities
                                                </div>
                                                {authorityLogos.map((logo) => {
                                                    const blocked = authorityLimitReached && (slot.placement ?? "header") === "header";
                                                    return (
                                                        <button
                                                            type="button"
                                                            key={logo.id}
                                                            disabled={blocked}
                                                            onClick={() => {
                                                                if (blocked) return;
                                                                onChange({
                                                                    ...slot,
                                                                    url: logo.url,
                                                                    type: logo.suggestedType,
                                                                    label: logo.label,
                                                                });
                                                                setOpen(false);
                                                            }}
                                                            className={`w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-50 rounded-lg transition-colors text-left ${blocked ? "opacity-40 cursor-not-allowed" : ""}`}
                                                        >
                                                            <img
                                                                src={logo.url}
                                                                alt=""
                                                                className="w-8 h-8 object-contain rounded border border-gray-100 bg-white shrink-0"
                                                                onError={(e) => {
                                                                    (e.target as HTMLImageElement).style.display = "none";
                                                                }}
                                                            />
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm text-gray-700 truncate">{logo.label}</p>
                                                                <p className={`text-[10px] px-1.5 py-0.5 rounded-full inline-block mt-0.5 ${TYPE_COLORS[logo.suggestedType]}`}>
                                                                    {TYPE_LABELS[logo.suggestedType]}
                                                                </p>
                                                            </div>
                                                            {slot.url === logo.url && <Icons.Check />}
                                                        </button>
                                                    );
                                                })}
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>

                {/* Placement toggle (Header / Footer) */}
                <div className="flex gap-1 shrink-0">
                    {(["header", "footer"] as LogoPlacement[]).map((pl) => (
                        <button
                            key={pl}
                            onClick={() => set("placement", pl)}
                            title={`Show in: ${pl}`}
                            className={`w-8 h-8 rounded-lg text-xs font-bold border transition-colors ${(slot.placement ?? "header") === pl
                                ? "border-purple-500 bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400"
                                : "border-gray-200 dark:border-gray-600 text-gray-400 hover:border-gray-300 dark:hover:border-gray-500"
                                }`}
                        >
                            {pl === "header" ? "H" : "F"}
                        </button>
                    ))}
                </div>

                {/* Position buttons */}
                <div className="flex gap-1 shrink-0">
                    {(["left", "center", "right"] as LogoPosition[]).map((pos) => (
                        <button
                            key={pos}
                            onClick={() => set("position", pos)}
                            title={`Position: ${pos}`}
                            className={`w-8 h-8 rounded-lg text-xs font-bold border transition-colors ${slot.position === pos
                                ? "border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400"
                                : "border-gray-200 dark:border-gray-600 text-gray-400 hover:border-gray-300 dark:hover:border-gray-500"
                                }`}
                        >
                            {pos === "left" ? "L" : pos === "center" ? "C" : "R"}
                        </button>
                    ))}
                </div>

                {/* Size select */}
                <select
                    value={slot.size}
                    onChange={(e) => set("size", e.target.value as LogoSize)}
                    className="text-xs border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg px-2 py-1.5 w-16 shrink-0"
                >
                    {(["xs", "sm", "md", "lg", "xl"] as LogoSize[]).map((s) => (
                        <option key={s} value={s}>{s.toUpperCase()}</option>
                    ))}
                </select>

                {/* Remove button */}
                <button
                    onClick={onRemove}
                    className="p-1.5 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors shrink-0"
                >
                    <Icons.Trash />
                </button>
            </div>
        </div>
    );
};

// -----------------------------------------------------------
// PDF GENERATION UTILITY
// -----------------------------------------------------------
const generatePDF = async (elementId: string, filename: string = "letterhead.pdf") => {
    const element = document.getElementById(elementId);
    if (!element) {
        console.error("Element not found");
        return;
    }

    try {
        // Show loading indicator
        const loadingOverlay = document.createElement('div');
        loadingOverlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0,0,0,0.7);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 9999;
            color: white;
            font-size: 18px;
        `;
        loadingOverlay.innerHTML = '<div style="background: white; padding: 20px; border-radius: 8px; color: black;">Generating PDF...</div>';
        document.body.appendChild(loadingOverlay);

        const canvas = await html2canvas(element, {
            scale: 2, // Higher quality
            backgroundColor: '#ffffff',
            logging: false,
            useCORS: true, // Allow cross-origin images
            allowTaint: false,
        });

        const imgData = canvas.toDataURL('image/png');
        
        // Dynamically import jsPDF to reduce bundle size
        const { default: jsPDF } = await import('jspdf');
        
        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4',
        });

        const imgWidth = 210; // A4 width in mm
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        
        pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
        pdf.save(filename);
        
        document.body.removeChild(loadingOverlay);
    } catch (error) {
        console.error("PDF generation failed:", error);
        alert("Failed to generate PDF. Please try again.");
        const loadingOverlay = document.querySelector('div[style*="position: fixed"]');
        if (loadingOverlay) document.body.removeChild(loadingOverlay);
    }
};

// -----------------------------------------------------------
// SETTINGS PANEL
// -----------------------------------------------------------
type Tab = "layout" | "logos" | "footer" | "colors" | "spacing" | "alignment";

const NAV: { id: Tab; label: string; Icon: React.FC }[] = [
    { id: "layout", label: "Layout", Icon: Icons.Layout },
    { id: "logos", label: "Logos", Icon: Icons.Logos },
    { id: "footer", label: "Footer", Icon: Icons.Footer },
    { id: "colors", label: "Colors", Icon: Icons.Colors },
    { id: "spacing", label: "Spacing", Icon: Icons.Spacing },
    { id: "alignment", label: "Alignment", Icon: Icons.AlignLeft },
];

interface SettingsPanelProps {
    config: EnhancedLetterheadConfig;
    availableLogos: AvailableLogo[];
    onChange: (c: EnhancedLetterheadConfig) => void;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({ config, availableLogos = [], onChange }) => {
    const [tab, setTab] = useState<Tab>("layout");
    const set = <K extends keyof EnhancedLetterheadConfig>(k: K, v: EnhancedLetterheadConfig[K]) =>
        onChange({ ...config, [k]: v });
    const setContactStyle = (
        updates: Partial<NonNullable<EnhancedLetterheadConfig["contactStyle"]>>
    ) =>
        set("contactStyle", {
            ...(config.contactStyle ?? {}),
            ...updates,
        });

    const setFooter = (
        updates: Partial<EnhancedLetterheadConfig["footer"]>
    ) =>
        set("footer", {
            ...config.footer,
            ...updates,
        });

    const spacing = config.spacing ?? DEFAULT_SPACING;
    const alignment = config.alignment ?? DEFAULT_ALIGNMENT;

    const setSpacing = (updates: Partial<SpacingConfig>) =>
        set("spacing", { ...spacing, ...updates });

    const setAlignment = (updates: Partial<AlignmentConfig>) =>
        set("alignment", { ...alignment, ...updates });

    const addSlot = () => {
        const s: LogoSlot = {
            id: `logo_${Date.now()}`,
            type: "custom",
            url: "",
            position: "right",
            placement: "header",
            size: "md",
            order: config.logoSlots.length,
            showInPDF: true,
            showInPreview: true,
        };
        set("logoSlots", [...config.logoSlots, s]);
    };

    const updateSlot = (id: string, updated: LogoSlot) =>
        set(
            "logoSlots",
            config.logoSlots.map((s) => (s.id === id ? updated : s))
        );

    const removeSlot = (id: string) =>
        set(
            "logoSlots",
            config.logoSlots.filter((s) => s.id !== id)
        );

    const handleUrduNameChange = (rawValue: string) => {
        debugUrduName("typed", rawValue);
        set("nameConfig", {
            ...config.nameConfig,
            urdu: rawValue,
        });
        debugUrduName("state-next", rawValue);
    };

    return (
        <div className="flex h-full border-r border-gray-100 dark:border-gray-700">
            {/* Vertical icon nav */}
            <div className="w-14 bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-700 flex flex-col items-center py-4 gap-1 shrink-0">
                {NAV.map(({ id, label, Icon }) => (
                    <button
                        key={id}
                        onClick={() => setTab(id)}
                        title={label}
                        className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors ${tab === id
                            ? "bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400"
                            : "text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-600 dark:hover:text-gray-300"
                            }`}
                    >
                        <Icon />
                        <span className="text-[8px] font-medium">{label}</span>
                    </button>
                ))}
            </div>

            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900 p-4 space-y-4 w-[280px] lg:w-[280px] md:w-auto">
                {/* ── LAYOUT TAB ── */}
                {tab === "layout" && (
                    <>
                        <SectionHeader>Header Format</SectionHeader>
                        <div className="grid grid-cols-2 gap-2">
                            {LAYOUT_OPTIONS.map((opt) => {
                                const active = config.layout === opt.value;
                                return (
                                    <button
                                        key={opt.value}
                                        onClick={() => set("layout", opt.value)}
                                        className={`rounded-xl border-2 p-2.5 text-left transition-all ${active
                                            ? "border-blue-500 bg-white dark:bg-gray-800 shadow-sm"
                                            : "border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-500"
                                            }`}
                                    >
                                        <LayoutThumb layout={opt.value} active={active} />
                                        <p
                                            className={`text-xs font-semibold mt-1.5 ${active ? "text-blue-700 dark:text-blue-400" : "text-gray-700 dark:text-gray-200"
                                                }`}
                                        >
                                            {opt.label}
                                        </p>
                                        <p className="text-[10px] text-gray-400 dark:text-gray-500">{opt.desc}</p>
                                    </button>
                                );
                            })}
                        </div>

                        <Divider />
                        <SectionHeader>Lab Name</SectionHeader>
                        <div className="space-y-3">
                            {/* English name always available */}
                            <Toggle
                                checked={config.nameConfig.showEnglish}
                                onChange={(v) =>
                                    set("nameConfig", { ...config.nameConfig, showEnglish: v })
                                }
                                label="English name"
                            />
                            {config.nameConfig.showEnglish && (
                                <input
                                    type="text"
                                    value={config.nameConfig.english ?? ""}
                                    onChange={(e) =>
                                        set("nameConfig", {
                                            ...config.nameConfig,
                                            english: e.target.value,
                                        })
                                    }
                                    placeholder="Lab name in English"
                                    className="ml-11"
                                />
                            )}
                            {/* Name Alignment */}
                            {config.nameConfig.showEnglish && !config.nameConfig.showUrdu && (
                                <FieldRow label="English Name Alignment">
                                    <select
                                        value={config.nameConfig.singleEnglishAlignment ?? "left"}
                                        onChange={(e) =>
                                            set("nameConfig", {
                                                ...config.nameConfig,
                                                singleEnglishAlignment: e.target.value as "left" | "center",
                                            })
                                        }
                                        className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                                    >
                                        <option value="left">Left</option>
                                        <option value="center">Center</option>
                                    </select>
                                </FieldRow>
                            )}
                            {config.nameConfig.showEnglish && (
                                <FieldRow label="English Name Size">
                                    <select
                                        value={config.nameConfig.englishSizePreset ?? "auto"}
                                        onChange={(e) =>
                                            set("nameConfig", {
                                                ...config.nameConfig,
                                                englishSizePreset: e.target.value as NameSizePreset,
                                            })
                                        }
                                        className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                                    >
                                        <option value="auto">Auto</option>
                                        <option value="sm">Small</option>
                                        <option value="md">Medium</option>
                                        <option value="lg">Large</option>
                                        <option value="xl">Extra Large</option>
                                    </select>
                                </FieldRow>
                            )}

                            {/* Urdu name - available for ALL formats */}

                            <Toggle
                                checked={config.nameConfig.showUrdu}
                                onChange={(v) =>
                                    set("nameConfig", {
                                        ...config.nameConfig,
                                        showUrdu: v,
                                        nameLayout: v
                                            ? (config.nameConfig.nameLayout ?? "side-by-side")
                                            : "side-by-side",
                                    })
                                }
                                label="Urdu name (all formats)"
                                hint="Enable Urdu name for any layout"
                            />
                            {config.nameConfig.showUrdu && (
                                <Input
                                    style={{
                                        fontFamily: "Jameel Noori, NotoNastaliqUrdu, serif",
                                        direction: "rtl",
                                        textAlign: "right",
                                        unicodeBidi: "plaintext",
                                    }}
                                    value={config.nameConfig.urdu ?? ""}
                                    onChange={(e) => handleUrduNameChange(e.target.value)}
                                    placeholder="لیب کا نام"
                                    dir="rtl"
                                    lang="ur"
                                    autoComplete="off"
                                    spellCheck={false}
                                    className="ml-11 w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm
                                        bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100
                                        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                                        placeholder:text-gray-300 dark:placeholder:text-gray-500 transition-all text-right"
                                />
                            )}
                            {config.nameConfig.showUrdu && (

                                <FieldRow label="Urdu Name Size">
                                    <select
                                        value={config.nameConfig.urduSizePreset ?? "auto"}
                                        onChange={(e) =>
                                            set("nameConfig", {
                                                ...config.nameConfig,
                                                urduSizePreset: e.target.value as NameSizePreset,
                                            })
                                        }
                                        className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                                    >
                                        <option value="auto">Auto</option>
                                        <option value="sm">Small</option>
                                        <option value="md">Medium</option>
                                        <option value="lg">Large</option>
                                        <option value="xl">Extra Large</option>
                                    </select>
                                </FieldRow>
                            )}
                        </div>
                        {/* Name Layout Selection */}
                        {config.nameConfig.showEnglish && config.nameConfig.showUrdu && (
                            <FieldRow label="Name Layout">
                                <select
                                    value={config.nameConfig.nameLayout ?? "side-by-side"}
                                    onChange={(e) =>
                                        set("nameConfig", {
                                            ...config.nameConfig,
                                            nameLayout: e.target.value as NameLayout,
                                        })
                                    }
                                    className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                                >
                                    {(config.layout === "name-center-logos-sides" || config.layout === "logo-center-stacked") ? (
                                        <>
                                            <option value="urdu-top-english-bottom">Urdu top, English bottom</option>
                                            <option value="english-top-urdu-bottom">English top, Urdu bottom</option>
                                        </>
                                    ) : (
                                        <>
                                            <option value="side-by-side">Side by side</option>
                                            <option value="urdu-top-english-bottom">Urdu top, English bottom</option>
                                            <option value="english-top-urdu-bottom">English top, Urdu bottom</option>
                                        </>
                                    )}
                                </select>
                            </FieldRow>
                        )}

                        {/* English Name Styling */}
                        {config.nameConfig.showEnglish && (
                            <div className="space-y-2 mt-2">
                                <FieldRow label="English Name Color">
                                    <div className="flex items-center gap-3">
                                        <input
                                            type="color"
                                            value={config.nameConfig.englishNameColor ?? config.themeColor}
                                            onChange={(e) =>
                                                set("nameConfig", {
                                                    ...config.nameConfig,
                                                    englishNameColor: e.target.value,
                                                })
                                            }
                                            className="w-10 h-10 rounded-xl cursor-pointer border-2 border-gray-200 shrink-0"
                                        />
                                        <div className="flex-1">
                                            <Input
                                                value={config.nameConfig.englishNameColor ?? config.themeColor}
                                                onChange={(e) =>
                                                    set("nameConfig", {
                                                        ...config.nameConfig,
                                                        englishNameColor: e.target.value,
                                                    })
                                                }
                                                className="font-mono text-xs uppercase"
                                                placeholder="#000000"
                                            />
                                            <p className="text-[10px] text-gray-400 mt-1">HEX code</p>
                                        </div>
                                    </div>
                                </FieldRow>
                                <div className="flex gap-6 ml-11">
                                    <Toggle
                                        checked={config.nameConfig.englishNameBold ?? true}
                                        onChange={(v) =>
                                            set("nameConfig", { ...config.nameConfig, englishNameBold: v })
                                        }
                                        label="Bold"
                                    />
                                    <Toggle
                                        checked={config.nameConfig.englishNameItalic ?? false}
                                        onChange={(v) =>
                                            set("nameConfig", { ...config.nameConfig, englishNameItalic: v })
                                        }
                                        label="Italic"
                                    />
                                </div>
                            </div>
                        )}

                        {/* Urdu Name Styling */}
                        {config.nameConfig.showUrdu && (
                            <div className="space-y-2 mt-2">
                                <FieldRow label="Urdu Name Color">
                                    <div className="flex items-center gap-3">
                                        <input
                                            type="color"
                                            value={config.nameConfig.urduNameColor ?? config.themeColor}
                                            onChange={(e) =>
                                                set("nameConfig", {
                                                    ...config.nameConfig,
                                                    urduNameColor: e.target.value,
                                                })
                                            }
                                            className="w-10 h-10 rounded-xl cursor-pointer border-2 border-gray-200 shrink-0"
                                        />
                                        <div className="flex-1">
                                            <Input
                                                value={config.nameConfig.urduNameColor ?? config.themeColor}
                                                onChange={(e) =>
                                                    set("nameConfig", {
                                                        ...config.nameConfig,
                                                        urduNameColor: e.target.value,
                                                    })
                                                }
                                                className="font-mono text-xs uppercase"
                                                placeholder="#000000"
                                            />
                                            <p className="text-[10px] text-gray-400 mt-1">HEX code</p>
                                        </div>
                                    </div>
                                </FieldRow>
                                <div className="flex gap-6 ml-11">
                                    <Toggle
                                        checked={config.nameConfig.urduNameBold ?? true}
                                        onChange={(v) =>
                                            set("nameConfig", { ...config.nameConfig, urduNameBold: v })
                                        }
                                        label="Bold"
                                    />
                                    <Toggle
                                        checked={config.nameConfig.urduNameItalic ?? false}
                                        onChange={(v) =>
                                            set("nameConfig", { ...config.nameConfig, urduNameItalic: v })
                                        }
                                        label="Italic"
                                    />
                                </div>
                            </div>
                        )}

                        <Divider />
                        {/* Header Color Strip */}
                        {config.layout === "logo-left-name-right" && (
                            <>
                                <SectionHeader>Header Color Strip</SectionHeader>
                                <Toggle
                                    checked={config.headerStrip?.enabled ?? false}
                                    onChange={(v) => set("headerStrip", { ...config.headerStrip, enabled: v })}
                                    label="Header color strip"
                                    hint="Bar below name with tagline (Labflow format)"
                                />
                                {config.headerStrip?.enabled && (
                                    <div className="ml-11 space-y-2">
                                        <Toggle
                                            checked={config.headerStrip.taglineInStrip ?? false}
                                            onChange={(v) =>
                                                set("headerStrip", { ...config.headerStrip!, taglineInStrip: v })
                                            }
                                            label="Tagline inside strip"
                                        />
                                        <Toggle
                                            checked={config.headerStrip.showSecondStrip ?? false}
                                            onChange={(v) =>
                                                set("headerStrip", { ...config.headerStrip!, showSecondStrip: v })
                                            }
                                            label="Second accent strip"
                                        />
                                    </div>
                                )}
                            </>
                        )}

                        <Divider />

                        <Divider />
                        <SectionHeader>Registration Badge</SectionHeader>
                        <Toggle
                            checked={config.registration?.enabled ?? false}
                            onChange={(v) =>
                                set("registration", {
                                    ...(config.registration ?? {}),
                                    enabled: v,
                                    number: config.registration?.number ?? "",
                                    showOnReport: config.registration?.showOnReport ?? true,
                                    showOnInvoice: false,
                                })
                            }
                            label="Show registration number"
                        />
                        {config.registration?.enabled && (
                            <div className="ml-11 space-y-3">
                                <Input
                                    value={config.registration.number}
                                    onChange={(e) =>
                                        set("registration", { ...config.registration!, number: e.target.value })
                                    }
                                    placeholder="PMDC-XXXXX"
                                />
                                <div className="flex gap-1">
                                    {[
                                        { v: "bottom-right" as ChipPosition, l: "Bottom Right" },
                                        { v: "top-right" as ChipPosition, l: "Top Right" },
                                        { v: "inline" as ChipPosition, l: "Inline" },
                                    ].map(({ v, l }) => (
                                        <button
                                            key={v}
                                            onClick={() => set("registration", { ...config.registration!, position: v })}
                                            className={`flex-1 py-1.5 text-xs font-medium rounded-lg border transition-colors ${(config.registration.position ?? "bottom-right") === v
                                                ? "border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400"
                                                : "border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400"
                                                }`}
                                        >
                                            {l}
                                        </button>
                                    ))}
                                </div>
                                <Toggle
                                    checked={config.registration.showOnReport}
                                    onChange={(v) => set("registration", { ...config.registration!, showOnReport: v })}
                                    label="Show on reports"
                                />
                            </div>
                        )}
                        <SectionHeader>Contact</SectionHeader>
                        <div className="space-y-2">
                            {[
                                { key: "address", label: "Address", ph: "Street address" },
                                { key: "city", label: "City", ph: "City" },
                                { key: "contact", label: "Phone", ph: "051-XXXXXXX" },
                                { key: "email", label: "Email", ph: "info@lab.com" },
                                { key: "tagline", label: "Tagline", ph: "Quality Services" },
                            ].map(({ key, label, ph }) => (
                                <FieldRow key={key} label={label}>
                                    <Input
                                        value={(config as any)[key] ?? ""}
                                        onChange={(e) =>
                                            set(key as keyof EnhancedLetterheadConfig, e.target.value as any)
                                        }
                                        placeholder={ph}
                                    />
                                </FieldRow>
                            ))}
                        </div>
                        <Divider />

                        <FieldRow label="Address Format">
                            <select
                                value={config.addressFormat ?? "single"}
                                onChange={(e) => set("addressFormat", e.target.value as AddressFormat)}
                                className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                            >
                                <option value="single">Single line</option>
                                <option value="multi">Multi‑line (split by commas)</option>
                            </select>
                        </FieldRow>



                        <Divider />
                        <SectionHeader>NGO / Welfare</SectionHeader>
                        <Toggle
                            checked={config.welfare?.enabled ?? false}
                            onChange={(v) => {
                                if (!v) {
                                    set("welfare", { ...(config.welfare ?? {}), enabled: false });
                                    return;
                                }
                                // Keep footer defaults explicit so preview and PDF stay in sync.
                                set("welfare", {
                                    ...(config.welfare ?? {}),
                                    enabled: true,
                                    projectText: config.welfare?.projectText ?? "a project of",
                                    footer: {
                                        enabled: config.welfare?.footer?.enabled ?? true,
                                        showAddress: config.welfare?.footer?.showAddress ?? true,
                                        showContactBar: config.welfare?.footer?.showContactBar ?? true,
                                    },
                                });
                            }}
                            label="NGO / Welfare format"
                            hint="Add NGO name below logo with decorative lines - works with ALL layouts"
                        />
                        {config.welfare?.enabled && (
                            <div className="ml-11 space-y-2">
                                <Input
                                    value={config.welfare.ngoName ?? ""}
                                    onChange={(e) =>
                                        set("welfare", { ...config.welfare!, ngoName: e.target.value })
                                    }
                                    placeholder="Welfare Foundation"
                                />
                                <Input
                                    value={config.welfare.projectText ?? "a project of"}
                                    onChange={(e) =>
                                        set("welfare", { ...config.welfare!, projectText: e.target.value })
                                    }
                                    placeholder="a project of"
                                />
                                <Toggle
                                    checked={config.welfare.footer?.showAddress ?? true}
                                    onChange={(v) =>
                                        set("welfare", {
                                            ...config.welfare!,
                                            footer: {
                                                enabled: config.welfare?.footer?.enabled ?? true,
                                                showAddress: v,
                                                showContactBar: config.welfare?.footer?.showContactBar ?? true,
                                            },
                                        })
                                    }
                                    label="Show address in footer"
                                />
                                <Toggle
                                    checked={config.welfare.footer?.showContactBar ?? true}
                                    onChange={(v) =>
                                        set("welfare", {
                                            ...config.welfare!,
                                            footer: {
                                                enabled: config.welfare?.footer?.enabled ?? true,
                                                showAddress: config.welfare?.footer?.showAddress ?? true,
                                                showContactBar: v,
                                            },
                                        })
                                    }
                                    label="Contact bar in footer"
                                />
                            </div>
                        )}
                    </>
                )}

                {/* ── LOGOS TAB ── */}
                {tab === "logos" && (
                    <>
                        <div className="flex items-center justify-between">
                            <SectionHeader>Logo Slots</SectionHeader>
                            <button
                                onClick={addSlot}
                                disabled={config.logoSlots.length >= MAX_HEADER_LOGOS + MAX_FOOTER_LOGOS}
                                className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 px-2 py-1 rounded-lg hover:bg-blue-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                <Icons.Plus /> Add
                            </button>
                        </div>

                        <p className="text-xs text-gray-400 -mt-2 px-3">
                            Select from uploaded logos. Use L/C/R to set header position.
                        </p>

                        {config.logoSlots.length === 0 ? (
                            <div className="text-center py-10 border-2 border-dashed border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800">
                                <p className="text-sm text-gray-400 dark:text-gray-500">No logo slots added</p>
                                <p className="text-xs text-gray-300 dark:text-gray-600 mt-1">Click "Add" to assign logos</p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {config.logoSlots.map((slot) => (
                                    <LogoSlotRow
                                        key={slot.id}
                                        slot={slot}
                                        availableLogos={availableLogos}
                                        allSlots={config.logoSlots}
                                        onChange={(updated) => updateSlot(slot.id, updated)}
                                        onRemove={() => removeSlot(slot.id)}
                                    />
                                ))}
                            </div>
                        )}

                        <Divider />

                        <p className="text-xs text-gray-400 px-3">
                            These logos appear on reports as accreditation or regulatory badges.
                        </p>

                        <Divider />

                        <SectionHeader>Watermark</SectionHeader>

                        <Toggle
                            checked={config.watermark?.enabled ?? false}
                            onChange={(v) => set("watermark", { ...config.watermark, enabled: v })}
                            label="Logo watermark"
                            hint="Faint logo behind report content"
                        />
                    </>
                )}

                {/* ── FOOTER TAB ── */}
                {tab === "footer" && (
                    <>
                        <SectionHeader>Footer Content</SectionHeader>
                        <FieldRow label="Footer note">
                            <textarea
                                value={config.footer.note ?? ""}
                                onChange={(e) => setFooter({ note: e.target.value || undefined })}
                                placeholder="System-generated, no signature required.&#10;Second line here..." // &#10; for new line
                                rows={3}
                                className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm
      bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100
      focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
      placeholder:text-gray-300 dark:placeholder:text-gray-500 transition-all resize-y"
                            />
                        </FieldRow>
                        <Toggle
                            checked={config.footer.showLegalDisclaimer}
                            onChange={(v) => setFooter({ showLegalDisclaimer: v })}
                            label="Legal disclaimer"
                        />
                        {config.footer.showLegalDisclaimer && (
                            <Input
                                value={config.footer.legalDisclaimer ?? ""}
                                onChange={(e) => setFooter({ legalDisclaimer: e.target.value || undefined })}
                                placeholder="Not valid for court."
                                className="ml-11"
                            />
                        )}
                        <Toggle
                            checked={config.footer.showPageNumber}
                            onChange={(v) => setFooter({ showPageNumber: v })}
                            label="Page numbers (PDF)"
                        />
                        <FieldRow label="Powered by">
                            <Input
                                value={config.footer.poweredBy ?? ""}
                                onChange={(e) => setFooter({ poweredBy: e.target.value || undefined })}
                                placeholder="LabFlow360"
                            />
                        </FieldRow>
                    </>
                )}

                {/* ── COLORS TAB ── */}
                {tab === "colors" && (
                    <>
                        <SectionHeader>Brand Colors</SectionHeader>
                        {[
                            { key: "themeColor", label: "Theme Color", hint: "Headers, bars, borders" },
                            { key: "accentColor", label: "Accent Color", hint: "Badge, strips, highlights" },
                        ].map(({ key, label, hint }) => (
                            <FieldRow key={key} label={label}>
                                <div className="flex items-center gap-3">
                                    <input
                                        type="color"
                                        value={(config as any)[key]}
                                        onChange={(e) => set(key as keyof EnhancedLetterheadConfig, e.target.value as any)}
                                        className="w-10 h-10 rounded-xl cursor-pointer border-2 border-gray-200 shrink-0"
                                    />
                                    <div className="flex-1">
                                        <Input
                                            value={(config as any)[key] ?? ""}
                                            onChange={(e) =>
                                                set(key as keyof EnhancedLetterheadConfig, e.target.value as any)
                                            }
                                            className="font-mono text-xs uppercase"
                                            placeholder="#000000"
                                        />
                                        <p className="text-[10px] text-gray-400 mt-1">
                                            {hint} • HEX code
                                        </p>
                                    </div>
                                </div>
                            </FieldRow>
                        ))}

                        <Divider />
                        <SectionHeader>Address Colors & Sizes</SectionHeader>

                        <FieldRow label="Address Text Color">
                            <div className="flex items-center gap-3">
                                <input
                                    type="color"
                                    value={config.contactStyle?.addressColor ?? "#374151"}
                                    onChange={(e) => setContactStyle({ addressColor: e.target.value })}
                                    className="w-10 h-10 rounded-xl cursor-pointer border-2 border-gray-200 shrink-0"
                                />
                                <Input
                                    value={config.contactStyle?.addressColor ?? "#374151"}
                                    onChange={(e) => setContactStyle({ addressColor: e.target.value })}
                                    className="font-mono text-xs"
                                />
                            </div>
                        </FieldRow>

                        <FieldRow label="Address Text Size">
                            <select
                                value={config.contactStyle?.addressSizePreset ?? "auto"}
                                onChange={(e) =>
                                    setContactStyle({
                                        addressSizePreset: e.target.value as ContactTextSizePreset,
                                    })
                                }
                                className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                            >
                                <option value="auto">Auto</option>
                                <option value="sm">Small</option>
                                <option value="md">Medium</option>
                                <option value="lg">Large</option>
                                <option value="xl">Extra Large</option>
                            </select>
                        </FieldRow>

                        <FieldRow label="Address Style">
                            <div className="flex gap-2">
                                <button
                                    onClick={() =>
                                        setContactStyle({
                                            addressBold: !config.contactStyle?.addressBold,
                                        })
                                    }
                                    className={`px-3 py-1 rounded ${config.contactStyle?.addressBold ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200"
                                        }`}
                                >
                                    Bold
                                </button>

                                <button
                                    onClick={() =>
                                        setContactStyle({
                                            addressItalic: !config.contactStyle?.addressItalic,
                                        })
                                    }
                                    className={`px-3 py-1 rounded ${config.contactStyle?.addressItalic ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200"
                                        }`}
                                >
                                    Italic
                                </button>
                            </div>
                        </FieldRow>

                        <Divider />
                        <SectionHeader>Contact Color & Sizes</SectionHeader>

                        <FieldRow label="Contact Text Color">
                            <div className="flex items-center gap-3">
                                <input
                                    type="color"
                                    value={config.contactStyle?.contactColor ?? "#374151"}
                                    onChange={(e) => setContactStyle({ contactColor: e.target.value })}
                                    className="w-10 h-10 rounded-xl cursor-pointer border-2 border-gray-200 shrink-0"
                                />
                                <Input
                                    value={config.contactStyle?.contactColor ?? "#374151"}
                                    onChange={(e) => setContactStyle({ contactColor: e.target.value })}
                                    className="font-mono text-xs"
                                />
                            </div>
                        </FieldRow>

                        <FieldRow label="Contact Text Size">
                            <select
                                value={config.contactStyle?.contactSizePreset ?? "auto"}
                                onChange={(e) =>
                                    setContactStyle({
                                        contactSizePreset: e.target.value as ContactTextSizePreset,
                                    })
                                }
                                className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                            >
                                <option value="auto">Auto</option>
                                <option value="sm">Small</option>
                                <option value="md">Medium</option>
                                <option value="lg">Large</option>
                                <option value="xl">Extra Large</option>
                            </select>
                        </FieldRow>

                        <FieldRow label="Contact Style">
                            <div className="flex gap-2">
                                <button
                                    onClick={() =>
                                        setContactStyle({
                                            contactBold: !config.contactStyle?.contactBold,
                                        })
                                    }
                                    className={`px-3 py-1 rounded ${config.contactStyle?.contactBold ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200"
                                        }`}
                                >
                                    Bold
                                </button>

                                <button
                                    onClick={() =>
                                        setContactStyle({
                                            contactItalic: !config.contactStyle?.contactItalic,
                                        })
                                    }
                                    className={`px-3 py-1 rounded ${config.contactStyle?.contactItalic ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200"
                                        }`}
                                >
                                    Italic
                                </button>
                            </div>
                        </FieldRow>

                        {/* Footer */}
                        <Divider />
                        <SectionHeader>Footer Note Style</SectionHeader>

                        <FieldRow label="Footer Note Color">
                            <div className="flex items-center gap-3">
                                <input
                                    type="color"
                                    value={config.footer.noteColor ?? "#6b7280"}
                                    onChange={(e) => setFooter({ noteColor: e.target.value })}
                                    className="w-10 h-10 rounded-xl cursor-pointer border-2 border-gray-200 shrink-0"
                                />
                                <Input
                                    value={config.footer.noteColor ?? "#6b7280"}
                                    onChange={(e) => setFooter({ noteColor: e.target.value })}
                                    className="font-mono text-xs"
                                />
                            </div>
                        </FieldRow>

                        <FieldRow label="Footer Note Size">
                            <select
                                value={config.footer.noteSizePreset ?? "auto"}
                                onChange={(e) =>
                                    setFooter({
                                        noteSizePreset: e.target.value as ContactTextSizePreset,
                                    })
                                }
                                className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                            >
                                <option value="auto">Auto</option>
                                <option value="sm">Small</option>
                                <option value="md">Medium</option>
                                <option value="lg">Large</option>
                                <option value="xl">Extra Large</option>
                            </select>
                        </FieldRow>

                        <FieldRow label="Footer Note Style">
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setFooter({ noteBold: !config.footer.noteBold })}
                                    className={`px-3 py-1 rounded ${config.footer.noteBold ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200"
                                        }`}
                                >
                                    Bold
                                </button>

                                <button
                                    onClick={() => setFooter({ noteItalic: !config.footer.noteItalic })}
                                    className={`px-3 py-1 rounded ${config.footer.noteItalic ? "bg-blue-500 text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200"
                                        }`}
                                >
                                    Italic
                                </button>
                            </div>
                        </FieldRow>
                    </>
                )}

                {/* ── SPACING TAB ── */}
                {tab === "spacing" && (
                    <>
                        <SectionHeader>Header Spacing</SectionHeader>
                        <NumberInput
                            value={spacing.headerPadding}
                            onChange={(v) => setSpacing({ headerPadding: v })}
                            label="Header Padding"
                            min={0}
                            max={50}
                        />
                        <NumberInput
                            value={spacing.headerMarginBottom}
                            onChange={(v) => setSpacing({ headerMarginBottom: v })}
                            label="Header Bottom Margin"
                            min={0}
                            max={50}
                        />
                        
                        <Divider />
                        <SectionHeader>Logo Spacing</SectionHeader>
                        <NumberInput
                            value={spacing.logoSpacing}
                            onChange={(v) => setSpacing({ logoSpacing: v })}
                            label="Space Between Logos"
                            min={0}
                            max={30}
                        />
                        
                        <Divider />
                        <SectionHeader>Name Spacing</SectionHeader>
                        <NumberInput
                            value={spacing.nameSpacing}
                            onChange={(v) => setSpacing({ nameSpacing: v })}
                            label="Space Between Name Lines"
                            min={0}
                            max={30}
                        />
                        
                        <Divider />
                        <SectionHeader>Section Spacing</SectionHeader>
                        <NumberInput
                            value={spacing.sectionSpacing}
                            onChange={(v) => setSpacing({ sectionSpacing: v })}
                            label="Space Between Sections"
                            min={0}
                            max={60}
                        />
                        
                        <Divider />
                        <SectionHeader>Footer Spacing</SectionHeader>
                        <NumberInput
                            value={spacing.footerPadding}
                            onChange={(v) => setSpacing({ footerPadding: v })}
                            label="Footer Padding"
                            min={0}
                            max={50}
                        />
                        <NumberInput
                            value={spacing.footerMarginTop}
                            onChange={(v) => setSpacing({ footerMarginTop: v })}
                            label="Footer Top Margin"
                            min={0}
                            max={50}
                        />
                    </>
                )}

                {/* ── ALIGNMENT TAB ── */}
                {tab === "alignment" && (
                    <>
                        <SectionHeader>Header Alignment</SectionHeader>
                        <AlignmentPicker
                            value={alignment.headerAlignment}
                            onChange={(v) => setAlignment({ headerAlignment: v })}
                        />
                        
                        <Divider />
                        <SectionHeader>Name Alignment</SectionHeader>
                        <AlignmentPicker
                            value={alignment.nameAlignment}
                            onChange={(v) => setAlignment({ nameAlignment: v })}
                        />
                        <p className="text-xs text-gray-400 px-3 -mt-2">
                            Affects English and Urdu names when side-by-side
                        </p>
                        
                        <Divider />
                        <SectionHeader>Contact Information Alignment</SectionHeader>
                        <AlignmentPicker
                            value={alignment.contactAlignment}
                            onChange={(v) => setAlignment({ contactAlignment: v })}
                        />
                        
                        <Divider />
                        <SectionHeader>Footer Alignment</SectionHeader>
                        <AlignmentPicker
                            value={alignment.footerAlignment}
                            onChange={(v) => setAlignment({ footerAlignment: v })}
                        />
                    </>
                )}
            </div>
        </div>
    );
};

// -----------------------------------------------------------
// MAIN: LetterheadEditor — Fully Responsive with PDF Export
// -----------------------------------------------------------
export interface LetterheadEditorProps {
    config: EnhancedLetterheadConfig;
    onChange: (c: EnhancedLetterheadConfig) => void;
    availableLogos: AvailableLogo[];
    isInvoice?: boolean;
}

export const LetterheadEditor: React.FC<LetterheadEditorProps> = ({
    config,
    onChange,
    availableLogos = [],
    isInvoice = false,
}) => {
    const previewRef = useRef<HTMLDivElement>(null);
    
    const mergedAvailableLogos: AvailableLogo[] = [
        ...availableLogos,
        ...(Object.entries(AUTHORITY_LOGOS) as [
            AuthorityLogoKey,
            { label: string; url: string }
        ][]).map(([key, logo]) => ({
            id: `authority_${key}`,
            url: logo.url,
            label: logo.label,
            suggestedType: "authority" as LogoType,
            source: "authority" as const,
        })),
    ];

    const handleExportPDF = async () => {
        if (previewRef.current) {
            await generatePDF('letterhead-preview-content', `letterhead_${Date.now()}.pdf`);
        }
    };

    return (
        <div
            className="flex flex-col lg:flex-row bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-lg overflow-hidden"
            style={{ minHeight: 600, maxHeight: 900 }}
        >
            {/* LEFT — Settings (full width on mobile, fixed on desktop) */}
            <div className="w-full lg:w-[356px] shrink-0 border-b lg:border-b-0 lg:border-r border-gray-100 dark:border-gray-700">
                <SettingsPanel
                    config={config}
                    availableLogos={mergedAvailableLogos}
                    onChange={onChange}
                />
            </div>

            {/* RIGHT — Live Preview with PDF Export */}
            <div className="flex-1 bg-gray-100 dark:bg-gray-950 overflow-auto p-4">
                <div className="mb-4 flex justify-end">
                    <button
                        onClick={handleExportPDF}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg shadow-sm transition-colors"
                    >
                        <Icons.Download />
                        Export as PDF
                    </button>
                </div>
                <div className="inline-block max-w-full overflow-x-auto" id="letterhead-preview-content" ref={previewRef}>
                    <LetterheadPreview
                        config={config}
                        isInvoice={isInvoice}
                    />
                </div>
            </div>
        </div>
    );
};

export default LetterheadEditor;

// -----------------------------------------------------------
// HELPER: Build availableLogos array from clinic doc
// -----------------------------------------------------------
export function buildAvailableLogos(clinicDoc: Record<string, any>): AvailableLogo[] {
    const logos: AvailableLogo[] = [];

    // Primary logo
    if (clinicDoc.logoUrl) {
        logos.push({
            id: "primary",
            url: clinicDoc.logoUrl,
            label: clinicDoc.name ?? "Lab Logo",
            suggestedType: "primary",
            source: "uploaded",
        });
    }

    // Affiliation logo
    const affiliationUrl =
        clinicDoc.affiliationLogoUrl ?? clinicDoc.affiliatedlogoUrl;

    if (affiliationUrl) {
        logos.push({
            id: "affiliated",
            url: affiliationUrl,
            label: "Affiliated Authority",
            suggestedType: "affiliated",
            source: "uploaded",
        });
    }

    // NGO logo
    if (clinicDoc.ngoLogoUrl) {
        logos.push({
            id: "ngo",
            url: clinicDoc.ngoLogoUrl,
            label: clinicDoc.ngoName ?? "NGO / Trust",
            suggestedType: "ngo",
            source: "uploaded",
        });
    }
    return logos;
}