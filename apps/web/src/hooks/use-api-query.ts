import { useQuery, type UseQueryOptions } from '@tanstack/react-query'
import { useAuth } from '@/context/auth-context'
import { apiRequest } from '@/lib/api-client'

export function useApiQuery<T>(
  key: readonly unknown[],
  path: string,
  options?: Omit<UseQueryOptions<T>, 'queryKey' | 'queryFn'>,
) {
  const { getAccessToken, isAuthenticated } = useAuth()

  return useQuery({
    queryKey: key,
    enabled: isAuthenticated && (options?.enabled ?? true),
    queryFn: () => apiRequest<T>(path, { token: getAccessToken() }),
    ...options,
  })
}