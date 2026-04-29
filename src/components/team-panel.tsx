import { useQuery, useMutation } from "convex/react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { api } from "../../convex/_generated/api.js";
import type { Id } from "../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { InviteDialog } from "@/components/invite-dialog";
import { MemberRow } from "@/components/member-row";
import { PendingInviteRow } from "@/components/pending-invite-row";
import { Users, Trash2 } from "lucide-react";

export function TeamPanel({ orgId, myRole }: { orgId: Id<"organizations">; myRole: string }) {
  const navigate = useNavigate();
  const members = useQuery(api.orgMembers.list, { organizationId: orgId });
  const pendingInvites = useQuery(api.orgMembers.listPendingInvites, { organizationId: orgId });
  const removeMember = useMutation(api.orgMembers.remove);
  const updateRole = useMutation(api.orgMembers.updateRole);
  const cancelInvite = useMutation(api.orgMembers.cancelInvite);
  const deleteOrg = useMutation(api.organizations.deleteOrg);
  const [copied, setCopied] = useState<string | null>(null);

  const canManage = myRole === "owner" || myRole === "admin";

  const copyInviteLink = (token: string) => {
    const url = `${window.location.origin}/?invite=${token}`;
    navigator.clipboard.writeText(url);
    setCopied(token);
    setTimeout(() => setCopied(null), 2000);
  };

  const totalMembers = (members?.length ?? 0) + (pendingInvites?.length ?? 0);

  return (
    <>
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div>
          <CardTitle className="text-base font-semibold">Team members</CardTitle>
          <CardDescription>
            {members === undefined
              ? "Loading..."
              : `${totalMembers} ${totalMembers === 1 ? "person" : "people"} in your organization`}
          </CardDescription>
        </div>
        {canManage && <InviteDialog orgId={orgId} />}
      </CardHeader>
      <Separator />
      <CardContent className="pt-2">
        {members === undefined ? (
          <div className="space-y-4 py-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="h-9 w-9 rounded-full bg-muted" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-3.5 w-40 rounded bg-muted" />
                </div>
                <div className="h-5 w-16 rounded-full bg-muted" />
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y">
            {members.map(member => (
              <MemberRow
                key={member._id}
                email={member.email}
                role={member.role}
                canManage={canManage}
                currentUserRole={myRole}
                onRemove={() => removeMember({ memberId: member._id })}
                onRoleChange={(role) => updateRole({ memberId: member._id, role })}
              />
            ))}
            {pendingInvites?.map(invite => (
              <PendingInviteRow
                key={invite._id}
                email={invite.email}
                role={invite.role}
                canManage={canManage}
                onCancel={() => cancelInvite({ inviteId: invite._id })}
                onCopyLink={() => copyInviteLink(invite.inviteToken)}
                isCopied={copied === invite.inviteToken}
              />
            ))}
          </div>
        )}
        {members?.length === 0 && !pendingInvites?.length && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="rounded-full bg-muted p-3 mb-3">
              <Users className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium">No team members yet</p>
            <p className="text-xs text-muted-foreground mt-1">Invite people to start collaborating.</p>
          </div>
        )}
      </CardContent>
    </Card>

    {myRole === "owner" && (
      <Card className="mt-6 border-destructive/30">
        <CardHeader>
          <CardTitle className="text-base font-semibold text-destructive">Danger zone</CardTitle>
          <CardDescription>
            Permanently delete this organization, all its members, and pending invites.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm">
                <Trash2 className="h-4 w-4 mr-2" />
                Delete organization
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete organization?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete the
                  organization, remove all members, and cancel all pending invites.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={async () => {
                    await deleteOrg({ organizationId: orgId });
                    localStorage.removeItem("activeOrgId");
                    navigate("/dashboard");
                  }}
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    )}
    </>
  );
}
