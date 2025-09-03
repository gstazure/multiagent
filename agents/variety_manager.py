import random
import json
import os
from collections import deque

class VarietyManager:
    def __init__(self, history_size=10):
        self.variety_pools = {}
        self.history = deque(maxlen=history_size)
        self._load_variety_pools()

    def _load_variety_pools(self):
        current_dir = os.path.dirname(__file__)
        variety_pools_path = os.path.abspath(os.path.join(current_dir, '..', 'prompts', 'variety_pools.json'))

        if not os.path.exists(variety_pools_path):
            print(f"Warning: variety_pools.json not found at {variety_pools_path}")
            return

        try:
            with open(variety_pools_path, 'r') as f:
                self.variety_pools = json.load(f)
        except Exception as e:
            print(f"Error loading variety pools: {e}")

    def get_unique_combination(self, voice='sector_specialist'):
        voice_pools = self.variety_pools.get(voice, {})
        
        opening_lines = voice_pools.get('opening_lines', [])
        analysis_approaches = voice_pools.get('analysis_approaches', [])
        conclusion_styles = voice_pools.get('conclusion_styles', [])
        
        if not opening_lines or not analysis_approaches or not conclusion_styles:
            print(f"Warning: Empty pools for voice '{voice}'")
            return {
                'opening_line': 'Default opening line',
                'analysis_approach': 'comparative_sector',
                'conclusion_style': 'cautious_observation'
            }
        
        components = (
            random.choice(opening_lines),
            random.choice(analysis_approaches),
            random.choice(conclusion_styles)
        )

        if components not in self.history:
            self.history.append(components)
            return {
                'opening_line': components[0],
                'analysis_approach': components[1],
                'conclusion_style': components[2]
            }
        return self.get_unique_combination(voice)