import { useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { api } from "../../convex/_generated/api.js";
import { SignInForm } from "@/components/auth/sign-in-form";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

type View = "sign-in" | "sign-up" | "reset-password";

export default function AuthView() {
  const user = useQuery(api.auth.loggedInUser);
  const navigate = useNavigate();
  const [view, setView] = useState<View>("sign-in");

  useEffect(() => {
    if (user) {
      navigate("/dashboard");
    }
  }, [user, navigate]);

  if (user === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      <div className="flex flex-1 items-center justify-center px-4">
        {view === "sign-in" && (
          <SignInForm
            onSwitchToSignUp={() => setView("sign-up")}
            onForgotPassword={() => setView("reset-password")}
          />
        )}
        {view === "sign-up" && (
          <SignUpForm onSwitchToSignIn={() => setView("sign-in")} />
        )}
        {view === "reset-password" && (
          <ResetPasswordForm onBack={() => setView("sign-in")} />
        )}
      </div>
    </div>
  );
}