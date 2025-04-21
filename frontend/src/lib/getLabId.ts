export function getLabId(): string | null {
  const storedUser = localStorage.getItem("labflow_user");
  try {
    return storedUser ? JSON.parse(storedUser)?.labId || null : null;
  } catch (error) {
    console.error("Failed to parse user from localStorage", error);
    return null;
  }
}
