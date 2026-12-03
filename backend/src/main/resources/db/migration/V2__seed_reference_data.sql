-- Reference data. Cities are a starting set; the full list of Indian cities and towns is imported separately.
-- Featured cities are a marketing choice only — nothing in the application is restricted to them.

INSERT INTO cities (id, slug, name, state, latitude, longitude, centroid, tier, is_featured) VALUES
  (gen_random_uuid(), 'bengaluru', 'Bengaluru', 'Karnataka', 12.9716, 77.5946, ST_SetSRID(ST_MakePoint(77.5946, 12.9716), 4326)::geography, 1, true),
  (gen_random_uuid(), 'delhi', 'Delhi', 'Delhi', 28.6139, 77.209, ST_SetSRID(ST_MakePoint(77.209, 28.6139), 4326)::geography, 1, true),
  (gen_random_uuid(), 'mumbai', 'Mumbai', 'Maharashtra', 19.076, 72.8777, ST_SetSRID(ST_MakePoint(72.8777, 19.076), 4326)::geography, 1, true),
  (gen_random_uuid(), 'hyderabad', 'Hyderabad', 'Telangana', 17.385, 78.4867, ST_SetSRID(ST_MakePoint(78.4867, 17.385), 4326)::geography, 1, true),
  (gen_random_uuid(), 'chennai', 'Chennai', 'Tamil Nadu', 13.0827, 80.2707, ST_SetSRID(ST_MakePoint(80.2707, 13.0827), 4326)::geography, 1, true),
  (gen_random_uuid(), 'kolkata', 'Kolkata', 'West Bengal', 22.5726, 88.3639, ST_SetSRID(ST_MakePoint(88.3639, 22.5726), 4326)::geography, 1, true),
  (gen_random_uuid(), 'pune', 'Pune', 'Maharashtra', 18.5204, 73.8567, ST_SetSRID(ST_MakePoint(73.8567, 18.5204), 4326)::geography, 1, true),
  (gen_random_uuid(), 'patna', 'Patna', 'Bihar', 25.5941, 85.1376, ST_SetSRID(ST_MakePoint(85.1376, 25.5941), 4326)::geography, 2, true),
  (gen_random_uuid(), 'jaipur', 'Jaipur', 'Rajasthan', 26.9124, 75.7873, ST_SetSRID(ST_MakePoint(75.7873, 26.9124), 4326)::geography, 2, true),
  (gen_random_uuid(), 'lucknow', 'Lucknow', 'Uttar Pradesh', 26.8467, 80.9462, ST_SetSRID(ST_MakePoint(80.9462, 26.8467), 4326)::geography, 2, true),
  (gen_random_uuid(), 'ahmedabad', 'Ahmedabad', 'Gujarat', 23.0225, 72.5714, ST_SetSRID(ST_MakePoint(72.5714, 23.0225), 4326)::geography, 1, true),
  (gen_random_uuid(), 'chandigarh', 'Chandigarh', 'Chandigarh', 30.7333, 76.7794, ST_SetSRID(ST_MakePoint(76.7794, 30.7333), 4326)::geography, 2, true),
  (gen_random_uuid(), 'guwahati', 'Guwahati', 'Assam', 26.1445, 91.7362, ST_SetSRID(ST_MakePoint(91.7362, 26.1445), 4326)::geography, 2, true),
  (gen_random_uuid(), 'indore', 'Indore', 'Madhya Pradesh', 22.7196, 75.8577, ST_SetSRID(ST_MakePoint(75.8577, 22.7196), 4326)::geography, 2, true),
  (gen_random_uuid(), 'bhopal', 'Bhopal', 'Madhya Pradesh', 23.2599, 77.4126, ST_SetSRID(ST_MakePoint(77.4126, 23.2599), 4326)::geography, 2, true),
  (gen_random_uuid(), 'varanasi', 'Varanasi', 'Uttar Pradesh', 25.3176, 82.9739, ST_SetSRID(ST_MakePoint(82.9739, 25.3176), 4326)::geography, 2, false),
  (gen_random_uuid(), 'kochi', 'Kochi', 'Kerala', 9.9312, 76.2673, ST_SetSRID(ST_MakePoint(76.2673, 9.9312), 4326)::geography, 2, false),
  (gen_random_uuid(), 'dehradun', 'Dehradun', 'Uttarakhand', 30.3165, 78.0322, ST_SetSRID(ST_MakePoint(78.0322, 30.3165), 4326)::geography, 2, false),
  (gen_random_uuid(), 'shillong', 'Shillong', 'Meghalaya', 25.5788, 91.8933, ST_SetSRID(ST_MakePoint(91.8933, 25.5788), 4326)::geography, 2, false),
  (gen_random_uuid(), 'mysuru', 'Mysuru', 'Karnataka', 12.2958, 76.6394, ST_SetSRID(ST_MakePoint(76.6394, 12.2958), 4326)::geography, 2, false),
  (gen_random_uuid(), 'bhubaneswar', 'Bhubaneswar', 'Odisha', 20.2961, 85.8245, ST_SetSRID(ST_MakePoint(85.8245, 20.2961), 4326)::geography, 2, false),
  (gen_random_uuid(), 'ranchi', 'Ranchi', 'Jharkhand', 23.3441, 85.3096, ST_SetSRID(ST_MakePoint(85.3096, 23.3441), 4326)::geography, 2, false),
  (gen_random_uuid(), 'gaya', 'Gaya', 'Bihar', 24.7914, 85.0002, ST_SetSRID(ST_MakePoint(85.0002, 24.7914), 4326)::geography, 2, false),
  (gen_random_uuid(), 'coimbatore', 'Coimbatore', 'Tamil Nadu', 11.0168, 76.9558, ST_SetSRID(ST_MakePoint(76.9558, 11.0168), 4326)::geography, 2, false),
  (gen_random_uuid(), 'visakhapatnam', 'Visakhapatnam', 'Andhra Pradesh', 17.6868, 83.2185, ST_SetSRID(ST_MakePoint(83.2185, 17.6868), 4326)::geography, 2, false),
  (gen_random_uuid(), 'srinagar', 'Srinagar', 'Jammu and Kashmir', 34.0837, 74.7973, ST_SetSRID(ST_MakePoint(74.7973, 34.0837), 4326)::geography, 2, false),
  (gen_random_uuid(), 'panaji', 'Panaji', 'Goa', 15.4909, 73.8278, ST_SetSRID(ST_MakePoint(73.8278, 15.4909), 4326)::geography, 2, false);

