/**
 * DEMO DATA — not real users, real activities or real communities.
 * Everything produced from this file is flagged `isDemo: true` and labelled in the UI.
 * Venue coordinates are approximate public places used only to make distance search work.
 */
import type {
  ActivityDetail,
  Category,
  City,
  CommunityDetail,
  HostSummary,
  JoinMode,
  MemberPreview,
} from "@/types/domain";

export const img = (id: string, w = 800) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;

export const DEMO_CATEGORIES: Category[] = [
  { id: "cat-cricket", slug: "cricket", name: "Cricket", imageUrl: img("1531415074968-036ba1b575da") },
  { id: "cat-football", slug: "football", name: "Football", imageUrl: img("1574629810360-7efbbe195018") },
  { id: "cat-badminton", slug: "badminton", name: "Badminton", imageUrl: img("1626224583764-f87db24ac4ea") },
  { id: "cat-basketball", slug: "basketball", name: "Basketball", imageUrl: img("1546519638-68e109498ffc") },
  { id: "cat-trekking", slug: "trekking", name: "Trekking", imageUrl: img("1464822759023-fed622ff2c3b") },
  { id: "cat-travel", slug: "travel", name: "Travel", imageUrl: img("1488646953014-85cb44e25828") },
  { id: "cat-movies", slug: "movies", name: "Movies", imageUrl: img("1489599849927-2ee91cede3ba") },
  { id: "cat-cafe", slug: "cafe-meetups", name: "Cafe meetups", imageUrl: img("1554118811-1e0d58224f24") },
  { id: "cat-food", slug: "food-exploration", name: "Food exploration", imageUrl: img("1504674900247-0877df9cc836") },
  { id: "cat-cycling", slug: "cycling", name: "Cycling", imageUrl: img("1517649763962-0c623066013b") },
  { id: "cat-gaming", slug: "gaming", name: "Gaming", imageUrl: img("1542751371-adc38448a05e") },
  { id: "cat-photography", slug: "photography", name: "Photography", imageUrl: img("1502920917128-1aa500764cbd") },
];

const c = (slug: string, name: string, state: string, lat: number, lng: number, featured: boolean): City => ({
  id: `city-${slug}`,
  slug,
  name,
  state,
  centroid: { lat, lng },
  featured,
});

/** Reference city list. In production this comes from the cities table (all Indian cities & towns). */
export const DEMO_CITIES: City[] = [
  c("bengaluru", "Bengaluru", "Karnataka", 12.9716, 77.5946, true),
  c("delhi", "Delhi", "Delhi", 28.6139, 77.209, true),
  c("mumbai", "Mumbai", "Maharashtra", 19.076, 72.8777, true),
  c("hyderabad", "Hyderabad", "Telangana", 17.385, 78.4867, true),
  c("chennai", "Chennai", "Tamil Nadu", 13.0827, 80.2707, true),
  c("kolkata", "Kolkata", "West Bengal", 22.5726, 88.3639, true),
  c("pune", "Pune", "Maharashtra", 18.5204, 73.8567, true),
  c("patna", "Patna", "Bihar", 25.5941, 85.1376, true),
  c("jaipur", "Jaipur", "Rajasthan", 26.9124, 75.7873, true),
  c("lucknow", "Lucknow", "Uttar Pradesh", 26.8467, 80.9462, true),
  c("ahmedabad", "Ahmedabad", "Gujarat", 23.0225, 72.5714, true),
  c("chandigarh", "Chandigarh", "Chandigarh", 30.7333, 76.7794, true),
  c("guwahati", "Guwahati", "Assam", 26.1445, 91.7362, true),
  c("indore", "Indore", "Madhya Pradesh", 22.7196, 75.8577, true),
  c("bhopal", "Bhopal", "Madhya Pradesh", 23.2599, 77.4126, true),
  c("varanasi", "Varanasi", "Uttar Pradesh", 25.3176, 82.9739, false),
  c("kochi", "Kochi", "Kerala", 9.9312, 76.2673, false),
  c("dehradun", "Dehradun", "Uttarakhand", 30.3165, 78.0322, false),
  c("shillong", "Shillong", "Meghalaya", 25.5788, 91.8933, false),
  c("mysuru", "Mysuru", "Karnataka", 12.2958, 76.6394, false),
  c("bhubaneswar", "Bhubaneswar", "Odisha", 20.2961, 85.8245, false),
  c("ranchi", "Ranchi", "Jharkhand", 23.3441, 85.3096, false),
  c("gaya", "Gaya", "Bihar", 24.7914, 85.0002, false),
  c("coimbatore", "Coimbatore", "Tamil Nadu", 11.0168, 76.9558, false),
  c("visakhapatnam", "Visakhapatnam", "Andhra Pradesh", 17.6868, 83.2185, false),
  c("srinagar", "Srinagar", "Jammu and Kashmir", 34.0837, 74.7973, false),
  c("panaji", "Panaji", "Goa", 15.4909, 73.8278, false),
];

