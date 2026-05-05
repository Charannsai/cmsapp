"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  FolderGit2,
  GitBranch,
  Zap,
  ArrowUpRight,
  Plus,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import styles from "./overview.module.css";

interface RepoData {
  id: string;
  name: string;
  full_name: string;
  language: string | null;
  private: boolean;
  default_branch: string;
  updated_at: string;
  stargazers_count: number;
}

export default function DashboardOverview() {
  const [repos, setRepos] = useState<RepoData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchRepos() {
      try {
        const res = await fetch("/api/repos");
        const json = await res.json();
        if (res.ok) {
          setRepos(json.data || []);
        } else {
          setError(json.error || "Failed to load");
        }
      } catch {
        setError("Failed to connect");
      } finally {
        setLoading(false);
      }
    }
    fetchRepos();
  }, []);

  return (
    <div className={styles.overview}>
      {/* Welcome */}
      <motion.div
        className={styles.welcome}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className={styles.welcomeTitle}>Dashboard</h1>
        <p className={styles.welcomeDesc}>
          Manage your repositories and generated CMS schemas.
        </p>
      </motion.div>

      {/* Stats */}
      <div className={styles.statsGrid}>
        {[
          { label: "Repositories", value: loading ? "—" : String(repos.length), icon: FolderGit2, color: "var(--color-accent)" },
          { label: "Schemas", value: "0", icon: GitBranch, color: "var(--color-success)" },
          { label: "Content Fields", value: "0", icon: Zap, color: "var(--color-warning)" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            className={styles.statCard}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <div
              className={styles.statIcon}
              style={{ color: stat.color, background: `${stat.color}15` }}
            >
              <stat.icon size={20} />
            </div>
            <div>
              <div className={styles.statValue}>{stat.value}</div>
              <div className={styles.statLabel}>{stat.label}</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Repositories */}
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Your Repositories</h2>
          <Link href="/dashboard/repos/connect" className="btn btn-primary btn-sm">
            <Plus size={14} />
            Connect Repo
          </Link>
        </div>

        {loading && (
          <div className={styles.loadingState}>
            <Loader2 size={20} className={styles.spinning} />
            <span>Loading repositories...</span>
          </div>
        )}

        {error && !loading && (
          <div className={styles.errorState}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && repos.length === 0 && (
          <div className={styles.emptyState}>
            <FolderGit2 size={32} />
            <p>No repositories connected yet.</p>
            <Link href="/dashboard/repos/connect" className="btn btn-primary btn-sm">
              <Plus size={14} />
              Connect your first repo
            </Link>
          </div>
        )}

        {!loading && !error && repos.length > 0 && (
          <div className={styles.repoList}>
            {repos.slice(0, 5).map((repo, i) => (
              <motion.div
                key={repo.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.05 }}
              >
                <Link
                  href={`/dashboard/repos/${repo.id}/editor`}
                  className={styles.repoCard}
                >
                  <div className={styles.repoInfo}>
                    <div className={styles.repoIcon}>
                      <FolderGit2 size={20} />
                    </div>
                    <div>
                      <h3 className={styles.repoName}>{repo.name}</h3>
                      <p className={styles.repoFullName}>{repo.full_name}</p>
                    </div>
                  </div>

                  <div className={styles.repoMeta}>
                    <span
                      className={styles.repoStatus}
                      style={{
                        color: "var(--color-success)",
                        background: "var(--color-success-subtle)",
                      }}
                    >
                      <CheckCircle2 size={12} />
                      Connected
                    </span>

                    {repo.language && (
                      <span className="badge badge-neutral">
                        {repo.language}
                      </span>
                    )}
                  </div>

                  <ArrowUpRight size={16} className={styles.repoArrow} />
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>Quick Actions</h2>
        <div className={styles.actionsGrid}>
          <Link href="/dashboard/repos/connect" className={styles.actionCard}>
            <Plus size={20} />
            <span>Connect Repository</span>
          </Link>
          {repos.length > 0 && (
            <Link href={`/dashboard/repos/${repos[0].id}/editor`} className={styles.actionCard}>
              <Zap size={20} />
              <span>Open CMS Editor</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
