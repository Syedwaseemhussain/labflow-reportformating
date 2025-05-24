import RoleBasedDashboard  from "@/components/dashboard/RoleBasedDashboard";
import LoadingScreen from "@/components/LoadingScreen";
import { useEffect, useState } from "react";


export default function Dashboard() {
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        setLoading(true);
        // simulate fetch delay
        const timeout = setTimeout(() => setLoading(false), 800);
        return () => clearTimeout(timeout);
      }, []);

  if (loading) return <LoadingScreen/>;
   return <RoleBasedDashboard />;
}