const cat = (slug: string) => DEMO_CATEGORIES.find((x) => x.slug === slug)!;
const cityRef = (slug: string) => {
  const x = DEMO_CITIES.find((y) => y.slug === slug)!;
  return { id: x.id, slug: x.slug, name: x.name, state: x.state };
};

const host = (id: string, name: string, verified: boolean, rating: number | null): HostSummary => ({
  id,
  name,
  avatarUrl: null,
  verified,
  rating,
});

const NAME_POOL = [
  "Aarav", "Diya", "Kabir", "Ishaan", "Saanvi", "Rohan", "Neha", "Arjun", "Pooja", "Siddharth", "Tanvi", "Nikhil",
  "Ritika", "Aditi", "Varun", "Sneha", "Manish", "Kavya", "Harsh", "Anjali", "Yash", "Meghna", "Imran", "Fatima",
];

function membersFor(seed: number, count: number): MemberPreview[] {
  return Array.from({ length: Math.max(0, count - 1) }, (_, i) => {
    const name = NAME_POOL[(seed * 7 + i * 5) % NAME_POOL.length]!;
    return { id: `demo-member-${seed}-${i}`, name: `${name} ${String.fromCharCode(65 + ((seed + i * 3) % 26))}.`, avatarUrl: null };
  });
}

/** Day offset from today + IST wall-clock time, converted to a UTC ISO string. */
export function istAt(dayOffset: number, hourIST: number, minute = 0, now = new Date()): string {
  const istNow = new Date(now.getTime() + 5.5 * 3600_000);
  const utcMidnightOfIstDay = Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate());
  const ms = utcMidnightOfIstDay + dayOffset * 86_400_000 + (hourIST * 60 + minute) * 60_000 - 5.5 * 3600_000;
  return new Date(ms).toISOString();
}

const DEFAULT_RULES: Record<string, string[]> = {
  cricket: ["Bring your own bat if you have one — balls and stumps are covered.", "Arrive 10 minutes early for team split.", "Friendly game: no sledging, play fair."],
  football: ["Wear studs or turf shoes.", "Bibs provided — bring a dark and a light T-shirt anyway.", "No slide tackles."],
  badminton: ["Non-marking shoes are mandatory on court.", "Shuttles provided; bring your own racquet.", "Rotate partners every game."],
  basketball: ["Half-court 3v3 rotation.", "Bring water — the court has no shop nearby."],
  trekking: ["Proper trekking shoes required.", "Carry 2 litres of water and a light snack.", "Stay with the group; the sweep walks last.", "Leave no trace — carry back all waste."],
  travel: ["Costs are split equally and shared upfront.", "Carry a valid government ID (shown only to the venue, not other members)."],
  movies: ["Book your own ticket in the same show; seat numbers shared in the group chat.", "Phones on silent."],
  "cafe-meetups": ["Everyone pays for their own order.", "Be kind — this is a no-pressure meetup."],
  "food-exploration": ["Pay for what you eat; we split shared plates.", "Tell the host about allergies in the group chat."],
  cycling: ["Helmet is mandatory.", "Front and rear lights for early-morning rides.", "Ride single file on main roads."],
  gaming: ["Bring your own controller if you have one.", "Respectful chat only."],
  photography: ["Any camera works — phones welcome.", "Ask before photographing strangers."],
};

const CANCELLATION_FREE = "Free activity — if you can't make it, please leave the group at least 2 hours before so someone else can join.";
const CANCELLATION_PAID =
  "Full refund if you leave 24 hours before start. If the host cancels, everyone is refunded automatically. No refund for no-shows.";

interface Seed {
  id: string;
  title: string;
  category: string;
  image?: string;
  city: string;
  venue: string;
  address: string;
  meetingPoint: string;
  at: [lat: number, lng: number];
  day: number;
  hour: number;
  minute?: number;
  durationH: number;
  joined: number;
  max: number;
  min?: number;
  fee: number; // rupees
  joinMode: JoinMode;
  host: HostSummary;
  community?: string;
  description: string;
}

