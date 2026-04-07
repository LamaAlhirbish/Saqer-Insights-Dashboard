"""
Run this once after importing schema.sql to set real bcrypt hashes.
Usage: python seed_passwords.py
"""
import os
import bcrypt
import mysql.connector
from dotenv import load_dotenv

load_dotenv()

conn = mysql.connector.connect(
    host=os.getenv("MYSQL_HOST", "localhost"),
    port=int(os.getenv("MYSQL_PORT", "3306")),
    user=os.getenv("MYSQL_USER", "root"),
    password=os.getenv("MYSQL_PASSWORD", ""),
    database=os.getenv("MYSQL_DATABASE", "saqer_ai"),
)
cur = conn.cursor()

USERS = [
    ("lama@aa.aa",    "123456"),
    ("ahmed@cuso.ai", "Password123"),
]

for email, pw in USERS:
    h = bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()
    cur.execute("UPDATE users SET password_hash = %s WHERE LOWER(email) = %s", (h, email.lower()))
    if cur.rowcount:
        print(f"[OK] Updated {email}")
    else:
        print(f"[SKIP] {email} not found – create user first or run schema.sql")

conn.commit()
cur.close()
conn.close()
print("Done.")
