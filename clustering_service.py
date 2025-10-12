from sklearn.cluster import KMeans
import mysql.connector
import pandas as pd
import matplotlib.pyplot as plt
import re
import nltk
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from sentence_transformers import SentenceTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
import html
from bs4 import BeautifulSoup
import wordninja
from cluster_name_generator import generate_cluster_name
import numpy as np
import torch
import random

def set_seed(seed=42):
    np.random.seed(seed)
    torch.manual_seed(seed)
    random.seed(seed)
    torch.cuda.manual_seed_all(seed)
    torch.backends.cudnn.deterministic = True
    torch.backends.cudnn.benchmark = False


DB_CONFIG = {
    "host": "127.0.0.1",  # localhost because Python runs on host
    "port": 3306,
    "user": "appuser",
    "password": "apppass",
    "database": "coursesdb",
}

#Get data from database
def fetch_data_from_db():
    connection = mysql.connector.connect(**DB_CONFIG)
    df = pd.read_sql('SELECT DISTINCT short_course_code, name_english, description_english FROM courses',con=connection)
    connection.commit()
    return df

nltk.download('stopwords')
nltk.download('wordnet')

stop_words = set(stopwords.words('english'))
lemmatizer = WordNetLemmatizer()

def preprocess(text):

    text = html.unescape(text)
    text = BeautifulSoup(text, "html.parser").get_text(separator=" ")

    text = wordninja.split(text)
    text = " ".join(text)
    text = text.replace('\n', ' ').replace('\r', ' ').replace('\t', ' ')
    text = re.sub(r'\.\s*', ' ', text)  
    
    text = re.sub(r'<[^>]+>', ' ', text)

    text = re.sub(r'[^a-zA-Z]', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()

    tokens = [lemmatizer.lemmatize(w) for w in text.lower().split() if w not in stop_words]
    
    return " ".join(tokens)


def cluster_courses(n_clusters=50):
    df = fetch_data_from_db()

    df['clean_description'] = (
    df['name_english'].astype(str).apply(preprocess) + " " +
    df['description_english'].astype(str).apply(preprocess)
        )   
    
    set_seed(42)
    model = SentenceTransformer('all-MiniLM-L6-v2')
    embeddings = model.encode(df['clean_description'].tolist(), show_progress_bar=True)


    
    kmeans = KMeans(n_clusters, init='k-means++',random_state=42, n_init=10, max_iter=300)
    kmeans.fit(embeddings)
    df['cluster'] = kmeans.labels_

    return df, embeddings


def save_clusters_to_db(df):
    connection = mysql.connector.connect(**DB_CONFIG)
    cursor = connection.cursor()

    cursor.execute("""
    SELECT COLUMN_NAME 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME='courses' AND COLUMN_NAME='cluster';
    """)
    result = cursor.fetchone()

    if not result:
        cursor.execute("ALTER TABLE courses ADD COLUMN cluster VARCHAR(100)")
        
    cursor.execute("""
    SELECT COLUMN_NAME 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME='courses' AND COLUMN_NAME='category';
    """)
    result = cursor.fetchone()

    if not result:
        cursor.execute("ALTER TABLE courses ADD COLUMN category VARCHAR(255)")
            
    connection.commit()
    update_query = """
    UPDATE courses 
    SET cluster = %s,
    category = %s 
    WHERE short_course_code = %s
    """

    data = [
        (str(row["cluster"]), str(row["category"]), str(row["short_course_code"]))
        for _, row in df.iterrows()
    ]

    cursor.executemany(update_query, data)
    connection.commit()
    cursor.close()
    connection.close()    
    print("-------------------------\nClusters saved to database.\n-------------------------")
    
def top_terms_per_cluster(df, n_terms=10):
    vectorizer = TfidfVectorizer(stop_words="english", max_df=0.5)
    tfidf = vectorizer.fit_transform(df['clean_description'])
    terms = vectorizer.get_feature_names_out()

    results = {}
    for cluster in df['cluster'].unique():
        mask = df['cluster'] == cluster
        if mask.sum() == 0:
            continue
        cluster_tfidf = tfidf[mask.values]
        mean_tfidf = cluster_tfidf.mean(axis=0).A1
        top_indices = mean_tfidf.argsort()[::-1][:n_terms]
        results[cluster] = [terms[i] for i in top_indices]
    return results

   
def elbow_method(embeddings, max_k=50):
    
    wcss = []
    for i in range(1, max_k + 1):
        kmeans = KMeans(n_clusters=i, init='k-means++', random_state=42, n_init=10, max_iter=300)
        kmeans.fit_predict(embeddings)
        wcss.append(kmeans.inertia_)
    
    plt.figure(figsize=(10, 6))
    plt.plot(range(1, len(wcss) + 1), wcss, marker='o')
    plt.title('Elbow Method For Optimal k')
    plt.xlabel('Number of clusters (k)')
    plt.ylabel('WCSS')
    plt.grid()
    plt.show()
    


if __name__ == "__main__":
    
    df = fetch_data_from_db()
    df, embeddings = cluster_courses(n_clusters=80)
    
    top_terms= top_terms_per_cluster(df, n_terms=10)
    # Mostrar los cursos agrupados por clúster con su categoría
    category_names = {}
    for cluster_id, group in df.groupby("cluster"):
        terms = top_terms.get(cluster_id, [])
        category_names[cluster_id] = generate_cluster_name(terms, group['name_english'].tolist())
        category_name = category_names[cluster_id]
        print(f"\nCluster {cluster_id}: {category_name}")
    df['category'] = df['cluster'].map(category_names)
            
    save_clusters_to_db(df)
        
    



    
    
