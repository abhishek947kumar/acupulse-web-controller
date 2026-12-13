@echo off
echo ====================================================
echo Starting Cloudflare Tunnel for AcuPulse Backend
echo ====================================================
echo Exposing local port 8000 to public HTTPS...
echo Copy the generated .trycloudflare.com URL and add it to fallbackUrls in api_client.dart if needed.
echo.
.\cloudflared.exe tunnel --url http://127.0.0.1:8000
pause
