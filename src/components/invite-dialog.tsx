import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api.js";
import type { Id } from "../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { UserPlus, Users, Eye, Link, Mail, Copy, Check, Shield } from "lucide-react";

type Mode = "link" | "email";

export function InviteDialog({ orgId }: { orgId: Id<"organizations"> }) {
  const createLink = useMutation(api.orgMembers.createInviteLink);
  const addMember = useMutation(api.orgMembers.addByEmail);

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("link");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>("member");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [generatedLink, setGeneratedLink] = useState("");
  const [copied, setCopied] = useState(false);

  const reset = () => {
    setEmail("");
    setRole("member");
    setError("");
    setGeneratedLink("");
    setCopied(false);
  };

  const handleModeChange = (m: Mode) => {
    setMode(m);
    setError("");
    setGeneratedLink("");
    setCopied(false);
  };

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) reset();
    setOpen(isOpen);
  };

  const handleCreateLink = async () => {
    setError("");
    setLoading(true);
    try {
      const token = await createLink({ organizationId: orgId, email, role: role as "admin" | "member" | "viewer" });
      const url = `${window.location.origin}/?invite=${token}`;
      setGeneratedLink(url);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendEmail = async () => {
    setError("");
    setLoading(true);
    try {
      await addMember({ organizationId: orgId, email, role: role as "admin" | "member" | "viewer" });
      reset();
      handleClose(false);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-2">
          <UserPlus className="h-4 w-4" />
          Invite member
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite a team member</DialogTitle>
          <DialogDescription>
            {mode === "link"
              ? "Generate an invite link to share directly."
              : "Send an invitation email to join your organization."}
          </DialogDescription>
        </DialogHeader>

        {/* Mode switcher */}
        <div className="flex gap-1 p-1 bg-muted rounded-lg">
          <button
            onClick={() => handleModeChange("link")}
            className={`flex-1 flex items-center justify-center gap-2 text-sm py-1.5 px-3 rounded-md transition-colors ${
              mode === "link" ? "bg-background shadow-sm font-medium" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Link className="h-3.5 w-3.5" /> Create link
          </button>
          <button
            onClick={() => handleModeChange("email")}
            className={`flex-1 flex items-center justify-center gap-2 text-sm py-1.5 px-3 rounded-md transition-colors ${
              mode === "email" ? "bg-background shadow-sm font-medium" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Mail className="h-3.5 w-3.5" /> Send email
          </button>
        </div>

        <div className="space-y-4 py-1">
          <div className="space-y-2">
            <label className="text-sm font-medium">Email address</label>
            <Input
              placeholder="colleague@company.com"
              type="email"
              value={email}
              disabled={!!generatedLink}
              onChange={e => { setEmail(e.target.value); setError(""); }}
              onKeyDown={e => {
                if (e.key === "Enter" && email) {
                  mode === "link" ? handleCreateLink() : handleSendEmail();
                }
              }}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Role</label>
            <Select value={role} onValueChange={setRole} disabled={!!generatedLink}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">
                  <span className="flex items-center gap-2">
                    <Shield className="h-3.5 w-3.5 text-blue-500" /> Admin
                  </span>
                </SelectItem>
                <SelectItem value="member">
                  <span className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 text-green-500" /> Member
                  </span>
                </SelectItem>
                <SelectItem value="viewer">
                  <span className="flex items-center gap-2">
                    <Eye className="h-3.5 w-3.5 text-gray-500" /> Viewer
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Generated link box */}
          {generatedLink && (
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Invite link</label>
              <div className="flex gap-2">
                <Input value={generatedLink} readOnly className="text-xs font-mono" />
                <Button size="icon" variant="outline" onClick={handleCopy} className="shrink-0">
                  {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Share this link with your teammate to join the organization.</p>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-3">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
        </div>

        <DialogFooter>
          {mode === "link" && (generatedLink || loading) ? (
            <Button onClick={() => handleClose(false)} disabled={loading}>
              {loading ? "Generating..." : "Done"}
            </Button>
          ) : mode === "email" ? (
            <>
              <Button variant="outline" onClick={() => handleClose(false)}>
                Cancel
              </Button>
              <Button onClick={handleSendEmail} disabled={!email || loading}>
                {loading ? "Sending..." : "Send invite"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => handleClose(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateLink} disabled={!email}>
                Create link
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
