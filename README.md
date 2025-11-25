# BetterCourseCatalog

## Create venv
python3 -m venv venv
Linux/macOS: source venv/bin/activate
Windows: .\venv\Scripts\Activate
pip install -r requirements.txt

## Database guide
Create DB: docker compose up -d

Re-create DB: 
docker compose down -v
docker compose up -d

Enter container:
docker compose exec mysql mysql -u appuser -p coursesdb
enter password

## Backend startup
Create docker backend service: docker compose up -d
Start backend: docker compose up --build bccbackend