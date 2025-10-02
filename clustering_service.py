from sklearn.cluster import KMeans
import numpy as np
import mysql.connector
import pandas as pd
import matplotlib.pyplot as plt
import re
import nltk
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from sentence_transformers import SentenceTransformer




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
    df = pd.read_sql('SELECT DISTINCT short_course_code, description_english FROM courses',con=connection)
    connection.close()
    return df

nltk.download('stopwords')
nltk.download('wordnet')

stop_words = set(stopwords.words('english'))
lemmatizer = WordNetLemmatizer()

def preprocess(text):
    text = text.lower()
    text = re.sub(r'[^a-zA-Z\s]', '', text)  # quita números y símbolos
    tokens = [lemmatizer.lemmatize(w) for w in text.split() if w not in stop_words]
    return " ".join(tokens)



def cluster_courses(n_clusters=50):
    df = fetch_data_from_db()

    df['clean_description'] = df['description_english'].astype(str).apply(preprocess)

     # 2. Embeddings con Sentence-BERT
    model = SentenceTransformer('all-MiniLM-L6-v2')
    embeddings = model.encode(df['clean_description'].tolist(), show_progress_bar=True)


    
    kmeans = KMeans(n_clusters, init='k-means++',random_state=42, n_init=10, max_iter=300)
    kmeans.fit(embeddings)
    df['cluster'] = kmeans.labels_
    return df, embeddings
    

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

    
    

    
    

df = fetch_data_from_db()
print(len(df))
df, embeddings = cluster_courses(n_clusters=45)

    
    
