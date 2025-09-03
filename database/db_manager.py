import sqlite3
import json
import os
from datetime import datetime
from typing import List, Dict, Optional, Tuple

class DatabaseManager:
    def __init__(self, db_path: str = "prompts.db"):
        self.db_path = db_path
        self.init_database()
    
    def init_database(self):
        """Initialize the database with schema and default data"""
        # Create database directory if it doesn't exist
        os.makedirs(os.path.dirname(os.path.abspath(self.db_path)), exist_ok=True)
        
        # Read and execute schema
        schema_path = os.path.join(os.path.dirname(__file__), 'schema.sql')
        with open(schema_path, 'r', encoding='utf-8') as f:
            schema_sql = f.read()
        
        with sqlite3.connect(self.db_path) as conn:
            conn.executescript(schema_sql)
            conn.commit()
    
    def get_connection(self):
        """Get database connection with row factory"""
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn
    
    # Agent CRUD operations
    def get_agents(self, active_only: bool = True) -> List[Dict]:
        """Get all agents"""
        with self.get_connection() as conn:
            query = "SELECT * FROM agents"
            if active_only:
                query += " WHERE is_active = 1"
            query += " ORDER BY name"
            
            cursor = conn.execute(query)
            return [dict(row) for row in cursor.fetchall()]
    
    def get_agent_by_id(self, agent_id: int) -> Optional[Dict]:
        """Get agent by ID"""
        with self.get_connection() as conn:
            cursor = conn.execute("SELECT * FROM agents WHERE id = ?", (agent_id,))
            row = cursor.fetchone()
            return dict(row) if row else None
    
    def get_agent_by_name(self, name: str) -> Optional[Dict]:
        """Get agent by name"""
        with self.get_connection() as conn:
            cursor = conn.execute("SELECT * FROM agents WHERE name = ?", (name,))
            row = cursor.fetchone()
            return dict(row) if row else None
    
    def create_agent(self, name: str, display_name: str, description: str = "") -> int:
        """Create new agent"""
        with self.get_connection() as conn:
            cursor = conn.execute(
                "INSERT INTO agents (name, display_name, description) VALUES (?, ?, ?)",
                (name, display_name, description)
            )
            conn.commit()
            return cursor.lastrowid
    
    def update_agent(self, agent_id: int, name: str = None, display_name: str = None, 
                    description: str = None, is_active: bool = None) -> bool:
        """Update agent"""
        updates = []
        params = []
        
        if name is not None:
            updates.append("name = ?")
            params.append(name)
        if display_name is not None:
            updates.append("display_name = ?")
            params.append(display_name)
        if description is not None:
            updates.append("description = ?")
            params.append(description)
        if is_active is not None:
            updates.append("is_active = ?")
            params.append(is_active)
        
        if not updates:
            return False
        
        params.append(agent_id)
        query = f"UPDATE agents SET {', '.join(updates)} WHERE id = ?"
        
        with self.get_connection() as conn:
            cursor = conn.execute(query, params)
            conn.commit()
            return cursor.rowcount > 0
    
    def delete_agent(self, agent_id: int) -> bool:
        """Delete agent (soft delete)"""
        return self.update_agent(agent_id, is_active=False)
    
    # Prompt CRUD operations
    def get_prompts(self, agent_id: int = None, active_only: bool = True) -> List[Dict]:
        """Get prompts, optionally filtered by agent"""
        with self.get_connection() as conn:
            query = """
                SELECT p.*, a.name as agent_name, a.display_name as agent_display_name
                FROM prompts p
                JOIN agents a ON p.agent_id = a.id
            """
            params = []
            
            conditions = []
            if agent_id:
                conditions.append("p.agent_id = ?")
                params.append(agent_id)
            if active_only:
                conditions.append("p.is_active = 1")
            
            if conditions:
                query += " WHERE " + " AND ".join(conditions)
            
            query += " ORDER BY a.name, p.name, p.version DESC"
            
            cursor = conn.execute(query, params)
            return [dict(row) for row in cursor.fetchall()]
    
    def get_prompt_by_id(self, prompt_id: int) -> Optional[Dict]:
        """Get prompt by ID"""
        with self.get_connection() as conn:
            query = """
                SELECT p.*, a.name as agent_name, a.display_name as agent_display_name
                FROM prompts p
                JOIN agents a ON p.agent_id = a.id
                WHERE p.id = ?
            """
            cursor = conn.execute(query, (prompt_id,))
            row = cursor.fetchone()
            return dict(row) if row else None
    
    def get_latest_prompt(self, agent_name: str) -> Optional[Dict]:
        """Get latest active prompt for an agent"""
        with self.get_connection() as conn:
            query = """
                SELECT p.*, a.name as agent_name, a.display_name as agent_display_name
                FROM prompts p
                JOIN agents a ON p.agent_id = a.id
                WHERE a.name = ? AND p.is_active = 1
                ORDER BY p.version DESC
                LIMIT 1
            """
            cursor = conn.execute(query, (agent_name,))
            row = cursor.fetchone()
            return dict(row) if row else None
    
    def create_prompt(self, agent_id: int, name: str, content: str, version: int = 1) -> int:
        """Create new prompt"""
        with self.get_connection() as conn:
            cursor = conn.execute(
                "INSERT INTO prompts (agent_id, name, content, version) VALUES (?, ?, ?, ?)",
                (agent_id, name, content, version)
            )
            conn.commit()
            return cursor.lastrowid
    
    def update_prompt(self, prompt_id: int, name: str = None, content: str = None, 
                     is_active: bool = None) -> bool:
        """Update prompt"""
        updates = []
        params = []
        
        if name is not None:
            updates.append("name = ?")
            params.append(name)
        if content is not None:
            updates.append("content = ?")
            params.append(content)
        if is_active is not None:
            updates.append("is_active = ?")
            params.append(is_active)
        
        if not updates:
            return False
        
        params.append(prompt_id)
        query = f"UPDATE prompts SET {', '.join(updates)} WHERE id = ?"
        
        with self.get_connection() as conn:
            cursor = conn.execute(query, params)
            conn.commit()
            return cursor.rowcount > 0
    
    def delete_prompt(self, prompt_id: int) -> bool:
        """Delete prompt (soft delete)"""
        return self.update_prompt(prompt_id, is_active=False)
    
    def create_prompt_version(self, agent_id: int, name: str, content: str) -> int:
        """Create new version of existing prompt"""
        with self.get_connection() as conn:
            # Get latest version number
            cursor = conn.execute(
                "SELECT MAX(version) FROM prompts WHERE agent_id = ? AND name = ?",
                (agent_id, name)
            )
            max_version = cursor.fetchone()[0] or 0
            new_version = max_version + 1
            
            # Create new version
            cursor = conn.execute(
                "INSERT INTO prompts (agent_id, name, content, version) VALUES (?, ?, ?, ?)",
                (agent_id, name, content, new_version)
            )
            conn.commit()
            return cursor.lastrowid
    
    # Voice configuration operations
    def get_voice_configs(self, active_only: bool = True) -> List[Dict]:
        """Get voice configurations"""
        with self.get_connection() as conn:
            query = "SELECT * FROM voice_configs"
            if active_only:
                query += " WHERE is_active = 1"
            query += " ORDER BY voice_name"
            
            cursor = conn.execute(query)
            configs = []
            for row in cursor.fetchall():
                config = dict(row)
                config['config_data'] = json.loads(config['config_data'])
                configs.append(config)
            return configs
    
    def get_voice_config(self, voice_name: str) -> Optional[Dict]:
        """Get voice configuration by name"""
        with self.get_connection() as conn:
            cursor = conn.execute(
                "SELECT * FROM voice_configs WHERE voice_name = ? AND is_active = 1",
                (voice_name,)
            )
            row = cursor.fetchone()
            if row:
                config = dict(row)
                config['config_data'] = json.loads(config['config_data'])
                return config
            return None
    
    def update_voice_config(self, voice_name: str, config_data: Dict) -> bool:
        """Update voice configuration"""
        with self.get_connection() as conn:
            cursor = conn.execute(
                "UPDATE voice_configs SET config_data = ? WHERE voice_name = ?",
                (json.dumps(config_data), voice_name)
            )
            conn.commit()
            return cursor.rowcount > 0
    
    # Migration and data import
    def import_existing_prompts(self, prompts_dir: str):
        """Import existing prompt files into database"""
        prompt_files = {
            'agent_a_news_finder': 'agent_a_news_finder.txt',
            'agent_b_content_strategist': 'agent_b_content_strategist.txt',
            'agent_c_post_writer': 'agent_c_post_writer.txt'
        }
        
        for agent_name, filename in prompt_files.items():
            file_path = os.path.join(prompts_dir, filename)
            if os.path.exists(file_path):
                with open(file_path, 'r', encoding='utf-8') as f:
                    content = f.read()
                
                agent = self.get_agent_by_name(agent_name)
                if agent:
                    # Check if prompt already exists
                    existing = self.get_latest_prompt(agent_name)
                    if not existing:
                        self.create_prompt(agent['id'], 'default', content)
                        print(f"Imported prompt for {agent_name}")
                    else:
                        print(f"Prompt for {agent_name} already exists")
    
    def export_prompts_to_files(self, output_dir: str):
        """Export database prompts back to text files"""
        os.makedirs(output_dir, exist_ok=True)
        
        agents = self.get_agents()
        for agent in agents:
            prompt = self.get_latest_prompt(agent['name'])
            if prompt:
                filename = f"{agent['name']}.txt"
                file_path = os.path.join(output_dir, filename)
                with open(file_path, 'w', encoding='utf-8') as f:
                    f.write(prompt['content'])
                print(f"Exported {filename}")