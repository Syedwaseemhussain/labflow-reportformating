// components/graph/PDFGraphComponents.tsx
import { View, Text, Svg, Path, Circle, Line, Rect, G } from '@react-pdf/renderer';
// NOTE: 'Text' from @react-pdf/renderer behaves as SVG <text> when used inside <Svg>

interface PDFGraphProps {
    data: {
        label: string;
        points: Array<{ x: Date | number; y: number }>;
        unit?: string;
        normalRange?: string;
        xLabels?: string[];
    };
}

// ─────────────────────────────────────────────────────────
// TREND GRAPH — multi-visit same parameter over time
// ─────────────────────────────────────────────────────────
export function PDFTrendGraph({ data }: PDFGraphProps) {
    const W = 420;
    const H = 160;
    const PL = 45;   // left padding (y-axis labels)
    const PR = 20;   // right
    const PT = 20;   // top
    const PB = 30;   // bottom (date labels)

    const sorted = [...data.points]
        .filter((p): p is { x: Date; y: number } => p.x instanceof Date)
        .sort((a, b) => a.x.getTime() - b.x.getTime());

    if (sorted.length < 2) return null;

    const values = sorted.map(p => p.y);
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const pad = (rawMax - rawMin) * 0.2 || 5;

    const minVal = Math.floor((rawMin - pad) / 5) * 5;
    const maxVal = Math.ceil((rawMax + pad) / 5) * 5;
    const yRange = maxVal - minVal || 1;

    const plotW = W - PL - PR;
    const plotH = H - PT - PB;

    const xOf = (i: number) => PL + (i / (sorted.length - 1)) * plotW;
    const yOf = (v: number) => PT + (1 - (v - minVal) / yRange) * plotH;

    const linePath = sorted.map((p, i) =>
        `${i === 0 ? 'M' : 'L'} ${xOf(i).toFixed(1)} ${yOf(p.y).toFixed(1)}`
    ).join(' ');

    // Y-axis ticks (4 evenly spaced)
    const yTicks: number[] = [];
    const step = Math.ceil((maxVal - minVal) / 4 / 5) * 5;
    for (let v = minVal; v <= maxVal; v += step) yTicks.push(v);

    return (
        <View style={{ marginTop: 8, marginBottom: 8 }}>
            {/* Title */}
            <Text style={{ fontSize: 9, fontWeight: 'bold', marginBottom: 4, color: '#1e293b' }}>
                {data.label}{data.unit ? ` (${data.unit})` : ''} — Trend
            </Text>

            <Svg width={W} height={H}>
                {/* Y-axis grid lines + labels */}
                {yTicks.map((tick, i) => (
                    <G key={i}>
                        <Line
                            x1={PL} y1={yOf(tick)}
                            x2={W - PR} y2={yOf(tick)}
                            stroke="#e2e8f0" strokeWidth={0.4}
                        />
                        {/* SVG Text for y-axis label */}
                        <Text
                            style={{ fontSize: 6, color: '#94a3b8' }}
                            // @ts-ignore — react-pdf SVG Text takes x/y
                            x={PL - 5} y={yOf(tick) + 2}
                            textAnchor="end"
                        >
                            {tick}
                        </Text>
                    </G>
                ))}

                {/* Axes */}
                <Line x1={PL} y1={PT} x2={PL} y2={H - PB} stroke="#94a3b8" strokeWidth={0.6} />
                <Line x1={PL} y1={H - PB} x2={W - PR} y2={H - PB} stroke="#94a3b8" strokeWidth={0.6} />

                {/* Trend line */}
                <Path d={linePath} stroke="#2563eb" strokeWidth={1.5} fill="none" />

                {/* Points + value labels */}
                {sorted.map((p, i) => {
                    const cx = xOf(i);
                    const cy = yOf(p.y);
                    return (
                        <G key={i}>
                            <Circle cx={cx} cy={cy} r={3} fill="#2563eb" stroke="white" strokeWidth={1} />
                            <Text
                                style={{ fontSize: 7, color: '#1e293b', fontWeight: 'bold' }}
                                // @ts-ignore
                                x={cx} y={cy - 7}
                                textAnchor="middle"
                            >
                                {p.y}
                            </Text>
                        </G>
                    );
                })}

                {/* X-axis date labels */}
                {sorted.map((p, i) => (
                    <Text
                        key={i}
                        style={{ fontSize: 6, color: '#64748b' }}
                        // @ts-ignore
                        x={xOf(i)} y={H - 8}
                        textAnchor="middle"
                    >
                        {p.x.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </Text>
                ))}
            </Svg>
        </View>
    );
}

// ─────────────────────────────────────────────────────────
// PROFILE GRAPH — single visit multi-timepoint (OGTT etc.)
// ─────────────────────────────────────────────────────────
export function PDFProfileGraph({ data }: PDFGraphProps) {
    const W = 420;
    const H = 170;
    const PL = 45;
    const PR = 20;
    const PT = 25;
    const PB = 35;  // room for time labels + value badges below

    const points = data.points;
    if (points.length < 2) return null;

    const values = points.map(p => p.y);
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const pad = (rawMax - rawMin) * 0.25 || 10;

    const minVal = Math.floor((rawMin - pad) / 10) * 10;
    const maxVal = Math.ceil((rawMax + pad) / 10) * 10;
    const yRange = maxVal - minVal || 1;

    const plotW = W - PL - PR;
    const plotH = H - PT - PB;

    const xOf = (i: number) => PL + (i / (points.length - 1)) * plotW;
    const yOf = (v: number) => PT + (1 - (v - minVal) / yRange) * plotH;

    const linePath = points.map((p, i) =>
        `${i === 0 ? 'M' : 'L'} ${xOf(i).toFixed(1)} ${yOf(p.y).toFixed(1)}`
    ).join(' ');

    const xLabels = (data.xLabels || ['Fasting', '1 Hour', '2 Hours', '3 Hours']).slice(0, points.length);

    // Y-axis ticks
    const yTicks: number[] = [];
    const step = Math.ceil((maxVal - minVal) / 4 / 10) * 10;
    for (let v = minVal; v <= maxVal; v += step) yTicks.push(v);

    return (
        <View style={{ marginTop: 8, marginBottom: 8 }}>
            {/* Title */}
            <Text style={{ fontSize: 9, fontWeight: 'bold', marginBottom: 4, color: '#1e293b' }}>
                {data.label} — Glucose Profile
            </Text>

            <Svg width={W} height={H}>
                {/* Y-axis grid + labels */}
                {yTicks.map((tick, i) => (
                    <G key={i}>
                        <Line
                            x1={PL} y1={yOf(tick)}
                            x2={W - PR} y2={yOf(tick)}
                            stroke="#e2e8f0" strokeWidth={0.4}
                        />
                        <Text
                            style={{ fontSize: 6, color: '#94a3b8' }}
                            // @ts-ignore
                            x={PL - 5} y={yOf(tick) + 2}
                            textAnchor="end"
                        >
                            {tick}
                        </Text>
                    </G>
                ))}

                {/* Y-axis unit label */}
                <Text
                    style={{ fontSize: 6, color: '#94a3b8' }}
                    // @ts-ignore
                    x={10} y={PT + plotH / 2}
                    textAnchor="middle"
                    transform={`rotate(-90, 10, ${PT + plotH / 2})`}
                >
                    {data.unit || 'mg/dL'}
                </Text>

                {/* Axes */}
                <Line x1={PL} y1={PT} x2={PL} y2={H - PB} stroke="#94a3b8" strokeWidth={0.6} />
                <Line x1={PL} y1={H - PB} x2={W - PR} y2={H - PB} stroke="#94a3b8" strokeWidth={0.6} />

                {/* Profile line */}
                <Path d={linePath} stroke="#2563eb" strokeWidth={2} fill="none" />

                {/* Points + value labels above + time labels below */}
                {points.map((p, i) => {
                    const cx = xOf(i);
                    const cy = yOf(p.y);
                    return (
                        <G key={i}>
                            {/* Point */}
                            <Circle cx={cx} cy={cy} r={3.5} fill="#2563eb" stroke="white" strokeWidth={1.5} />

                            {/* Value above point */}
                            <Text
                                style={{ fontSize: 7.5, color: '#000000', fontWeight: 'bold' }}
                                // @ts-ignore
                                x={cx} y={cy - 9}
                                textAnchor="middle"
                            >
                                {p.y}
                            </Text>

                            {/* Time label below axis */}
                            <Text
                                style={{ fontSize: 7, color: '#000000', fontWeight: 'bold' }}
                                // @ts-ignore
                                x={cx} y={H - PB + 12}
                                textAnchor="middle"
                            >
                                {xLabels[i] || ''}
                            </Text>
                        </G>
                    );
                })}
            </Svg>

        </View>
    );
}