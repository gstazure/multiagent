import os
from datetime import datetime

def save_individual_post_to_html(stock_symbol: str, content: str):
    """
    Saves individual blog posts to HTML files.
    Filename format: {stock_symbol}_{date}_{timestamp}.html
    """
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"{stock_symbol}_{timestamp}.html"
    filepath = os.path.join("outputs", filename)
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"Saved individual post for {stock_symbol} to {filepath}")

def save_batch_summary_log(summary_data: dict):
    """
    Saves batch processing summary/log to a JSON file.
    """
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"batch_summary_{timestamp}.json"
    filepath = os.path.join("outputs", filename)
    with open(filepath, "w", encoding="utf-8") as f:
        import json
        json.dump(summary_data, f, indent=4)
    print(f"Saved batch summary to {filepath}")

def create_daily_summary(processed_stocks_data: list):
    """
    Creates a daily summary of processed stocks.
    """
    today = datetime.now().strftime("%Y%m%d")
    filename = f"daily_summary_{today}.json"
    filepath = os.path.join("outputs", filename)
    with open(filepath, "w", encoding="utf-8") as f:
        import json
        json.dump(processed_stocks_data, f, indent=4)
    print(f"Created daily summary to {filepath}")