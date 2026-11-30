import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { CategoryType } from '@/db/schema';
import * as repository from '@/features/categories/repository';
import { queryKeys } from '@/lib/queryKeys';

export function useCategories() {
  return useQuery({ queryKey: queryKeys.categories.all, queryFn: repository.getAll });
}

export function useCategoriesByType(type: CategoryType) {
  return useQuery({
    queryKey: queryKeys.categories.byType(type),
    queryFn: () => repository.getByType(type),
  });
}

function useInvalidateCategories() {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.categories.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.all }),
    ]);
}

export function useCreateCategory() {
  return useMutation({ mutationFn: repository.create, onSuccess: useInvalidateCategories() });
}

export function useUpdateCategory() {
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: repository.UpdateCategory }) =>
      repository.update(id, changes),
    onSuccess: useInvalidateCategories(),
  });
}

export function useRemoveCategory() {
  return useMutation({ mutationFn: repository.remove, onSuccess: useInvalidateCategories() });
}
