



type Role = "manager" | "worker";

type WarehouseUser = {
  user: {
    username: string;
    email: string;
  };
  role: Role;
};

interface Props {
  user: WarehouseUser;
}


const roleStyles: Record<Role, string> = {
  manager: "bg-brand-yellow text-black",
  worker:  "bg-gray-100 text-gray-600",
};

const roleLabels: Record<Role, string> = {
  manager: "Gérant",
  worker:  "Ouvrier",
};

export default function StaffBadge({ user }: Props) {
  const initials = user.user.username.slice(0, 2).toUpperCase();


  return (
    <div className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:border-brand-yellow hover:bg-yellow-50 transition-all cursor-default">
      {/* Avatar */}
      <div className="w-9 h-9 rounded-full bg-[#111] flex items-center justify-center text-white text-[11px] font-black flex-shrink-0">
        {initials}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-bold text-[#111] truncate">
          {user.user.username}
        </p>
        <p className="text-[11px] text-gray-400 truncate">
          {user.user.email}
        </p>
      </div>

      {/* Role badge */}
      <span
        className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-black flex-shrink-0 ${roleStyles[user.role]}`}
      >
        {roleLabels[user.role]}
      </span>
    </div>
  );
}