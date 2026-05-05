"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  FolderGit2,
  Plus,
  Search,
  CheckCircle2,
  ArrowUpRight,
  Filter,
  Loader2,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";
import styles from "./repos.module.css";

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

export default function ReposPage() {
  const [repos, setRepos] = useState<RepoData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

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

  const filteredRepos = repos.filter((repo) =>
    repo.name.toLowerCase().includes(search.toLowerCase())
  );

  const formatTimeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    if (hours < 1) return "just now";
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    const weeks = Math.floor(days / 7);
    return `${weeks}w ago`;
  };

  return (
    <div className={styles.repos}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Repositories</h1>
          <p className={styles.subtitle}>
            Your GitHub repositories — select one to analyze and generate a CMS.
          </p>
        </div>
        <Link href="/dashboard/repos/connect" className="btn btn-primary">
          <Plus size={16} />
          Connect Repository
        </Link>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.searchBar}>
          <Search size={16} />
          <input
            type="text"
            placeholder="Search repositories..."
            className={styles.searchInput}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="btn btn-secondary btn-sm">
          <Filter size={14} />
          Filter
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div className={styles.loadingState}>
          <Loader2 size={24} className={styles.spinning} />
          <span>Loading repositories...</span>
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className={styles.errorState}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Repos */}
      {!loading && !error && (
        <div className={styles.repoGrid}>
          {filteredRepos.map((repo, i) => (
            <motion.div
              key={repo.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
            >
              <Link
                href={`/dashboard/repos/${repo.id}/editor`}
                className={styles.repoCard}
              >
                <div className={styles.cardHeader}>
                  <div className={styles.repoIconWrap}>
                    <FolderGit2 size={22} />
                  </div>
                  <ArrowUpRight size={16} className={styles.arrow} />
                </div>

                <h3 className={styles.repoName}>{repo.name}</h3>
                <p className={styles.repoFullName}>{repo.full_name}</p>

                <div className={styles.cardMeta}>
                  <span
                    className={styles.statusBadge}
                    style={{
                      color: "var(--color-success)",
                      background: "var(--color-success-subtle)",
                    }}
                  >
                    <CheckCircle2 size={12} />
                    Connected
                  </span>
                  {repo.language && (
                    <span className="badge badge-neutral">{repo.language}</span>
                  )}
                </div>

                <div className={styles.cardStats}>
                  <span>{repo.default_branch}</span>
                  <span className={styles.statDot}>·</span>
                  <span>{formatTimeAgo(repo.updated_at)}</span>
                </div>
              </Link>
            </motion.div>
          ))}

          {/* Add card */}
          <Link href="/dashboard/repos/connect" className={styles.addCard}>
            <Plus size={24} />
            <span>Connect new repository</span>
          </Link>
        </div>
      )}
    </div>
  );
}
