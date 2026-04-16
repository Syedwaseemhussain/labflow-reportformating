// ============================================================
// LetterheadPreview.tsx — COMPLETE WORKING CODE
// SIMPLE FORMAT + NGO: address/contact footer mein jaye
// Footer design: Simple format ka apna design (NOT welfare style)
// ============================================================

import React from "react";
import {
  LetterheadConfig,
  getLogosByPosition,
  getFooterLogos,
  resolveNameFontSize,
  resolveWatermarkUrl,
  LOGO_SIZE_MAP,
  LogoSlot,
  LogoSize,
  applyNameSizePreset,
  applyContactSizePreset,
  formatAddressLines,
  ChipPosition,
  isValidLogoUrl,
  isAuthorityType,
} from "../../utils/Letterheadconfig";

// -----------------------------------------------------------
// SUB-COMPONENTS
// -----------------------------------------------------------

const LogoGroup: React.FC<{
  slots: LogoSlot[];
  className?: string;
  hideLabels?: boolean;
}> = ({ slots, className = "", hideLabels = true }) => {
  const validSlots = [...slots].filter((s) => isValidLogoUrl(s.url)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  if (!validSlots.length) return null;
  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      {validSlots.map((slot) => {
        const size = LOGO_SIZE_MAP[slot.size];
        return (
          <div key={slot.id} className="flex flex-col items-center">
            <img
              src={slot.url}
              alt={slot.label ?? slot.type}
              style={{ width: size.width, maxHeight: size.maxHeight, objectFit: "contain" }}
              className="drop-shadow-sm"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
            />
            {!hideLabels && slot.label && (
              <span className="text-[9px] text-gray-500 mt-0.5">{slot.label}</span>
            )}
          </div>
        );
      })}
    </div>
  );
};

const AUTHORITY_SIZE_MAP: Record<LogoSize, { width: number; height: number }> = {
  xs: { width: 36, height: 24 },
  sm: { width: 50, height: 34 },
  md: { width: 66, height: 44 },
  lg: { width: 80, height: 54 },
  xl: { width: 96, height: 64 },
};

const LOGO_SIZE_TIERS: LogoSize[] = ["xs", "sm", "md", "lg", "xl"];
function boostSingleAuthoritySize(size: LogoSize, count: number): LogoSize {
  if (count !== 1) return size;
  const idx = LOGO_SIZE_TIERS.indexOf(size);
  return idx < LOGO_SIZE_TIERS.length - 1 ? LOGO_SIZE_TIERS[idx + 1] : size;
}

const AuthorityLogoGrid: React.FC<{ slots: LogoSlot[] }> = ({ slots }) => {
  const validSlots = slots
    .filter((s) => isValidLogoUrl(s.url) && isAuthorityType(s.type))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .slice(0, 4);
  if (!validSlots.length) return null;

  return (
    <div
      className="grid gap-1.5"
      style={{
        gridTemplateColumns: validSlots.length === 1 ? "1fr" : "1fr 1fr",
      }}
    >
      {validSlots.map((slot) => {
        const boostedSize = boostSingleAuthoritySize(slot.size, validSlots.length);
        const size = AUTHORITY_SIZE_MAP[boostedSize];
        return (
          <div
            key={slot.id}
            className="flex items-center justify-center"
            style={{ width: size.width, height: size.height }}
          >
            <img
              src={slot.url}
              alt={slot.type}
              className="max-w-full max-h-full object-contain drop-shadow-sm"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          </div>
        );
      })}
    </div>
  );
};

function splitAuthorityLogos(slots: LogoSlot[]) {
  return {
    authoritySlots: slots.filter((s) => isAuthorityType(s.type)),
    genericSlots: slots.filter((s) => !isAuthorityType(s.type)),
  };
}

// -----------------------------------------------------------
// Right-side header logo cluster with composition-aware layout
// -----------------------------------------------------------
const RightHeaderLogoCluster: React.FC<{
  genericSlots: LogoSlot[];
  authoritySlots: LogoSlot[];
}> = ({ genericSlots, authoritySlots }) => {
  const validGeneric = genericSlots
    .filter((s) => isValidLogoUrl(s.url))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const validAuthority = authoritySlots
    .filter((s) => isValidLogoUrl(s.url) && isAuthorityType(s.type))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .slice(0, 4);

  const totalCount = validGeneric.length + validAuthority.length;
  if (totalCount === 0) return null;

  const authorityCount = validAuthority.length;
  // Helper: render a single logo with the correct size map
  const renderLogo = (slot: LogoSlot) => {
    const isAuth = isAuthorityType(slot.type);
    const effectiveSize = isAuth ? boostSingleAuthoritySize(slot.size, authorityCount) : slot.size;
    const size = isAuth ? AUTHORITY_SIZE_MAP[effectiveSize] : LOGO_SIZE_MAP[effectiveSize];
    const w = size.width;
    const h = isAuth ? (size as { height: number }).height : (size as { maxHeight: number }).maxHeight;
    return (
      <div
        key={slot.id}
        className="flex items-center justify-center shrink-0"
        style={{ width: w, height: h }}
      >
        <img
          src={slot.url}
          alt={slot.type}
          className="max-w-full max-h-full object-contain drop-shadow-sm"
          onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
        />
      </div>
    );
  };

  // Case 1 & 2: total ≤ 2 → single horizontal row (side-by-side)
  if (totalCount <= 2) {
    return (
      <div className="flex items-center gap-3">
        {[...validGeneric, ...validAuthority].map(renderLogo)}
      </div>
    );
  }

  // Case 3: generic + authority mixed, total > 2 → generic prominent on top, authority row below
  if (validGeneric.length > 0 && validAuthority.length > 0) {
    return (
      <div className="flex flex-col items-end gap-2">
        <LogoGroup slots={validGeneric} />
        <div className="flex items-center gap-1.5">
          {validAuthority.map(renderLogo)}
        </div>
      </div>
    );
  }

  // Authority-only (>2) → use the dedicated grid
  if (validAuthority.length > 0) {
    return <AuthorityLogoGrid slots={validAuthority} />;
  }

  // Generic-only
  return <LogoGroup slots={validGeneric} />;
};

