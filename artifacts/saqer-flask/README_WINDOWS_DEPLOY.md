# Saqer AI – Windows Server Deployment Guide

## Stack
- **Backend**: Python 3.10+ · Flask · mysql-connector-python · PyJWT · bcrypt
- **Frontend**: Static HTML/CSS/JS (no build step needed)
- **Web Server**: IIS (serves static files + reverse-proxies `/api/*` to Flask)
- **Service**: Flask runs as a Windows Service via NSSM (or pywin32)
- **Database**: MySQL 8.x

---

## 1. Prerequisites

| Component | Notes |
|-----------|-------|
| Python 3.10+ | Install from python.org, tick "Add to PATH" |
| MySQL 8     | MySQL Installer for Windows |
| IIS + ARR   | IIS 10, Application Request Routing 3.0, URL Rewrite 2.1 |
| NSSM        | https://nssm.cc – easier Windows service manager |

---

## 2. Database Setup

```sql
-- Run in MySQL Workbench or mysql.exe
source C:\inetpub\saqer\schema.sql;
```

After the schema import, set real bcrypt passwords:

```cmd
cd C:\inetpub\saqer
python seed_passwords.py
```

---

## 3. Python Environment

```cmd
cd C:\inetpub\saqer
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

---

## 4. Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```ini
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=saqer_user
MYSQL_PASSWORD=YourStrongPassword!
MYSQL_DATABASE=saqer_ai

JWT_SECRET=a-very-long-random-secret-string-replace-me
JWT_EXPIRES_HOURS=24
FLASK_PORT=5000
FLASK_ENV=production
COOKIE_SECURE=true
```

> **Never commit `.env` to source control.**

---

## 5. Test Flask Locally

```cmd
venv\Scripts\activate
python app.py
```

Open `http://localhost:5000` – you should see the login page.

---

## 6. Install as Windows Service (NSSM)

1. Download NSSM and place `nssm.exe` in `C:\Tools\nssm\`
2. Open an elevated Command Prompt:

```cmd
C:\Tools\nssm\nssm.exe install SaqerAI
```

In the NSSM dialog:
- **Path**: `C:\inetpub\saqer\venv\Scripts\python.exe`
- **Startup directory**: `C:\inetpub\saqer`
- **Arguments**: `app.py`

Or via command line (no GUI):

```cmd
nssm install SaqerAI "C:\inetpub\saqer\venv\Scripts\python.exe" "app.py"
nssm set SaqerAI AppDirectory "C:\inetpub\saqer"
nssm set SaqerAI AppEnvironmentExtra "PYTHONUNBUFFERED=1"
nssm start SaqerAI
```

Verify: `nssm status SaqerAI` → should show `SERVICE_RUNNING`

---

## 7. IIS Configuration

### 7a. Enable Features

In **Server Manager → Add Roles and Features**:
- Web Server (IIS) → Application Development → CGI

Install from web:
- [URL Rewrite 2.1](https://www.iis.net/downloads/microsoft/url-rewrite)
- [Application Request Routing 3.0 (ARR)](https://www.iis.net/downloads/microsoft/application-request-routing)

Enable ARR proxy: IIS Manager → Application Request Routing → Server Proxy Settings → Enable proxy ✓

### 7b. Create Site

1. IIS Manager → Sites → Add Website
   - **Site name**: SaqerAI
   - **Physical path**: `C:\inetpub\saqer\static`
   - **Port**: 80 (or 443 for HTTPS)

### 7c. web.config

Create `C:\inetpub\saqer\static\web.config`:

```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <!-- Route API calls to Flask -->
        <rule name="Flask API Proxy" stopProcessing="true">
          <match url="^api/(.*)" />
          <action type="Rewrite" url="http://localhost:5000/api/{R:1}" />
        </rule>
        <!-- SPA fallback: all non-file requests → index.html -->
        <rule name="SPA Fallback" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
            <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
          </conditions>
          <action type="Rewrite" url="/index.html" />
        </rule>
      </rules>
    </rewrite>
    <staticContent>
      <mimeMap fileExtension=".json" mimeType="application/json" />
    </staticContent>
    <httpErrors errorMode="Detailed" />
  </system.webServer>
</configuration>
```

### 7d. HTTPS (recommended)

Use IIS Manager → Bindings → Add → HTTPS, select your SSL certificate.  
Set `COOKIE_SECURE=true` in `.env` and restart the service.

---

## 8. File Structure on Server

```
C:\inetpub\saqer\
  app.py
  requirements.txt
  schema.sql
  seed_passwords.py
  .env                      ← real secrets (never commit)
  venv\                     ← Python virtual environment
  static\
    index.html
    web.config
    css\
      style.css
    js\
      app.js
    images\
      logo.png
```

---

## 9. Operations

| Task | Command |
|------|---------|
| Start service | `nssm start SaqerAI` |
| Stop service | `nssm stop SaqerAI` |
| Restart service | `nssm restart SaqerAI` |
| View logs | `nssm statuscode SaqerAI` |
| Check Flask | `curl http://localhost:5000/api/health` |
| Tail app logs | Set `nssm set SaqerAI AppStdout C:\Logs\saqer.log` |

---

## 10. Firewall

Flask only needs to be reachable from localhost (IIS proxies to it).  
Only open port 80/443 externally.

```cmd
netsh advfirewall firewall add rule name="Saqer IIS" dir=in action=allow protocol=tcp localport=80
```

---

## 11. Troubleshooting

| Symptom | Check |
|---------|-------|
| 502 Bad Gateway | Is Flask running? `curl http://localhost:5000/api/health` |
| Login fails | Ran `seed_passwords.py`? Check `.env` `JWT_SECRET` |
| DB connection error | `.env` MySQL credentials correct? MySQL service running? |
| Charts blank | Check browser console for CORS or 401 errors |
| Static files 404 | IIS physical path points to `static\` folder? |

---

## 12. First Login

| Email | Password |
|-------|----------|
| lama@aa.aa | 123456 |
| ahmed@cuso.ai | Password123 |

> Change passwords immediately after first login via User Management.
