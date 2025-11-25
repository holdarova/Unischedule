from typing import List

from openai import OpenAI

client = OpenAI(
  base_url="https://openrouter.ai/api/v1",
  api_key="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",
)

def build_prompt(top_terms: List[str], course_names: List[str], existing_cluster_names: List[str]) -> str:
   
    examples = (
        "You are an expert in academic course classification and category naming.\n"
        "Task: Given a list of course names belonging to a category and several keywords extracted from their descriptions, "
        "generate a concise, meaningful English category name.\n\n"
        "Constraints:\n"
        "- Output only the category name.\n"
        "- Use Title Case (each major word capitalized).\n"
        "- 1–4 words, no punctuation or extra text.\n\n"
        "Examples:\n"
        "Course names: Introduction to Python, Data Analysis with Pandas, Advanced Numpy Techniques\n"
        "Top terms: python, pandas, dataframes, numpy, analysis\n"
        "Category name: Python Data Analysis\n\n"
        "Course names: Principles of Marketing, Branding Strategies, Consumer Behavior and Segmentation\n"
        "Top terms: marketing, branding, consumer, segmentation, strategy\n"
        "Category name: Marketing Strategy\n\n"
        "Course names: TCP/IP Protocols, Network Routing Fundamentals, Introduction to Computer Networks\n"
        "Top terms: networks, routing, tcp, ip, protocols\n"
        "Category name: Computer Networks\n\n"
        "Course names: Regression Analysis, Hypothesis Testing, Statistical Inference\n"
        "Top terms: statistics, regression, inference, hypothesis\n"
        "Category name: Statistical Inference\n\n"
        f"You CANNOT pick a name from this list: [{', '.join(existing_cluster_names)}]\n\n"
        f"Course names: {', '.join(course_names)}\n" 
        f"Top terms: {', '.join(top_terms)}\n"
        "Category name:"
    )
    return examples

def generate_cluster_name(top_terms: List[str], course_names: List[str], existing_cluster_names: List[str]) -> str:
    prompt = build_prompt(top_terms, course_names, existing_cluster_names)
    
    response = client.chat.completions.create(
        model="deepseek/deepseek-v3.2-exp",
        messages=[
            {"role": "system", "content": "You are a helpful assistant."},
            {"role": "user", "content": prompt}
        ],
        max_tokens=10,
        temperature=0.7,
    )
    
    category_name = response.choices[0].message.content.strip()
    return category_name


