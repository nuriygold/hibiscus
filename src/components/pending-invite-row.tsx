import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RoleBadge } from "@/components/role-badge";
import { Clock, MoreHorizontal, Copy, Check, XCircle } from "lucide-react";

export function PendingInviteRow({
  email,
  role,
  canManage,
  onCancel,
  onCopyLink,
  isCopied,
}: {
  email: string;
  role: string;
  canManage: boolean;
  onCancel: () => void;
  onCopyLink: () => void;
  isCopied: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-3 group">
      <div className="flex items-center gap-3">
        <Avatar className="h-9 w-9">
          <AvatarFallback className="text-xs font-medium bg-muted text-muted-foreground">
            <Clock className="h-4 w-4" />
          </AvatarFallback>
        </Avatar>
        <div>
          <p className="text-sm font-medium leading-none text-muted-foreground">{email}</p>
          <p className="text-xs text-muted-foreground/60 mt-0.5">Invite pending</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <RoleBadge role={role} />
        {canManage && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onCopyLink}>
                {isCopied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                {isCopied ? "Copied!" : "Copy invite link"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onCancel} className="text-destructive focus:text-destructive">
                <XCircle className="h-4 w-4 mr-2" />
                Cancel invite
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </div>
  );
}
