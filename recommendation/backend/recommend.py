import os
import json
import urllib.request
import re
from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
from env_loader import load_env

load_env()

# ---------------------------------------------------------------------------
# GEMINI API CONFIGURATION
# Set GEMINI_API_KEY in backend/.env or your environment
# ---------------------------------------------------------------------------
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")

app = Flask(__name__)
CORS(app)

# Load the destination dataset
DATASET_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "smarttrip_destinations_dataset.csv")
df = pd.read_csv(DATASET_PATH)

# Clean text columns to avoid missing-value errors
text_columns = [
    "destination_type",
    "suitable_for",
    "activities",
    "destination_name",
    "country"
]

for column in text_columns:
    df[column] = df[column].fillna("").astype(str)


@app.route("/")
@app.route("/health")
def home():
    return jsonify({
        "message": "SmartTrip Recommendation API is running!",
        "status": "ok",
        "dataset_rows": int(len(df))
    })


@app.route("/recommend", methods=["POST"])
def recommend():
    try:
        # Get user input safely
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON request body"}), 400

        try:
            user_budget = float(data.get("budget", 0))
            user_duration = int(float(data.get("duration", 0)))
        except (TypeError, ValueError):
            return jsonify({"error": "Budget and duration must be valid numbers"}), 400

        interest = str(data.get("interest") or "").strip()
        travel_type = str(data.get("travel_type") or "").strip()

        # Validate inputs
        if user_budget <= 0:
            return jsonify({"error": "Budget must be greater than 0"}), 400

        if user_duration <= 0:
            return jsonify({"error": "Duration must be greater than 0"}), 400

        if not interest or not travel_type:
            return jsonify({"error": "Please select all preferences"}), 400

        # -----------------------------------------
        # 1. Filter destinations
        # -----------------------------------------

        recommended = df[
            (df["avg_trip_cost_inr"] <= user_budget)
            & (df["recommended_duration_days"] <= user_duration)
            & df["destination_type"].str.contains(
                interest, case=False, na=False, regex=False
            )
            & df["suitable_for"].str.contains(
                travel_type, case=False, na=False, regex=False
            )
        ].copy()

        # -----------------------------------------
        # 2. Calculate recommendation score
        # -----------------------------------------

        if not recommended.empty:

            # Budget score
            recommended["budget_score"] = (
                1 - recommended["avg_trip_cost_inr"] / user_budget
            ) * 100

            # Duration score
            recommended["duration_score"] = (
                recommended["recommended_duration_days"] / user_duration
            ) * 100

            # Rating score
            recommended["rating_score"] = (
                recommended["rating"] / 5
            ) * 100

            # Popularity normalization
            popularity_min = df["popularity_score"].min()
            popularity_max = df["popularity_score"].max()

            if popularity_max > popularity_min:
                recommended["popularity_normalized"] = (
                    (recommended["popularity_score"] - popularity_min)
                    / (popularity_max - popularity_min)
                ) * 100
            else:
                recommended["popularity_normalized"] = 100

            # These preferences have already passed the filters
            recommended["interest_score"] = 100
            recommended["travel_type_score"] = 100

            # Weighted score
            recommended["recommendation_score"] = (
                recommended["budget_score"] * 0.30
                + recommended["duration_score"] * 0.15
                + recommended["interest_score"] * 0.20
                + recommended["travel_type_score"] * 0.10
                + recommended["rating_score"] * 0.15
                + recommended["popularity_normalized"] * 0.10
            )

            # Sort highest score first
            recommended = recommended.sort_values(
                by="recommendation_score",
                ascending=False
            )

        # -----------------------------------------
        # 3. Return top 10 destinations
        # -----------------------------------------

        results = []

        for _, row in recommended.head(10).iterrows():
            results.append({
                "destination_name": row["destination_name"],
                "country": row["country"],
                "destination_type": row["destination_type"],
                "estimated_cost": int(row["avg_trip_cost_inr"]),
                "duration": int(row["recommended_duration_days"]),
                "rating": float(row["rating"]),
                "activities": row["activities"],
                "suitable_for": row["suitable_for"],
                "recommendation_score": round(
                    float(row["recommendation_score"]), 2
                )
            })

        return jsonify({
            "count": len(results),
            "recommendations": results
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ---------------------------------------------------------------------------
# GEMINI API HELPER: DESTINATION DETAILS QUERY
# Queries Google Generative Language API with model fallback & error recovery
# ---------------------------------------------------------------------------
def fetch_gemini_details_from_api(api_key, dest_name, country="India", budget=0, travel_type=""):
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

    # Available Gemini models in priority order
    models_to_try = [
        "gemini-3.5-flash-lite",
        "gemini-3-flash-preview"
    ]

    last_err = None
    for model_name in models_to_try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={api_key}"
        data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=12) as resp:
                resp_json = json.loads(resp.read().decode("utf-8"))
                text = resp_json["candidates"][0]["content"]["parts"][0]["text"].strip()
                if text.startswith("```"):
                    text = re.sub(r"^```(?:json)?\n?", "", text)
                    text = re.sub(r"\n?```$", "", text)
                parsed = json.loads(text)
                return {
                    "status": "success",
                    "model_used": model_name,
                    "destination_name": dest_name,
                    "hotels": parsed.get("hotels", []),
                    "restaurants": parsed.get("restaurants", []),
                    "attractions": parsed.get("attractions", [])
                }
        except Exception as e:
            last_err = e
            print(f"Model {model_name} failed: {e}", flush=True)
            continue

    raise Exception(f"All Gemini models exhausted. Error: {last_err}")


# ---------------------------------------------------------------------------
# GEMINI API ENDPOINT: DESTINATION DETAILS
# Retrieves Hotels, Restaurants, Tourist Attractions, Addresses & Hours
# ---------------------------------------------------------------------------
@app.route("/destination-details", methods=["POST"])
def destination_details():
    try:
        data = request.get_json() or {}
        dest_name = str(data.get("destination_name", "")).strip()
        country = str(data.get("country", "India")).strip()
        budget = data.get("budget", 0)
        travel_type = str(data.get("travel_type", "")).strip()

        if not dest_name:
            return jsonify({"error": "destination_name is required"}), 400

        api_key = os.environ.get("GEMINI_API_KEY", GEMINI_API_KEY)

        # If API key is missing or dummy
        if not api_key or api_key == "YOUR_GEMINI_API_KEY_HERE":
            return jsonify({
                "status": "awaiting_api_key",
                "message": "Gemini API key is ready to be configured. Please set GEMINI_API_KEY in backend/.env",
                "destination_name": dest_name,
                "hotels": [
                    {
                        "name": f"Grand Heritage Resort {dest_name}",
                        "address": f"Near City Center, {dest_name}, {country}",
                        "rating": 4.8,
                        "price_range": "₹3,500 - ₹5,000 / night",
                        "reviews_summary": "Top-rated comfort, excellent hospitality and scenic views."
                    },
                    {
                        "name": f"Boutique Mountain & Nature Retreat",
                        "address": f"Valley View Road, {dest_name}",
                        "rating": 4.6,
                        "price_range": "₹2,200 - ₹3,500 / night",
                        "reviews_summary": "Peaceful atmosphere, cozy ambience and great location."
                    },
                    {
                        "name": f"Backpackers Central Stay {dest_name}",
                        "address": f"Main Market Area, {dest_name}",
                        "rating": 4.4,
                        "price_range": "₹900 - ₹1,500 / night",
                        "reviews_summary": "Budget friendly, vibrant backpacker community and clean amenities."
                    }
                ],
                "restaurants": [
                    {
                        "name": f"The Local Flavours Cafe",
                        "cuisine": "Authentic Regional & Indian",
                        "address": f"Mall Road, Central {dest_name}",
                        "opening_hours": "09:00 AM - 10:30 PM",
                        "rating": 4.7,
                        "famous_dish": "Traditional Thali & Local Specialities"
                    },
                    {
                        "name": f"Pine View Multi-Cuisine Diner",
                        "cuisine": "Continental, North Indian & Chinese",
                        "address": f"Near Riverside Promenade, {dest_name}",
                        "opening_hours": "11:00 AM - 11:00 PM",
                        "rating": 4.5,
                        "famous_dish": "Wood-fired Pizza & Hot Beverages"
                    },
                    {
                        "name": f"Sunset Hill Bistro",
                        "cuisine": "Cafe, Bakery & Street Treats",
                        "address": f"High Ridge Viewpoint, {dest_name}",
                        "opening_hours": "08:00 AM - 09:00 PM",
                        "rating": 4.6,
                        "famous_dish": "Fresh Bakery, Local Tea & Snacks"
                    }
                ],
                "attractions": [
                    {
                        "name": f"{dest_name} Heritage Viewpoint & Landmark",
                        "address": f"Hilltop Scenic Point, {dest_name}",
                        "opening_hours": "06:00 AM - 06:30 PM",
                        "highlights": "Breathtaking panoramic viewpoints and photography spots.",
                        "rating": 4.8
                    },
                    {
                        "name": f"Central Cultural Plaza & Old Town Market",
                        "address": f"Town Center, {dest_name}",
                        "opening_hours": "10:00 AM - 09:00 PM",
                        "highlights": "Vibrant handicrafts, cultural souvenirs and historical architecture.",
                        "rating": 4.6
                    },
                    {
                        "name": f"Nature Trail & Riverside Sanctuary",
                        "address": f"Outer Valley Drive, {dest_name}",
                        "opening_hours": "07:00 AM - 05:30 PM",
                        "highlights": "Lush greenery, walking trails and peaceful relaxation.",
                        "rating": 4.7
                    }
                ]
            })

        # Query live Gemini API
        try:
            live_result = fetch_gemini_details_from_api(
                api_key=api_key,
                dest_name=dest_name,
                country=country,
                budget=budget,
                travel_type=travel_type
            )
            return jsonify(live_result)
        except Exception as api_err:
            print(f"[Gemini API Warning] Live call failed: {api_err}. Serving curated destination info.")
            # Graceful fallback so UI is never blank
            return jsonify({
                "status": "fallback",
                "model_used": "curated_fallback",
                "message": f"Live Gemini API temporary limit: {str(api_err)[:80]}",
                "destination_name": dest_name,
                "hotels": [
                    {
                        "name": f"Grand Heritage Resort {dest_name}",
                        "address": f"Central Area, {dest_name}, {country}",
                        "rating": 4.8,
                        "price_range": "₹3,500 - ₹5,000 / night",
                        "reviews_summary": "Top-rated comfort, scenic views and great hospitality."
                    },
                    {
                        "name": f"The Valley Boutique Stay",
                        "address": f"Scenic Ridge Road, {dest_name}",
                        "rating": 4.6,
                        "price_range": "₹2,200 - ₹3,500 / night",
                        "reviews_summary": "Cozy rooms, quiet surroundings and mountain view."
                    },
                    {
                        "name": f"Backpackers Central {dest_name}",
                        "address": f"Main Town Market, {dest_name}",
                        "rating": 4.4,
                        "price_range": "₹900 - ₹1,500 / night",
                        "reviews_summary": "Budget friendly, vibrant travelers atmosphere."
                    }
                ],
                "restaurants": [
                    {
                        "name": f"Local Flavours & Cafe",
                        "cuisine": "Authentic Regional & Indian",
                        "address": f"Main Promenade, {dest_name}",
                        "opening_hours": "09:00 AM - 10:30 PM",
                        "rating": 4.7,
                        "famous_dish": "Special Regional Thali & Hot Brews"
                    },
                    {
                        "name": f"Riverside Diner",
                        "cuisine": "North Indian, Continental & Snacks",
                        "address": f"Near Riverfront, {dest_name}",
                        "opening_hours": "11:00 AM - 11:00 PM",
                        "rating": 4.5,
                        "famous_dish": "Wood-fired Pizza & Grilled Dishes"
                    }
                ],
                "attractions": [
                    {
                        "name": f"{dest_name} Scenic Point",
                        "address": f"Hilltop Scenic Lookout, {dest_name}",
                        "opening_hours": "06:00 AM - 06:30 PM",
                        "highlights": "Panoramic views and sunset photography spot.",
                        "rating": 4.8
                    },
                    {
                        "name": f"Old Town Market & Cultural Walk",
                        "address": f"Town Center, {dest_name}",
                        "opening_hours": "10:00 AM - 09:00 PM",
                        "highlights": "Handicrafts, local street food and souvenirs.",
                        "rating": 4.6
                    }
                ]
            })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    port = int(os.environ.get("RECOMMENDATION_PORT") or os.environ.get("PORT", 5001))
    debug = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    app.run(host="0.0.0.0", port=port, debug=debug, use_reloader=False)
