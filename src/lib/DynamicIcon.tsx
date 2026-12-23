import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import type { LucideProps } from 'lucide-react';

type IconProps = Omit<LucideProps, 'ref'>;
type ResolvedIcon = ComponentType<{ iconProps: IconProps; fallback: ReactNode }>;

const resolvedIcons = new Map<string, ResolvedIcon>();

/**
 * Resolves a CMS icon name ("Award") to its lucide icon. Both the name index and the icon
 * are loaded on demand, so the page bundle carries neither the icon set nor its index.
 */
function resolveIcon(name: string): ResolvedIcon {
  if (!resolvedIcons.has(name)) {
    resolvedIcons.set(
      name,
      lazy(async () => {
        const { default: imports } = await import('lucide-react/dynamicIconImports');
        // CMS names are PascalCase, the import keys kebab-case ("ArrowUpAZ" -> "arrow-up-a-z")
        const key = (Object.keys(imports) as (keyof typeof imports)[]).find(
          (candidate) => candidate.replace(/-/g, '') === name.toLowerCase(),
        );
        const Icon = key ? (await imports[key]()).default : undefined;
        return { default: ({ iconProps, fallback }) => (Icon ? <Icon {...iconProps} /> : <>{fallback}</>) };
      }),
    );
  }
  return resolvedIcons.get(name)!;
}

interface DynamicIconProps extends IconProps {
  name: string;
  fallback?: ReactNode;
}

export const DynamicIcon = ({ name, fallback = null, ...iconProps }: DynamicIconProps) => {
  const Icon = resolveIcon(name);
  return (
    <Suspense fallback={fallback}>
      <Icon iconProps={iconProps} fallback={fallback} />
    </Suspense>
  );
};

export default DynamicIcon;
