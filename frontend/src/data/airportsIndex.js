/**
 * SmartTrip Curated Airports Index
 * 
 * Provides an instantaneous, in-memory catalog of all major Indian airports
 * and key international gateways (100 curated records derived from database master data).
 * Enables 0ms keystroke suggestions before network requests, matching the responsive
 * UX of MakeMyTrip / Google Flights.
 */

export const CURATED_AIRPORTS = [
  // ── INDIA (Curated Domestic & International) ──────────────────────────────
  { iataCode: "DEL", name: "Indira Gandhi International Airport", city: "New Delhi", country: "India", countryCode: "IN" },
  { iataCode: "BOM", name: "Chhatrapati Shivaji Maharaj International Airport", city: "Mumbai", country: "India", countryCode: "IN" },
  { iataCode: "BLR", name: "Kempegowda International Airport", city: "Bengaluru", country: "India", countryCode: "IN" },
  { iataCode: "MAA", name: "Chennai International Airport", city: "Chennai", country: "India", countryCode: "IN" },
  { iataCode: "CCU", name: "Netaji Subhas Chandra Bose International Airport", city: "Kolkata", country: "India", countryCode: "IN" },
  { iataCode: "HYD", name: "Rajiv Gandhi International Airport", city: "Hyderabad", country: "India", countryCode: "IN" },
  { iataCode: "AMD", name: "Sardar Vallabhbhai Patel International Airport", city: "Ahmedabad", country: "India", countryCode: "IN" },
  { iataCode: "PNQ", name: "Pune Airport", city: "Pune", country: "India", countryCode: "IN" },
  { iataCode: "COK", name: "Cochin International Airport", city: "Kochi", country: "India", countryCode: "IN" },
  { iataCode: "TRV", name: "Trivandrum International Airport", city: "Thiruvananthapuram", country: "India", countryCode: "IN" },
  { iataCode: "GAU", name: "Lokpriya Gopinath Bordoloi International Airport", city: "Guwahati", country: "India", countryCode: "IN" },
  { iataCode: "IXB", name: "Bagdogra International Airport", city: "Siliguri", country: "India", countryCode: "IN" },
  { iataCode: "PAT", name: "Jay Prakash Narayan International Airport", city: "Patna", country: "India", countryCode: "IN" },
  { iataCode: "VNS", name: "Lal Bahadur Shastri International Airport", city: "Varanasi", country: "India", countryCode: "IN" },
  { iataCode: "LKO", name: "Chaudhary Charan Singh International Airport", city: "Lucknow", country: "India", countryCode: "IN" },
  { iataCode: "JAI", name: "Jaipur International Airport", city: "Jaipur", country: "India", countryCode: "IN" },
  { iataCode: "ATQ", name: "Sri Guru Ram Dass Jee International Airport", city: "Amritsar", country: "India", countryCode: "IN" },
  { iataCode: "IXC", name: "Chandigarh International Airport", city: "Chandigarh", country: "India", countryCode: "IN" },
  { iataCode: "SXR", name: "Sheikh ul-Alam International Airport", city: "Srinagar", country: "India", countryCode: "IN" },
  { iataCode: "IXR", name: "Birsa Munda Airport", city: "Ranchi", country: "India", countryCode: "IN" },
  { iataCode: "BBI", name: "Biju Patnaik International Airport", city: "Bhubaneswar", country: "India", countryCode: "IN" },
  { iataCode: "IMF", name: "Imphal International Airport", city: "Imphal", country: "India", countryCode: "IN" },
  { iataCode: "IXZ", name: "Veer Savarkar International Airport", city: "Port Blair", country: "India", countryCode: "IN" },
  { iataCode: "GOI", name: "Goa International Airport", city: "Goa", country: "India", countryCode: "IN" },
  { iataCode: "UDR", name: "Maharana Pratap Airport", city: "Udaipur", country: "India", countryCode: "IN" },
  { iataCode: "IXL", name: "Kushok Bakula Rimpochee Airport", city: "Leh", country: "India", countryCode: "IN" },
  { iataCode: "KNU", name: "Kanpur Airport", city: "Kanpur", country: "India", countryCode: "IN" },
  { iataCode: "DBD", name: "Dhanbad Airport", city: "Dhanbad", country: "India", countryCode: "IN" },
  { iataCode: "IXA", name: "Agartala Airport", city: "Agartala", country: "India", countryCode: "IN" },
  { iataCode: "DED", name: "Jolly Grant Airport", city: "Dehradun", country: "India", countryCode: "IN" },

  // ── INTERNATIONAL GATEWAYS ────────────────────────────────────────────────
  { iataCode: "JFK", name: "John F. Kennedy International Airport", city: "New York", country: "United States", countryCode: "US" },
  { iataCode: "LAX", name: "Los Angeles International Airport", city: "Los Angeles", country: "United States", countryCode: "US" },
  { iataCode: "ORD", name: "O'Hare International Airport", city: "Chicago", country: "United States", countryCode: "US" },
  { iataCode: "ATL", name: "Hartsfield-Jackson Atlanta International Airport", city: "Atlanta", country: "United States", countryCode: "US" },
  { iataCode: "SFO", name: "San Francisco International Airport", city: "San Francisco", country: "United States", countryCode: "US" },
  { iataCode: "MIA", name: "Miami International Airport", city: "Miami", country: "United States", countryCode: "US" },
  { iataCode: "LHR", name: "Heathrow Airport", city: "London", country: "United Kingdom", countryCode: "GB" },
  { iataCode: "LGW", name: "Gatwick Airport", city: "London", country: "United Kingdom", countryCode: "GB" },
  { iataCode: "CDG", name: "Charles de Gaulle Airport", city: "Paris", country: "France", countryCode: "FR" },
  { iataCode: "FRA", name: "Frankfurt Airport", city: "Frankfurt", country: "Germany", countryCode: "DE" },
  { iataCode: "AMS", name: "Amsterdam Airport Schiphol", city: "Amsterdam", country: "Netherlands", countryCode: "NL" },
  { iataCode: "DXB", name: "Dubai International Airport", city: "Dubai", country: "United Arab Emirates", countryCode: "AE" },
  { iataCode: "AUH", name: "Abu Dhabi International Airport", city: "Abu Dhabi", country: "United Arab Emirates", countryCode: "AE" },
  { iataCode: "SIN", name: "Singapore Changi Airport", city: "Singapore", country: "Singapore", countryCode: "SG" },
  { iataCode: "HKG", name: "Hong Kong International Airport", city: "Hong Kong", country: "Hong Kong", countryCode: "HK" },
  { iataCode: "NRT", name: "Narita International Airport", city: "Tokyo", country: "Japan", countryCode: "JP" },
  { iataCode: "HND", name: "Tokyo Haneda Airport", city: "Tokyo", country: "Japan", countryCode: "JP" },
  { iataCode: "ICN", name: "Incheon International Airport", city: "Seoul", country: "South Korea", countryCode: "KR" },
  { iataCode: "PEK", name: "Beijing Capital International Airport", city: "Beijing", country: "China", countryCode: "CN" },
  { iataCode: "PVG", name: "Shanghai Pudong International Airport", city: "Shanghai", country: "China", countryCode: "CN" },
  { iataCode: "BKK", name: "Suvarnabhumi Airport", city: "Bangkok", country: "Thailand", countryCode: "TH" },
  { iataCode: "KUL", name: "Kuala Lumpur International Airport", city: "Kuala Lumpur", country: "Malaysia", countryCode: "MY" },
  { iataCode: "CGK", name: "Soekarno-Hatta International Airport", city: "Jakarta", country: "Indonesia", countryCode: "ID" },
  { iataCode: "DPS", name: "Ngurah Rai International Airport", city: "Bali", country: "Indonesia", countryCode: "ID" },
  { iataCode: "IST", name: "Istanbul Airport", city: "Istanbul", country: "Turkey", countryCode: "TR" },
  { iataCode: "DOH", name: "Hamad International Airport", city: "Doha", country: "Qatar", countryCode: "QA" },
  { iataCode: "RUH", name: "King Khalid International Airport", city: "Riyadh", country: "Saudi Arabia", countryCode: "SA" },
  { iataCode: "JNB", name: "O.R. Tambo International Airport", city: "Johannesburg", country: "South Africa", countryCode: "ZA" },
  { iataCode: "CAI", name: "Cairo International Airport", city: "Cairo", country: "Egypt", countryCode: "EG" },
  { iataCode: "NBO", name: "Jomo Kenyatta International Airport", city: "Nairobi", country: "Kenya", countryCode: "KE" },
  { iataCode: "SYD", name: "Sydney Kingsford Smith Airport", city: "Sydney", country: "Australia", countryCode: "AU" },
  { iataCode: "MEL", name: "Melbourne Airport", city: "Melbourne", country: "Australia", countryCode: "AU" },
  { iataCode: "YYZ", name: "Toronto Pearson International Airport", city: "Toronto", country: "Canada", countryCode: "CA" },
  { iataCode: "YVR", name: "Vancouver International Airport", city: "Vancouver", country: "Canada", countryCode: "CA" },
  { iataCode: "GRU", name: "Guarulhos International Airport", city: "São Paulo", country: "Brazil", countryCode: "BR" },
  { iataCode: "EZE", name: "Ministro Pistarini International Airport", city: "Buenos Aires", country: "Argentina", countryCode: "AR" },
  { iataCode: "ZRH", name: "Zurich Airport", city: "Zurich", country: "Switzerland", countryCode: "CH" },
  { iataCode: "FCO", name: "Leonardo da Vinci Fiumicino Airport", city: "Rome", country: "Italy", countryCode: "IT" },
  { iataCode: "BCN", name: "Barcelona El Prat Airport", city: "Barcelona", country: "Spain", countryCode: "ES" },
  { iataCode: "MAD", name: "Adolfo Suárez Madrid-Barajas Airport", city: "Madrid", country: "Spain", countryCode: "ES" },
  { iataCode: "MXP", name: "Milan Malpensa Airport", city: "Milan", country: "Italy", countryCode: "IT" },
  { iataCode: "CPH", name: "Copenhagen Airport", city: "Copenhagen", country: "Denmark", countryCode: "DK" },
  { iataCode: "ARN", name: "Stockholm Arlanda Airport", city: "Stockholm", country: "Sweden", countryCode: "SE" },
  { iataCode: "HEL", name: "Helsinki Airport", city: "Helsinki", country: "Finland", countryCode: "FI" },
  { iataCode: "VIE", name: "Vienna International Airport", city: "Vienna", country: "Austria", countryCode: "AT" },
  { iataCode: "BRU", name: "Brussels Airport", city: "Brussels", country: "Belgium", countryCode: "BE" },
  { iataCode: "LIS", name: "Lisbon Humberto Delgado Airport", city: "Lisbon", country: "Portugal", countryCode: "PT" },
  { iataCode: "PRG", name: "Václav Havel Airport Prague", city: "Prague", country: "Czech Republic", countryCode: "CZ" },
  { iataCode: "WAW", name: "Warsaw Frederic Chopin Airport", city: "Warsaw", country: "Poland", countryCode: "PL" },
  { iataCode: "BUD", name: "Budapest Ferenc Liszt International Airport", city: "Budapest", country: "Hungary", countryCode: "HU" },
  { iataCode: "GVA", name: "Geneva Airport", city: "Geneva", country: "Switzerland", countryCode: "CH" },
  { iataCode: "MUC", name: "Munich Airport", city: "Munich", country: "Germany", countryCode: "DE" },
  { iataCode: "CMB", name: "Bandaranaike International Airport", city: "Colombo", country: "Sri Lanka", countryCode: "LK" },
  { iataCode: "DAC", name: "Hazrat Shahjalal International Airport", city: "Dhaka", country: "Bangladesh", countryCode: "BD" },
  { iataCode: "KTM", name: "Tribhuvan International Airport", city: "Kathmandu", country: "Nepal", countryCode: "NP" },
  { iataCode: "MLE", name: "Velana International Airport", city: "Malé", country: "Maldives", countryCode: "MV" },
  { iataCode: "RGN", name: "Yangon International Airport", city: "Yangon", country: "Myanmar", countryCode: "MM" },
  { iataCode: "PNH", name: "Phnom Penh International Airport", city: "Phnom Penh", country: "Cambodia", countryCode: "KH" },
  { iataCode: "SGN", name: "Tan Son Nhat International Airport", city: "Ho Chi Minh City", country: "Vietnam", countryCode: "VN" },
  { iataCode: "HAN", name: "Noi Bai International Airport", city: "Hanoi", country: "Vietnam", countryCode: "VN" },
  { iataCode: "MNL", name: "Ninoy Aquino International Airport", city: "Manila", country: "Philippines", countryCode: "PH" },
  { iataCode: "CGO", name: "Zhengzhou Xinzheng International Airport", city: "Zhengzhou", country: "China", countryCode: "CN" },
];

