import logging

logger = logging.getLogger(__name__)

def process_stocks_batch(stocks, model_instance, agent_one_func, agent_two_func, agent_three_func):
    results = []
    for stock in stocks:
        stock_symbol = stock.get('symbol', 'UNKNOWN')
        logger.info(f"Processing stock: {stock_symbol}")
        try:
            # Call agent functions for each stock
            result_one = agent_one_func(stock, model_instance)
            result_two = agent_two_func(stock, model_instance, result_one)
            result_three = agent_three_func(stock, model_instance, result_one, result_two)

            results.append({
                'status': 'success',
                'stock': stock,
                'agent_one_result': result_one,
                'agent_two_result': result_two,
                'agent_three_result': result_three
            })
            logger.info(f"Successfully processed stock: {stock_symbol}")
        except Exception as e:
            logger.error(f"Error processing stock {stock_symbol}: {e}")
            results.append({
                'status': 'failure',
                'stock': stock,
                'error': str(e)
            })
    return results