// Header Strip Component (IDC style)
const HeaderStrip: React.FC<{ config: LetterheadConfig }> = ({ config }) => {
  const { headerStrip, themeColor, accentColor, tagline } = config;
  if (!headerStrip?.enabled) return null;

  const bgColor = headerStrip.backgroundColor ?? themeColor;
  const accent = headerStrip.accentColor ?? accentColor;

  return (
    <div className="w-full mt-1 mb-1.5">
      <div
        className="w-full py-1 text-center"
        style={{ backgroundColor: bgColor }}
      >
        {headerStrip.taglineInStrip && (tagline || "IMAGING & LAB SERVICES") ? (
          <p className="text-white text-xs font-semibold uppercase tracking-wide" style={{ margin: 0 }}>
            {tagline}
          </p>
        ) : null}
      </div>
      {headerStrip.showSecondStrip && (
        <div
          className="w-full h-[4px]"
          style={{ backgroundColor: accent }}
        />
      )}
    </div>
  );
};

// Welfare Section Component - ONLY shows NGO name and project text
const WelfareSection: React.FC<{ config: LetterheadConfig }> = ({ config }) => {
  const { welfare, themeColor } = config;
  if (!welfare?.enabled || !welfare?.ngoName) return null;

  return (
    <div className="flex flex-col items-center text-center mt-3 w-full">
      {/* Thin decorative line above */}
      <div className="w-16 h-[2px] mb-2" style={{ backgroundColor: themeColor, opacity: 0.3 }} />

      {/* Optional: Very light tagline if needed */}
      {welfare.projectText && (
        <p className="text-[10px] text-gray-400 italic mt-0.5">
          {welfare.projectText}
        </p>
      )}
      {/* NGO name with subtle styling */}
      <h2 className="text-md font-medium tracking-wide text-gray-700">
        {welfare.ngoName}
      </h2>


    </div>
  );
};

// ============================================================
// AddressContactBlock with Multi-line Support
// ============================================================
const AddressContactBlock: React.FC<{
  config: LetterheadConfig;
  className?: string;
  showAddress?: boolean;
  showContact?: boolean;
  layout?: "simple" | "traditional" | "welfare";
}> = ({ config, className = "", showAddress = true, showContact = true, layout = "simple" }) => {
  const hasAddress = config.address || config.city;
  const hasContact = config.contact || config.email;

  if (!hasAddress && !hasContact) return null;

  const addressBaseSize = layout === "welfare" ? 14 : 12;
  const contactBaseSize = layout === "welfare" ? 14 : 12;

  const addressPresetSize = applyContactSizePreset(
    addressBaseSize,
    config.contactStyle?.addressSizePreset ?? "auto"
  );

  const contactPresetSize = applyContactSizePreset(
    contactBaseSize,
    config.contactStyle?.contactSizePreset ?? "auto"
  );

  const addressFontSize =
    config.contactStyle?.addressFontSizeOverride ?? addressPresetSize;

  const contactFontSize =
    config.contactStyle?.contactFontSizeOverride ?? contactPresetSize;

  const addressColor = config.contactStyle?.addressColor ?? "#374151";
  const contactColor = config.contactStyle?.contactColor ?? "#374151";

  // Format address based on config
  const formatAddress = (): string[] => {
    if (config.addressFormat === "multi") {
      return formatAddressLines(config.address, config.city);
    }
    return [`${config.address}${config.city ? `, ${config.city}` : ""}`];
  };

  const addressLines = formatAddress();

  // Different styling for different layouts
  if (layout === "welfare") {
    return (
      <div className={className}>
        {showAddress && hasAddress && (
          <div
            style={{
              color: addressColor,
              fontSize: addressFontSize,
              fontWeight: config.contactStyle?.addressBold ? 600 : 400,
              fontStyle: config.contactStyle?.addressItalic ? "italic" : "normal",
            }}
          >
            {addressLines.map((line, idx) => (
              <p key={idx} className={idx > 0 ? "mt-0.5" : ""}>
                {line}
              </p>
            ))}
          </div>
        )}
        {showContact && hasContact && (
          <div
            className="flex items-center text-white text-sm font-medium py-1 mt-1"
            style={{ backgroundColor: config.themeColor }}
          >
            <div className="flex flex-col w-full space-y-1">
              <div className="h-[3px] bg-white" />
              <div className="h-[3px] bg-white" />
              <div className="h-[3px] bg-white" />
            </div>
            <p
              className="px-6 whitespace-nowrap"
              style={{
                fontSize: contactFontSize,
                fontWeight: config.contactStyle?.contactBold ? 600 : 400,
                fontStyle: config.contactStyle?.contactItalic ? "italic" : "normal",
              }}
            >
              Ph: {config.contact} {config.email ? `  Email: ${config.email}` : ""}
            </p>
            <div className="flex flex-col w-full space-y-1">
              <div className="h-[3px] bg-white" />
              <div className="h-[3px] bg-white" />
              <div className="h-[3px] bg-white" />
            </div>
          </div>
        )}
      </div>
    );
  }

  // Simple/Traditional layout - normal text with multi-line support
  return (
    <div className={className}>
      {showAddress && hasAddress && (
        <div className="mt-1"
          style={{
            color: addressColor,
            fontSize: addressFontSize,
            fontWeight: config.contactStyle?.addressBold ? 600 : 400,
            fontStyle: config.contactStyle?.addressItalic ? "italic" : "normal",
          }}
        >
          {addressLines.map((line, idx) => (
            <p key={idx} className={idx > 0 ? "mt-0.5" : ""}>
              {line}
            </p>
          ))}
        </div>
      )}
      {showContact && hasContact && (
        <p className="mt-0.5"
          style={{
            color: contactColor,
            fontSize: contactFontSize,
            fontWeight: config.contactStyle?.contactBold ? 600 : 400,
            fontStyle: config.contactStyle?.contactItalic ? "italic" : "normal",
          }}
        >
          {config.contact}
          {config.email ? ` • ${config.email}` : ""}
        </p>
      )}
    </div>
  );
};

