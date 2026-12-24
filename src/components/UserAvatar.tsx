interface UserAvatarProps {
  name?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps["size"]>, string> = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-16 w-16 text-lg",
  xl: "h-24 w-24 text-2xl",
};

function getInitials(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.split("@")[0] || "EUI";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function UserAvatar({
  name,
  email,
  avatarUrl,
  size = "sm",
}: UserAvatarProps) {
  const sizeClass = SIZE_CLASSES[size];
  const label = name?.trim() || email || "User avatar";

  if (avatarUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={avatarUrl}
        alt={label}
        className={`${sizeClass} shrink-0 rounded-full border border-white/15 object-cover shadow-md shadow-black/30`}
      />
    );
  }

  return (
    <span
      aria-label={label}
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full border border-cyan-400/30 bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-500 font-bold tracking-wide text-white shadow-md shadow-blue-600/25`}
    >
      {getInitials(name, email)}
    </span>
  );
}
