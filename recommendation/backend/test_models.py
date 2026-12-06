import json
import os
import urllib.request
from env_loader import load_env

load_env()
api_key = os.environ.get("GEMINI_API_KEY", "")
models_to_test = [
    "gemini-2.5-flash-lite",
    "gemini-3.5-flash-lite",
    "gemini-flash-latest",
    "gemini-2.5-pro",
    "gemini-3.8-flash",
    "gemini-3-flash-preview"
]

for m in models_to_test:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={api_key}"
    data = json.dumps({"contents": [{"parts": [{"text": "Hi"}]}]}).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=8) as resp:
            res = json.loads(resp.read().decode("utf-8"))
            print(f"MODEL {m}: SUCCESS! Response: {res['candidates'][0]['content']['parts'][0]['text'].strip()}")
    except urllib.error.HTTPError as e:
        err_msg = e.read().decode("utf-8")
        try:
            err_json = json.loads(err_msg)
            print(f"MODEL {m}: HTTP {e.code} -> {err_json.get('error', {}).get('message', err_msg)[:90]}")
        except Exception:
            print(f"MODEL {m}: HTTP {e.code}")
    except Exception as e:
        print(f"MODEL {m}: ERROR {e}")