INSERT INTO activity_categories (id, slug, name, name_hi, image_url, sort_order) VALUES
  (gen_random_uuid(), 'cricket', 'Cricket', 'क्रिकेट', 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=800&q=70', 0),
  (gen_random_uuid(), 'football', 'Football', 'फ़ुटबॉल', 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=800&q=70', 1),
  (gen_random_uuid(), 'badminton', 'Badminton', 'बैडमिंटन', 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=800&q=70', 2),
  (gen_random_uuid(), 'basketball', 'Basketball', 'बास्केटबॉल', 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=800&q=70', 3),
  (gen_random_uuid(), 'trekking', 'Trekking', 'ट्रेकिंग', 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=70', 4),
  (gen_random_uuid(), 'travel', 'Travel', 'यात्रा', 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=70', 5),
  (gen_random_uuid(), 'movies', 'Movies', 'फ़िल्में', 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=70', 6),
  (gen_random_uuid(), 'cafe-meetups', 'Cafe meetups', 'कैफ़े मुलाक़ातें', 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=70', 7),
  (gen_random_uuid(), 'food-exploration', 'Food exploration', 'खाने की खोज', 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=70', 8),
  (gen_random_uuid(), 'cycling', 'Cycling', 'साइक्लिंग', 'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=800&q=70', 9),
  (gen_random_uuid(), 'gaming', 'Gaming', 'गेमिंग', 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=800&q=70', 10),
  (gen_random_uuid(), 'photography', 'Photography', 'फ़ोटोग्राफ़ी', 'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=800&q=70', 11);

INSERT INTO interests (id, slug, name, category_id)
  SELECT gen_random_uuid(), 'tennis-ball-cricket', 'Tennis-ball cricket', id FROM activity_categories WHERE slug = 'cricket'
UNION ALL
  SELECT gen_random_uuid(), 'box-cricket', 'Box cricket', id FROM activity_categories WHERE slug = 'cricket'
UNION ALL
  SELECT gen_random_uuid(), 'leather-ball-cricket', 'Leather-ball cricket', id FROM activity_categories WHERE slug = 'cricket'
UNION ALL
  SELECT gen_random_uuid(), '5-a-side', '5-a-side', id FROM activity_categories WHERE slug = 'football'
UNION ALL
  SELECT gen_random_uuid(), 'turf-football', 'Turf football', id FROM activity_categories WHERE slug = 'football'
UNION ALL
  SELECT gen_random_uuid(), 'doubles', 'Doubles', id FROM activity_categories WHERE slug = 'badminton'
UNION ALL
  SELECT gen_random_uuid(), 'singles', 'Singles', id FROM activity_categories WHERE slug = 'badminton'
UNION ALL
  SELECT gen_random_uuid(), '3v3-pickup', '3v3 pickup', id FROM activity_categories WHERE slug = 'basketball'
UNION ALL
  SELECT gen_random_uuid(), 'day-hikes', 'Day hikes', id FROM activity_categories WHERE slug = 'trekking'
UNION ALL
  SELECT gen_random_uuid(), 'night-treks', 'Night treks', id FROM activity_categories WHERE slug = 'trekking'
UNION ALL
  SELECT gen_random_uuid(), 'himalayan-treks', 'Himalayan treks', id FROM activity_categories WHERE slug = 'trekking'
UNION ALL
  SELECT gen_random_uuid(), 'weekend-getaways', 'Weekend getaways', id FROM activity_categories WHERE slug = 'travel'
UNION ALL
  SELECT gen_random_uuid(), 'road-trips', 'Road trips', id FROM activity_categories WHERE slug = 'travel'
UNION ALL
  SELECT gen_random_uuid(), 'heritage-walks', 'Heritage walks', id FROM activity_categories WHERE slug = 'travel'
UNION ALL
  SELECT gen_random_uuid(), 'bollywood', 'Bollywood', id FROM activity_categories WHERE slug = 'movies'
UNION ALL
  SELECT gen_random_uuid(), 'regional-cinema', 'Regional cinema', id FROM activity_categories WHERE slug = 'movies'
UNION ALL
  SELECT gen_random_uuid(), 'film-clubs', 'Film clubs', id FROM activity_categories WHERE slug = 'movies'
UNION ALL
  SELECT gen_random_uuid(), 'book-club', 'Book club', id FROM activity_categories WHERE slug = 'cafe-meetups'
UNION ALL
  SELECT gen_random_uuid(), 'board-games', 'Board games', id FROM activity_categories WHERE slug = 'cafe-meetups'
UNION ALL
  SELECT gen_random_uuid(), 'language-exchange', 'Language exchange', id FROM activity_categories WHERE slug = 'cafe-meetups'
UNION ALL
  SELECT gen_random_uuid(), 'street-food', 'Street food', id FROM activity_categories WHERE slug = 'food-exploration'
UNION ALL
  SELECT gen_random_uuid(), 'regional-cuisine', 'Regional cuisine', id FROM activity_categories WHERE slug = 'food-exploration'
UNION ALL
  SELECT gen_random_uuid(), 'home-baking', 'Home baking', id FROM activity_categories WHERE slug = 'food-exploration'
UNION ALL
  SELECT gen_random_uuid(), 'road-cycling', 'Road cycling', id FROM activity_categories WHERE slug = 'cycling'
UNION ALL
  SELECT gen_random_uuid(), 'night-rides', 'Night rides', id FROM activity_categories WHERE slug = 'cycling'
UNION ALL
  SELECT gen_random_uuid(), 'console-gaming', 'Console gaming', id FROM activity_categories WHERE slug = 'gaming'
UNION ALL
  SELECT gen_random_uuid(), 'mobile-esports', 'Mobile esports', id FROM activity_categories WHERE slug = 'gaming'
UNION ALL
  SELECT gen_random_uuid(), 'street-photography', 'Street photography', id FROM activity_categories WHERE slug = 'photography'
UNION ALL
  SELECT gen_random_uuid(), 'wildlife-photography', 'Wildlife photography', id FROM activity_categories WHERE slug = 'photography'
UNION ALL
  SELECT gen_random_uuid(), 'mobile-photography', 'Mobile photography', id FROM activity_categories WHERE slug = 'photography';
