-- Database schema for storing agent prompts
-- SQLite database for prompt management system

-- Table for storing agent information
CREATE TABLE IF NOT EXISTS agents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE,
    display_name VARCHAR(100) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table for storing prompt templates
CREATE TABLE IF NOT EXISTS prompts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_id INTEGER NOT NULL,
    name VARCHAR(100) NOT NULL,
    content TEXT NOT NULL,
    version INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE,
    UNIQUE(agent_id, name, version)
);

-- Table for storing variety pools (voice configurations)
CREATE TABLE IF NOT EXISTS voice_configs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    voice_name VARCHAR(50) NOT NULL UNIQUE,
    config_data TEXT NOT NULL, -- JSON data
    is_active BOOLEAN DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table for prompt variables/placeholders
CREATE TABLE IF NOT EXISTS prompt_variables (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prompt_id INTEGER NOT NULL,
    variable_name VARCHAR(50) NOT NULL,
    variable_type VARCHAR(20) DEFAULT 'string', -- string, number, boolean, json
    default_value TEXT,
    description TEXT,
    is_required BOOLEAN DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (prompt_id) REFERENCES prompts(id) ON DELETE CASCADE
);

-- Insert default agents
INSERT OR IGNORE INTO agents (name, display_name, description) VALUES 
('agent_a_news_finder', 'News Finder Agent', 'Searches for recent news and developments about stocks'),
('agent_b_content_strategist', 'Content Strategist Agent', 'Determines content angle and tone for blog posts'),
('agent_c_post_writer', 'Post Writer Agent', 'Writes natural-sounding forum posts in HTML format');

-- Insert default voice configuration
INSERT OR IGNORE INTO voice_configs (voice_name, config_data) VALUES 
('sector_specialist', '{
  "opening_lines": [
    "Been tracking the banking space closely and {stock_name}''s recent move caught my attention...",
    "Something interesting happening with {stock_name} that fellow banking watchers should know about...",
    "The banking sector data I''m seeing shows {stock_name} standing out for a specific reason...",
    "As someone who follows banking stocks religiously, {stock_name}''s development today is noteworthy...",
    "Banking sector trends are shifting, and {stock_name} is a perfect example of what I''m seeing...",
    "{stock_name} is doing something that aligns with a broader banking pattern I''ve been observing...",
    "My banking sector analysis today brings me to {stock_name} and some interesting developments...",
    "Fellow banking enthusiasts, {stock_name} just made a move that fits perfectly with my sector thesis..."
  ],
  "analysis_approaches": [
    "comparative_sector",
    "historical_pattern",
    "regulatory_impact",
    "business_fundamentals",
    "market_positioning",
    "risk_assessment"
  ],
  "conclusion_styles": [
    "question_for_discussion",
    "bold_prediction",
    "cautious_observation",
    "actionable_insight",
    "pattern_continuation"
  ]
}');

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_prompts_agent_id ON prompts(agent_id);
CREATE INDEX IF NOT EXISTS idx_prompts_active ON prompts(is_active);
CREATE INDEX IF NOT EXISTS idx_prompt_variables_prompt_id ON prompt_variables(prompt_id);
CREATE INDEX IF NOT EXISTS idx_agents_active ON agents(is_active);

-- Create triggers for updating timestamps
CREATE TRIGGER IF NOT EXISTS update_agents_timestamp 
    AFTER UPDATE ON agents
    BEGIN
        UPDATE agents SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

CREATE TRIGGER IF NOT EXISTS update_prompts_timestamp 
    AFTER UPDATE ON prompts
    BEGIN
        UPDATE prompts SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

CREATE TRIGGER IF NOT EXISTS update_voice_configs_timestamp 
    AFTER UPDATE ON voice_configs
    BEGIN
        UPDATE voice_configs SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;