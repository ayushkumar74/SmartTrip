import json
import os
import urllib.request
from env_loader import load_env

load_env()
api_key = os.environ.get("GEMINI_API_KEY", "")
prompt = 'You are a travel assistant for Manali, India. Return ONLY a valid JSON object matching: {"hotels":[{"name":"Hotel Name","address":"Address","rating":4.5,"price_range":"₹3,000/night","reviews_summary":"Summary"}],"restaurants":[{"name":"Restaurant","cuisine":"Cuisine","address":"Address","opening_hours":"10AM-10PM","rating":4.6,"famous_dish":"Dish"}],"attractions":[{"name":"Attraction","address":"Address","opening_hours":"9AM-6PM","highlights":"Highlights","rating":4.7}]}'

url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key={api_key}"
data = json.dumps({
    "contents": [{"parts": [{"text": prompt}]}],
    "generationConfig": {"responseMimeType": "application/json"}
}).encode("utf-8")

req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})

with urllib.request.urlopen(req) as resp:
    res_json = json.loads(resp.read().decode("utf-8"))
    raw_text = res_json["candidates"][0]["content"]["parts"][0]["text"]
    parsed = json.loads(raw_text)
    print("SUCCESS! Hotels count:", len(parsed.get("hotels", [])))
    print("First Hotel Name:", parsed["hotels"][0]["name"])
    print("First Restaurant:", parsed["restaurants"][0]["name"])
    print("First Attraction:", parsed["attractions"][0]["name"])
