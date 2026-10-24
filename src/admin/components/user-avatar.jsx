// The account's profile picture, or its initials on the accent gradient when
// there is none. `className` sets the size (and text size for the initials).
export default function UserAvatar({ user, className = 'size-8 text-xs' }) {
  const initials = `${user?.name?.[0] ?? ''}${user?.lastname?.[0] ?? ''}`.toUpperCase() || '?';

  if (user?.avatarUrl) {
    return <img src={user.avatarUrl} alt="" className={`shrink-0 rounded-full object-cover ${className}`} />;
  }

  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-gold-gradient font-bold text-(color:--admin-on-accent) ${className}`}>
      {initials}
    </span>
  );
}
