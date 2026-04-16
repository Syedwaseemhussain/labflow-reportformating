import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function CultureReportViewer({ cultureData }: any) {

    const badgeClass = (v: string) => {
        const r = (v || "").toUpperCase();
        if (r === "S") return "bg-green-100 text-green-700";
        if (r === "I") return "bg-yellow-100 text-yellow-700";
        if (r === "R") return "bg-red-100 text-red-700";
        return "";
    };

    // ✅ Helper to format incubation
    const formatIncubation = (hours: number | undefined) => {
        if (!hours) return "";
        if (hours >= 24 && hours % 24 === 0) return `${hours / 24} days`;
        return `${hours} hours`;
    }

    if (!cultureData) return null;

    return (
        <Card className="shadow-md border-0">
            <div className="bg-gradient-to-r from-teal-500 to-green-500 p-4 text-white">
                <CardTitle>Culture & Sensitivity</CardTitle>
            </div>

            <CardContent className="p-6 space-y-6">

                {cultureData.organisms?.map((org: any, idx: number) => (
                    <div key={idx} className="border rounded-lg overflow-hidden">

                        <div className="bg-muted/40 px-4 py-3 border-b">
                            <div className="text-lg font-semibold">
                                {org.name}
                            </div>

                            <div className="text-sm text-black-800 mt-1">
                                Colony: <span className="font-medium">{org.colonyCount}</span> •
                                Gram Stain: <span className="font-medium">{org.gramStain}</span>
                            </div>

                            <div className="text-sm text-black-800 mt-1">
                                Specimen: {cultureData.specimenType} •
                                Incubation: {formatIncubation(cultureData.incubationHours)}•
                                Temp: {cultureData.temperature}°C
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[600px]">
                                <thead>
                                    <tr className="border-b bg-muted/50 text-black font-semibold">
                                        <th className="text-left px-4 py-2">Antibiotic</th>
                                        <th className="text-center px-4 py-2 w-24">Zone (mm)</th>
                                        <th className="text-center px-4 py-2 w-24">Result</th>
                                        <th className="text-left px-4 py-2">Method</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {org.antibiotics?.map((ab: any, i: number) => (
                                        <tr key={i} className="border-b">
                                            <td className="px-4 py-2 text-black font-medium">
                                                {ab.name}
                                            </td>

                                            <td className="px-4 py-2 text-center">
                                                {ab.zone ? `${ab.zone} mm` : "-"}
                                            </td>

                                            <td className="px-4 py-2 text-center">
                                                <Badge className={`${badgeClass(ab.result)} px-2 py-1 text-sm`}>
                                                    {ab.result}
                                                </Badge>
                                            </td>

                                            <td className="px-4 py-2 text-black font-medium capitalize">
                                                {ab.method}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="text-sm mt-3">
                            <span className="mr-4 text-green-700 font-medium">S = Sensitive</span>
                            <span className="mr-4 text-yellow-700 font-medium">I = Intermediate</span>
                            <span className="text-red-700 font-medium">R = Resistant</span>
                        </div>
                    </div>
                ))}

            </CardContent>
        </Card>
    );
}