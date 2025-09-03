from abc import ABC, abstractmethod
import os
import google.generativeai as genai

class LLMModel(ABC):
    @abstractmethod
    def generate_response(self, prompt: str, **kwargs) -> str:
        pass

class GeminiModel(LLMModel):
    def __init__(self, config_loader):
        self.config_loader = config_loader
        api_key = self.config_loader.get_gemini_api_key()
        genai.configure(api_key=api_key)
        model_name = self.config_loader.get_model_settings('gemini')['model']
        self.model = genai.GenerativeModel(model_name)

    def generate_response(self, prompt: str, **kwargs) -> str:
        import time
        from google.api_core import exceptions

        max_retries = 5
        initial_delay = 1  # seconds

        for attempt in range(max_retries):
            try:
                response = self.model.generate_content(prompt)
                return response.text
            except exceptions.ResourceExhausted as e:
                # Rate limit exceeded
                delay = initial_delay * (2 ** attempt)
                print(f"Rate limit exceeded. Retrying in {delay} seconds... (Attempt {attempt + 1}/{max_retries})")
                time.sleep(delay)
            except exceptions.ServiceUnavailable as e:
                # Service unavailable, transient error
                delay = initial_delay * (2 ** attempt)
                print(f"Service unavailable. Retrying in {delay} seconds... (Attempt {attempt + 1}/{max_retries})")
                time.sleep(delay)
            except exceptions.InternalServerError as e:
                # Internal server error, transient error
                delay = initial_delay * (2 ** attempt)
                print(f"Internal server error. Retrying in {delay} seconds... (Attempt {attempt + 1}/{max_retries})")
                time.sleep(delay)
            except Exception as e:
                # Catch any other unexpected errors
                print(f"An unexpected error occurred: {e}")
                return f"Error: Could not generate response from Gemini API. {e}"

        print(f"Failed to generate response after {max_retries} attempts due to API errors.")
        return "Error: Failed to generate response from Gemini API after multiple retries."

class OpenAIModel(LLMModel):
    def generate_response(self, prompt: str, **kwargs) -> str:
        # Placeholder for OpenAI API call
        return f"OpenAI response to: {prompt}"

class ClaudeModel(LLMModel):
    def generate_response(self, prompt: str, **kwargs) -> str:
        # Placeholder for Claude API call
        return f"Claude response to: {prompt}"

def model_factory(model_name: str, config_loader) -> LLMModel:
    if model_name == 'gemini':
        return GeminiModel(config_loader)
    elif model_name == 'openai':
        return OpenAIModel()
    elif model_name == 'claude':
        return ClaudeModel()
    else:
        raise ValueError(f"Unknown model: {model_name}")