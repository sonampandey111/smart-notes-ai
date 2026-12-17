@echo off
title OpportunityHub Server
cd /d "%~dp0"
echo Starting OpportunityHub (Supabase-backed)...
echo Browser will open at http://localhost:5173
echo Keep this window open while using the app. Press Ctrl+C to stop.
npm run dev -- --open
pause
