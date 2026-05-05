"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Search,
  FolderGit2,
  Lock,
  Globe,
  Star,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { GithubIcon as Github } from "@/components/icons/GithubIcon";
import Link from "next/link";
import styles from "./connect.module.css";

interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  private: boolean;
  language: string | null;
  stargazers_count: number;
  updated_at: string;
  default_branch: string;
}

type Step = "select" | "analyzing" | "complete";

export default function ConnectRepoPage() {
  const [step, setStep] = useState<Step>("select");
  const [search, setSearch] = useState("");
  const [selectedRepo, setSelectedRepo] = useState<GitHubRepo | null>(null);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisResult, setAnalysisResult] = useState<{
    repository_id: string;
    framework: string;
    pages_analyzed: number;
    total_sections: number;
    total_fields: number;
  } | null>(null);
  const [analysisError, setAnalysisError] = useState("");

  // Real data state
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch real repos from GitHub via our API
  useEffect(() => {
    async function fetchRepos() {
      setLoading(true);
      setError("");

      try {
        const res = await fetch("/api/github/repos");
        const json = await res.json();

        if (!res.ok) {
          setError(json.error || "Failed to fetch repositories");
          return;
        }

        setRepos(json.data || []);
      } catch {
        setError("Failed to connect to GitHub. Please try again.");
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

  const handleConnect = async () => {
    if (!selectedRepo) return;
    setStep("analyzing");
    setAnalysisProgress(10);
    setAnalysisError("");

    try {
      const [owner, repoName] = selectedRepo.full_name.split("/");

      setAnalysisProgress(20);

      const res = await fetch("/api/repos/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          owner,
          repo: repoName,
          branch: selectedRepo.default_branch,
          github_repo_id: selectedRepo.id,
          repo_full_name: selectedRepo.full_name,
        }),
      });

      setAnalysisProgress(80);

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Analysis failed");
      }

      setAnalysisProgress(100);
      setAnalysisResult(json.data);
      setStep("complete");
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : "Analysis failed");
      setStep("select");
    }
  };

  return (
    <div className={styles.connectPage}>
      <div className={styles.header}>
        <Link href="/dashboard" className={styles.backBtn}>
          <ArrowLeft size={16} />
          Back
        </Link>
        <h1 className={styles.title}>Connect Repository</h1>
        <p className={styles.subtitle}>
          Select a GitHub repository to analyze and generate a CMS.
        </p>
      </div>

      {/* Step: Select Repo */}
      {step === "select" && (
        <motion.div
          className={styles.selectStep}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className={styles.searchWrapper}>
            <Search size={16} />
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search repositories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Loading state */}
          {loading && (
            <div className={styles.loadingState}>
              <Loader2 size={24} className={styles.spinning} />
              <p>Fetching your GitHub repositories...</p>
            </div>
          )}

          {/* Error state */}
          {error && !loading && (
            <div className={styles.errorState}>
              <AlertCircle size={20} />
              <p>{error}</p>
              <Link href="/login" className="btn btn-primary btn-sm">
                Re-login with GitHub
              </Link>
            </div>
          )}

          {/* Repo list */}
          {!loading && !error && (
            <div className={styles.repoList}>
              {filteredRepos.length === 0 && (
                <div className={styles.emptyState}>
                  <p>No repositories found{search ? ` matching "${search}"` : ""}.</p>
                </div>
              )}

              {filteredRepos.map((repo) => (
                <button
                  key={repo.id}
                  className={`${styles.repoItem} ${
                    selectedRepo?.id === repo.id ? styles.repoItemSelected : ""
                  }`}
                  onClick={() => setSelectedRepo(repo)}
                >
                  <div className={styles.repoItemLeft}>
                    <FolderGit2 size={18} />
                    <div>
                      <div className={styles.repoName}>{repo.name}</div>
                      <div className={styles.repoMeta}>
                        {repo.private ? (
                          <span className={styles.metaTag}>
                            <Lock size={10} /> Private
                          </span>
                        ) : (
                          <span className={styles.metaTag}>
                            <Globe size={10} /> Public
                          </span>
                        )}
                        {repo.language && (
                          <>
                            <span className={styles.metaDot}>·</span>
                            <span>{repo.language}</span>
                          </>
                        )}
                        <span className={styles.metaDot}>·</span>
                        <span>
                          <Star size={10} /> {repo.stargazers_count}
                        </span>
                        <span className={styles.metaDot}>·</span>
                        <span>{formatTimeAgo(repo.updated_at)}</span>
                      </div>
                    </div>
                  </div>
                  {selectedRepo?.id === repo.id && (
                    <CheckCircle2 size={18} className={styles.checkIcon} />
                  )}
                </button>
              ))}
            </div>
          )}

          <button
            className={`btn btn-primary btn-lg ${styles.connectBtn}`}
            disabled={!selectedRepo || loading}
            onClick={handleConnect}
          >
            <Github size={18} />
            Connect & Analyze
            <ArrowRight size={16} />
          </button>
        </motion.div>
      )}

      {/* Step: Analyzing */}
      {step === "analyzing" && (
        <motion.div
          className={styles.analyzeStep}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className={styles.analyzeCard}>
            <div className={styles.analyzeIcon}>
              <Loader2 size={32} className={styles.spinning} />
            </div>
            <h2 className={styles.analyzeTitle}>
              Analyzing {selectedRepo?.name}
            </h2>
            <p className={styles.analyzeDesc}>
              Detecting framework, parsing AST, extracting content...
            </p>

            <div className="progress" style={{ width: "100%", marginTop: "var(--space-6)" }}>
              <div
                className="progress-bar"
                style={{ width: `${analysisProgress}%` }}
              />
            </div>

            <div className={styles.analyzeSteps}>
              <AnalysisStep
                label="Framework detection"
                done={analysisProgress >= 20}
                active={analysisProgress >= 0 && analysisProgress < 20}
              />
              <AnalysisStep
                label="File scanning"
                done={analysisProgress >= 40}
                active={analysisProgress >= 20 && analysisProgress < 40}
              />
              <AnalysisStep
                label="AST parsing"
                done={analysisProgress >= 60}
                active={analysisProgress >= 40 && analysisProgress < 60}
              />
              <AnalysisStep
                label="AI content grouping"
                done={analysisProgress >= 80}
                active={analysisProgress >= 60 && analysisProgress < 80}
              />
              <AnalysisStep
                label="Schema generation"
                done={analysisProgress >= 100}
                active={analysisProgress >= 80 && analysisProgress < 100}
              />
            </div>
          </div>
        </motion.div>
      )}

      {/* Step: Complete */}
      {step === "complete" && (
        <motion.div
          className={styles.completeStep}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className={styles.completeCard}>
            <div className={styles.completeIcon}>
              <CheckCircle2 size={48} />
            </div>
            <h2 className={styles.completeTitle}>CMS Generated!</h2>
            <p className={styles.completeDesc}>
              We found <strong>{analysisResult?.total_sections || 0} sections</strong> and{" "}
              <strong>{analysisResult?.total_fields || 0} content fields</strong> in{" "}
              <strong>{selectedRepo?.name}</strong>.
            </p>

            <div className={styles.completeSummary}>
              <div className={styles.summaryItem}>
                <span className={styles.summaryLabel}>Framework</span>
                <span className="badge badge-accent">{analysisResult?.framework || "Unknown"}</span>
              </div>
              <div className={styles.summaryItem}>
                <span className={styles.summaryLabel}>Pages Analyzed</span>
                <span>{analysisResult?.pages_analyzed || 0}</span>
              </div>
              <div className={styles.summaryItem}>
                <span className={styles.summaryLabel}>Sections</span>
                <span>{analysisResult?.total_sections || 0}</span>
              </div>
              <div className={styles.summaryItem}>
                <span className={styles.summaryLabel}>Content Fields</span>
                <span>{analysisResult?.total_fields || 0}</span>
              </div>
            </div>

            <Link
              href={`/dashboard/repos/${analysisResult?.repository_id}/editor`}
              className={`btn btn-primary btn-lg ${styles.openEditorBtn}`}
            >
              Open CMS Editor
              <ArrowRight size={16} />
            </Link>
          </div>
        </motion.div>
      )}
    </div>
  );
}

function AnalysisStep({
  label,
  done,
  active,
}: {
  label: string;
  done: boolean;
  active: boolean;
}) {
  return (
    <div className={`${styles.analysisStep} ${done ? styles.stepDone : ""} ${active ? styles.stepActive : ""}`}>
      <div className={styles.stepIndicator}>
        {done ? (
          <CheckCircle2 size={14} />
        ) : active ? (
          <Loader2 size={14} className={styles.spinning} />
        ) : (
          <div className={styles.stepDot} />
        )}
      </div>
      <span>{label}</span>
    </div>
  );
}