const LabNameBlock: React.FC<{
  config: LetterheadConfig;
  themeColor: string;
  layout?: string;
}> = ({ config, themeColor, layout = "simple" }) => {
  const { nameConfig, tagline, welfare } = config;

  // Show English and Urdu independently
  const showEnglish = nameConfig.showEnglish && nameConfig.english;
  const showUrdu = nameConfig.showUrdu && nameConfig.urdu;

  const englishBase = resolveNameFontSize(nameConfig.english ?? "", false, 24);
  const urduBase = resolveNameFontSize(nameConfig.urdu ?? "", true, 22);

  const englishPresetSize = applyNameSizePreset(
    englishBase,
    nameConfig.englishSizePreset ?? "auto"
  );

  const urduPresetSize = applyNameSizePreset(
    urduBase,
    nameConfig.urduSizePreset ?? "auto"
  );

  const singleEnglishAlignment = nameConfig.singleEnglishAlignment ?? "left";
  const isEnglishOnly = !!showEnglish && !showUrdu;
  const enSize = nameConfig.englishFontSizeOverride ?? englishPresetSize;
  const urSize = nameConfig.urduFontSizeOverride ?? urduPresetSize;
  const rawNameLayout = nameConfig.nameLayout ?? "side-by-side";
  const nameLayout =
    showEnglish && showUrdu ? rawNameLayout : "side-by-side";

  // Per-name styling
  const enColor = nameConfig.englishNameColor || themeColor;
  const urColor = nameConfig.urduNameColor || themeColor;
  const enFontWeight = (nameConfig.englishNameBold ?? true) ? 800 : 400;
  const enFontStyle: "italic" | "normal" = (nameConfig.englishNameItalic ?? false) ? "italic" : "normal";
  const urFontWeight = (nameConfig.urduNameBold ?? true) ? 700 : 400;
  const urFontStyle: "italic" | "normal" = (nameConfig.urduNameItalic ?? false) ? "italic" : "normal";

  // Compute header visibility based on NGO footer toggles
  const showAddressInHeader = !welfare?.enabled || !welfare?.footer?.showAddress;
  const showContactInHeader = !welfare?.enabled || !welfare?.footer?.showContactBar;

  return (
    <div className="flex-1 min-w-0">
      {/* Name row */}
      {nameLayout === "side-by-side" && (
        <div className="flex items-start gap-2 w-full"
          style={{
            flexWrap: "wrap",
            justifyContent:
              isEnglishOnly && singleEnglishAlignment === "center"
                ? "center"
                : "flex-start",
          }}
        >
          {showEnglish && (
            <div
              style={
                isEnglishOnly
                  ? { width: "100%" }
                  : { flex: "3 1 100px", minWidth: 100 }
              }
            >
              <h1
                className="tracking-tight"
                style={{
                  fontSize: enSize,
                  color: enColor,
                  fontWeight: enFontWeight,
                  fontStyle: enFontStyle,
                  lineHeight: 1.2,
                  margin: 0,
                  wordBreak: "break-word",
                  textAlign: isEnglishOnly ? singleEnglishAlignment : "left",
                }}
              >
                {nameConfig.english}
              </h1>
            </div>
          )}

          {showUrdu && (
            <div style={{ flex: "2 1 100px", minWidth: 100 }}>
              <h1
                className="urdu-font"
                style={{
                  fontSize: urSize,
                  color: urColor,
                  fontWeight: urFontWeight,
                  fontStyle: urFontStyle,
                  lineHeight: 1.8,
                  direction: "rtl",
                  textAlign: "right",
                  margin: 0,
                  wordBreak: "break-word",
                }}
              >
                {nameConfig.urdu}
              </h1>
            </div>
          )}
        </div>
      )}
      {/* Urdu Name top, English Name bottom — centered */}
      {nameLayout === "urdu-top-english-bottom" && (
        <div className="flex flex-col items-center w-full" style={{ gap: 0 }}>
          {showUrdu && (
            <h1
              className="urdu-font w-full"
              style={{
                fontSize: urSize,
                color: urColor,
                fontWeight: urFontWeight,
                fontStyle: urFontStyle,
                lineHeight: 1.8,
                direction: "rtl",
                textAlign: "center",
                margin: 0,
                wordBreak: "break-word",
              }}
            >
              {nameConfig.urdu}
            </h1>
          )}
          {showEnglish && (
            <h1
              className="tracking-tight w-full"
              style={{
                fontSize: enSize,
                color: enColor,
                fontWeight: enFontWeight,
                fontStyle: enFontStyle,
                textAlign: "center",
                lineHeight: 1.2,
                margin: 0,
              }}
            >
              {nameConfig.english}
            </h1>
          )}
        </div>
      )}
      {/* English Name top, Urdu Name bottom — centered */}
      {nameLayout === "english-top-urdu-bottom" && (
        <div className="flex flex-col items-center w-full" style={{ gap: 0 }}>
          {showEnglish && (
            <h1
              className="tracking-tight w-full"
              style={{
                fontSize: enSize,
                color: enColor,
                fontWeight: enFontWeight,
                fontStyle: enFontStyle,
                textAlign: "center",
                lineHeight: 1.2,
                margin: 0,
              }}
            >
              {nameConfig.english}
            </h1>
          )}
          {showUrdu && (
            <h1
              className="urdu-font w-full"
              style={{
                fontSize: urSize,
                color: urColor,
                fontWeight: urFontWeight,
                fontStyle: urFontStyle,
                lineHeight: 1.8,
                direction: "rtl",
                textAlign: "center",
                margin: 0,
                wordBreak: "break-word",
              }}
            >
              {nameConfig.urdu}
            </h1>
          )}
        </div>
      )}
      {/* Header strip */}
      <HeaderStrip config={config} />

      {/* ✅ FIX 1: Tagline - ALWAYS show with proper spacing */}
      {tagline && !config.headerStrip?.taglineInStrip && (
        <p className="text-xs font-semibold italic mt-2 mb-1" style={{ color: themeColor }}>
          {tagline}
        </p>
      )}

      {/* ✅ FIX 2: Address/Contact with conditional spacing */}
      <AddressContactBlock
        config={config}
        className="mt-1"
        layout={layout as "simple" | "traditional" | "welfare"}
        showAddress={showAddressInHeader}
        showContact={showContactInHeader}
      />


      {/* ✅ FIX 3: Welfare section with proper margin top */}
      {config.welfare?.enabled && config.welfare?.ngoName && (
        <div className="mt-3">
          <WelfareSection config={config} />
        </div>
      )}
    </div>
  );
};

