"use client";

import {
  Inbox,
  Briefcase,
  User,
  AlertTriangle,
  DollarSign,
  Heart,
  ShoppingCart,
  Folder,
} from "lucide-react";

const CATEGORY_CONFIG: Record<string, { color: string; icon: React.ComponentType<{ size?: number }> }> = {
  general: { color: "#6B7280", icon: Inbox },
  work: { color: "#3B82F6", icon: Briefcase },
  personal: { color: "#10B981", icon: User },
  urgent: { color: "#EF4444", icon: AlertTriangle },
  finance: { color: "#F59E0B", icon: DollarSign },
  health: { color: "#EC4899", icon: Heart },
  shopping: { color: "#8B5CF6", icon: ShoppingCart },
};

export default function CategoryBadge({ category }: { category: string }) {
  const config = CATEGORY_CONFIG[category] ?? { color: "#6B7280", icon: Folder };
  const Icon = config.icon;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
      style={{ backgroundColor: config.color + "20", color: config.color }}
    >
      <Icon size={12} />
      {category}
    </span>
  );
}
