// components/graphs/GraphComponents.tsx
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { GraphPoint } from '../../utils/graph-utils';

export function ProfileGraph({ data }: { data: any }) {
    const chartData = data.points.map((p: GraphPoint, i: number) => ({
        name: data.xLabels?.[i] || `Point ${i + 1}`,  // xLabels use karo!
        value: p.y
    }));

    return (
        <div>
            <h4 className="text-sm font-medium mb-2">{data.label}</h4>
            <ResponsiveContainer width="100%" height={200}>
                <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="value" stroke="#2563eb" />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}

export function TrendGraph({ data }: { data: any }) {
    const chartData = data.points.map((p: any) => ({
        date: new Date(p.x).toLocaleDateString(),
        value: p.y
    }));

    return (
        <div>
            <h4 className="text-sm font-medium mb-2">
                {data.label} {data.unit ? `(${data.unit})` : ''}
            </h4>
            <ResponsiveContainer width="100%" height={200}>
                <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="value" stroke="#2563eb" />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}