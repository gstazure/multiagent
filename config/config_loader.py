import json
import os
from dotenv import load_dotenv

class ConfigLoader:
    def __init__(self, config_file_path='config/settings.json'):
        load_dotenv()  # Load environment variables from .env file
        self.config_file_path = config_file_path
        self.config = self._load_config()
        self.gemini_api_key = self._load_gemini_api_key()
        self.stocks_data = None

    def _load_config(self):
        if not os.path.exists(self.config_file_path):
            raise FileNotFoundError(f"Config file not found at {self.config_file_path}")
        with open(self.config_file_path, 'r') as f:
            return json.load(f)

    def get(self, key, default=None):
        return self.config.get(key, default)
    
    def get_config(self):
        return self.config

    def _load_gemini_api_key(self):
        api_key = os.getenv('GEMINI_API_KEY')
        if not api_key:
            raise ValueError("GEMINI_API_KEY environment variable not set.")
        return api_key

    def get_gemini_api_key(self):
        return self.gemini_api_key

    def get_model_settings(self, model_name):
        return self.config.get('models', {}).get(model_name, {})

    def load_stocks(self, stocks_file_path='config/stocks.json'):
        if not os.path.exists(stocks_file_path):
            raise FileNotFoundError(f"Stocks file not found at {stocks_file_path}")
        with open(stocks_file_path, 'r') as f:
            self.stocks_data = json.load(f).get('stocks', [])
            return self.stocks_data

    def get_stocks_by_sector(self, sector):
        if self.stocks_data is None:
            raise ValueError("Stocks data not loaded. Call load_stocks() first.")
        return [stock for stock in self.stocks_data if stock.get('sector') == sector]

    def get_all_stocks(self, stocks_data):
        return stocks_data