// Enhanced RegistrationChip with position & textColor
const RegistrationChip: React.FC<{
  number: string;
  themeColor: string;
  accentColor: string;
  textColor?: string;
  position?: ChipPosition;
}> = ({
  number,
  themeColor,
  accentColor,
  textColor = "#ffffff",
  position = "bottom-right",
}) => {
    const chip = (
      <div
        className="px-2.5 py-1 rounded-lg text-[10px] font-bold shadow-sm border whitespace-nowrap"
        style={{
          color: textColor,
          borderColor: themeColor,
          backgroundColor: accentColor,
        }}
      >
        Reg No. <span className="font-extrabold">{number}</span>
      </div>
    );

    if (position === "inline") return chip;
    return (
      <div
        className={`absolute right-1 ${position === "top-right" ? "top-1" : "bottom-1"}`}
      >
        {chip}
      </div>
    );
  };

// -----------------------------------------------------------
// LAYOUT RENDERERS
// -----------------------------------------------------------

// Layout 1: Logo Left, Name Right (Simple/IDC)
const LogoLeftNameRight: React.FC<{ config: LetterheadConfig; isInvoice?: boolean }> = ({
  config,
  isInvoice = false,
}) => {
  const { themeColor, accentColor, registration, welfare } = config;
  const leftLogos = getLogosByPosition(config.logoSlots, "left");
  const rightLogos = getLogosByPosition(config.logoSlots, "right");
  const showReg = !isInvoice && registration?.enabled && registration?.showOnReport;

  const { genericSlots: leftGeneric, authoritySlots: leftAuth } = splitAuthorityLogos(leftLogos);
  const { genericSlots: rightGeneric, authoritySlots: rightAuth } = splitAuthorityLogos(rightLogos);
  const allHeaderAuthority = [...leftAuth, ...rightAuth];

  const hasRightCluster = rightGeneric.length > 0 || allHeaderAuthority.length > 0;
  const chipPosition = registration?.position ?? "top-right";

  const showInlineChip = showReg && chipPosition === "inline" && hasRightCluster;
  const showTopRightChip = showReg && chipPosition === "top-right";
  const showBottomRightChip = showReg && chipPosition === "bottom-right";

  return (
    <div className="flex flex-col">
      <div className="flex items-start gap-4 relative">
        <LogoGroup slots={leftGeneric} />

        <div className="flex-1">
          <LabNameBlock
            config={config}
            themeColor={themeColor}
            layout="simple"
          />
        </div>

        {hasRightCluster && (
          <div
            className="shrink-0 flex flex-col items-end gap-3"
            style={{ maxWidth: "30%" }}
          >
            <RightHeaderLogoCluster
              genericSlots={rightGeneric}
              authoritySlots={allHeaderAuthority}
            />

            {showInlineChip && (
              <RegistrationChip
                number={registration!.number}
                themeColor={themeColor}
                accentColor={accentColor}
                textColor={registration?.textColor}
                position="inline"
              />
            )}
          </div>
        )}

        {showTopRightChip && (
          <RegistrationChip
            number={registration!.number}
            themeColor={themeColor}
            accentColor={accentColor}
            textColor={registration?.textColor}
            position="top-right"
          />
        )}
      </div>

      {showBottomRightChip && (
        <div className="flex justify-end">
          <RegistrationChip
            number={registration!.number}
            themeColor={themeColor}
            accentColor={accentColor}
            textColor={registration?.textColor}
            position="inline"
          />
        </div>
      )}
    </div>
  );
};

