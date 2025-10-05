"use client";

import React, { useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, TestTube, Activity, Droplet, Microscope, Heart, Brain, Eye, FlaskConical, Stethoscope, Apple, Syringe, Skull, Biohazard, BarChart3 } from "lucide-react";

interface StatItem {
  category: string;
  total: number;
  percentage: number;
}

interface Props {
  stats: StatItem[];
  loading?: boolean;
  showStatusCards?: boolean;
}

// 🔹 Category → Icon
const getTypeIcon = (type: string) => {
  switch (type.toLowerCase()) {
    case "hematology": return <Droplet className="h-5 w-5 text-red-500" />;
    case "biochemistry": return <TestTube className="h-5 w-5 text-blue-500" />;
    case "microbiology": return <Microscope className="h-5 w-5 text-purple-500" />;
    case "immunology":
    case "serology": return <Activity className="h-5 w-5 text-green-500" />;
    case "molecular biology": return <FlaskConical className="h-5 w-5 text-pink-500" />;
    case "histopathology":
    case "cytology": return <Eye className="h-5 w-5 text-indigo-500" />;
    case "cardiology": return <Heart className="h-5 w-5 text-pink-500" />;
    case "endocrinology": return <Brain className="h-5 w-5 text-orange-500" />;
    case "oncology": return <Activity className="h-5 w-5 text-red-600" />;
    case "toxicology": return <Skull className="h-5 w-5 text-gray-600" />;
    case "urinalysis": return <Droplet className="h-5 w-5 text-yellow-500" />;
    case "blood banking": return <Droplet className="h-5 w-5 text-rose-600" />;
    case "virology": return <Biohazard className="h-5 w-5 text-red-500" />;
    case "gynecology": return <Stethoscope className="h-5 w-5 text-pink-400" />;
    case "nutrition": return <Apple className="h-5 w-5 text-green-600" />;
    case "diabetology": return <Syringe className="h-5 w-5 text-blue-600" />;
    case "hormone assay": return <FlaskConical className="h-5 w-5 text-orange-600" />;
    case "therapeutic drug monitoring": return <FlaskConical className="h-5 w-5 text-indigo-600" />;
    // ✅ New Categories
    case "ultrasound": return <Activity className="h-5 w-5 text-sky-600" />;
    case "mri": return <Brain className="h-5 w-5 text-violet-600" />;
    case "x-ray": return <BarChart3 className="h-5 w-5 text-gray-700" />;
    case "ct scan": return <BarChart3 className="h-5 w-5 text-cyan-700" />;
    case "body fluid analysis": return <Droplet className="h-5 w-5 text-teal-600" />;
    case "gastroenterology": return <Apple className="h-5 w-5 text-lime-600" />;
    case "drug screening": return <FlaskConical className="h-5 w-5 text-amber-700" />;
    default: return <TestTube className="h-5 w-5 text-gray-500" />;
  }
};

const TestTypeDistribution: React.FC<Props> = ({ stats, loading, showStatusCards }) => {
  const displayStats = useMemo(() => {
    if (!stats || stats.length === 0) return [];

    const main = stats.filter((item) => item.total >= 10);
    const others = stats.filter((item) => item.total < 10);

    const merged = [...main];

    if (others.length > 0) {
      const othersTotal = others.reduce((sum, o) => sum + o.total, 0);
      const othersPercentage = others.reduce((sum, o) => sum + (o.percentage || 0), 0);

      merged.push({
        category: "Others",
        total: othersTotal,
        percentage: Number(othersPercentage.toFixed(1)),
      });
    }

    // keep “Others” last
    return merged.sort((a, b) => {
      if (a.category === "Others") return 1;
      if (b.category === "Others") return -1;
      return b.total - a.total;
    });
  }, [stats]);

  const totalTests = stats.reduce((sum, t) => sum + t.total, 0);
  const activeTests = stats.reduce((sum, t) => sum + (t.active || 0), 0);
  const inactiveTests = stats.reduce((sum, t) => sum + (t.inactive || 0), 0);
  const categories = stats.length;

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TestTube className="h-5 w-5" />
          Test Types Distribution
        </CardTitle>
        {showStatusCards && (
          <>
            <CardDescription>Overview of tests in your lab</CardDescription>
          </>
        )}
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span className="ml-2 text-muted-foreground">Loading test stats...</span>
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{totalTests}</div>
                <div className="text-sm text-blue-600">Total Tests</div>
              </div>
              {showStatusCards && (
                <>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{activeTests}</div>
                    <div className="text-sm text-green-600">Active Tests</div>
                  </div>
                  <div className="text-center p-4 bg-red-50 rounded-lg">
                    <div className="text-2xl font-bold text-red-600">{inactiveTests}</div>
                    <div className="text-sm text-red-600">Inactive Tests</div>
                  </div>
                </>
              )}
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">{categories}</div>
                <div className="text-sm text-purple-600">Categories</div>
              </div>
            </div>

            {/* Chips */}
            <div className="flex flex-wrap gap-2">
              {displayStats.map((item) => (
                <div
                  key={item.category}
                  className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-full"
                  title={item.category === "Others"
                    ? `Includes all categories with <10 tests`
                    : undefined}
                >
                  {getTypeIcon(item.category)}
                  <span className="text-sm font-medium capitalize">{item.category}</span>
                  <span className="bg-white px-2 py-1 rounded-full text-xs font-bold">{item.total}</span>
                  <span className="text-xs text-gray-500">({item.percentage}%)</span>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default React.memo(TestTypeDistribution);