const SEEDS: Seed[] = [
  {
    id: "demo-cricket-patna", title: "Evening cricket — need 3 more players", category: "cricket", image: "1540747913346-19e32dc3e97e",
    city: "patna", venue: "Moin-ul-Haq Stadium practice ground", address: "Rajendra Nagar, Patna, Bihar 800016",
    meetingPoint: "Main gate on Rajendra Nagar Road", at: [25.6062, 85.1655], day: 0, hour: 18, durationH: 2,
    joined: 3, max: 6, min: 4, fee: 100, joinMode: "AUTO", host: host("demo-host-1", "Rahul K.", true, 4.8), community: "cricket-lovers-patna",
    description: "We're a group of office-goers who play a short tennis-ball match after work. We have three players and need three more for a proper 3-a-side. All skill levels welcome — the ₹100 covers ground booking and balls.",
  },
  {
    id: "demo-cricket-patna-sunday", title: "Sunday morning box cricket", category: "cricket", image: "1593341646782-e0b495cff86d",
    city: "patna", venue: "Patliputra Sports Complex", address: "Kankarbagh, Patna, Bihar 800020",
    meetingPoint: "Box cricket arena reception", at: [25.5958, 85.1590], day: 5, hour: 7, durationH: 2,
    joined: 7, max: 12, fee: 150, joinMode: "AUTO", host: host("demo-host-9", "Amit S.", true, 4.5), community: "cricket-lovers-patna",
    description: "Two teams of six, 6-over innings, as many games as we can fit in two hours. Turf booking is split equally.",
  },
  {
    id: "demo-badminton-patna", title: "Beginner-friendly badminton doubles", category: "badminton",
    city: "patna", venue: "Patliputra Indoor Stadium", address: "Patliputra Colony, Patna, Bihar 800013",
    meetingPoint: "Court 2 entrance", at: [25.6216, 85.1003], day: 1, hour: 6, minute: 30, durationH: 1.5,
    joined: 2, max: 4, fee: 120, joinMode: "APPROVAL", host: host("demo-host-10", "Shreya P.", true, 4.9),
    description: "Relaxed doubles for people getting back into badminton. We rotate partners so everyone plays with everyone.",
  },
  {
    id: "demo-trek-bengaluru", title: "Sunrise trek to Skandagiri", category: "trekking", image: "1464822759023-fed622ff2c3b",
    city: "bengaluru", venue: "Kalavara village base", address: "Kalavara, Chikkaballapur, Karnataka 562101",
    meetingPoint: "Forest department checkpost, Kalavara", at: [13.4180, 77.6800], day: 3, hour: 4, minute: 30, durationH: 6,
    joined: 8, max: 12, min: 5, fee: 0, joinMode: "APPROVAL", host: host("demo-host-2", "Ananya S.", true, 4.9), community: "weekend-trekkers-bengaluru",
    description: "A moderate night-to-sunrise trek of about 3 km each way. We start in the dark with headlamps and reach the summit for sunrise above the clouds. Carpooling from the city is arranged in the group chat.",
  },
  {
    id: "demo-trek-bengaluru-nandi", title: "Nandi Hills cycling + breakfast", category: "cycling",
    city: "bengaluru", venue: "Nandi Hills foothills", address: "Nandi Hills Road, Karnataka 562103",
    meetingPoint: "Parking lot at the foothills", at: [13.3702, 77.6835], day: 4, hour: 5, durationH: 4,
    joined: 11, max: 20, fee: 0, joinMode: "AUTO", host: host("demo-host-11", "Deepak N.", false, 4.3),
    description: "The classic Nandi climb — 8 km of hairpins — followed by breakfast at the top. Road or hybrid bikes are fine.",
  },
  {
    id: "demo-cafe-bengaluru", title: "Board games at a Koramangala cafe", category: "gaming", image: "1543269865-cbf427effbad",
    city: "bengaluru", venue: "Koramangala 5th Block", address: "Koramangala, Bengaluru, Karnataka 560095",
    meetingPoint: "Cafe entrance, ask for the MeetNear table", at: [12.9352, 77.6245], day: 2, hour: 19, durationH: 3,
    joined: 5, max: 8, fee: 0, joinMode: "AUTO", host: host("demo-host-12", "Nisha R.", true, 4.7),
    description: "Catan, Codenames and whatever else people bring. No experience needed — we'll teach you.",
  },
  {
    id: "demo-badminton-hyderabad", title: "Doubles badminton — intermediate", category: "badminton",
    city: "hyderabad", venue: "Gachibowli Indoor Stadium", address: "Gachibowli, Hyderabad, Telangana 500032",
    meetingPoint: "Reception desk", at: [17.4474, 78.348], day: 1, hour: 19, durationH: 2,
    joined: 2, max: 4, fee: 150, joinMode: "AUTO", host: host("demo-host-3", "Vikram R.", false, 4.6), community: "badminton-players-hyderabad",
    description: "Competitive but friendly doubles for intermediate players. Court is booked for two hours.",
  },
  {
    id: "demo-cycling-hyderabad", title: "Necklace Road night ride", category: "cycling",
    city: "hyderabad", venue: "Necklace Road", address: "Necklace Road, Hyderabad, Telangana 500063",
    meetingPoint: "People's Plaza main entrance", at: [17.4239, 78.4738], day: 6, hour: 21, durationH: 2,
    joined: 9, max: 25, fee: 0, joinMode: "AUTO", host: host("demo-host-13", "Faizan M.", true, 4.8),
    description: "A relaxed 20 km loop around Hussain Sagar when the roads are quiet. Lights mandatory.",
  },
  {
    id: "demo-food-delhi", title: "Old Delhi street-food walk", category: "food-exploration",
    city: "delhi", venue: "Chandni Chowk", address: "Chandni Chowk, New Delhi, Delhi 110006",
    meetingPoint: "Chandni Chowk Metro, Gate 1", at: [28.6506, 77.2303], day: 2, hour: 17, durationH: 3,
    joined: 5, max: 10, fee: 0, joinMode: "APPROVAL", host: host("demo-host-4", "Meera J.", true, 5.0), community: "food-explorers-delhi",
    description: "Parathe Wali Gali, jalebis, kulle chaat and more. Everyone pays for what they eat — budget around ₹400.",
  },
  {
    id: "demo-photo-delhi", title: "Lodhi Garden photo walk", category: "photography", image: "1502920917128-1aa500764cbd",
    city: "delhi", venue: "Lodhi Garden", address: "Lodhi Road, New Delhi, Delhi 110003",
    meetingPoint: "Gate 1, Lodhi Road", at: [28.5931, 77.2197], day: 5, hour: 7, durationH: 2,
    joined: 6, max: 12, fee: 0, joinMode: "AUTO", host: host("demo-host-14", "Zoya H.", true, 4.6), community: "photography-enthusiasts-delhi",
    description: "Morning light on the tombs and birds. We'll do a short composition exercise and share favourites in the group afterwards.",
  },
  {
    id: "demo-football-delhi", title: "Weeknight 7-a-side at Siri Fort", category: "football", image: "1606925797300-0b35e9d1794e",
    city: "delhi", venue: "Siri Fort Sports Complex", address: "August Kranti Marg, New Delhi, Delhi 110049",
    meetingPoint: "Turf 3 entrance", at: [28.553, 77.219], day: 3, hour: 20, durationH: 1.5,
    joined: 14, max: 14, fee: 250, joinMode: "AUTO", host: host("demo-host-15", "Karthik V.", false, 4.2),
    description: "Fast-paced 7-a-side. This one is full — follow the community to hear about the next game.",
  },
  {
    id: "demo-photo-mumbai", title: "Golden-hour photo walk at Marine Drive", category: "photography",
    city: "mumbai", venue: "Marine Drive", address: "Netaji Subhash Chandra Bose Road, Mumbai 400020",
    meetingPoint: "Near NCPA, Nariman Point end", at: [18.944, 72.8235], day: 2, hour: 17, minute: 30, durationH: 2,
    joined: 7, max: 12, fee: 0, joinMode: "AUTO", host: host("demo-host-8", "Karan S.", true, 4.8),
    description: "Sunset over the Queen's Necklace. Bring any camera; we'll finish with chai at the promenade.",
  },
  {
    id: "demo-movie-mumbai", title: "Friday night movie + dinner", category: "movies",
    city: "mumbai", venue: "Andheri West multiplex", address: "Andheri West, Mumbai 400053",
    meetingPoint: "Multiplex box office", at: [19.1364, 72.8296], day: 4, hour: 19, durationH: 4,
    joined: 3, max: 6, fee: 0, joinMode: "APPROVAL", host: host("demo-host-16", "Tanya G.", true, 4.4),
    description: "We'll pick the movie in the group chat by Thursday, book seats together, and grab dinner after.",
  },
  {
    id: "demo-football-kolkata", title: "5-a-side football, all levels welcome", category: "football", image: "1574629810360-7efbbe195018",
    city: "kolkata", venue: "Salt Lake turf, Sector V", address: "Sector V, Bidhannagar, Kolkata 700091",
    meetingPoint: "Turf gate", at: [22.576, 88.433], day: 1, hour: 20, durationH: 1.5,
    joined: 9, max: 10, fee: 200, joinMode: "AUTO", host: host("demo-host-6", "Sourav D.", false, 4.4),
    description: "One spot left! Casual 5-a-side with rolling subs. Turf cost split equally.",
  },
  {
    id: "demo-food-kolkata", title: "Park Street food crawl", category: "food-exploration",
    city: "kolkata", venue: "Park Street", address: "Park Street, Kolkata 700016",
    meetingPoint: "Park Street Metro, Gate 2", at: [22.5535, 88.3517], day: 6, hour: 18, durationH: 3,
    joined: 4, max: 8, fee: 0, joinMode: "APPROVAL", host: host("demo-host-17", "Rimjhim B.", true, 4.9),
    description: "Kathi rolls, momos and a classic Park Street dessert stop. Pay for what you eat.",
  },
  {
    id: "demo-cycling-pune", title: "Weekend ride to Sinhagad base", category: "cycling",
    city: "pune", venue: "Khadakwasla Dam viewpoint", address: "Khadakwasla, Pune, Maharashtra 411024",
    meetingPoint: "Dam viewpoint parking", at: [18.443, 73.766], day: 4, hour: 6, durationH: 4,
    joined: 6, max: 15, fee: 0, joinMode: "AUTO", host: host("demo-host-5", "Aditya P.", true, null),
    description: "About 40 km round trip with one climb. We regroup every 10 km. Hybrids and road bikes welcome.",
  },
  {
    id: "demo-cafe-pune", title: "Coffee & conversation for newcomers", category: "cafe-meetups", image: "1495474472287-4d71bcdd2085",
    city: "pune", venue: "FC Road cafe", address: "Fergusson College Road, Pune 411004",
    meetingPoint: "Cafe entrance", at: [18.5236, 73.8417], day: 0, hour: 17, durationH: 2,
    joined: 4, max: 8, fee: 0, joinMode: "AUTO", host: host("demo-host-18", "Ira K.", true, 4.7),
    description: "New to Pune? Come meet other people who just moved here. Everyone buys their own coffee.",
  },
  {
    id: "demo-cafe-jaipur", title: "Book lovers' cafe meetup", category: "cafe-meetups",
    city: "jaipur", venue: "C-Scheme cafe district", address: "C-Scheme, Jaipur, Rajasthan 302001",
    meetingPoint: "Outside the cafe, Prithviraj Road", at: [26.91, 75.8], day: 5, hour: 16, durationH: 2,
    joined: 4, max: 8, fee: 0, joinMode: "APPROVAL", host: host("demo-host-7", "Priya M.", true, 4.7),
    description: "Bring a book you loved and tell us why in two minutes. Fiction, non-fiction, Hindi, English — all welcome.",
  },
  {
    id: "demo-trek-jaipur", title: "Nahargarh Fort sunset hike", category: "trekking", image: "1506905925346-21bda4d32df4",
    city: "jaipur", venue: "Nahargarh Fort trail", address: "Krishna Nagar, Jaipur, Rajasthan 302002",
    meetingPoint: "Trailhead near Puraniya Basti", at: [26.9373, 75.8155], day: 3, hour: 16, durationH: 3,
    joined: 6, max: 15, fee: 0, joinMode: "AUTO", host: host("demo-host-19", "Devendra S.", true, 4.6),
    description: "A short, steep hike up to the fort for sunset over the Pink City. Easy-moderate.",
  },
  {
    id: "demo-cricket-lucknow", title: "Tennis-ball cricket by the Gomti", category: "cricket",
    city: "lucknow", venue: "Gomti Riverfront Park", address: "Gomti Nagar, Lucknow, Uttar Pradesh 226010",
    meetingPoint: "Riverfront Park gate 3", at: [26.856, 80.964], day: 1, hour: 7, durationH: 2,
    joined: 8, max: 12, fee: 0, joinMode: "AUTO", host: host("demo-host-20", "Aman T.", false, 4.1),
    description: "Free morning match — 6 vs 6. Bring water and a cap.",
  },
  {
    id: "demo-basketball-chennai", title: "3v3 pickup basketball", category: "basketball",
    city: "chennai", venue: "Besant Nagar public court", address: "Besant Nagar, Chennai, Tamil Nadu 600090",
    meetingPoint: "Court near the beach road", at: [13.0002, 80.2668], day: 2, hour: 18, durationH: 2,
    joined: 4, max: 9, fee: 0, joinMode: "AUTO", host: host("demo-host-21", "Vignesh R.", true, 4.5),
    description: "Winners stay on. All levels — we balance teams each game.",
  },
  {
    id: "demo-travel-chennai", title: "Day trip to Mahabalipuram", category: "travel", image: "1488646953014-85cb44e25828",
    city: "chennai", venue: "Mahabalipuram", address: "Mamallapuram, Tamil Nadu 603104",
    meetingPoint: "Thiruvanmiyur bus terminus", at: [12.9822, 80.2594], day: 6, hour: 7, durationH: 10,
    joined: 5, max: 8, fee: 600, joinMode: "APPROVAL", host: host("demo-host-22", "Lakshmi N.", true, 4.9),
    description: "Shore Temple, Five Rathas and a seafood lunch. The fee covers a shared AC tempo traveller both ways.",
  },
  {
    id: "demo-cycling-chandigarh", title: "Sukhna Lake sunrise ride", category: "cycling",
    city: "chandigarh", venue: "Sukhna Lake", address: "Sector 1, Chandigarh 160001",
    meetingPoint: "Lake club parking", at: [30.7421, 76.8188], day: 3, hour: 6, durationH: 2,
    joined: 7, max: 15, fee: 0, joinMode: "AUTO", host: host("demo-host-23", "Gurpreet K.", true, 4.7),
    description: "Easy 15 km loop through the city's green belt, with a stop at the lake.",
  },
  {
    id: "demo-food-indore", title: "Sarafa Bazaar night food walk", category: "food-exploration",
    city: "indore", venue: "Sarafa Bazaar", address: "Sarafa Bazaar, Indore, Madhya Pradesh 452002",
    meetingPoint: "Rajwada Palace main gate", at: [22.718, 75.855], day: 2, hour: 21, durationH: 2,
    joined: 6, max: 10, fee: 0, joinMode: "AUTO", host: host("demo-host-24", "Mohit J.", true, 4.8),
    description: "Garadu, bhutte ka kees, malpua and more — Indore's famous night market. Pay for what you eat.",
  },
  {
    id: "demo-travel-guwahati", title: "Brahmaputra riverside evening", category: "travel",
    city: "guwahati", venue: "Uzan Bazar riverfront", address: "Uzan Bazar, Guwahati, Assam 781001",
    meetingPoint: "Riverfront entrance near the ghat", at: [26.189, 91.753], day: 4, hour: 16, durationH: 3,
    joined: 3, max: 10, fee: 0, joinMode: "APPROVAL", host: host("demo-host-25", "Bidisha D.", true, 4.6),
    description: "A slow evening walk along the river ending at sunset. Great for meeting people new to the city.",
  },
  {
    id: "demo-gaming-ahmedabad", title: "FIFA & Mario Kart tournament night", category: "gaming", image: "1542751371-adc38448a05e",
    city: "ahmedabad", venue: "Gaming lounge, Navrangpura", address: "Navrangpura, Ahmedabad, Gujarat 380009",
    meetingPoint: "Lounge reception", at: [23.0365, 72.5611], day: 5, hour: 18, durationH: 4,
    joined: 10, max: 16, fee: 200, joinMode: "AUTO", host: host("demo-host-26", "Parth S.", false, null),
    description: "Knockout brackets, console hire included in the fee. Bring your own controller if you prefer.",
  },
  {
    id: "demo-photo-bhopal", title: "Upper Lake birding & photography", category: "photography",
    city: "bhopal", venue: "Van Vihar National Park", address: "Van Vihar Road, Bhopal, Madhya Pradesh 462002",
    meetingPoint: "Van Vihar Gate 2", at: [23.243, 77.38], day: 6, hour: 6, minute: 30, durationH: 3,
    joined: 4, max: 10, fee: 0, joinMode: "APPROVAL", host: host("demo-host-27", "Sana Q.", true, 4.8),
    description: "Winter migratory birds around the lake. Binoculars and zoom lenses help but aren't required.",
  },
  {
    id: "demo-cafe-varanasi", title: "Assi Ghat chai & sunrise", category: "cafe-meetups", image: "1529156069898-49953e39b3ac",
    city: "varanasi", venue: "Assi Ghat", address: "Assi Ghat, Varanasi, Uttar Pradesh 221005",
    meetingPoint: "Top of the Assi Ghat steps", at: [25.2867, 83.006], day: 1, hour: 5, minute: 30, durationH: 2,
    joined: 3, max: 8, fee: 0, joinMode: "AUTO", host: host("demo-host-28", "Ayush M.", true, 4.9),
    description: "Watch Subah-e-Banaras, then chai at a ghat-side stall. Travellers and locals both welcome.",
  },
];