// Layout 2: Name Center, Logos Sides (Traditional)
const NameCenterLogosSides: React.FC<{ config: LetterheadConfig; isInvoice?: boolean }> = ({
  config,
  isInvoice = false,
}) => {
  const { themeColor, accentColor, registration, addressFormat, welfare } = config;
  const leftLogos = getLogosByPosition(config.logoSlots, "left");
  const centerLogos = getLogosByPosition(config.logoSlots, "center");
  const rightLogos = getLogosByPosition(config.logoSlots, "right");
  const showReg = !isInvoice && registration?.enabled && registration?.showOnReport;

  const { genericSlots: leftGeneric, authoritySlots: leftAuth } = splitAuthorityLogos(leftLogos);
  const { genericSlots: centerGeneric, authoritySlots: centerAuth } = splitAuthorityLogos(centerLogos);
  const { genericSlots: rightGeneric, authoritySlots: rightAuth } = splitAuthorityLogos(rightLogos);
  const allHeaderAuthority = [...leftAuth, ...centerAuth, ...rightAuth];

  const englishBase = resolveNameFontSize(config.nameConfig.english ?? "", false, 20);

  const englishPresetSize = applyNameSizePreset(
    englishBase,
    config.nameConfig.englishSizePreset ?? "auto"
  );

  const enSize =
    config.nameConfig.englishFontSizeOverride ?? englishPresetSize;

  // Build address lines based on format
  const addressLines =
    addressFormat === "multi"
      ? formatAddressLines(config.address, config.city)
      : [`${config.address}${config.city ? `, ${config.city}` : ""}`];

  const showAddressInHeader = !welfare?.enabled || !welfare?.footer?.showAddress;
  const showContactInHeader = !welfare?.enabled || !welfare?.footer?.showContactBar;

  return (
    <div className="grid grid-cols-3 items-center">
      {/* LEFT */}
      <div className="text-left leading-tight">
        {/* Name renderer – supports English, Urdu, name layout, colors, bold, italic */}
        {(() => {
          const showEnglish = !!(config.nameConfig.showEnglish && config.nameConfig.english);
          const showUrdu = !!(config.nameConfig.showUrdu && config.nameConfig.urdu);
          const isEnglishOnly = showEnglish && !showUrdu;

          // English size
          const englishBase = resolveNameFontSize(config.nameConfig.english ?? "", false, 20);
          const englishPresetSize = applyNameSizePreset(
            englishBase,
            config.nameConfig.englishSizePreset ?? "auto"
          );
          const enSize = config.nameConfig.englishFontSizeOverride ?? englishPresetSize;

          // Urdu size
          const urduBase = resolveNameFontSize(config.nameConfig.urdu ?? "", true, 18);
          const urduPresetSize = applyNameSizePreset(
            urduBase,
            config.nameConfig.urduSizePreset ?? "auto"
          );
          const urSize = config.nameConfig.urduFontSizeOverride ?? urduPresetSize;

          // Name layout
          const rawNameLayout = config.nameConfig.nameLayout ?? "side-by-side";
          const nameLayout = showEnglish && showUrdu ? rawNameLayout : "side-by-side";

          // Styling
          const enColor = config.nameConfig.englishNameColor || themeColor;
          const urColor = config.nameConfig.urduNameColor || themeColor;
          const enFontWeight = (config.nameConfig.englishNameBold ?? true) ? "bold" : "normal";
          const enFontStyle = (config.nameConfig.englishNameItalic ?? false) ? "italic" : "normal";
          const urFontWeight = (config.nameConfig.urduNameBold ?? true) ? "bold" : "normal";
          const urFontStyle = (config.nameConfig.urduNameItalic ?? false) ? "italic" : "normal";

          const singleEnglishAlignment = config.nameConfig.singleEnglishAlignment ?? "left";

          if (nameLayout === "side-by-side") {
            return (
              <div className="flex items-start gap-2 w-full" style={{ flexWrap: "wrap" }}>
                {showEnglish && (
                  <div style={isEnglishOnly ? { width: "100%" } : { flex: "3 1 100px", minWidth: 100 }}>
                    <h1
                      className="tracking-tight"
                      style={{
                        fontSize: enSize,
                        color: enColor,
                        fontWeight: enFontWeight,
                        fontStyle: enFontStyle,
                        lineHeight: 1.2,
                        margin: 0,
                        wordBreak: "break-word",
                        textAlign: isEnglishOnly ? singleEnglishAlignment : "left",
                      }}
                    >
                      {config.nameConfig.english}
                    </h1>
                  </div>
                )}
                {showUrdu && (
                  <div style={{ flex: "2 1 100px", minWidth: 100 }}>
                    <h1
                      className="urdu-font"
                      style={{
                        fontSize: urSize,
                        color: urColor,
                        fontWeight: urFontWeight,
                        fontStyle: urFontStyle,
                        lineHeight: 1.8,
                        direction: "rtl",
                        textAlign: "right",
                        margin: 0,
                        wordBreak: "break-word",
                      }}
                    >
                      {config.nameConfig.urdu}
                    </h1>
                  </div>
                )}
              </div>
            );
          }

          if (nameLayout === "urdu-top-english-bottom") {
            return (
              <div className="flex flex-col items-start w-full" style={{ gap: 0 }}>
                {showUrdu && (
                  <h1
                    className="urdu-font w-full"
                    style={{
                      fontSize: urSize,
                      color: urColor,
                      fontWeight: urFontWeight,
                      fontStyle: urFontStyle,
                      lineHeight: 1.8,
                      direction: "rtl",
                      textAlign: "left",   // In traditional layout, left column is left-aligned
                      margin: 0,
                      wordBreak: "break-word",
                    }}
                  >
                    {config.nameConfig.urdu}
                  </h1>
                )}
                {showEnglish && (
                  <h1
                    className="tracking-tight w-full"
                    style={{
                      fontSize: enSize,
                      color: enColor,
                      fontWeight: enFontWeight,
                      fontStyle: enFontStyle,
                      textAlign: "left",
                      lineHeight: 1.2,
                      margin: 0,
                    }}
                  >
                    {config.nameConfig.english}
                  </h1>
                )}
              </div>
            );
          }

          if (nameLayout === "english-top-urdu-bottom") {
            return (
              <div className="flex flex-col items-start w-full" style={{ gap: 0 }}>
                {showEnglish && (
                  <h1
                    className="tracking-tight w-full"
                    style={{
                      fontSize: enSize,
                      color: enColor,
                      fontWeight: enFontWeight,
                      fontStyle: enFontStyle,
                      textAlign: "left",
                      lineHeight: 1.2,
                      margin: 0,
                    }}
                  >
                    {config.nameConfig.english}
                  </h1>
                )}
                {showUrdu && (
                  <h1
                    className="urdu-font w-full"
                    style={{
                      fontSize: urSize,
                      color: urColor,
                      fontWeight: urFontWeight,
                      fontStyle: urFontStyle,
                      lineHeight: 1.8,
                      direction: "rtl",
                      textAlign: "left",
                      margin: 0,
                      wordBreak: "break-word",
                    }}
                  >
                    {config.nameConfig.urdu}
                  </h1>
                )}
              </div>
            );
          }

          // Fallback: only English (should never reach here)
          return showEnglish ? (
            <h1
              className="tracking-tight"
              style={{
                fontSize: enSize,
                color: enColor,
                fontWeight: enFontWeight,
                fontStyle: enFontStyle,
                textAlign: "left",
                margin: 0,
              }}
            >
              {config.nameConfig.english}
            </h1>
          ) : null;
        })()}
        {/* Address/Contact block (already correct) */}
        <AddressContactBlock
          config={config}
          className="mt-1"
          layout="traditional"
          showAddress={showAddressInHeader}
          showContact={showContactInHeader}
        />

        {/* Welfare section - ONLY shows NGO name */}
        <WelfareSection config={config} />
      </div>

      {/* CENTER — authority logos never fall into center fallback */}
      <div className="flex flex-col items-center justify-center text-center gap-1">
        <LogoGroup slots={centerGeneric.length ? centerGeneric : leftGeneric.slice(0, 1)} />
        {config.tagline && (
          <p className="text-[12px] font-semibold" style={{ color: themeColor }}>
            {config.tagline}
          </p>
        )}
      </div>

      {/* RIGHT */}
      <div className="flex flex-col items-end gap-2">
        <RightHeaderLogoCluster genericSlots={rightGeneric} authoritySlots={allHeaderAuthority} />
        {showReg && (
          <RegistrationChip
            number={registration!.number}
            themeColor={themeColor}
            accentColor={accentColor}
            textColor={registration?.textColor}
            position={registration?.position}
          />
        )}
      </div>
    </div>
  );
};

