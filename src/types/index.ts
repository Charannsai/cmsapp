/* ===================================================================
   Core Types — GitCMS
   =================================================================== */

// --- Database Types ---

export interface Profile {
  id: string;
  name: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface Workspace {
  id: string;
  user_id: string;
  name: string;
  slug: string;
  created_at: string;
}

export interface GitHubConnection {
  id: string;
  workspace_id: string;
  github_user_id: string;
  github_username: string;
  access_token: string;
  refresh_token: string | null;
  expires_at: string | null;
  created_at: string;
}

export interface Repository {
  id: string;
  workspace_id: string;
  github_repo_id: string;
  repo_name: string;
  repo_full_name: string;
  default_branch: string;
  framework: FrameworkType | null;
  status: RepoStatus;
  last_analyzed_at: string | null;
  created_at: string;
}

export type FrameworkType = "react" | "nextjs";
export type RepoStatus =
  | "connected"
  | "analyzing"
  | "ready"
  | "error"
  | "disconnected";

export interface AnalysisJob {
  id: string;
  repository_id: string;
  status: JobStatus;
  progress: number;
  total_files: number | null;
  processed_files: number;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export type JobStatus = "queued" | "running" | "completed" | "failed";

export interface SourceMapping {
  id: string;
  repository_id: string;
  file_path: string;
  line_number: number;
  column_number: number | null;
  end_line: number | null;
  end_column: number | null;
  field_key: string;
  field_type: FieldType;
  raw_value: string | null;
  ast_node_type: string | null;
  parent_component: string | null;
  created_at: string;
}

export type FieldType =
  | "string"
  | "text"
  | "textarea"
  | "image"
  | "link"
  | "richtext"
  | "boolean"
  | "array"
  | "number";

export interface ContentSchema {
  id: string;
  repository_id: string;
  page_name: string;
  section_name: string;
  schema_json: SchemaDefinition;
  display_order: number;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface SchemaDefinition {
  fields: SchemaField[];
}

export interface SchemaField {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  default_value?: string | number | boolean;
  source_mapping_id?: string;
  item_schema?: SchemaDefinition; // For array fields
}

export interface ContentEntry {
  id: string;
  schema_id: string;
  content_json: Record<string, unknown>;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Deployment {
  id: string;
  repository_id: string;
  status: DeploymentStatus;
  commit_hash: string | null;
  branch: string | null;
  platform: string;
  deploy_url: string | null;
  created_at: string;
  updated_at: string;
}

export type DeploymentStatus = "pending" | "building" | "deployed" | "failed";

// --- Parser Types ---

export interface ParsedContent {
  file_path: string;
  component_name: string;
  fields: ParsedField[];
}

export interface ParsedField {
  key: string;
  value: string | string[] | boolean | number;
  type: FieldType;
  line_number: number;
  column_number: number;
  end_line: number;
  end_column: number;
  ast_node_type: string;
  parent_component: string;
}

export interface FrameworkInfo {
  type: FrameworkType;
  version: string | null;
  has_app_router: boolean;
  has_pages_router: boolean;
}

// --- AI Types ---

export interface AIGroupedContent {
  page_name: string;
  sections: AISection[];
}

export interface AISection {
  section_name: string;
  label: string;
  fields: AIField[];
  display_order: number;
}

export interface AIField {
  original_key: string;
  suggested_key: string;
  label: string;
  type: FieldType;
  description?: string;
  source_mapping_id?: string;
}

// --- API Types ---

export interface ApiResponse<T = unknown> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  total: number;
  page: number;
  per_page: number;
}
