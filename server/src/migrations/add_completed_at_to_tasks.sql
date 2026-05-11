-- Add completed_at timestamp to tasks table for productivity tracking
-- This field will be set when task status changes to 'completed'

ALTER TABLE tasks 
ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP;

-- Add index for faster date-range queries on completed_at
CREATE INDEX IF NOT EXISTS idx_tasks_completed_at ON tasks(completed_at);

-- Add composite index for completed_at + assigned_to for individual productivity queries
CREATE INDEX IF NOT EXISTS idx_tasks_completed_assigned ON tasks(completed_at, assigned_to);