// Layout 3: Logo Center Stacked (Welfare/NGO) - Special design
const LogoCenterStacked: React.FC<{ config: LetterheadConfig; isInvoice?: boolean }> = ({
  config,
  isInvoice = false,
}) => {
  const { themeColor, accentColor, registration, welfare } = config;
  const allLogos = config.logoSlots;
  const primaryLogo = allLogos.find((s) => s.type === "primary");
  const otherLogos = allLogos.filter((s) => s.type !== "primary");
  const { genericSlots: otherGeneric, authoritySlots } = splitAuthorityLogos(otherLogos);
  const showReg = !isInvoice && registration?.enabled && registration?.showOnReport;

  // For welfare format, address will show in footer
  const hideAddress = true;

  // Inside LogoCenterStacked, before return
  const renderEnglishName = () => {
    if (!config.nameConfig.showEnglish || !config.nameConfig.english) return null;
    const englishBase = resolveNameFontSize(config.nameConfig.english, false, 20);
    const englishPresetSize = applyNameSizePreset(englishBase, config.nameConfig.englishSizePreset ?? "auto");
    const enSize = config.nameConfig.englishFontSizeOverride ?? englishPresetSize;
    const enColor = config.nameConfig.englishNameColor || themeColor;
    const enFontWeight = (config.nameConfig.englishNameBold ?? true) ? "bold" : "normal";
    const enFontStyle = config.nameConfig.englishNameItalic ? "italic" : "normal";
    return (
      <h1 className="tracking-tight" style={{ fontSize: enSize, color: enColor, fontWeight: enFontWeight, fontStyle: enFontStyle, lineHeight: 1.2, margin: 0, whiteSpace: "nowrap" }}>
        {config.nameConfig.english}
      </h1>
    );
  };

  const renderUrduName = () => {
    if (!config.nameConfig.showUrdu || !config.nameConfig.urdu) return null;
    const urduBase = resolveNameFontSize(config.nameConfig.urdu, true, 16);
    const urduPresetSize = applyNameSizePreset(urduBase, config.nameConfig.urduSizePreset ?? "auto");
    const urSize = config.nameConfig.urduFontSizeOverride ?? urduPresetSize;
    const urColor = config.nameConfig.urduNameColor || themeColor;
    const urFontWeight = (config.nameConfig.urduNameBold ?? true) ? "bold" : "normal";
    const urFontStyle = config.nameConfig.urduNameItalic ? "italic" : "normal";
    return (
      <h2 className="urdu-font" style={{ fontSize: urSize, color: urColor, fontWeight: urFontWeight, fontStyle: urFontStyle, lineHeight: 1.8, direction: "rtl", textAlign: "center", margin: 0, wordBreak: "break-word" }}>
        {config.nameConfig.urdu}
      </h2>
    );
  };

  return (
    <div className="flex flex-col items-center relative">
      {primaryLogo && (
        <img
          src={primaryLogo.url}
          alt="Lab Logo"
          style={{
            width: LOGO_SIZE_MAP[primaryLogo.size].width,
            maxHeight: LOGO_SIZE_MAP[primaryLogo.size].maxHeight,
            objectFit: "contain",
          }}
          className="mt-2"
        />
      )}

      {/* Affiliated / NGO logos top-right, authority logos in dedicated cluster */}
      {(otherGeneric.length > 0 || authoritySlots.length > 0) && (
        <div className="absolute right-0 top-0 flex flex-col items-end gap-2">
          <RightHeaderLogoCluster genericSlots={otherGeneric} authoritySlots={authoritySlots} />
        </div>
      )}

      {/* Title row with decorative lines */}
      <div className="w-full mt-3 relative">
        {/* Top row: lines + English only */}
        <div className="flex items-center justify-center gap-4 relative">
          {/* Left decorative lines */}
          <div className="flex flex-col flex-1 max-w-[240px] gap-1">
            {[0, 1, 2].map((i) => (
              <div
                key={`left-line-${i}`}
                className="h-[4px] rounded"
                style={{ backgroundColor: themeColor }}
              />
            ))}
          </div>

          {/* English name only */}
          <div className="px-2 text-center">
            {renderEnglishName()}
          </div>

          {/* Right decorative lines */}
          <div className="relative flex flex-col flex-1 max-w-[240px] gap-1">
            {showReg && (
              <div className="absolute -top-9 right-0">
                <RegistrationChip
                  number={registration!.number}
                  themeColor={themeColor}
                  accentColor={accentColor}
                  textColor={registration?.textColor}
                  position={registration?.position}
                />
              </div>
            )}

            {[0, 1, 2].map((i) => (
              <div
                key={`right-line-${i}`}
                className="h-[4px] rounded"
                style={{ backgroundColor: themeColor }}
              />
            ))}
          </div>
        </div>

        {/* Bottom block: Urdu + NGO */}
        <div className="flex flex-col items-center text-center mt-2">
          {renderUrduName()}

          {/* NGO section */}
          {welfare?.enabled && welfare?.ngoName && (
            <div className="flex flex-col items-center text-center mt-2">
              <p className="text-sm text-gray-500 italic">
                {welfare.projectText ?? "a project of"}
              </p>
              <h3 className="text-md font-semibold text-gray-800">
                {welfare.ngoName}
              </h3>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// -----------------------------------------------------------
// Footer logo row — respects slot.position (left / center / right)
// -----------------------------------------------------------
const FooterLogoRow: React.FC<{ slots: LogoSlot[] }> = ({ slots }) => {
  if (!slots.length) return null;

  const left = slots.filter((s) => s.position === "left");
  const center = slots.filter((s) => s.position === "center");
  const right = slots.filter((s) => s.position === "right");

  const hasPositioned = left.length > 0 || right.length > 0;

  // If everything is center (or no explicit left/right), keep simple centered row
  if (!hasPositioned) {
    return (
      <div className="flex justify-center gap-3 mb-2">
        <LogoGroup slots={slots} />
      </div>
    );
  }

  // 3-column layout: left | center | right
  return (
    <div className="flex items-center justify-between gap-3 mb-2">
      <div className="flex items-center gap-2">
        {left.length > 0 && <LogoGroup slots={left} />}
      </div>
      <div className="flex items-center justify-center gap-2">
        {center.length > 0 && <LogoGroup slots={center} />}
      </div>
      <div className="flex items-center gap-2 justify-end">
        {right.length > 0 && <LogoGroup slots={right} />}
      </div>
    </div>
  );
};

const PreviewBottomLogos: React.FC<{ slots: LogoSlot[] }> = ({ slots }) => {
  const validSlots = slots
    .filter((s) => isValidLogoUrl(s.url))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  if (!validSlots.length) return null;

  return (
    <div
      className="absolute right-5 flex items-center gap-1 bg-white px-1 py-1"
      style={{ bottom: "84px" }}
    >
      {validSlots.map((slot) => {
        const size = LOGO_SIZE_MAP[slot.size];
        return (
          <img
            key={slot.id}
            src={slot.url}
            alt={slot.label ?? slot.type}
            className="object-contain"
            style={{ width: size.width, maxHeight: size.maxHeight }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
        );
      })}
    </div>
  );
};
// -----------------------------------------------------------
// FOOTER RENDERER - Address/Contact appear here when NGO enabled
// -----------------------------------------------------------
const FooterRenderer: React.FC<{
  config: LetterheadConfig;
  isInvoice: boolean;
}> = ({ config, isInvoice }) => {
  const { themeColor, footer, welfare } = config;

  const showNGOFooter = welfare?.enabled === true &&
    (welfare?.footer?.showAddress || welfare?.footer?.showContactBar);

  const isWelfareLayout = config.layout === "logo-center-stacked";

  const footerNoteSize =
    footer.noteFontSizeOverride ??
    applyContactSizePreset(10, footer.noteSizePreset ?? "auto");
  const footerNoteColor = footer.noteColor ?? "#6b7280";


  const footerAddressSize =
    config.contactStyle?.addressFontSizeOverride ??
    footer.addressFontSizeOverride ??
    applyContactSizePreset(
      12,
      config.contactStyle?.addressSizePreset ??
      footer.addressSizePreset ??
      "auto"
    );

  const footerContactSize =
    config.contactStyle?.contactFontSizeOverride ??
    footer.contactFontSizeOverride ??
    applyContactSizePreset(
      12,
      config.contactStyle?.contactSizePreset ??
      footer.contactSizePreset ??
      "auto"
    );

  const footerAddressColor =
    config.contactStyle?.addressColor ??
    footer.addressColor ??
    "#374151";

  const footerContactColor =
    config.contactStyle?.contactColor ??
    footer.contactColor ??
    "#374151";

  const footerAddressLines =
    config.addressFormat === "multi"
      ? formatAddressLines(config.address, config.city)
      : [`${config.address}${config.city ? `, ${config.city}` : ""}`];

  if (showNGOFooter) {
    if (isWelfareLayout) {
      // Welfare layout
      return (
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-300 text-center bg-white">

          {!isInvoice && footer.showLegalDisclaimer && footer.legalDisclaimer && (
            <span className="px-4 py-1 text-white text-[11px] font-bold rounded-full bg-black mb-2 inline-block">
              {footer.legalDisclaimer.toUpperCase()}
            </span>
          )}

          {/* ✅ Multi-line with minimum gap */}
          {!isInvoice && footer.note && (
            <div
              className="mb-1 whitespace-pre-line leading-tight"
              style={{
                lineHeight: "1.2",
                color: footerNoteColor,
                fontSize: footerNoteSize,
                fontWeight: footer.noteBold ? 600 : 400,
                fontStyle: footer.noteItalic ? "italic" : "normal",
              }}
            >
              {footer.note}
            </div>
          )}

          {/* Address */}
          {welfare.footer?.showAddress && (
            <div
              style={{
                fontSize: footerAddressSize,
                color: footerAddressColor,
                fontWeight: (config.contactStyle?.addressBold || footer.addressBold) ? 600 : 400,
                fontStyle: (config.contactStyle?.addressItalic || footer.addressItalic) ? "italic" : "normal",
              }}
            >
              {footerAddressLines.map((line, idx) => (
                <p key={idx} className={idx > 0 ? "mt-0.5" : ""}>
                  {line}
                </p>
              ))}
            </div>
          )}

          {/* Contact bar */}
          {welfare.footer?.showContactBar && (
            <div
              className="flex items-center text-white text-sm font-medium py-1 mt-1"
              style={{ backgroundColor: themeColor }}
            >
              <div className="flex flex-col w-full space-y-1">
                <div className="h-[3px] bg-white" />
                <div className="h-[3px] bg-white" />
                <div className="h-[3px] bg-white" />
              </div>
              <p
                className="px-6 whitespace-nowrap"
                style={{
                  fontSize: footerContactSize,
                  fontWeight: (config.contactStyle?.contactBold || footer.contactBold) ? 600 : 400,
                  fontStyle: (config.contactStyle?.contactItalic || footer.contactItalic) ? "italic" : "normal",
                }}
              >
                Ph: {config.contact}{" "}
                {config.email && `  Email: ${config.email}`}
              </p>
              <div className="flex flex-col w-full space-y-1">
                <div className="h-[3px] bg-white" />
                <div className="h-[3px] bg-white" />
                <div className="h-[3px] bg-white" />
              </div>
            </div>
          )}
        </div>
      );
    } else {
      // Simple/Traditional layout
      return (
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-300 text-center bg-white">

          {!isInvoice && footer.showLegalDisclaimer && footer.legalDisclaimer && (
            <span className="px-4 py-1 text-white text-[11px] font-bold rounded-full bg-black mb-2 inline-block">
              {footer.legalDisclaimer.toUpperCase()}
            </span>
          )}

          {/* ✅ Multi-line with minimum gap */}
          {!isInvoice && footer.note && (
            <div
              className="mb-1 whitespace-pre-line leading-tight"
              style={{
                lineHeight: "1.2",
                color: footerNoteColor,
                fontSize: footerNoteSize,
                fontWeight: footer.noteBold ? 600 : 400,
                fontStyle: footer.noteItalic ? "italic" : "normal",
              }}
            >
              {footer.note}
            </div>
          )}

          {/* Address */}
          {welfare.footer?.showAddress && (
            <p
              style={{
                fontSize: footerAddressSize,
                color: footerAddressColor,
                fontWeight: (config.contactStyle?.addressBold) ? 600 : 400,
                fontStyle: (config.contactStyle?.addressItalic) ? "italic" : "normal",
              }}
            >
              {config.address}
              {config.city ? `, ${config.city}` : ""}
            </p>
          )}

          {/* Contact */}
          {welfare.footer?.showContactBar && (
            <p
              className="mt-0.5"
              style={{
                fontSize: footerContactSize,
                color: footerContactColor,
                fontWeight: (config.contactStyle?.contactBold) ? 600 : 400,
                fontStyle: (config.contactStyle?.contactItalic) ? "italic" : "normal",
              }}
            >              {config.contact}
              {config.email ? ` • ${config.email}` : ""}
            </p>
          )}
        </div>
      );
    }
  }

  // Default footer
  return (
    <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-300 text-center text-xs bg-white">

      {!isInvoice && footer.showLegalDisclaimer && footer.legalDisclaimer && (
        <div className="mb-2">
          <span className="px-4 py-1 text-white text-[11px] font-bold rounded-full bg-black">
            {footer.legalDisclaimer.toUpperCase()}
          </span>
        </div>
      )}

      {/* ✅ Multi-line with minimum gap */}
      {!isInvoice && footer.note && (
        <div
          className="mb-1 whitespace-pre-line leading-tight"
          style={{
            lineHeight: "1.2",
            color: footerNoteColor,
            fontSize: footerNoteSize,
            fontWeight: footer.noteBold ? 600 : 400,
            fontStyle: footer.noteItalic ? "italic" : "normal",
          }}
        >
          {footer.note}
        </div>
      )}

      {!isInvoice && footer.poweredBy && (
        <div className="font-semibold">Powered by: {footer.poweredBy}</div>
      )}
    </div>
  );
};

// -----------------------------------------------------------
// MAIN COMPONENT
// -----------------------------------------------------------

const LAYOUT_MAP = {
  "logo-left-name-right": LogoLeftNameRight,
  "name-center-logos-sides": NameCenterLogosSides,
  "logo-center-stacked": LogoCenterStacked,
  "split-three-col": NameCenterLogosSides,
};

interface LetterheadPreviewProps {
  config: LetterheadConfig;
  /** Pass true when rendering inside invoice — hides reg/disclaimer per config */
  isInvoice?: boolean;
}

export const LetterheadPreview: React.FC<LetterheadPreviewProps> = ({
  config,
  isInvoice = false,
}) => {
  const { themeColor } = config;
  const LayoutComponent = LAYOUT_MAP[config.layout] ?? LogoLeftNameRight;
  const watermarkUrl = resolveWatermarkUrl(config);
  const previewFooterLogos = getFooterLogos(config.logoSlots).filter((s) =>
    isValidLogoUrl(s.url)
  );

  return (
    <div className="bg-gray-200 flex justify-center py-4 print:bg-white">
      <div
        className="relative bg-white shadow-lg border mx-auto overflow-hidden"
        style={{ width: "794px", height: "1123px", padding: "20px" }}
      >
        {/* Top theme bar */}
        <div
          className="absolute top-0 left-0 w-full h-1"
          style={{ backgroundColor: themeColor }}
        />

        {/* Watermark */}
        {config.watermark?.enabled && (
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
            style={{ opacity: config.watermark.opacity ?? 0.06 }}
          >
            <img
              src={watermarkUrl}
              alt="Watermark"
              className="w-[50%] object-contain"
            />
          </div>
        )}

        {/* Header */}
        <div className="p-5 border-b border-gray-300">
          <LayoutComponent config={config} isInvoice={isInvoice} />
        </div>

        {/* Logo Display */}
        {previewFooterLogos.length > 0 && (
          <PreviewBottomLogos slots={previewFooterLogos} />
        )}
        {/* Footer */}
        <FooterRenderer config={config} isInvoice={isInvoice} />

        {/* Bottom theme bar */}
        <div
          className="absolute bottom-0 left-0 w-full h-1"
          style={{ backgroundColor: themeColor }}
        />
      </div>
    </div>
  );
};

export default LetterheadPreview;