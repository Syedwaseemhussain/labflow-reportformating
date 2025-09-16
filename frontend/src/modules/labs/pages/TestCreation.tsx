import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MyLabTests from "@labs/components/lab-tests/MyLabTests";
import GlobalTests from "@labs/components/lab-tests/GlobalTests";
import { Loader2 } from "lucide-react";
import LoadingScreen from "@/components/LoadingScreen";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { useAuth } from "@/contexts/AuthContext";


export default function TestCreation() {
  //const [activeTab, setActiveTab] = useState("lab");
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"lab" | "global">("lab");



  useEffect(() => {
    setLoading(true);
    // simulate fetch delay
    const timeout = setTimeout(() => setLoading(false), 800);
    return () => clearTimeout(timeout);
  }, [activeTab]);

  if (loading) return <LoadingScreen/>;

  return (
   //<IfHasPermission permission="view_tests_catalog">
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Manage Tests</h1>

      <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as "lab" | "global")} className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="lab">My Lab Tests</TabsTrigger>
          <TabsTrigger value="global">Global Tests</TabsTrigger>
        </TabsList>

        <TabsContent value="lab">
          {activeTab === "lab" && loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="ml-2 text-muted-foreground">Loading lab tests...</span>
            </div>
          ) : (
            <MyLabTests />

          )}
        </TabsContent>

        <TabsContent value="global">
          {activeTab === "global" && loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="ml-2 text-muted-foreground">Loading global tests...</span>
            </div>
          ) : (
            <GlobalTests />
          )}
        </TabsContent>
      </Tabs>

    </div>
 //  </IfHasPermission>
  );

}