const COMMUNITY_SEEDS: (Omit<CommunityDetail, "category" | "city" | "isDemo" | "coverImageUrl" | "slug"> & {
  category: string;
  city: string;
  image?: string;
})[] = [
  {
    id: "cricket-lovers-patna", name: "Cricket Lovers – Patna", tagline: "Evening and weekend matches across Patna",
    category: "cricket", city: "patna", image: "1593341646782-e0b495cff86d", memberCount: 186,
    interests: ["Tennis-ball cricket", "Box cricket", "Weekend tournaments"],
    description: "Started by a few colleagues who couldn't find enough players after work, Cricket Lovers – Patna now runs games most evenings and a box-cricket morning every Sunday. Every level is welcome; teams are balanced each match.",
    guidelines: ["Respect every player regardless of skill.", "Confirm or leave a game at least 2 hours before.", "Turf costs are split equally and shared in advance."],
    createdAt: "2025-03-14T00:00:00Z", organiser: host("demo-host-1", "Rahul K.", true, 4.8),
    recurring: [{ title: "After-work match", schedule: "Mon, Wed, Fri · 6:00 PM" }, { title: "Sunday box cricket", schedule: "Sundays · 7:00 AM" }],
  },
  {
    id: "weekend-trekkers-bengaluru", name: "Weekend Trekkers – Bengaluru", tagline: "Sunrise treks within 100 km of the city",
    category: "trekking", city: "bengaluru", image: "1506905925346-21bda4d32df4", memberCount: 742,
    interests: ["Night treks", "Sunrise hikes", "Carpooling"],
    description: "We pick one or two treks every weekend — Skandagiri, Savandurga, Makalidurga and beyond — with experienced trek leads and a sweep at the back. Carpools are organised in each activity's group chat.",
    guidelines: ["Follow the trek lead's instructions on the trail.", "Leave no trace — carry back everything you bring.", "Beginners: say so in your join request so we can pace accordingly."],
    createdAt: "2024-11-02T00:00:00Z", organiser: host("demo-host-2", "Ananya S.", true, 4.9),
    recurring: [{ title: "Sunrise trek", schedule: "Most Saturdays · 4:30 AM" }],
  },
  {
    id: "badminton-players-hyderabad", name: "Badminton Players – Hyderabad", tagline: "Doubles for every level, five days a week",
    category: "badminton", city: "hyderabad", memberCount: 318,
    interests: ["Doubles", "Intermediate", "Early mornings"],
    description: "Courts booked across Gachibowli, Madhapur and Kondapur. Sessions are tagged beginner, intermediate or advanced so you always get a good game.",
    guidelines: ["Non-marking shoes only.", "Rotate partners — no fixed pairs during open sessions."],
    createdAt: "2025-01-20T00:00:00Z", organiser: host("demo-host-3", "Vikram R.", false, 4.6),
    recurring: [{ title: "Open doubles", schedule: "Tue & Thu · 7:00 PM" }],
  },
  {
    id: "food-explorers-delhi", name: "Food Explorers – Delhi", tagline: "Street food, old favourites and hidden gems",
    category: "food-exploration", city: "delhi", memberCount: 1204,
    interests: ["Street food", "Food walks", "Regional cuisine"],
    description: "Weekly walks through Old Delhi, Majnu ka Tilla, Lajpat Nagar and more. Everyone pays for what they eat; the walk itself is always free.",
    guidelines: ["Share allergies with the host before the walk.", "Be kind to vendors and neighbours — we're guests."],
    createdAt: "2024-08-09T00:00:00Z", organiser: host("demo-host-4", "Meera J.", true, 5.0),
    recurring: [{ title: "Old Delhi walk", schedule: "Saturdays · 5:00 PM" }],
  },
  {
    id: "cycling-community-pune", name: "Cycling Community – Pune", tagline: "Dawn rides, from easy loops to Sinhagad climbs",
    category: "cycling", city: "pune", memberCount: 455,
    interests: ["Road cycling", "Beginner loops", "Hill climbs"],
    description: "Weekend rides grouped by pace so nobody is left behind. Helmets mandatory; lights required before sunrise.",
    guidelines: ["Helmet on, always.", "Ride single file on main roads.", "Regroup at every marked stop."],
    createdAt: "2025-05-01T00:00:00Z", organiser: host("demo-host-5", "Aditya P.", true, null),
    recurring: [{ title: "Sunday long ride", schedule: "Sundays · 6:00 AM" }],
  },
  {
    id: "photography-enthusiasts-delhi", name: "Photography Enthusiasts – Delhi", tagline: "Photo walks, critiques and golden hours",
    category: "photography", city: "delhi", memberCount: 389,
    interests: ["Street photography", "Heritage", "Mobile photography"],
    description: "Monthly heritage photo walks and a friendly critique thread in the group. Any camera welcome, including phones.",
    guidelines: ["Ask before photographing people.", "Credit fellow members when sharing their photos."],
    createdAt: "2025-02-11T00:00:00Z", organiser: host("demo-host-14", "Zoya H.", true, 4.6),
    recurring: [{ title: "Heritage photo walk", schedule: "First Sunday · 7:00 AM" }],
  },
  {
    id: "cafe-hoppers-jaipur", name: "Cafe Hoppers – Jaipur", tagline: "Books, board games and good coffee",
    category: "cafe-meetups", city: "jaipur", image: "1543269865-cbf427effbad", memberCount: 141,
    interests: ["Book club", "Board games", "Newcomers"],
    description: "Low-key meetups at a different cafe each week. A great way to meet people if you're new to Jaipur.",
    guidelines: ["Everyone pays for their own order.", "No sales pitches or promotions."],
    createdAt: "2025-06-18T00:00:00Z", organiser: host("demo-host-7", "Priya M.", true, 4.7),
    recurring: [{ title: "Saturday cafe meetup", schedule: "Saturdays · 4:00 PM" }],
  },
  {
    id: "football-weeknights-kolkata", name: "Weeknight Football – Kolkata", tagline: "5-a-side and 7-a-side across Salt Lake",
    category: "football", city: "kolkata", memberCount: 276,
    interests: ["5-a-side", "Turf football", "All levels"],
    description: "Turf games four nights a week. Costs are split per head; bibs and balls provided.",
    guidelines: ["Turf shoes or studs only.", "No slide tackles on turf."],
    createdAt: "2025-04-04T00:00:00Z", organiser: host("demo-host-6", "Sourav D.", false, 4.4),
    recurring: [{ title: "Weeknight 5-a-side", schedule: "Mon–Thu · 8:00 PM" }],
  },
];

