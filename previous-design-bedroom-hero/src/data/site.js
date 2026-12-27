const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Prefix an absolute path with the deploy base. */
export const u = (p) => base + p;
export const site = {
  name: 'VR Happy Homes', phone: '+91 90477 77847', tel: '+919047777847', wa: '919047777847',
  email: 'vrhappyhomes@gmail.com',
  address: 'VeeAar Complex, Nanjundapuram Rd, Ramanathapuram, Coimbatore, Tamil Nadu 641045',
  instagram: 'https://www.instagram.com/vrhappyhomes/',
  facebook: 'https://www.facebook.com/profile.php/?id=100093577632270',
  directions: 'https://www.google.com/maps/dir/?api=1&destination=VR+Happy+Homes+Ramanathapuram+Coimbatore',
  mapEmbed: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3916.6368327447694!2d76.99664227504492!3d10.990760689171372!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3ba8f5a8ffffffe7%3A0x7b227ac67c9bde6!2sVR%20Happy%20Homes!5e0!3m2!1sen!2sin!4v1710487665471!5m2!1sen!2sin',
};
export const nav = [
  ['Home', '/'], ['Stays', '/rooms/'], ['Amenities', '/amenities/'], ['About', '/about/'],
  ['Gallery', '/gallery/'], ['Location', '/#location'], ['Contact', '/contact/'],
];
export const more = [['Long stays', '/long-stays/'], ['Banquet hall', '/veda-banquet-hall/'], ['Nearby attractions', '/nearby/'], ['Guest reviews', '/reviews/']];
// Photos come from the current website; see docs/IMAGE-MAPPING.md for their status.
export const places = [
  ['Dhyanalinga', 'dhyanalinga', 'A meditative space in the foothills of the Velliangiri Mountains, consecrated in 1999. It belongs to no single faith and asks for no ritual or prayer.', 'The Dhyanalinga under its brick dome, lit by lamps'],
  ['Adiyogi', 'adiyogi', 'The giant statue of Shiva as the first yogi, near the Dhyanalinga. The two are easy to see in one trip.', 'The dark Adiyogi statue of Shiva against a blue sky'],
  ['Marudhamalai Temple', 'marudhamalai', 'A 12th-century Murugan temple in the foothills of the Western Ghats. Ordinary weekdays are the calmest time to go.', 'The painted tower and steps of Marudhamalai Temple below the hills'],
];
// Rates, sizes and cots are taken from vrhappyhomes.in/coimbatore (December 2026).
// Confirmed by the owner on 27 December 2026: 3 guests in the 2-cot and 3-cot rooms, 1,000 sq ft for the Deluxe, safe and rain shower offered.
export const rooms = [
  { slug: 'single-room-with-2-cots', name: 'Single Room (2 Cots)', price: 1200, size: 333, guests: 3, baths: 1, cots: ['s', 's'], lead: 'two-cots',
    photos: ['two-cots', 'two-cots-entrance', 'two-cots-tv', 'two-cots-seating'],
    line: 'Two single cots, two wardrobes and a tall window.',
    text: 'The simplest way to stay with us. Two single cots in a long, bright room, with wardrobes to unpack into, a wall TV and an attached bathroom.' },
  { slug: 'single-room-with-3-cots', name: 'Single Room (3 Cots)', price: 1600, size: 333, guests: 3, baths: 1, cots: ['s', 's', 's'], lead: 'three-cots',
    photos: ['three-cots', 'three-cots-sofa', 'three-cots-striped', 'three-cots-desk'],
    line: 'Three single cots with a sofa to sit on.',
    text: 'Three single cots side by side, with a sofa, a wardrobe and an attached bathroom. A good fit for friends travelling together or parents with a grown child.' },
  { slug: 'single-room-with-4-cots', name: 'Single Room (4 Cots)', price: 2200, size: 430, guests: 6, baths: 1, cots: ['s', 's', 's', 's'], lead: 'four-cots',
    photos: ['four-cots', 'four-cots-entrance', 'four-cots-printed', 'four-cots-seating'],
    line: 'Everyone in one large room.',
    text: 'Our largest single room keeps the whole family together. Four single cots, lounge seating, a wardrobe and a TV, with an attached bathroom.' },
  { slug: '2bhk-standard', name: '2BHK Standard', price: 3600, size: 800, guests: 6, baths: 2, cots: ['d', 'd'], lead: 'standard-living', card: 'standard-bedroom',
    photos: ['standard-living', 'standard-bedroom', 'standard-dining', 'standard-kitchen', 'standard-second-bedroom', 'standard-bedroom-wardrobe', 'standard-second-bedroom-window', 'standard-second-bedroom-tv'],
    line: 'Two bedrooms, a living room and your own kitchen.',
    text: 'A complete apartment. Two bedrooms with double cots, two bathrooms, a living room with a corner sofa and dining table, and a kitchen with a window over the sink.' },
  { slug: '2bhk-deluxe', name: '2BHK Deluxe', price: 4000, size: 1000, guests: 6, baths: 2, cots: ['d', 'd'], lead: 'deluxe-bedroom',
    photos: ['deluxe-bedroom', 'deluxe-living', 'deluxe-kitchen', 'deluxe-bedroom-balcony', 'deluxe-dining', 'deluxe-bedroom-window', 'deluxe-bedroom-chairs', 'deluxe-bedroom-ac', 'deluxe-second-bedroom'],
    line: 'The most space we have, with a balcony.',
    text: 'Our largest apartment. Two bedrooms with double cots, two bathrooms, a living and dining room, a fitted kitchen with hob and microwave, and a door out to the balcony.' },
];
export const reviews = [
  ['The best hotel I’ve ever been privileged enough to stay at. High quality rooms and it was so useful where function hall was available so guests stayed n rested well n attended the function happy without traveling', 'Shree Devi'],
  ['Fantastic place with great service and centrally located. The rooms were spacious and good for 6 to 8 people.', 'Vijay Srinivas Ganesan'],
  ['Great experience and perhaps the best said an example for what a home stay is all about. Well maintained and spacious rooms. The location was great. The staffs is also good and humble. The owners were very friendly and made us feel at home. I am 100% satisfied. I would highly recommend this place.', 'Vanditha pr'],
  ['Nice and good place to stay with family. Surroundings are good too.. car parking facility is available. Well maintained and clean.. Room service is good. 100% safe and secure. Had 3 days a calm and good stay with family and friends.', 'Sangeetha Rajan'],
  ['My experience at VEE AAR complex was amazing. I can’t wish for a more affordable and comfortable stay here at Coimbatore. Mr Mohan is very cooperating and available 24×7 for any issue. Other staff members are also good. The fully furnished room is enough for two. I highly recommend this place.', 'Nitish Khosla'],
  ['Good service, nice rooms and Ramesh was good in helping', 'Abhilash Reddy'],
  ['Room was kept neat and clean while occupying. Bath room and facilities okay. Room services can be introduced eventually.', 'P Natesan'],
  ['Rooms are spacious, clean. Well maintained and good service provided', 'Gokul Hassan'],
];
export const amenities = {
  'In the rooms': ['Air conditioner', 'LED TV', 'Hot and cold water, 24 hours', 'Rain shower', 'Safe', 'Intercom', 'Private balcony in some rooms', 'Housekeeping'],
  'In the apartments': ['Living hall', 'Kitchen with stove', 'Refrigerator', 'Microwave oven'],
  'In the building': ['Lift from the basement to the third floor', 'Underground car parking', 'Full generator backup', 'Free wifi, on request', 'Watchmen, attendants and security cameras', 'Check-in and check-out at any hour'],
};
export const inr = (n) => '₹' + n.toLocaleString('en-IN');
