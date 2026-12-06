import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { login, signup } from "../lib/api";
import type { AuthResponse } from "../types/chat";

interface AuthScreenProps {
  onAuthenticated: (response: AuthResponse) => void;
  notice: string;
}

const AuthScreen = ({ onAuthenticated, notice }: AuthScreenProps) => {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const isSignup = mode === "signup";

  const update = (field: keyof typeof form) => (event: ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      onAuthenticated(isSignup ? await signup(form) : await login({ email: form.email, password: form.password }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  return (
    <main className="auth-shell">
      <aside className="auth-showcase">
        <p className="showcase-title">Every conversation, in its own color.</p>
        <div className="showcase-bubbles" aria-hidden="true">
          <span className="tone-0">Are we still on for Friday?</span>
          <span className="tone-1 mine">Yes! Booked the table.</span>
          <span className="tone-2">Sent you the final draft.</span>
          <span className="tone-3 mine">Looks great, shipping it.</span>
        </div>
      </aside>
      <section className="auth-card" aria-labelledby="auth-title">
        <span className="brand-mark" aria-hidden="true" />
        <h1 id="auth-title">{isSignup ? "Create your account" : "Welcome back"}</h1>
        <p className="auth-intro">{isSignup ? "Sign up to start messaging." : "Log in to continue your conversations."}</p>
        {notice && !error && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          {isSignup && (
            <div className="field">
              <label htmlFor="name">Full name</label>
              <input id="name" className="input" value={form.name} onChange={update("name")} autoComplete="name" minLength={3} maxLength={50} required />
            </div>
          )}
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" className="input" type="email" value={form.email} onChange={update("email")} autoComplete="email" required />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="password-row">
              <input
                id="password"
                className="input"
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={update("password")}
                autoComplete={isSignup ? "new-password" : "current-password"}
                minLength={isSignup ? 8 : undefined}
                aria-describedby={isSignup ? "password-hint" : undefined}
                required
              />
              <button type="button" className="password-toggle" onClick={() => setShowPassword((v) => !v)} aria-pressed={showPassword}>
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            {isSignup && (
              <span id="password-hint" className="hint">
                At least 8 characters.
              </span>
            )}
          </div>

          {error && (
            <p className="error-text" role="alert">
              {error}
            </p>
          )}
          <button className="primary-button" type="submit" disabled={loading}>
            {loading ? "Please wait…" : isSignup ? "Create account" : "Log in"}
          </button>
        </form>

        <button
          className="link-button"
          type="button"
          onClick={() => {
            setMode(isSignup ? "login" : "signup");
            setError("");
          }}
        >
          {isSignup ? "Already have an account? Log in" : "New here? Create an account"}
        </button>
      </section>
    </main>
  );
};

export default AuthScreen;
