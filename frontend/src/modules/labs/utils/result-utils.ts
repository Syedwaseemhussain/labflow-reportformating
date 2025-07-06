export function getResultIndicator(
  value: string,
  normalRange: string
): {
  direction: "up" | "down" | "normal";
  showArrow: boolean;
  arrow: string;
  isOutOfRange: boolean;
  arrowStyle?: any;
  valueStyle?: any;
} {
  const numValue = parseFloat(value);
  if (isNaN(numValue) || !normalRange) {
    return {
      direction: "normal",
      showArrow: false,
      arrow: "",
      isOutOfRange: false,
    };
  }

  const cleanRange = normalRange.replace(/\(.*?\)/g, "").trim();

  const baseArrowStyle = {
    fontSize: 5, // small arrow
    color: "#b91c1c",
  };

  const baseValueStyle = {
    fontFamily: "DejaVu",
    fontWeight: "bold",
    color: "#b91c1c",
  };

  // Case 1: Range like "70-100"
  const matchRange = cleanRange.match(/([\d.]+)\s*-\s*([\d.]+)/);
  if (matchRange) {
    const low = parseFloat(matchRange[1]);
    const high = parseFloat(matchRange[2]);

    if (numValue < low) {
      return {
        direction: "down",
        showArrow: true,
        arrow: "↓",
        isOutOfRange: true,
        arrowStyle: baseArrowStyle,
        valueStyle: baseValueStyle,
      };
    }
    if (numValue > high) {
      return {
        direction: "up",
        showArrow: true,
        arrow: "↑",
        isOutOfRange: true,
        arrowStyle: baseArrowStyle,
        valueStyle: baseValueStyle,
      };
    }
    return {
      direction: "normal",
      showArrow: false,
      arrow: "",
      isOutOfRange: false,
    };
  }

  // Case 2: <number
  const lessThan = cleanRange.match(/<\s*([\d.]+)/);
  if (lessThan && numValue >= parseFloat(lessThan[1])) {
    return {
      direction: "up",
      showArrow: true,
      arrow: "↑",
      isOutOfRange: true,
      arrowStyle: baseArrowStyle,
      valueStyle: baseValueStyle,
    };
  }

  // Case 3: >number
  const greaterThan = cleanRange.match(/>\s*([\d.]+)/);
  if (greaterThan && numValue <= parseFloat(greaterThan[1])) {
    return {
      direction: "down",
      showArrow: true,
      arrow: "↓",
      isOutOfRange: true,
      arrowStyle: baseArrowStyle,
      valueStyle: baseValueStyle,
    };
  }

  return {
    direction: "normal",
    showArrow: false,
    arrow: "",
    isOutOfRange: false,
  };
}
