from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import sys
import json
from datetime import datetime

# Add parent directory to path to import database manager
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database.db_manager import DatabaseManager

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend access

# Initialize database
db_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'database', 'prompts.db')
db = DatabaseManager(db_path)

# Error handler
@app.errorhandler(Exception)
def handle_error(error):
    return jsonify({
        'error': str(error),
        'type': type(error).__name__
    }), 500

# Health check
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'timestamp': datetime.now().isoformat()})

# Agent endpoints
@app.route('/api/agents', methods=['GET'])
def get_agents():
    """Get all agents"""
    active_only = request.args.get('active_only', 'true').lower() == 'true'
    agents = db.get_agents(active_only=active_only)
    return jsonify(agents)

@app.route('/api/agents/<int:agent_id>', methods=['GET'])
def get_agent(agent_id):
    """Get agent by ID"""
    agent = db.get_agent_by_id(agent_id)
    if not agent:
        return jsonify({'error': 'Agent not found'}), 404
    return jsonify(agent)

@app.route('/api/agents', methods=['POST'])
def create_agent():
    """Create new agent"""
    data = request.get_json()
    
    if not data or 'name' not in data or 'display_name' not in data:
        return jsonify({'error': 'Name and display_name are required'}), 400
    
    try:
        agent_id = db.create_agent(
            name=data['name'],
            display_name=data['display_name'],
            description=data.get('description', '')
        )
        
        agent = db.get_agent_by_id(agent_id)
        return jsonify(agent), 201
    
    except Exception as e:
        return jsonify({'error': f'Failed to create agent: {str(e)}'}), 400

@app.route('/api/agents/<int:agent_id>', methods=['PUT'])
def update_agent(agent_id):
    """Update agent"""
    data = request.get_json()
    
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    success = db.update_agent(
        agent_id=agent_id,
        name=data.get('name'),
        display_name=data.get('display_name'),
        description=data.get('description'),
        is_active=data.get('is_active')
    )
    
    if not success:
        return jsonify({'error': 'Agent not found or no changes made'}), 404
    
    agent = db.get_agent_by_id(agent_id)
    return jsonify(agent)

@app.route('/api/agents/<int:agent_id>', methods=['DELETE'])
def delete_agent(agent_id):
    """Delete agent (soft delete)"""
    success = db.delete_agent(agent_id)
    
    if not success:
        return jsonify({'error': 'Agent not found'}), 404
    
    return jsonify({'message': 'Agent deleted successfully'})

# Prompt endpoints
@app.route('/api/prompts', methods=['GET'])
def get_prompts():
    """Get prompts, optionally filtered by agent"""
    agent_id = request.args.get('agent_id', type=int)
    active_only = request.args.get('active_only', 'true').lower() == 'true'
    
    prompts = db.get_prompts(agent_id=agent_id, active_only=active_only)
    return jsonify(prompts)

@app.route('/api/prompts/<int:prompt_id>', methods=['GET'])
def get_prompt(prompt_id):
    """Get prompt by ID"""
    prompt = db.get_prompt_by_id(prompt_id)
    if not prompt:
        return jsonify({'error': 'Prompt not found'}), 404
    return jsonify(prompt)

@app.route('/api/prompts/latest/<agent_name>', methods=['GET'])
def get_latest_prompt(agent_name):
    """Get latest prompt for an agent"""
    prompt = db.get_latest_prompt(agent_name)
    if not prompt:
        return jsonify({'error': 'Prompt not found'}), 404
    return jsonify(prompt)

@app.route('/api/prompts', methods=['POST'])
def create_prompt():
    """Create new prompt"""
    data = request.get_json()
    
    required_fields = ['agent_id', 'name', 'content']
    if not data or not all(field in data for field in required_fields):
        return jsonify({'error': f'Required fields: {required_fields}'}), 400
    
    try:
        prompt_id = db.create_prompt(
            agent_id=data['agent_id'],
            name=data['name'],
            content=data['content'],
            version=data.get('version', 1)
        )
        
        prompt = db.get_prompt_by_id(prompt_id)
        return jsonify(prompt), 201
    
    except Exception as e:
        return jsonify({'error': f'Failed to create prompt: {str(e)}'}), 400

@app.route('/api/prompts/<int:prompt_id>', methods=['PUT'])
def update_prompt(prompt_id):
    """Update prompt"""
    data = request.get_json()
    
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    success = db.update_prompt(
        prompt_id=prompt_id,
        name=data.get('name'),
        content=data.get('content'),
        is_active=data.get('is_active')
    )
    
    if not success:
        return jsonify({'error': 'Prompt not found or no changes made'}), 404
    
    prompt = db.get_prompt_by_id(prompt_id)
    return jsonify(prompt)

