import os
import json
import sys

# Add database directory to path
sys.path.append(os.path.join(os.path.dirname(os.path.dirname(__file__)), 'database'))
from db_manager import DatabaseManager

class PromptManager:
    def __init__(self, prompts_dir=None, use_database=True):
        self.prompts_dir = prompts_dir
        self.use_database = use_database
        
        if self.use_database:
            # Initialize database manager
            db_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'database', 'prompts.db')
            self.db = DatabaseManager(db_path)
            
            # Import existing prompts if database is empty
            if prompts_dir and os.path.exists(prompts_dir):
                try:
                    self.db.import_existing_prompts(prompts_dir)
                except Exception as e:
                    print(f"Warning: Failed to import prompts: {e}")
        
        # Load variety pools (from database or file)
        self.variety_pools = self._load_variety_pools()

    def load_prompt(self, prompt_name):
        """Load prompt from database or file"""
        if self.use_database:
            # Load from database
            prompt_data = self.db.get_latest_prompt(prompt_name)
            if prompt_data:
                return prompt_data['content']
            else:
                raise FileNotFoundError(f"Prompt not found in database: {prompt_name}")
        else:
            # Fallback to file system
            file_path = os.path.join(self.prompts_dir, f"{prompt_name}.txt")
            if not os.path.exists(file_path):
                raise FileNotFoundError(f"Prompt file not found: {file_path}")
            with open(file_path, 'r', encoding='utf-8') as f:
                return f.read()

    def substitute_variables(self, template, variables):
        """Substitute variables in template"""
        for key, value in variables.items():
            template = template.replace(f"{{{key}}}", str(value))
        return template

    def _load_variety_pools(self):
        """Load variety pools from database or file"""
        if self.use_database:
            try:
                # Load from database
                voice_configs = self.db.get_voice_configs()
                variety_pools = {}
                for config in voice_configs:
                    variety_pools[config['voice_name']] = config['config_data']
                return variety_pools
            except Exception as e:
                print(f"Warning: Failed to load voice configs from database: {e}")
                return {}
        else:
            # Fallback to file system
            if not self.prompts_dir:
                return {}
            file_path = os.path.join(self.prompts_dir, "variety_pools.json")
            if not os.path.exists(file_path):
                print(f"Warning: Variety pools file not found at {file_path}")
                return {}
            with open(file_path, 'r', encoding='utf-8') as f:
                return json.load(f)

    def get_variety_pool(self, voice, pool_type):
        """Get variety pool for voice and pool type"""
        return self.variety_pools.get(voice, {}).get(pool_type, [])

    def get_prompt(self, agent_name, stock_data=None, config=None, **kwargs):
        """Get processed prompt with variables substituted"""
        # Base prompt name - remove .txt extension if present
        prompt_name = agent_name.replace('.txt', '')

        template = self.load_prompt(prompt_name)
        
        variables = {}
        if stock_data:
            variables['stock_symbol'] = stock_data.get('symbol', '')
            variables['stock_name'] = stock_data.get('name', '')
        
        # Add other variables from config if needed
        variables.update(kwargs)

        return self.substitute_variables(template, variables)
    
    # New database-specific methods
    def create_prompt(self, agent_name, name, content):
        """Create new prompt in database"""
        if not self.use_database:
            raise RuntimeError("Database not enabled")
        
        agent = self.db.get_agent_by_name(agent_name)
        if not agent:
            raise ValueError(f"Agent not found: {agent_name}")
        
        return self.db.create_prompt(agent['id'], name, content)
    
    def update_prompt(self, prompt_id, **kwargs):
        """Update existing prompt in database"""
        if not self.use_database:
            raise RuntimeError("Database not enabled")
        
        return self.db.update_prompt(prompt_id, **kwargs)
    
    def get_all_prompts(self, agent_name=None):
        """Get all prompts, optionally filtered by agent"""
        if not self.use_database:
            raise RuntimeError("Database not enabled")
        
        agent_id = None
        if agent_name:
            agent = self.db.get_agent_by_name(agent_name)
            if agent:
                agent_id = agent['id']
        
        return self.db.get_prompts(agent_id=agent_id)
    
    def get_agents(self):
        """Get all agents"""
        if not self.use_database:
            raise RuntimeError("Database not enabled")
        
        return self.db.get_agents()