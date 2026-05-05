"use client";

import { useState, useEffect, use } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  ChevronRight,
  Save,
  GitBranch,
  Check,
  Type,
  AlignLeft,
  Image,
  Link2,
  List,
  ToggleLeft,
  Hash,
  Plus,
  Trash2,
  GripVertical,
  ArrowLeft,
  Eye,
  Upload,
  Loader2,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";
import styles from "./editor.module.css";

const FIELD_ICONS: Record<string, typeof Type> = {
  text: Type,
  string: Type,
  textarea: AlignLeft,
  image: Image,
  link: Link2,
  array: List,
  boolean: ToggleLeft,
  number: Hash,
};

type FieldValue = string | boolean | number | Record<string, string>[];

interface SchemaField {
  key: string;
  label: string;
  type: string;
  required?: boolean;
  default_value?: string;
  item_schema?: { fields: { key: string; label: string; type: string }[] };
}

interface ContentSchema {
  id: string;
  page_name: string;
  section_name: string;
  display_order: number;
  schema_json: { fields: SchemaField[] };
}

interface RepoInfo {
  id: string;
  repo_name: string;
  repo_full_name: string;
  framework: string;
  status: string;
}

export default function EditorPage({
  params,
}: {
  params: Promise<{ repoId: string }>;
}) {
  const { repoId } = use(params);

  const [repo, setRepo] = useState<RepoInfo | null>(null);
  const [schemas, setSchemas] = useState<ContentSchema[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [content, setContent] = useState<Record<string, FieldValue>>({});
  const [dirtyFields, setDirtyFields] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");

  // Load real schemas from API
  useEffect(() => {
    async function loadSchemas() {
      try {
        const res = await fetch(`/api/repos/${repoId}/schema`);
        const json = await res.json();

        if (!res.ok) {
          setError(json.error || "Failed to load schemas");
          return;
        }

        const { repository, schemas: loadedSchemas } = json.data;
        setRepo(repository);
        setSchemas(loadedSchemas);

        // Initialize content with default values from schemas
        const initialContent: Record<string, FieldValue> = {};
        loadedSchemas.forEach((schema: ContentSchema) => {
          schema.schema_json.fields.forEach((field: SchemaField) => {
            const fieldKey = `${schema.id}__${field.key}`;
            initialContent[fieldKey] = field.default_value || "";
          });
        });
        setContent(initialContent);

        // Auto-expand first section
        if (loadedSchemas.length > 0) {
          setExpandedSections(new Set([loadedSchemas[0].id]));
        }
      } catch {
        setError("Failed to load CMS data");
      } finally {
        setLoading(false);
      }
    }

    loadSchemas();
  }, [repoId]);

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  };

  const updateField = (schemaId: string, key: string, value: FieldValue) => {
    const fieldKey = `${schemaId}__${key}`;
    setContent((prev) => ({ ...prev, [fieldKey]: value }));
    setDirtyFields((prev) => new Set([...prev, key]));
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError("");

    try {
      // Build changes array from dirty fields
      const changes = Array.from(dirtyFields).map((fieldKey) => {
        // Find the value associated with this field key
        const matchingKey = Object.keys(content).find((k) => k.endsWith(`__${fieldKey}`));
        const val = matchingKey ? content[matchingKey] : "";
        
        return {
          field_key: fieldKey,
          new_value: typeof val === "string" ? val : JSON.stringify(val),
        };
      });

      const res = await fetch(`/api/repos/${repoId}/content`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ changes }),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Save failed");
      }

      setSaved(true);
      setDirtyFields(new Set());
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className={styles.editor}>
        <div className={styles.loadingState}>
          <Loader2 size={24} className={styles.spinning} />
          <span>Loading CMS schema...</span>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className={styles.editor}>
        <div className={styles.errorState}>
          <AlertCircle size={20} />
          <p>{error}</p>
          <Link href="/dashboard/repos/connect" className="btn btn-primary btn-sm">
            Connect & Analyze a Repository
          </Link>
        </div>
      </div>
    );
  }

  // No schemas
  if (schemas.length === 0) {
    return (
      <div className={styles.editor}>
        <div className={styles.emptyState}>
          <AlertCircle size={32} />
          <h2>No schemas found</h2>
          <p>This repository hasn&apos;t been analyzed yet or no content was found.</p>
          <Link href="/dashboard/repos/connect" className="btn btn-primary">
            Re-analyze Repository
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.editor}>
      {/* Editor Header */}
      <div className={styles.editorHeader}>
        <div className={styles.editorHeaderLeft}>
          <Link href="/dashboard" className={styles.backBtn}>
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className={styles.editorTitle}>Content Editor</h1>
            <p className={styles.editorRepo}>
              <GitBranch size={12} />
              {repo?.repo_full_name}
              {repo?.framework && (
                <span className="badge badge-neutral" style={{ marginLeft: 8 }}>
                  {repo.framework}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className={styles.editorActions}>
          {saveError && (
            <span className={styles.saveError}>{saveError}</span>
          )}
          <button className="btn btn-ghost btn-sm">
            <Eye size={14} />
            Preview
          </button>
          <button
            className={`btn btn-primary btn-sm ${styles.saveBtn}`}
            onClick={handleSave}
            disabled={saving || dirtyFields.size === 0}
          >
            {saving ? (
              <>
                <Loader2 size={14} className={styles.spinning} />
                Committing...
              </>
            ) : saved ? (
              <>
                <Check size={14} />
                Saved & Committed
              </>
            ) : (
              <>
                <Save size={14} />
                Save & Commit
                {dirtyFields.size > 0 && (
                  <span className={styles.changeCount}>{dirtyFields.size}</span>
                )}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Sections */}
      <div className={styles.sectionsContainer}>
        {schemas.map((schema) => {
          const isExpanded = expandedSections.has(schema.id);

          return (
            <motion.div
              key={schema.id}
              className={styles.sectionCard}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <button
                className={styles.sectionHeader}
                onClick={() => toggleSection(schema.id)}
              >
                <div className={styles.sectionHeaderLeft}>
                  {isExpanded ? (
                    <ChevronDown size={16} />
                  ) : (
                    <ChevronRight size={16} />
                  )}
                  <h3 className={styles.sectionName}>
                    {schema.section_name}
                  </h3>
                  <span className={styles.fieldCount}>
                    {schema.schema_json.fields.length} fields
                  </span>
                  <span className={styles.pageName}>{schema.page_name}</span>
                </div>
              </button>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    className={styles.sectionBody}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    {schema.schema_json.fields.map((field) => (
                      <FieldRenderer
                        key={field.key}
                        field={field}
                        value={content[`${schema.id}__${field.key}`] ?? field.default_value ?? ""}
                        onChange={(val) => updateField(schema.id, field.key, val)}
                      />
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/* --- Field Renderer --- */

interface FieldRendererProps {
  field: SchemaField;
  value: FieldValue;
  onChange: (value: FieldValue) => void;
}

function FieldRenderer({ field, value, onChange }: FieldRendererProps) {
  const Icon = FIELD_ICONS[field.type] || Type;

  return (
    <div className={styles.field}>
      <div className={styles.fieldHeader}>
        <div className={styles.fieldLabel}>
          <Icon size={14} className={styles.fieldIcon} />
          <span>{field.label}</span>
          {field.required && <span className={styles.requiredDot}>*</span>}
        </div>
        <span className={styles.fieldType}>{field.type}</span>
      </div>

      <div className={styles.fieldInput}>
        {(field.type === "text" || field.type === "string") && (
          <input
            type="text"
            className="input"
            value={value as string}
            onChange={(e) => onChange(e.target.value)}
            placeholder={`Enter ${field.label.toLowerCase()}`}
          />
        )}

        {field.type === "textarea" && (
          <textarea
            className="textarea"
            value={value as string}
            onChange={(e) => onChange(e.target.value)}
            placeholder={`Enter ${field.label.toLowerCase()}`}
            rows={3}
          />
        )}

        {field.type === "link" && (
          <div className={styles.linkInput}>
            <Link2 size={14} className={styles.linkIcon} />
            <input
              type="url"
              className="input"
              value={value as string}
              onChange={(e) => onChange(e.target.value)}
              placeholder="https://..."
              style={{ paddingLeft: "36px" }}
            />
          </div>
        )}

        {field.type === "image" && (
          <div className={styles.imageField}>
            <div className={styles.imagePreview}>
              {value ? (
                <div className={styles.imagePlaceholder}>
                  <Image size={24} />
                  <span>{value as string}</span>
                </div>
              ) : (
                <div className={styles.imagePlaceholder}>
                  <Upload size={24} />
                  <span>No image</span>
                </div>
              )}
            </div>
            <input
              type="text"
              className="input"
              value={value as string}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Image path or URL"
            />
          </div>
        )}

        {field.type === "boolean" && (
          <div
            className={`toggle ${value ? "active" : ""}`}
            onClick={() => onChange(!value)}
            role="switch"
            aria-checked={value as boolean}
            tabIndex={0}
          />
        )}

        {field.type === "number" && (
          <input
            type="number"
            className="input"
            value={value as number}
            onChange={(e) => onChange(Number(e.target.value))}
          />
        )}

        {field.type === "array" && field.item_schema && (
          <ArrayRepeater
            items={
              typeof value === "string" && value
                ? (() => { try { return JSON.parse(value); } catch { return []; } })()
                : Array.isArray(value)
                  ? value
                  : []
            }
            itemSchema={field.item_schema.fields || []}
            onChange={(items) => onChange(items)}
          />
        )}
      </div>
    </div>
  );
}

/* --- Array Repeater --- */

interface ArrayRepeaterProps {
  items: Record<string, string>[];
  itemSchema: { key: string; label: string; type: string }[];
  onChange: (items: Record<string, string>[]) => void;
}

function ArrayRepeater({ items, itemSchema, onChange }: ArrayRepeaterProps) {
  const [expandedItems, setExpandedItems] = useState<Set<number>>(
    new Set([0])
  );

  const toggleItem = (index: number) => {
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const updateItem = (index: number, key: string, value: string) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [key]: value };
    onChange(newItems);
  };

  const addItem = () => {
    const newItem: Record<string, string> = {};
    itemSchema.forEach((s) => {
      newItem[s.key] = "";
    });
    onChange([...items, newItem]);
    setExpandedItems((prev) => new Set([...prev, items.length]));
  };

  const removeItem = (index: number) => {
    onChange(items.filter((_, i) => i !== index));
  };

  return (
    <div className={styles.arrayRepeater}>
      {items.map((item, index) => (
        <div key={index} className={styles.arrayItem}>
          <div
            className={styles.arrayItemHeader}
            onClick={() => toggleItem(index)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggleItem(index);
              }
            }}
          >
            <div className={styles.arrayItemLeft}>
              <GripVertical size={14} className={styles.gripIcon} />
              {expandedItems.has(index) ? (
                <ChevronDown size={14} />
              ) : (
                <ChevronRight size={14} />
              )}
              <span className={styles.arrayItemTitle}>
                {item[itemSchema[0]?.key] || `Item ${index + 1}`}
              </span>
            </div>
            <button
              className={styles.removeBtn}
              onClick={(e) => {
                e.stopPropagation();
                removeItem(index);
              }}
              title="Remove item"
            >
              <Trash2 size={14} />
            </button>
          </div>

          <AnimatePresence>
            {expandedItems.has(index) && (
              <motion.div
                className={styles.arrayItemBody}
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
              >
                {itemSchema.map((schema) => (
                  <div key={schema.key} className={styles.arrayField}>
                    <label className="label">{schema.label}</label>
                    {schema.type === "textarea" ? (
                      <textarea
                        className="textarea"
                        value={item[schema.key] || ""}
                        onChange={(e) =>
                          updateItem(index, schema.key, e.target.value)
                        }
                        rows={2}
                      />
                    ) : (
                      <input
                        type="text"
                        className="input"
                        value={item[schema.key] || ""}
                        onChange={(e) =>
                          updateItem(index, schema.key, e.target.value)
                        }
                      />
                    )}
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}

      <button className={styles.addItemBtn} onClick={addItem}>
        <Plus size={14} />
        Add Item
      </button>
    </div>
  );
}