/**
 * Computes India-first relevance score matching backend algorithm exactly.
 */
function scoreAirportCandidate(airport, queryUpper) {
  const q = queryUpper;
  const iata = airport.iataCode.toUpperCase();
  const city = airport.city.toUpperCase();
  const name = airport.name.toUpperCase();
  const isIndia = airport.countryCode === 'IN' || airport.country.toUpperCase() === 'INDIA';

  let baseScore = 0;

  if (iata === q) {
    baseScore = 1000;
  } else if (city === q) {
    baseScore = 900;
  } else if (iata.startsWith(q)) {
    baseScore = 800;
  } else if (city.startsWith(q)) {
    baseScore = 700;
  } else if (city.split(/\s+/).some(w => w.startsWith(q))) {
    baseScore = 650;
  } else if (name.startsWith(q)) {
    baseScore = 600;
  } else if (name.split(/\s+/).some(w => w.startsWith(q))) {
    baseScore = 500;
  } else if (city.includes(q)) {
    baseScore = 300;
  } else if (name.includes(q)) {
    baseScore = 200;
  } else if (airport.country.toUpperCase().includes(q)) {
    baseScore = 150;
  } else {
    return 0; // Not a match
  }

  const indiaBoost = isIndia ? 150 : 0;
  const lengthPenalty = Math.min(city.length, 30);

  return baseScore + indiaBoost - lengthPenalty;
}

/**
 * Synchronous, instant local airport matching.
 * Executes in < 1ms, returning correctly ranked results immediately upon typing.
 *
 * @param {string} query
 * @param {number} limit
 * @returns {Array<object>}
 */
export function matchAirports(query, limit = 15) {
  const q = String(query || '').trim().toUpperCase();
  if (!q || q.length < 1) return [];

  const matches = [];

  for (let i = 0; i < CURATED_AIRPORTS.length; i++) {
    const a = CURATED_AIRPORTS[i];
    const score = scoreAirportCandidate(a, q);
    if (score > 0) {
      matches.push({
        id: `local_airport_${a.iataCode}`,
        name: `${a.name} (${a.iataCode})`,
        displayName: a.name,
        address: `${a.city}, ${a.country}`,
        city: a.city,
        country: a.country,
        countryCode: a.countryCode,
        iataCode: a.iataCode,
        code: a.iataCode,
        source: 'local_index',
        _score: score,
      });
    }
  }

  matches.sort((a, b) => b._score - a._score);
  return matches.slice(0, limit).map(({ _score, ...item }) => item);
}
