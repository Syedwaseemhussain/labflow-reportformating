// hooks/useMyProfile.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';

export function useMyProfile() {
  const queryClient = useQueryClient();

  const { data: profile, isLoading } = useQuery(['me'], async () => {
    const res = await apiClient.get('/me');
    return res.data;
  });

  const updateProfile = useMutation({
    mutationFn: async (data) => {
      const res = await apiClient.patch('/me', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['me']);
    }
  });

  return { profile, isLoading, updateProfile };
}
