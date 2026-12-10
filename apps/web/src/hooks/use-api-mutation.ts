import {
  useMutation,
  useQueryClient,
  type UseMutationOptions,
} from '@tanstack/react-query'
import { useAuth } from '@/context/auth-context'
import { apiRequest } from '@/lib/api-client'

type ApiMutationOptions<TData, TBody> = Omit<
  UseMutationOptions<TData, Error, TBody>,
  'mutationFn'
> & {
  invalidateKeys?: readonly (readonly unknown[])[]
}

export function useApiMutation<TData, TBody = void>(
  path: string,
  method: 'POST' | 'PATCH' | 'DELETE' = 'POST',
  options?: ApiMutationOptions<TData, TBody>,
) {
  const { getAccessToken } = useAuth()
  const queryClient = useQueryClient()
  const { invalidateKeys, ...mutationOptions } = options ?? {}

  return useMutation({
    ...mutationOptions,
    mutationFn: (body: TBody) =>
      apiRequest<TData>(path, {
        method,
        token: getAccessToken(),
        body: method === 'DELETE' ? undefined : body,
      }),
    onSuccess: (...args) => {
      for (const key of invalidateKeys ?? []) {
        void queryClient.invalidateQueries({ queryKey: key })
      }
      mutationOptions.onSuccess?.(...args)
    },
  })
}