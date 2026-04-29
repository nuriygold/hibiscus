import { Crown, Shield, Users, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const roleConfig: Record<string, { label: string; icon: React.ElementType; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  owner: { label: "Owner", icon: Crown, variant: "default" },
  admin: { label: "Admin", icon: Shield, variant: "secondary" },
  member: { label: "Member", icon: Users, variant: "outline" },
  viewer: { label: "Viewer", icon: Eye, variant: "outline" },
};

export function RoleBadge({ role }: { role: string }) {
  const config = roleConfig[role] ?? roleConfig.member;
  const Icon = config.icon;
  return (
    <Badge variant={config.variant} className="gap-1">
      <Icon className="h-3 w-3" />
      {config.label}
    </Badge>
  );
}
