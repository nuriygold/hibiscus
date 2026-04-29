import { useQuery, useMutation } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { api } from "../../convex/_generated/api.js";
import { Button } from "@/components/ui/button";
import {
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LogOut, ChevronsUpDown, Check } from "lucide-react";
import { RoleBadge } from "@/components/role-badge";
import { CreateOrgForm } from "@/components/create-org-form";
import { CreateOrgDialog } from "@/components/create-org-dialog";
import { TeamPanel } from "@/components/team-panel";

export default function DashboardPage() {
  const { signOut } = useAuthActions();
  const navigate = useNavigate();
  const user = useQuery(api.auth.loggedInUser);
  const orgs = useQuery(api.organizations.getMyOrgs);
  const processInvites = useMutation(api.orgMembers.processMyPendingInvites);
  const [activeOrgId, setActiveOrgId] = useState<string | null>(() =>
    localStorage.getItem("activeOrgId")
  );

  useEffect(() => {
    if (user === null) navigate("/");
  }, [user, navigate]);

  // Process any pending invites for this user on login
  useEffect(() => {
    if (user) {
      processInvites().catch(() => {});
    }
  }, [user, processInvites]);

  // Once orgs load, ensure the active org is valid
  useEffect(() => {
    if (!orgs) return;
    if (orgs.length === 0) return;
    const valid = orgs.find(o => o!._id === activeOrgId);
    if (!valid) {
      const first = orgs[0]!._id;
      setActiveOrgId(first);
      localStorage.setItem("activeOrgId", first);
    }
  }, [orgs, activeOrgId]);

  const switchOrg = (id: string) => {
    setActiveOrgId(id);
    localStorage.setItem("activeOrgId", id);
  };

  if (user === undefined || orgs === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;
  if (!orgs.length) return <CreateOrgForm />;

  const org = orgs.find(o => o!._id === activeOrgId) ?? orgs[0]!;

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto flex items-center justify-between px-6 py-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 rounded-md px-1 py-1 hover:bg-muted transition-colors outline-none">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm">
                    {org.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="text-left">
                    <h1 className="text-sm font-semibold leading-none">{org.name}</h1>
                    <p className="text-xs text-muted-foreground mt-0.5">{user?.email}</p>
                  </div>
                  <ChevronsUpDown className="h-4 w-4 text-foreground ml-1" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                {orgs.map(o => (
                  <DropdownMenuItem
                    key={o!._id}
                    onClick={() => switchOrg(o!._id)}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded bg-primary text-primary-foreground font-bold text-xs">
                        {o!.name.charAt(0).toUpperCase()}
                      </div>
                      <span>{o!.name}</span>
                    </div>
                    {o!._id === org._id && <Check className="h-4 w-4" />}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <CreateOrgDialog asMenuItem />
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <div className="flex items-center gap-2">
              <RoleBadge role={org.myRole} />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => signOut()}>
                    <LogOut className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Sign out</TooltipContent>
              </Tooltip>
            </div>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-6 py-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold tracking-tight">Dashboard</h2>
            <p className="text-sm text-muted-foreground mt-1">Manage your organization and team.</p>
          </div>
          <TeamPanel orgId={org._id} myRole={org.myRole} />
        </main>
      </div>
    </TooltipProvider>
  );
}
