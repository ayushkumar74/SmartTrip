import json
import os
import urllib.request
from env_loader import load_env

load_env()
api_key = os.environ.get("GEMINI_API_KEY", "")
dest_name = "Manali"
country = "India"
budget = 30000
travel_type = "Family"

prompt = f"""
You are an expert travel assistant for {dest_name}, {country}.
The user has a trip budget of approx ₹{budget} and travel style: {travel_type}.

Provide real, accurate travel recommendations for {dest_name}:
1. Hotel discovery: 3 recommended hotels (hotel name, address/location, rating, price range per night, reviews summary).
2. Restaurant discovery: 3 nearby restaurants or cafes (name, cuisine, address, opening hours, rating, famous dish).
3. Tourist attractions: 3 famous places, landmarks or scenic attractions (name, landmark/address, opening hours, highlights, rating).

Return ONLY valid JSON with this exact structure:
{{
  "hotels": [
    {{
      "name": "Hotel Name",
      "address": "Specific address or area",
      "rating": 4.6,
      "price_range": "₹3,000 - ₹4,500 / night",
      "reviews_summary": "Short 1-line review summary"
    }}
  ],
  "restaurants": [
    {{
      "name": "Restaurant Name",
      "cuisine": "Type of cuisine",
      "address": "Specific address or area",
      "opening_hours": "10:00 AM - 10:30 PM",
      "rating": 4.5,
      "famous_dish": "Signature dish name"
    }}
  ],
  "attractions": [
    {{
      "name": "Attraction Name",
      "address": "Landmark location / area",
      "opening_hours": "09:00 AM - 06:00 PM",
      "highlights": "Key highlights of this spot",
      "rating": 4.7
    }}
  ]
}}
"""

payload = {
    "contents": [{"parts": [{"text": prompt}]}],
    "generationConfig": {
        "responseMimeType": "application/json"
    }
}

models = ["gemini-3.5-flash-lite", "gemini-3-flash-preview", "gemini-flash-latest"]
for m in models:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={api_key}"
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    try:
        print(f"Trying {m}...")
        with urllib.request.urlopen(req, timeout=15) as resp:
            res = json.loads(resp.read().decode("utf-8"))
            text = res["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(text)
            print(f"SUCCESS with {m}! Hotels found: {len(parsed.get('hotels', []))}, Restaurants: {len(parsed.get('restaurants', []))}, Attractions: {len(parsed.get('attractions', []))}")
            break
    except Exception as e:
        print(f"Failed with {m}: {e}")
