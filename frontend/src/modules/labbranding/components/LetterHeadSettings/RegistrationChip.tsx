// RegistrationChip.tsx

import React from "react";

interface Props {
  number: string;
  themeColor: string;
  accentColor?: string;
  textColor?: string;
  position?: "inline" | "top-right" | "bottom-right";
}

const RegistrationChip: React.FC<Props> = ({
  number,
  themeColor,
  accentColor,
  textColor = "#fff",
  position = "inline",
}) => {
  const baseStyle: React.CSSProperties = {
    backgroundColor: themeColor,
    color: textColor,
    borderRadius: "999px",
    padding: "4px 10px",
    fontSize: "10px",
    fontWeight: 600,
    whiteSpace: "nowrap",
  };

  const positionStyle: React.CSSProperties =
    position === "top-right"
      ? { position: "absolute", top: 0, right: 0 }
      : position === "bottom-right"
      ? { position: "absolute", bottom: 0, right: 0 }
      : {};

  return (
    <div style={{ ...baseStyle, ...positionStyle }}>
      Reg: {number}
    </div>
  );
};

export default RegistrationChip;