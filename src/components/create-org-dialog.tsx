import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api.js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus } from "lucide-react";

interface CreateOrgDialogProps {
  asMenuItem?: boolean;
}

export function CreateOrgDialog({ asMenuItem }: CreateOrgDialogProps) {
  const createOrg = useMutation(api.organizations.create);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    setError("");
    setLoading(true);
    try {
      await createOrg({ name, slug: slug.toLowerCase().replace(/\s+/g, "-") });
      setName("");
      setSlug("");
      setOpen(false);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const trigger = asMenuItem ? (
    <div className="flex items-center gap-2 w-full cursor-pointer">
      <Plus className="h-4 w-4" />
      New organization
    </div>
  ) : (
    <Button variant="outline" size="sm" className="gap-2">
      <Plus className="h-4 w-4" />
      New organization
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a new organization</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">Organization name</label>
            <Input
              placeholder="Acme Inc."
              value={name}
              onChange={e => {
                setName(e.target.value);
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
              }}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">URL slug</label>
            <div className="flex items-center">
              <span className="inline-flex h-9 items-center rounded-l-md border border-r-0 bg-muted px-3 text-sm text-muted-foreground">
                app/
              </span>
              <Input
                className="rounded-l-none"
                placeholder="acme-inc"
                value={slug}
                onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
              />
            </div>
          </div>
          {error && (
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-3">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
        </div>
        <Button className="w-full" onClick={handleCreate} disabled={!name || !slug || loading}>
          {loading ? "Creating..." : "Create organization"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
