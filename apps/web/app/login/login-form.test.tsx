import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LoginForm } from "./login-form";

describe("LoginForm", () => {
  it("never puts the password in the URL", () => {
    const markup = renderToStaticMarkup(<LoginForm />);

    expect(markup).toContain('method="post"');
    expect(markup).toContain('type="password"');
  });

  it("shows no error state by default", () => {
    const markup = renderToStaticMarkup(<LoginForm />);

    expect(markup).not.toContain('role="alert"');
    expect(markup).not.toContain('aria-invalid="true"');
  });

  it("announces an error and ties it to the password field", () => {
    const markup = renderToStaticMarkup(<LoginForm errorMessage="Incorrect password." />);

    expect(markup).toMatch(/<p id="password-error" role="alert"[^>]*>Incorrect password\.<\/p>/);
    expect(markup).toContain('aria-invalid="true"');
    expect(markup).toContain('aria-describedby="password-error"');
  });
});
