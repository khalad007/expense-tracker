import { skipToken, useMutation, useQuery } from '@tanstack/react-query';
import type { CategoryType } from '@/db/schema';
import * as repository from '@/features/categories/repository';
import { useInvalidateLedger } from '@/hooks/useInvalidateLedger';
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
export function useCategoriesWithUsage() {
  return useQuery({
    queryKey: [...queryKeys.categories.all, 'summary'],
    queryFn: repository.getAllWithUsageCount,
  });
}

export function useCategory(id?: string) {
  return useQuery({
    queryKey: [...queryKeys.categories.all, 'detail', id],
    queryFn: id ? () => repository.getById(id) : skipToken,
  });
}

export function useCreateCategory() {
  return useMutation({ mutationFn: repository.create, onSuccess: useInvalidateLedger() });
}

export function useUpdateCategory() {
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: repository.UpdateCategory }) =>
      repository.update(id, changes),
    onSuccess: useInvalidateLedger(),
  });
}

export function useDeleteCategory() {
  return useMutation({ mutationFn: repository.remove, onSuccess: useInvalidateLedger() });
}

export function useReassignAndDeleteCategory() {
  return useMutation({
    mutationFn: ({ id, targetId }: { id: string; targetId: string }) =>
      repository.reassignAndRemove(id, targetId),
    onSuccess: useInvalidateLedger(),
  });
}

export const useRemoveCategory = useDeleteCategory;
