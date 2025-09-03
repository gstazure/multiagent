import logging
from logging.handlers import TimedRotatingFileHandler
import os

def setup_logging(log_dir='logs', log_file='app.log', level=logging.INFO):
    if not os.path.exists(log_dir):
        os.makedirs(log_dir)

    log_path = os.path.join(log_dir, log_file)

    # Create logger
    logger = logging.getLogger(__name__)
    logger.setLevel(level)

    # Create formatter
    formatter = logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s')

    # Console handler
    console_handler = logging.StreamHandler()
    console_handler.setFormatter(formatter)
    logger.addHandler(console_handler)

    # File handler (daily rotation)
    file_handler = TimedRotatingFileHandler(log_path, when='midnight', interval=1, backupCount=7)
    file_handler.setFormatter(formatter)
    logger.addHandler(file_handler)

    return logger