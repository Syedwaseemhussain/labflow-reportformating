import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MyLabTests from "@/components/lab-tests/MyLabTests";
import GlobalTests from "@/components/lab-tests/GlobalTests";

export default function TestCreation() {
  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Manage Tests</h1>

      <Tabs defaultValue="lab" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="lab">My Lab Tests</TabsTrigger>
          <TabsTrigger value="global">Global Tests</TabsTrigger>
        </TabsList>

        <TabsContent value="lab">
          <MyLabTests />
        </TabsContent>

        <TabsContent value="global">
          <GlobalTests />
        </TabsContent>
      </Tabs>
    </div>
  );
}