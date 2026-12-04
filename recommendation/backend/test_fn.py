import json
import os
import urllib.request
import re
from env_loader import load_env

def fetch_gemini_details(api_key, dest_name, country="India", budget=30000, travel_type="Family"):
    prompt = f"""
You are an expert travel assistant for {dest_name}, {country}.
The user has a trip budget of approx ₹{budget} and travel style: {travel_type}.

Provide real, accurate, and up-to-date travel recommendations for {dest_name}:
1. Hotel discovery: 3 to 4 recommended hotels (hotel name, address/location, rating, price range per night, reviews summary).
2. Restaurant discovery: 3 to 4 nearby restaurants or cafes (name, cuisine, address, opening hours, rating, famous dish).
3. Tourist attractions: 3 to 4 famous places, landmarks or scenic attractions (name, landmark/address, opening hours, highlights, rating).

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
    
    # Models to try in order of responsiveness & availability
    models = ["gemini-3.5-flash-lite", "gemini-3-flash-preview", "gemini-flash-latest", "gemini-3.8-flash"]
    last_error = None
    
    for m in models:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={api_key}"
        data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=12) as resp:
                result = json.loads(resp.read().decode("utf-8"))
                text = result["candidates"][0]["content"]["parts"][0]["text"].strip()
                # Clean any markdown code blocks
                if text.startswith("```"):
                    text = re.sub(r"^```(?:json)?\n?", "", text)
                    text = re.sub(r"\n?```$", "", text)
                parsed = json.loads(text)
                return {
                    "status": "success",
                    "model_used": m,
                    "destination_name": dest_name,
                    "hotels": parsed.get("hotels", []),
                    "restaurants": parsed.get("restaurants", []),
                    "attractions": parsed.get("attractions", [])
                }
        except Exception as e:
            last_error = str(e)
            continue
            
    raise Exception(f"All Gemini models failed. Last error: {last_error}")

if __name__ == "__main__":
    load_env()
    res = fetch_gemini_details(os.environ.get("GEMINI_API_KEY", ""), "Goa")
    print("SUCCESS! Model:", res["model_used"])
    print("Hotels count:", len(res["hotels"]))
    print("First hotel:", res["hotels"][0]["name"])
