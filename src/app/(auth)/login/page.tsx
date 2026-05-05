"use client";

import { useState } from "react";
import { GitBranch, Mail, Lock, ArrowRight, Eye, EyeOff } from "lucide-react";
import { GithubIcon as Github } from "@/components/icons/GithubIcon";
import Link from "next/link";
import styles from "../auth.module.css";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Supabase auth will be wired here
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        setError(authError.message);
      } else {
        window.location.href = "/dashboard";
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleGitHubLogin = async () => {
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      await supabase.auth.signInWithOAuth({
        provider: "github",
        options: {
          redirectTo: `${window.location.origin}/api/auth/callback`,
          scopes: "repo read:user",
        },
      });
    } catch {
      setError("Failed to initiate GitHub login");
    }
  };

  return (
    <div className={styles.authPage}>
      <div className={styles.authGrid} />
      <div className={styles.authGlow} />

      <div className={styles.authContainer}>
        <div className={styles.authCard}>
          <div className={styles.authHeader}>
            <Link href="/" className={styles.authLogo}>
              <div className={styles.logoIcon}>
                <GitBranch size={20} />
              </div>
              <span className={styles.logoText}>GitCMS</span>
            </Link>
            <h1 className={styles.authTitle}>Welcome back</h1>
            <p className={styles.authSubtitle}>Sign in to your workspace</p>
          </div>

          <button
            className={styles.githubButton}
            onClick={handleGitHubLogin}
            type="button"
          >
            <Github size={18} />
            Continue with GitHub
          </button>

          <div className={styles.divider}>
            <span>or</span>
          </div>

          {error && (
            <div className={styles.errorBanner}>
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className={styles.authForm}>
            <div className={styles.formGroup}>
              <label htmlFor="email" className="label">Email</label>
              <div className={styles.inputWrapper}>
                <Mail size={16} className={styles.inputIcon} />
                <input
                  id="email"
                  type="email"
                  className="input"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={{ paddingLeft: '40px' }}
                />
              </div>
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="password" className="label">Password</label>
              <div className={styles.inputWrapper}>
                <Lock size={16} className={styles.inputIcon} />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className="input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  style={{ paddingLeft: '40px', paddingRight: '40px' }}
                />
                <button
                  type="button"
                  className={styles.togglePassword}
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className={`btn btn-primary btn-lg ${styles.submitBtn}`}
              disabled={loading}
            >
              {loading ? (
                <div className="spinner spinner-sm" />
              ) : (
                <>
                  Sign In
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p className={styles.authSwitch}>
            Don&apos;t have an account?{" "}
            <Link href="/signup" className={styles.authSwitchLink}>
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
