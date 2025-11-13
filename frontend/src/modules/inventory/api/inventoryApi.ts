import { apiClient } from "@/lib/api";
// Removed: import { useAuth } from "@/contexts/AuthContext";

/** Fetch paginated inventory items */
export const fetchInventoryItems = async (
  page: number = 1,
  pageSize: number = 25,
  search: string = '',
  category: string = '',
  token?: string,
) => {
  try {
    const params = {
      page: String(page),
      pageSize: String(pageSize),
      ...(search && { search }),
      ...(category && category !== "all" && { category })
    };

    const config = {
      params,
      ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {})
    };

    const res = await apiClient.get("/inventory/items", config);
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
export const addInventoryItem = async (data: any, token?: string) => {
  try {
    const res = await apiClient.post(
      "/inventory",
      data,
      token ? { headers: { Authorization: `Bearer ${token}` } } : {}
    );
    return res.data;
  } catch (err: any) {
    console.error("Error adding inventory item:", err?.response?.data || err.message);
    throw err;
  }
};

//----------Import Inventory from Labflow
export const importInventoryItem = async (builtinItemId: string, token?: string) => {
  try {
    const res = await apiClient.post(
      "/inventory/import",
      { builtinItemId },
      token ? { headers: { Authorization: `Bearer ${token}` } } : {}
    );
    return res.data;
  } catch (err: any) {
    // Error handling (show error toast from caller)
    throw err;
  }
};

/** Update an inventory item */
export const updateInventoryItem = async (id: string, data: any, token?: string) => {
  try {
    const res = await apiClient.patch(
      `/inventory/${id}`,
      data,
      token ? { headers: { Authorization: `Bearer ${token}` } } : {}
    );
    return res.data;
  } catch (err: any) {
    console.error("Error updating inventory item:", err?.response?.data || err.message);
    throw err;
  }
};

//------Check Imported Items
export const fetchImportedBuiltinItemIds = async (token?: string) => {
  const res = await apiClient.get(
    "/inventory/imported-builtin-ids",
    token ? { headers: { Authorization: `Bearer ${token}` } } : {}
  );
  // Server returns: ["ObjectId1", "ObjectId2", ...]
  return res.data;
};

/** Delete an inventory item (soft delete) */
export const deleteInventoryItem = async (id: string, token?: string) => {
  try {
    const res = await apiClient.delete(
      `/inventory/${id}`,
      token ? { headers: { Authorization: `Bearer ${token}` } } : {}
    );
    return res.data;
  } catch (err: any) {
    console.error("Error deleting inventory item:", err?.response?.data || err.message);
    throw err;
  }
};

// Department Call
import { useState, useEffect } from "react";
export function useLabDepartments(token?: string) {
  const [departments, setDepartments] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchLabProfile() {
      try {
        const res = await apiClient.get(
          "/api/lab/profile",
          token ? { headers: { Authorization: `Bearer ${token}` } } : {}
        );
        setDepartments(res.data.departments || []);
      } catch (err) {
        setDepartments([]);
      } finally {
        setLoading(false);
      }
    }
    fetchLabProfile();
  }, [token]); // <-- best practice

  return { departments, loading };
}

//Drop Down Inventory Item call
export async function fetchInventoryDropdownItems(
  search: string = "",
  category: string = "all",
  page: number = 1,
  pageSize: number = 2000,   // load large list for dropdown
  token?: string
) {
  const config: any = {
    params: { search, category, page, pageSize }
  };

  if (token) {
    config.headers = { Authorization: `Bearer ${token}` };
  }

  const res = await apiClient.get("/inventory/items", config);
  return res.data;
}
