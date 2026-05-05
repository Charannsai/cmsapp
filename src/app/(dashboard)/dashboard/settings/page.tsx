"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  User,
  Key,
  Bell,
  Shield,
  Trash2,
  Save,
  ExternalLink,
} from "lucide-react";
import { GithubIcon as Github } from "@/components/icons/GithubIcon";
import styles from "./settings.module.css";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("profile");
  const [user, setUser] = useState<{ name: string; email: string; avatar: string; github_username: string } | null>(null);

  useEffect(() => {
    async function loadUser() {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (authUser) {
        setUser({
          name: authUser.user_metadata?.name || authUser.user_metadata?.full_name || "",
          email: authUser.email || "",
          avatar: authUser.user_metadata?.avatar_url || "",
          github_username: authUser.user_metadata?.user_name || authUser.user_metadata?.preferred_username || "",
        });
      }
    }
    loadUser();
  }, []);

  const tabs = [
    { id: "profile", label: "Profile", icon: User },
    { id: "github", label: "GitHub", icon: Github },
    { id: "api", label: "API Keys", icon: Key },
    { id: "notifications", label: "Notifications", icon: Bell },
  ];

  return (
    <div className={styles.settings}>
      <div className={styles.header}>
        <h1 className={styles.title}>Settings</h1>
        <p className={styles.subtitle}>
          Manage your account, connections, and preferences.
        </p>
      </div>

      <div className={styles.content}>
        <nav className={styles.tabs}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`${styles.tab} ${activeTab === tab.id ? styles.tabActive : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </nav>

        <div className={styles.panel}>
          {activeTab === "profile" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={styles.panelContent}
            >
              <h2 className={styles.panelTitle}>Profile</h2>
              <div className={styles.formGroup}>
                <label className="label">Full Name</label>
                <input type="text" className="input" defaultValue={user?.name || ""} />
              </div>
              <div className={styles.formGroup}>
                <label className="label">Email</label>
                <input
                  type="email"
                  className="input"
                  defaultValue={user?.email || ""}
                  disabled
                />
              </div>
              <button className="btn btn-primary">
                <Save size={14} />
                Save Changes
              </button>
            </motion.div>
          )}

          {activeTab === "github" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={styles.panelContent}
            >
              <h2 className={styles.panelTitle}>GitHub Connection</h2>
              <div className={styles.connectionCard}>
                <div className={styles.connectionInfo}>
                  <Github size={24} />
                  <div>
                    <p className={styles.connectionName}>Connected as <strong>@{user?.github_username || "unknown"}</strong></p>
                    <p className={styles.connectionMeta}>Authenticated via Supabase OAuth</p>
                  </div>
                </div>
                <a href="https://github.com/settings/installations" className="btn btn-ghost btn-sm" target="_blank" rel="noopener">
                  <ExternalLink size={14} />
                  Manage
                </a>
              </div>

              <div className={styles.dangerZone}>
                <h3 className={styles.dangerTitle}>
                  <Shield size={16} />
                  Danger Zone
                </h3>
                <p className={styles.dangerDesc}>
                  Disconnecting GitHub will stop all CMS sync and prevent content updates.
                </p>
                <button className="btn btn-danger btn-sm">
                  <Trash2 size={14} />
                  Disconnect GitHub
                </button>
              </div>
            </motion.div>
          )}

          {activeTab === "api" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={styles.panelContent}
            >
              <h2 className={styles.panelTitle}>API Keys</h2>
              <p className={styles.panelDesc}>
                API keys for programmatic access to your CMS content.
              </p>
              <div className={styles.apiKeyCard}>
                <div>
                  <p className={styles.apiKeyLabel}>Production Key</p>
                  <code className="code-inline">gitcms_pk_••••••••••••</code>
                </div>
                <button className="btn btn-ghost btn-sm">Reveal</button>
              </div>
            </motion.div>
          )}

          {activeTab === "notifications" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={styles.panelContent}
            >
              <h2 className={styles.panelTitle}>Notifications</h2>
              <div className={styles.notifOption}>
                <div>
                  <p className={styles.notifLabel}>Deployment Alerts</p>
                  <p className={styles.notifDesc}>Get notified when deployments succeed or fail</p>
                </div>
                <div className="toggle active" role="switch" aria-checked="true" tabIndex={0} />
              </div>
              <div className={styles.notifOption}>
                <div>
                  <p className={styles.notifLabel}>Analysis Complete</p>
                  <p className={styles.notifDesc}>Get notified when repository analysis completes</p>
                </div>
                <div className="toggle active" role="switch" aria-checked="true" tabIndex={0} />
              </div>
              <div className={styles.notifOption}>
                <div>
                  <p className={styles.notifLabel}>Sync Conflicts</p>
                  <p className={styles.notifDesc}>Get notified about merge conflicts</p>
                </div>
                <div className="toggle" role="switch" aria-checked="false" tabIndex={0} />
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
