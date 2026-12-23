import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { LoginFormProps } from "./login-form.types";

const ERROR_ID = "password-error";

export function LoginForm({ errorMessage }: LoginFormProps) {
  const hasError = Boolean(errorMessage);

  return (
    // POST keeps the password out of the URL while there is no action yet (issue #7).
    <form method="post" className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          aria-invalid={hasError}
          aria-describedby={hasError ? ERROR_ID : undefined}
          className="h-11"
        />
        {hasError && (
          <p id={ERROR_ID} role="alert" className="text-sm text-destructive">
            {errorMessage}
          </p>
        )}
      </div>
      <Button type="submit" className="h-11 w-full">
        Sign in
      </Button>
    </form>
  );
}
