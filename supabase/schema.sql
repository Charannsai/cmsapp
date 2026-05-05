-- ===================================================================
-- GitCMS Database Schema
-- Run this in your Supabase SQL Editor
-- ===================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============ Profiles ============
-- Extended user profile (references Supabase auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ Workspaces ============
CREATE TABLE IF NOT EXISTS workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_workspaces_user_id ON workspaces(user_id);

-- ============ GitHub Tokens ============
-- Stores the GitHub provider_token from Supabase OAuth
-- This persists the token so it's available after page refreshes
CREATE TABLE IF NOT EXISTS github_tokens (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============ GitHub Connections ============
CREATE TABLE IF NOT EXISTS github_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  github_user_id TEXT NOT NULL,
  github_username TEXT NOT NULL,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_github_connections_workspace ON github_connections(workspace_id);

-- ============ Repositories ============
CREATE TABLE IF NOT EXISTS repositories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  github_repo_id TEXT NOT NULL,
  repo_name TEXT NOT NULL,
  repo_full_name TEXT NOT NULL,
  default_branch TEXT DEFAULT 'main',
  framework TEXT, -- 'react' | 'nextjs'
  status TEXT DEFAULT 'connected', -- connected | analyzing | ready | error | disconnected
  last_analyzed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(workspace_id, github_repo_id)
);

CREATE INDEX idx_repositories_workspace ON repositories(workspace_id);
CREATE INDEX idx_repositories_status ON repositories(status);

-- ============ Analysis Jobs ============
CREATE TABLE IF NOT EXISTS analysis_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'queued', -- queued | running | completed | failed
  progress INTEGER DEFAULT 0,
  total_files INTEGER,
  processed_files INTEGER DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_analysis_jobs_repo ON analysis_jobs(repository_id);
CREATE INDEX idx_analysis_jobs_status ON analysis_jobs(status);

-- ============ Source Mappings ============
-- Critical table — maps content fields back to source code locations
CREATE TABLE IF NOT EXISTS source_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  line_number INTEGER NOT NULL,
  column_number INTEGER,
  end_line INTEGER,
  end_column INTEGER,
  field_key TEXT NOT NULL,
  field_type TEXT NOT NULL, -- string | text | textarea | image | link | richtext | boolean | array | number
  raw_value TEXT,
  ast_node_type TEXT,
  parent_component TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_source_mappings_repo ON source_mappings(repository_id);
CREATE INDEX idx_source_mappings_file ON source_mappings(file_path);

-- ============ Content Schemas ============
CREATE TABLE IF NOT EXISTS content_schemas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  page_name TEXT NOT NULL,
  section_name TEXT NOT NULL,
  schema_json JSONB NOT NULL,
  display_order INTEGER DEFAULT 0,
  version INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_content_schemas_repo ON content_schemas(repository_id);

-- ============ Content Entries ============
CREATE TABLE IF NOT EXISTS content_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schema_id UUID NOT NULL REFERENCES content_schemas(id) ON DELETE CASCADE,
  content_json JSONB NOT NULL,
  is_published BOOLEAN DEFAULT false,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_content_entries_schema ON content_entries(schema_id);

-- ============ Deployments ============
CREATE TABLE IF NOT EXISTS deployments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending', -- pending | building | deployed | failed
  commit_hash TEXT,
  branch TEXT,
  platform TEXT DEFAULT 'vercel',
  deploy_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_deployments_repo ON deployments(repository_id);

-- ============ Row Level Security ============

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE github_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE repositories ENABLE ROW LEVEL SECURITY;
ALTER TABLE analysis_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE source_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_schemas ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE deployments ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read/update their own profile
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Workspaces: users can manage their own workspaces
CREATE POLICY "Users can view own workspaces" ON workspaces
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create workspaces" ON workspaces
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own workspaces" ON workspaces
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own workspaces" ON workspaces
  FOR DELETE USING (auth.uid() = user_id);

-- Repositories: users can manage repos in their workspaces
CREATE POLICY "Users can view repos in own workspaces" ON repositories
  FOR SELECT USING (
    workspace_id IN (SELECT id FROM workspaces WHERE user_id = auth.uid())
  );
CREATE POLICY "Users can create repos in own workspaces" ON repositories
  FOR INSERT WITH CHECK (
    workspace_id IN (SELECT id FROM workspaces WHERE user_id = auth.uid())
  );
CREATE POLICY "Users can update repos in own workspaces" ON repositories
  FOR UPDATE USING (
    workspace_id IN (SELECT id FROM workspaces WHERE user_id = auth.uid())
  );
CREATE POLICY "Users can delete repos in own workspaces" ON repositories
  FOR DELETE USING (
    workspace_id IN (SELECT id FROM workspaces WHERE user_id = auth.uid())
  );

-- Similar policies for child tables
CREATE POLICY "Users can view own github connections" ON github_connections
  FOR SELECT USING (
    workspace_id IN (SELECT id FROM workspaces WHERE user_id = auth.uid())
  );
CREATE POLICY "Users can manage own github connections" ON github_connections
  FOR ALL USING (
    workspace_id IN (SELECT id FROM workspaces WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can view analysis jobs for own repos" ON analysis_jobs
  FOR SELECT USING (
    repository_id IN (
      SELECT r.id FROM repositories r
      JOIN workspaces w ON r.workspace_id = w.id
      WHERE w.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can view source mappings for own repos" ON source_mappings
  FOR SELECT USING (
    repository_id IN (
      SELECT r.id FROM repositories r
      JOIN workspaces w ON r.workspace_id = w.id
      WHERE w.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can view schemas for own repos" ON content_schemas
  FOR SELECT USING (
    repository_id IN (
      SELECT r.id FROM repositories r
      JOIN workspaces w ON r.workspace_id = w.id
      WHERE w.user_id = auth.uid()
    )
  );
CREATE POLICY "Users can manage schemas for own repos" ON content_schemas
  FOR ALL USING (
    repository_id IN (
      SELECT r.id FROM repositories r
      JOIN workspaces w ON r.workspace_id = w.id
      WHERE w.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can view content for own schemas" ON content_entries
  FOR SELECT USING (
    schema_id IN (
      SELECT cs.id FROM content_schemas cs
      JOIN repositories r ON cs.repository_id = r.id
      JOIN workspaces w ON r.workspace_id = w.id
      WHERE w.user_id = auth.uid()
    )
  );
CREATE POLICY "Users can manage content for own schemas" ON content_entries
  FOR ALL USING (
    schema_id IN (
      SELECT cs.id FROM content_schemas cs
      JOIN repositories r ON cs.repository_id = r.id
      JOIN workspaces w ON r.workspace_id = w.id
      WHERE w.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can view deployments for own repos" ON deployments
  FOR SELECT USING (
    repository_id IN (
      SELECT r.id FROM repositories r
      JOIN workspaces w ON r.workspace_id = w.id
      WHERE w.user_id = auth.uid()
    )
  );