@app.route('/api/prompts/<int:prompt_id>', methods=['DELETE'])
def delete_prompt(prompt_id):
    """Delete prompt (soft delete)"""
    success = db.delete_prompt(prompt_id)
    
    if not success:
        return jsonify({'error': 'Prompt not found'}), 404
    
    return jsonify({'message': 'Prompt deleted successfully'})

@app.route('/api/prompts/<int:agent_id>/version', methods=['POST'])
def create_prompt_version(agent_id):
    """Create new version of existing prompt"""
    data = request.get_json()
    
    required_fields = ['name', 'content']
    if not data or not all(field in data for field in required_fields):
        return jsonify({'error': f'Required fields: {required_fields}'}), 400
    
    try:
        prompt_id = db.create_prompt_version(
            agent_id=agent_id,
            name=data['name'],
            content=data['content']
        )
        
        prompt = db.get_prompt_by_id(prompt_id)
        return jsonify(prompt), 201
    
    except Exception as e:
        return jsonify({'error': f'Failed to create prompt version: {str(e)}'}), 400

# Voice configuration endpoints
@app.route('/api/voice-configs', methods=['GET'])
def get_voice_configs():
    """Get voice configurations"""
    active_only = request.args.get('active_only', 'true').lower() == 'true'
    configs = db.get_voice_configs(active_only=active_only)
    return jsonify(configs)

@app.route('/api/voice-configs/<voice_name>', methods=['GET'])
def get_voice_config(voice_name):
    """Get voice configuration by name"""
    config = db.get_voice_config(voice_name)
    if not config:
        return jsonify({'error': 'Voice configuration not found'}), 404
    return jsonify(config)

@app.route('/api/voice-configs/<voice_name>', methods=['PUT'])
def update_voice_config(voice_name):
    """Update voice configuration"""
    data = request.get_json()
    
    if not data or 'config_data' not in data:
        return jsonify({'error': 'config_data is required'}), 400
    
    success = db.update_voice_config(voice_name, data['config_data'])
    
    if not success:
        return jsonify({'error': 'Voice configuration not found'}), 404
    
    config = db.get_voice_config(voice_name)
    return jsonify(config)

# Data management endpoints
@app.route('/api/import-prompts', methods=['POST'])
def import_prompts():
    """Import existing prompt files into database"""
    data = request.get_json()
    prompts_dir = data.get('prompts_dir') if data else None
    
    if not prompts_dir:
        # Use default prompts directory
        prompts_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'prompts')
    
    try:
        db.import_existing_prompts(prompts_dir)
        return jsonify({'message': 'Prompts imported successfully'})
    except Exception as e:
        return jsonify({'error': f'Failed to import prompts: {str(e)}'}), 500

@app.route('/api/export-prompts', methods=['POST'])
def export_prompts():
    """Export database prompts to text files"""
    data = request.get_json()
    output_dir = data.get('output_dir') if data else None
    
    if not output_dir:
        # Use default export directory
        output_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'exported_prompts')
    
    try:
        db.export_prompts_to_files(output_dir)
        return jsonify({'message': f'Prompts exported to {output_dir}'})
    except Exception as e:
        return jsonify({'error': f'Failed to export prompts: {str(e)}'}), 500

# Statistics endpoint
@app.route('/api/stats', methods=['GET'])
def get_stats():
    """Get database statistics"""
    agents = db.get_agents(active_only=False)
    prompts = db.get_prompts(active_only=False)
    voice_configs = db.get_voice_configs(active_only=False)
    
    stats = {
        'agents': {
            'total': len(agents),
            'active': len([a for a in agents if a['is_active']])
        },
        'prompts': {
            'total': len(prompts),
            'active': len([p for p in prompts if p['is_active']])
        },
        'voice_configs': {
            'total': len(voice_configs),
            'active': len([v for v in voice_configs if v['is_active']])
        }
    }
    
    return jsonify(stats)

if __name__ == '__main__':
    # Import existing prompts on startup
    try:
        prompts_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'prompts')
        db.import_existing_prompts(prompts_dir)
        print("Existing prompts imported successfully")
    except Exception as e:
        print(f"Warning: Failed to import existing prompts: {e}")
    
    app.run(debug=True, host='0.0.0.0', port=5000)