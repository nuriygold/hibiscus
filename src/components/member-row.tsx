import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RoleBadge } from "@/components/role-badge";
import { MoreHorizontal, UserMinus, Shield, Users, Eye } from "lucide-react";

function getInitials(email: string) {
  return email.slice(0, 2).toUpperCase();
}

export function MemberRow({
  email,
  role,
  canManage,
  currentUserRole,
  onRemove,
  onRoleChange,
}: {
  email: string;
  role: string;
  canManage: boolean;
  currentUserRole?: string;
  onRemove?: () => void;
  onRoleChange?: (role: "admin" | "member" | "viewer") => void;
}) {
  // Owners can manage anyone except other owners; admins can only manage non-admins
  const canManageMember =
    canManage &&
    role !== "owner" &&
    (currentUserRole === "owner" || role !== "admin");

  return (
    <div className="flex items-center justify-between py-3 group">
      <div className="flex items-center gap-3">
        <Avatar className="h-9 w-9">
          <AvatarFallback className="text-xs font-medium bg-primary/10 text-primary">
            {getInitials(email)}
          </AvatarFallback>
        </Avatar>
        <div>
          <p className="text-sm font-medium leading-none">{email}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <RoleBadge role={role} />
        {canManageMember && onRemove && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 transition-opacity"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {onRoleChange && role !== "admin" && (
                <DropdownMenuItem onClick={() => onRoleChange("admin")}>
                  <Shield className="h-4 w-4 mr-2 text-blue-500" />
                  Make admin
                </DropdownMenuItem>
              )}
              {onRoleChange && role !== "member" && (
                <DropdownMenuItem onClick={() => onRoleChange("member")}>
                  <Users className="h-4 w-4 mr-2 text-green-500" />
                  Make member
                </DropdownMenuItem>
              )}
              {onRoleChange && role !== "viewer" && (
                <DropdownMenuItem onClick={() => onRoleChange("viewer")}>
                  <Eye className="h-4 w-4 mr-2 text-gray-500" />
                  Make viewer
                </DropdownMenuItem>
              )}
              {onRemove && (
                <DropdownMenuItem onClick={onRemove} className="text-destructive focus:text-destructive">
                  <UserMinus className="h-4 w-4 mr-2" />
                  Remove member
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </div>
  );
}
