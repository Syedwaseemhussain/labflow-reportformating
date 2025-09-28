import { Card } from "@/components/ui/card";
import { CircularProgress } from "@mui/material"; // MUI ka circular progress use karenge

type TestType = {
  name: string;
  count: number;
  percent: number;
};

interface Props {
  testTypes?: TestType[];
}

export default function TestTypeDistribution({ testTypes }: Props) {
  // Agar API se data na aaye to dummy data
  const data: TestType[] =
    testTypes || [
      { name: "Haematology", count: 18, percent: 39 },
      { name: "Biochemistry", count: 13, percent: 28 },
      { name: "Microbiology", count: 5, percent: 11 },
      { name: "Radiology", count: 4, percent: 9 },
      { name: "Immunology", count: 2, percent: 4 },
      { name: "Histopathology", count: 1, percent: 2 },
    ];

  return (
    <Card className="p-4 mt-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold">Test Type Distribution</h2>
        <a href="#" className="text-sm text-primary hover:underline">
          View Details
        </a>
      </div>

      {/* Distribution Circles */}
      <div className="flex flex-wrap gap-8">
        {data.map((t) => (
          <div key={t.name} className="flex flex-col items-center w-20">
            <div className="relative">
              <CircularProgress
                variant="determinate"
                value={t.percent}
                size={56}
                thickness={5}
                sx={{
                  color: "#6366f1", // Tailwind Indigo-500
                  "& .MuiCircularProgress-circle": { strokeLinecap: "round" },
                }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-sm font-medium">
                {t.count}
              </span>
            </div>
            <span className="mt-2 text-xs font-medium text-slate-700">
              {t.name}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {t.percent}%
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
