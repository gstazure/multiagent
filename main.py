import os
from config.config_loader import ConfigLoader
from logs.setup import setup_logging
from models.model_factory import model_factory
from prompts.prompt_manager import PromptManager
import os
from config.config_loader import ConfigLoader
from logs.setup import setup_logging
from models.model_factory import model_factory
from agents.batch_processor import process_stocks_batch
from outputs.result_handler import save_individual_post_to_html, save_batch_summary_log, create_daily_summary

# Set up logging
setup_logging()

# Load configuration
config_path = os.path.join(os.path.dirname(__file__), 'config', 'settings.json')
config_loader = ConfigLoader(config_path)
config = config_loader.get_config()

print("Loaded Configuration:")
for key, value in config.items():
    print(f"  {key}: {value}")

# Create a model instance (example: Gemini)
# You would typically get the model type from your config
model_type = config.get('default_model', 'gemini') # Assuming 'default_model' in settings.json
model_instance = model_factory(model_type, config_loader)

print(f"\nCreated model instance: {model_instance.__class__.__name__}")

# Initialize PromptManager
prompt_manager = PromptManager('prompts')

# Placeholder functions for agents
def agent_one_task(stock, model_instance):
    print(f"Agent One (News Finder) is performing its task for {stock.get('symbol')}...")
    try:
        prompt = prompt_manager.get_prompt(
            'agent_a_news_finder.txt',
            stock_name=stock.get('name'),
            stock_symbol=stock.get('symbol')
        )
        response_content = model_instance.generate_response(prompt)
        return {
            'status': 'success',
            'content': response_content
        }
    except Exception as e:
        print(f"Error in Agent One for {stock.get('symbol')}: {e}")
        return {'status': 'failure', 'content': str(e)}

def agent_two_task(stock, model_instance, agent_one_output):
    from agents.variety_manager import VarietyManager
    variety_manager = VarietyManager()
    variety_components = variety_manager.get_unique_combination()
    print(f"Agent Two (Content Strategist) is performing its task for {stock.get('symbol')}...")
    if agent_one_output['status'] == 'failure':
        return {'status': 'failure', 'content': 'Agent One failed'}
    try:
        prompt = prompt_manager.get_prompt(
            'agent_b_content_strategist.txt',
            stock_name=stock.get('name'),
            stock_symbol=stock.get('symbol'),
            agent_one_output=agent_one_output['content'],
            analysis_approach=variety_components['analysis_approach'],
            conclusion_style=variety_components['conclusion_style']
        )
        response_content = model_instance.generate_response(prompt)
        return {'status': 'success', 'content': response_content}
    except Exception as e:
        print(f"Error in Agent Two for {stock.get('symbol')}: {e}")
        return {'status': 'failure', 'content': str(e)}

def agent_three_task(stock, model_instance, agent_one_output, agent_two_output):
    print(f"Agent Three (Post Writer) is performing its task for {stock.get('symbol')}...")
    if agent_one_output['status'] == 'failure' or agent_two_output['status'] == 'failure':
        return {'status': 'failure', 'content': 'Previous agent failed'}
    try:
        prompt = prompt_manager.get_prompt(
            'agent_c_post_writer.txt',
            stock_name=stock.get('name'),
            stock_symbol=stock.get('symbol'),
            agent_one_output=agent_one_output['content'],
            agent_two_output=agent_two_output['content']
        )
        response_content = model_instance.generate_response(prompt)
        return {'status': 'success', 'content': response_content}
    except Exception as e:
        print(f"Error in Agent Three for {stock.get('symbol')}: {e}")
        return {'status': 'failure', 'content': str(e)}

if __name__ == "__main__":
    print("\nStarting agent tasks...")

    # Load stocks from config/stocks.json
    stocks_file_path = os.path.join(os.path.dirname(__file__), 'config', 'stocks.json')
    config_loader.load_stocks(stocks_file_path)

    # Get banking stocks (assuming 'banking' is a sector in your stocks.json)
    banking_stocks = config_loader.get_stocks_by_sector('banking')

    if banking_stocks:
        print(f"Processing {len(banking_stocks)} banking stocks...")
        all_results = process_stocks_batch(banking_stocks, model_instance, agent_one_task, agent_two_task, agent_three_task)
        print("\nBatch processing complete. Results:")

        successful_count = 0
        failed_count = 0
        processed_stocks_data = []

        for result in all_results:
            if result['status'] == 'success':
                successful_count += 1
                stock_symbol = result['stock']['symbol']
                # Assuming the 'content' for HTML saving is part of the result or can be constructed
                # For now, let's use a placeholder or a simplified version of the result
                html_content = f"<h1>Processing Results for {stock_symbol}</h1><pre>{result}</pre>"
                save_individual_post_to_html(stock_symbol, html_content)
                processed_stocks_data.append(result['stock'])
            else:
                failed_count += 1

        summary = {
            "total_processed": len(banking_stocks),
            "successful": successful_count,
            "failed": failed_count,
            "details": all_results
        }
        save_batch_summary_log(summary)
        create_daily_summary(processed_stocks_data)

        print(f"\nSummary of Batch Processing:")
        print(f"  Total Stocks Processed: {summary['total_processed']}")
        print(f"  Successfully Processed: {summary['successful']}")
        print(f"  Failed to Process: {summary['failed']}")
    else:
        print("No banking stocks to process.")