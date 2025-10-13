import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MyLabTests from "@labs/components/lab-tests/MyLabTests";
import GlobalTests from "@labs/components/lab-tests/GlobalTests";
import { Loader2, FlaskConical, Globe2 } from "lucide-react";
import LoadingScreen from "@/components/LoadingScreen";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils"; // helper to combine classes conditionally
import { useLocation } from "react-router-dom";


export default function TestCreation() {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<"lab" | "global">("lab");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const hash = location.hash.replace('#', '');
    if (hash === 'global') {
      setActiveTab('global');
    } else {
      setActiveTab('lab'); // default to lab tab
    }
  }, [location.hash]);


  useEffect(() => {
    setLoading(true);
    const timeout = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(timeout);
  }, [activeTab]);

  if (loading) return <LoadingScreen />;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Lab Tests</h1>
          <p className="text-muted-foreground">
            Add new tests, edit pricing & reference ranges, or import from global library.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <TooltipProvider delayDuration={150}>
        <Tabs
          value={activeTab}
          onValueChange={(val) => setActiveTab(val as "lab" | "global")}
          className="w-full"
        >
          <TabsList className="mb-4 grid grid-cols-2 max-w-md bg-muted/30 p-1 rounded-lg">
            {/* My Lab Tests */}
            <Tooltip>
              <TooltipTrigger asChild>
                <TabsTrigger
                  value="lab"
                  className={cn(
                    "flex items-center gap-2 rounded-md px-4 py-2 transition-all",
                    activeTab === "lab"
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                >
                  <FlaskConical className="h-4 w-4" />
                  My Lab Tests
                </TabsTrigger>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs max-w-[200px] text-center">
                Manage and edit tests created by your own lab.
              </TooltipContent>
            </Tooltip>

            {/* Global Tests */}
            <Tooltip>
              <TooltipTrigger asChild>
                <TabsTrigger
                  value="global"
                  className={cn(
                    "flex items-center gap-2 rounded-md px-4 py-2 transition-all",
                    activeTab === "global"
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                >
                  <Globe2 className="h-4 w-4" />
                  LabFlow Test Library
                </TabsTrigger>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs max-w-[200px] text-center">
                Explore the global LabFlow test library and import tests to your lab.
              </TooltipContent>
            </Tooltip>
          </TabsList>

          {/* Content */}
          <TabsContent value="lab">
            {activeTab === "lab" && loading ? (
              <div className="flex justify-center py-12 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                Loading lab tests...
              </div>
            ) : (
              <MyLabTests />
            )}
          </TabsContent>

          <TabsContent value="global">
            {activeTab === "global" && loading ? (
              <div className="flex justify-center py-12 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                Loading global tests...
              </div>
            ) : (
              <GlobalTests />
            )}
          </TabsContent>
        </Tabs>
      </TooltipProvider>
    </div>
  );
}
