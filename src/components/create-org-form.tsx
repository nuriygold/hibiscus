import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api.js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Building2 } from "lucide-react";

export function CreateOrgForm() {
  const createOrg = useMutation(api.organizations.create);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    setError("");
    setLoading(true);
    try {
      await createOrg({ name, slug: slug.toLowerCase().replace(/\s+/g, "-") });
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
            <Building2 className="h-7 w-7 text-primary" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Create your organization</h1>
          <p className="text-sm text-muted-foreground">
            Set up a workspace for your team to collaborate.
          </p>
        </div>
        <Card>
          <CardContent className="pt-6 space-y-4">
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
              <div className="flex items-center gap-0">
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
            <Button className="w-full" onClick={handleCreate} disabled={!name || !slug || loading}>
              {loading ? "Creating..." : "Create organization"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
