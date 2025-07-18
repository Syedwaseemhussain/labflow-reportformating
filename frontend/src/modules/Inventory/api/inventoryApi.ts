import { apiClient } from "@/lib/api";

/** Fetch paginated inventory items */
export const fetchInventoryItems = async (
  page: number = 1,
  pageSize: number = 25,
  search: string = '',
  category: string = ''
) => {
  try {
    const params = {
      page: String(page),
      pageSize: String(pageSize),
      ...(search && { search }),
      ...(category && category !== "all" && { category })
    };

    const res = await apiClient.get("/inventory/items", { params });
    return {
      items: res.data?.items || [],
      total: res.data?.total || 0
    };
  } catch (err) {
    console.error("Error fetching inventory:", err);
    throw err;
  }
};

/** Add new inventory item */
export const addInventoryItem = async (data: any) => {
  try {
    const res = await apiClient.post("/inventory", data);
    return res.data;
  } catch (err: any) {
    console.error("Error adding inventory item:", err?.response?.data || err.message);
    throw err;
  }
};

/** Update an inventory item */
export const updateInventoryItem = async (id: string, data: any) => {
  try {
    const res = await apiClient.patch(`/inventory/${id}`, data);
    return res.data;
  } catch (err: any) {
    console.error("Error updating inventory item:", err?.response?.data || err.message);
    throw err;
  }
};

/** Delete an inventory item (soft delete) */
export const deleteInventoryItem = async (id: string) => {
  try {
    const res = await apiClient.delete(`/inventory/${id}`);
    return res.data;
  } catch (err: any) {
    console.error("Error deleting inventory item:", err?.response?.data || err.message);
    throw err;
  }
};

// Department Call
export function useLabDepartments() {
  const [departments, setDepartments] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchLabProfile() {
      try {
        const res = await apiClient.get("/api/lab/profile"); // Update to your actual endpoint
        setDepartments(res.data.departments || []);
      } catch (err) {
        setDepartments([]);
      } finally {
        setLoading(false);
      }
    }
    fetchLabProfile();
  }, []);

  return { departments, loading };
}

//Drop Down Inventory Item call
export async function fetchInventoryDropdownItems() {
  const res = await apiClient.get("/inventory/items");
  return res.data;
}