export function buildDemoActivities(now: Date = new Date()): ActivityDetail[] {
  return SEEDS.map((s, i) => {
    const startsAt = istAt(s.day, s.hour, s.minute ?? 0, now);
    const category = cat(s.category);
    const community = s.community ? COMMUNITY_SEEDS.find((x) => x.id === s.community) : undefined;
    return {
      id: s.id,
      title: s.title,
      category,
      coverImageUrl: s.image ? img(s.image) : category.imageUrl,
      city: cityRef(s.city),
      venueName: s.venue,
      venueAddress: s.address,
      meetingPoint: s.meetingPoint,
      venueLocation: { lat: s.at[0], lng: s.at[1] },
      startsAt,
      endsAt: new Date(new Date(startsAt).getTime() + s.durationH * 3600_000).toISOString(),
      timezone: "Asia/Kolkata",
      distanceKm: null,
      participantCount: s.joined,
      maxParticipants: s.max,
      minParticipants: s.min ?? Math.min(2, s.max),
      feePaise: s.fee * 100,
      joinMode: s.joinMode,
      host: s.host,
      communityId: community?.id ?? null,
      community: community ? { id: community.id, slug: community.id, name: community.name } : null,
      visibility: "PUBLIC",
      description: s.description,
      rules: DEFAULT_RULES[s.category] ?? [],
      cancellationPolicy: s.fee > 0 ? CANCELLATION_PAID : CANCELLATION_FREE,
      members: membersFor(i + 1, s.joined),
      isDemo: true,
    };
  });
}

export function buildDemoCommunities(): CommunityDetail[] {
  return COMMUNITY_SEEDS.map(({ category, city, image, ...rest }) => {
    const cat_ = cat(category);
    return {
      ...rest,
      slug: rest.id,
      category: cat_,
      city: cityRef(city),
      coverImageUrl: image ? img(image, 1200) : cat_.imageUrl.replace("w=800", "w=1200"),
      isDemo: true,
    };
  });
}
