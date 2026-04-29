import { useAuthActions } from "@convex-dev/auth/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function ResetPasswordForm({
  onBack,
}: {
  onBack: () => void;
}) {
  const { signIn } = useAuthActions();
  const [step, setStep] = useState<"request" | "verify">("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleResetRequest = async () => {
    setLoading(true);
    setError("");
    try {
      await signIn("password", { email, flow: "reset" });
      setStep("verify");
    } catch {
      setError("Failed to send reset email. Check the address and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetVerify = async () => {
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await signIn("password", { email, code, newPassword, flow: "reset-verification" });
    } catch {
      setError("Invalid or expired code.");
    } finally {
      setLoading(false);
    }
  };

  if (step === "verify") {
    return (
      <Card className="w-full max-w-sm border-0 shadow-lg">
        <CardHeader className="space-y-1 pb-4">
          <CardTitle className="text-2xl font-bold">Check your email</CardTitle>
          <CardDescription>
            We sent a 6-digit code to <span className="font-medium text-foreground">{email}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="reset-code">Verification code</Label>
            <Input
              id="reset-code"
              placeholder="123456"
              className="text-center tracking-[0.3em] font-mono"
              maxLength={6}
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, ""))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-password">New password</Label>
            <Input
              id="new-password"
              type="password"
              placeholder="Enter new password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              onKeyDown={e => e.key === "Enter" && code && newPassword && handleResetVerify()}
            />
          </div>
          {error && (
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-3">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
          <Button
            className="w-full"
            onClick={handleResetVerify}
            disabled={loading || !code || !newPassword || newPassword.length < 6}
          >
            {loading ? "Resetting..." : "Reset password"}
          </Button>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => { setStep("request"); setError(""); }}
              className="text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              Resend code
            </button>
            <button
              type="button"
              onClick={onBack}
              className="text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              Back to sign in
            </button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-sm border-0 shadow-lg">
      <CardHeader className="space-y-1 pb-4">
        <button
          type="button"
          onClick={onBack}
          className="text-sm text-muted-foreground hover:text-primary transition-colors w-fit mb-2"
        >
          &larr; Back to sign in
        </button>
        <CardTitle className="text-2xl font-bold">Reset password</CardTitle>
        <CardDescription>Enter your email and we'll send you a reset code.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="reset-email">Email</Label>
          <Input
            id="reset-email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            onKeyDown={e => e.key === "Enter" && email && handleResetRequest()}
          />
        </div>
        {error && (
          <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-3">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}
        <Button
          className="w-full"
          onClick={handleResetRequest}
          disabled={loading || !email}
        >
          {loading ? "Sending..." : "Send reset code"}
        </Button>
      </CardContent>
    </Card>
  );
}
