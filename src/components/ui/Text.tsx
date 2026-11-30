import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';

const variants = {
  title: 'text-3xl font-bold text-slate-900 dark:text-slate-50',
  subtitle: 'text-lg font-semibold text-slate-900 dark:text-slate-50',
  body: 'text-base text-slate-900 dark:text-slate-50',
  caption: 'text-xs text-slate-600 dark:text-slate-300',
  muted: 'text-sm text-slate-600 dark:text-slate-300',
};

type TextProps = NativeTextProps & { variant?: keyof typeof variants };

export function Text({ variant = 'body', className = '', ...props }: TextProps) {
  return <NativeText {...props} className={`${variants[variant]} ${className}`} />;
}
