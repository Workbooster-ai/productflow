-- Enable UUID extension if needed, though using SERIAL/INTEGER for IDs based on prompt implication (simple IDs)
-- However, for a SaaS, UUIDs are better. But prompt constraints didn't specify. 
-- Schema says "id", let's use SERIAL for simplicity unless specified.
-- Prompt "103.14.121.15" suggests a specific environment.

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('founder', 'lead', 'developer', 'client')),
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS clients (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  contact_email VARCHAR(255),
  contact_phone VARCHAR(50),
  notes TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  start_date DATE,
  category VARCHAR(50) DEFAULT 'saas_standard' CHECK (category IN ('platform_base', 'platform_custom', 'saas_standard')),
  client_id INTEGER REFERENCES clients(id),
  status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'maintenance', 'closed')),
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS architectures (
  id SERIAL PRIMARY KEY,
  product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
  architecture_summary TEXT,
  modules TEXT,
  data_flow TEXT,
  integrations TEXT,
  status VARCHAR(50) DEFAULT 'draft' CHECK (status IN ('draft', 'approved')),
  approved_by INTEGER REFERENCES users(id),
  approved_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS requirements (
  id SERIAL PRIMARY KEY,
  product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  source VARCHAR(50) CHECK (source IN ('founder', 'client')),
  clarification_notes TEXT,
  final_requirement TEXT,
  status VARCHAR(50) DEFAULT 'draft' CHECK (status IN ('draft', 'clarified', 'approved')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS features (
  id SERIAL PRIMARY KEY,
  product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
  requirement_id INTEGER REFERENCES requirements(id),
  name VARCHAR(255) NOT NULL,
  business_goal TEXT,
  requires_client_demo BOOLEAN DEFAULT FALSE,
  status VARCHAR(50) DEFAULT 'planned' CHECK (status IN ('planned', 'in_dev', 'internal_review', 'founder_review', 'client_review', 'changes', 'closed')),
  owner_id INTEGER REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY,
  feature_id INTEGER REFERENCES features(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  task_type VARCHAR(50) CHECK (task_type IN ('requirement', 'design', 'dev', 'bug', 'change')),
  assigned_to INTEGER REFERENCES users(id),
  requirement TEXT,
  story_points INTEGER DEFAULT 1,
  status VARCHAR(50) DEFAULT 'not_started',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS demos (
  id SERIAL PRIMARY KEY,
  task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
  demo_link TEXT NOT NULL,
  demo_notes TEXT,
  reviewed_by INTEGER REFERENCES users(id),
  review_comments TEXT,
  approved BOOLEAN,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS client_feedback (
  id SERIAL PRIMARY KEY,
  feature_id INTEGER REFERENCES features(id) ON DELETE CASCADE,
  client_id INTEGER REFERENCES users(id),
  feedback_text TEXT NOT NULL,
  action_required VARCHAR(50) CHECK (action_required IN ('change', 'accept')),
  status VARCHAR(50) DEFAULT 'open' CHECK (status IN ('open', 'converted_to_task', 'accepted')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  entity_type VARCHAR(50),
  entity_id INTEGER,
  action VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
