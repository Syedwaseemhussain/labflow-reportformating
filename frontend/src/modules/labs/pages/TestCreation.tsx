import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MyLabTests from "../components/lab-tests/MyLabTests";
import GlobalTests from "../components/lab-tests/GlobalTests";
import LabTemplatesPage from "../components/lab-templates/LabTemplatesPage";
import { Loader2, FlaskConical, Globe2, PlusCircle, BeakerIcon, FileText, Globe, Workflow, Package } from "lucide-react";
import LoadingScreen from "@/components/LoadingScreen";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils"; // helper to combine classes conditionally
import { useLocation } from "react-router-dom";
import HealthPackagesPage from "./HealthPackagesPage";
import CustomHealthPackageDialog from "../components/health-packages/custom-health-package";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { IfHasPermission } from "@/components/secure/IfHasPermission";




interface LabTestLite {
  _id: string;
  testName: string;
  price: number;
}

export default function TestCreation() {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<"lab" | "global" | "templates" | "healthpack">("lab");
  const [loading, setLoading] = useState(true);
  const [labTests, setLabTests] = useState<LabTestLite[]>([]);
  const navigate = useNavigate();




  useEffect(() => {
    const hash = location.hash.replace('#', '');
    if (hash === 'global') {
      setActiveTab('global');
    }
    else if (hash === 'templates') {
      setActiveTab('templates');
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
          onValueChange={(val) => setActiveTab(val as "lab" | "global" | "templates" | "healthpack")}
          className="w-full"
        >
          <div className="flex items-center justify-between ">
            <TabsList className="grid-cols-3 w-full max-w-md gap-1 bg-muted/30 p-1 rounded-lg">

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
                    <Globe className="h-4 w-4" />
                    LabFlow Tests
                  </TabsTrigger>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs max-w-[200px] text-center">
                  Explore the global LabFlow test library and import tests to your lab.
                </TooltipContent>
              </Tooltip>

              {/* Radiology Tests Templates */}
              <IfHasPermission permission="view_templates">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <TabsTrigger
                      value="templates"
                      className={cn(
                        "flex items-center gap-2 rounded-md px-4 py-2 transition-all",
                        activeTab === "templates"
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                      )}
                    >
                      <FileText className="h-4 w-4" />
                      Templates
                    </TabsTrigger>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="text-xs max-w-[200px] text-center">
                    Manage radiology report templates for your lab.
                  </TooltipContent>
                </Tooltip>
              </IfHasPermission>


            </TabsList>

            {/* Custom Health Packages */}
            <IfHasPermission permission="custom_health_pack">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button value="healthpack"
                    onClick={() => navigate("/lab/health-packages")}
                  >
                    <Package className="h-4 w-4 " />
                    Custom Health Pack
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Create health package for your lab</TooltipContent>
              </Tooltip>
            </IfHasPermission>


          </div>
          {/* Content */}
          <TabsContent value="lab">
            {activeTab === "lab" && loading ? (
              <div className="flex justify-center py-12 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                Loading lab tests...
              </div>
            ) : (
              <MyLabTests onTestsLoaded={setLabTests} />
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

          {/* ADD Templates Tab Content */}
          <TabsContent value="templates">
            {activeTab === "templates" && loading ? (
              <div className="flex justify-center py-12 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                Loading templates...
              </div>
            ) : (
              <LabTemplatesPage />
            )}
          </TabsContent>

          <TabsContent value="healthpack">
            {activeTab === "healthpack" && loading ? (
              <div className="flex justify-center py-12 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                Loading HealthPackages...
              </div>
            ) : (
              <HealthPackagesPage />
            )}
          </TabsContent>
        </Tabs>
      </TooltipProvider>




    </div>
  );
}
