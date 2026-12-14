import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  Button,
  CategoryChip,
  ColorPicker,
  FormField,
  IconPicker,
  Screen,
  SegmentedControl,
  Text,
} from '@/components/ui';
import { CATEGORY_COLORS } from '@/constants/colors';
import { CATEGORY_ICONS } from '@/constants/icons';
import type { CategoryType } from '@/db/schema';
import {
  useCategories,
  useCategory,
  useCreateCategory,
  useDeleteCategory,
  useReassignAndDeleteCategory,
  useUpdateCategory,
} from '@/features/categories/hooks';
import { categorySchema, type CategoryFormValues } from '@/features/categories/schema';
import {
  DeleteDialog,
  goBack,
  ManageError,
  ManageForm,
  ManageHeader,
  ManageInput,
  TYPE_OPTIONS,
} from '@/features/management/ManagementUI';

const fallback = '/manage/categories';

function CategoryForm({
  id,
  defaults,
  usageCount,
  isDefault,
}: {
  id?: string;
  defaults: CategoryFormValues;
  usageCount: number;
  isDefault: boolean;
}) {
  const [deleting, setDeleting] = useState(false);
  const all = useCategories();
  const create = useCreateCategory();
  const update = useUpdateCategory();
  const remove = useDeleteCategory();
  const reassign = useReassignAndDeleteCategory();
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: defaults,
  });
  const [name, icon, color] = useWatch({ control, name: ['name', 'icon', 'color'] });
  const targets = all.data?.filter((item) => item.id !== id && item.type === defaults.type) ?? [];
  const close = () => goBack(fallback);
  async function save(values: CategoryFormValues) {
    try {
      if (id) await update.mutateAsync({ id, changes: values });
      else await create.mutateAsync(values);
      close();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save category.';
      setError(message.includes('name') ? 'name' : 'root', { message });
    }
  }

  return (
    <ManageForm>
      <CategoryChip
        label={name.trim() || 'Category preview'}
        icon={icon}
        color={color}
        selected={false}
        disabled
        onPress={() => {}}
      />
      <FormField label="Name" error={errors.name?.message}>
        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <ManageInput
              accessibilityLabel="Name"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
      </FormField>
      <FormField label="Type" error={errors.type?.message}>
        <Controller
          control={control}
          name="type"
          render={({ field }) => (
            <SegmentedControl
              options={TYPE_OPTIONS}
              value={field.value}
              onChange={field.onChange}
              disabled={usageCount > 0}
            />
          )}
        />
        {usageCount > 0 && (
          <Text variant="caption">Type is locked while transactions use this category.</Text>
        )}
      </FormField>
      <FormField label="Icon" error={errors.icon?.message}>
        <Controller
          control={control}
          name="icon"
          render={({ field }) => (
            <IconPicker
              icons={Array.from(new Set([defaults.icon, ...CATEGORY_ICONS]))}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </FormField>
      <FormField label="Color" error={errors.color?.message}>
        <Controller
          control={control}
          name="color"
          render={({ field }) => (
            <ColorPicker colors={CATEGORY_COLORS} value={field.value} onChange={field.onChange} />
          )}
        />
      </FormField>
      <ManageError message={errors.root?.message} />
      <Button
        label="Save category"
        loading={isSubmitting}
        onPress={() => void handleSubmit(save)()}
      />
      {id && !isDefault && (
        <Button
          label="Delete category"
          variant="ghost"
          disabled={isSubmitting}
          onPress={() => setDeleting(true)}
        />
      )}
      {id && deleting && (
        <DeleteDialog
          noun="category"
          count={usageCount}
          targets={targets}
          blocked={
            usageCount && !targets.length
              ? 'Add another category of the same type before deleting this one.'
              : undefined
          }
          onCancel={() => setDeleting(false)}
          onConfirm={async (targetId) => {
            if (targetId) await reassign.mutateAsync({ id, targetId });
            else await remove.mutateAsync(id);
            close();
          }}
        />
      )}
    </ManageForm>
  );
}

export default function EditCategory() {
  const { id, type } = useLocalSearchParams<{ id?: string; type?: CategoryType }>();
  const query = useCategory(id);
  const item = query.data;
  const parsed = item ? categorySchema.safeParse(item.category) : undefined;
  return (
    <>
      <ManageHeader title={id ? 'Edit category' : 'Add category'} fallback={fallback} />
      {id && !item ? (
        <Screen>
          <Text>
            {query.isPending
              ? 'Loading category…'
              : query.isError
                ? 'Could not load category.'
                : 'Category not found.'}
          </Text>
        </Screen>
      ) : (
        <CategoryForm
          key={id ?? 'new'}
          id={id}
          usageCount={item?.usageCount ?? 0}
          isDefault={item?.category.isDefault ?? false}
          defaults={
            parsed?.success
              ? parsed.data
              : {
                  name: item?.category.name ?? '',
                  type: item?.category.type ?? (type === 'income' ? 'income' : 'expense'),
                  icon: 'wallet-outline',
                  color: item?.category.color ?? CATEGORY_COLORS[0],
                }
          }
        />
      )}
    </>
  );
}
