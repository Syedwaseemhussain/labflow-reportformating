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
    case "hematology": return <Droplet className="h-5 w-5 text-red-500 dark:text-red-400" />;
    case "biochemistry": return <TestTube className="h-5 w-5 text-blue-500 dark:text-blue-400" />;
    case "microbiology": return <Microscope className="h-5 w-5 text-purple-500 dark:text-purple-400" />;
    case "immunology":
    case "serology": return <Activity className="h-5 w-5 text-green-500 dark:text-green-400" />;
    case "molecular biology": return <FlaskConical className="h-5 w-5 text-pink-500 dark:text-pink-400" />;
    case "histopathology":
    case "cytology": return <Eye className="h-5 w-5 text-indigo-500 dark:text-indigo-400" />;
    case "cardiology": return <Heart className="h-5 w-5 text-pink-500 dark:text-pink-400" />;
    case "endocrinology": return <Brain className="h-5 w-5 text-orange-500 dark:text-orange-400" />;
    case "oncology": return <Activity className="h-5 w-5 text-red-600 dark:text-red-400" />;
    case "toxicology": return <Skull className="h-5 w-5 text-gray-600 dark:text-gray-400" />;
    case "urinalysis": return <Droplet className="h-5 w-5 text-yellow-500 dark:text-yellow-400" />;
    case "blood banking": return <Droplet className="h-5 w-5 text-rose-600 dark:text-rose-400" />;
    case "virology": return <Biohazard className="h-5 w-5 text-red-500 dark:text-red-400" />;
    case "gynecology": return <Stethoscope className="h-5 w-5 text-pink-400 dark:text-pink-300" />;
    case "nutrition": return <Apple className="h-5 w-5 text-green-600 dark:text-green-400" />;
    case "diabetology": return <Syringe className="h-5 w-5 text-blue-600 dark:text-blue-400" />;
    case "hormone assay": return <FlaskConical className="h-5 w-5 text-orange-600 dark:text-orange-400" />;
    case "therapeutic drug monitoring": return <FlaskConical className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />;
    // ✅ New Categories
    case "ultrasound": return <Activity className="h-5 w-5 text-sky-600 dark:text-sky-400" />;
    case "mri": return <Brain className="h-5 w-5 text-violet-600 dark:text-violet-400" />;
    case "x-ray": return <BarChart3 className="h-5 w-5 text-gray-700 dark:text-gray-300" />;
    case "ct scan": return <BarChart3 className="h-5 w-5 text-cyan-700 dark:text-cyan-400" />;
    case "body fluid analysis": return <Droplet className="h-5 w-5 text-teal-600 dark:text-teal-400" />;
    case "gastroenterology": return <Apple className="h-5 w-5 text-lime-600 dark:text-lime-400" />;
    case "drug screening": return <FlaskConical className="h-5 w-5 text-amber-700 dark:text-amber-500" />;
    default: return <TestTube className="h-5 w-5 text-gray-500 dark:text-gray-400" />;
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

    // keep "Others" last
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
    <Card className="mb-6 dark:bg-gray-800 dark:border-gray-700">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 dark:text-white">
          <TestTube className="h-5 w-5" />
          Test Types Distribution
        </CardTitle>
        {showStatusCards && (
          <>
            <CardDescription className="dark:text-gray-400">Overview of tests in your lab</CardDescription>
          </>
        )}
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span className="ml-2 text-muted-foreground dark:text-gray-400">Loading test stats...</span>
          </div>
        ) : (
          <>
            {/* Summary Cards - Dark Theme Fixed */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800">
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{totalTests}</div>
                <div className="text-sm text-blue-600 dark:text-blue-300">Total Tests</div>
              </div>
              {showStatusCards && (
                <>
                  <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-100 dark:border-green-800">
                    <div className="text-2xl font-bold text-green-600 dark:text-green-400">{activeTests}</div>
                    <div className="text-sm text-green-600 dark:text-green-300">Active Tests</div>
                  </div>
                  <div className="text-center p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-100 dark:border-red-800">
                    <div className="text-2xl font-bold text-red-600 dark:text-red-400">{inactiveTests}</div>
                    <div className="text-sm text-red-600 dark:text-red-300">Inactive Tests</div>
                  </div>
                </>
              )}
              <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-100 dark:border-purple-800">
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">{categories}</div>
                <div className="text-sm text-purple-600 dark:text-purple-300">Categories</div>
              </div>
            </div>

            {/* Chips - Dark Theme Fixed */}
            <div className="flex flex-wrap gap-2">
              {displayStats.map((item) => (
                <div
                  key={item.category}
                  className="flex items-center gap-2 bg-gray-50 dark:bg-gray-700 px-3 py-2 rounded-full border border-gray-200 dark:border-gray-600"
                  title={item.category === "Others"
                    ? `Includes all categories with <10 tests`
                    : undefined}
                >
                  {getTypeIcon(item.category)}
                  <span className="text-sm font-medium capitalize dark:text-gray-200">{item.category}</span>
                  <span className="bg-white dark:bg-gray-600 px-2 py-1 rounded-full text-xs font-bold text-gray-700 dark:text-gray-200">
                    {item.total}
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">({item.percentage}%)</span>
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