const User = require('../models/User');
const Property = require('../models/Property');
const Booking = require('../models/Booking');
const BookedNight = require('../models/BookedNight');
const Review = require('../models/Review');
const { reserveNightsForBooking } = require('../services/bookingService');

const SAMPLE_PROPERTIES = [
  {
    title: 'Oceanfront Glass Villa with Infinity Pool',
    description:
      'Wake up to panoramic Pacific waves in this architectural glass villa perched above Malibu. Designed with floor-to-ceiling sliding walls, a heated infinity pool, cedar sauna, and private coastal deck ideal for sunset dining and remote work.',
    propertyType: 'Villa',
    category: 'Beachfront',
    location: {
      address: '24810 Pacific Coast Hwy',
      city: 'Malibu',
      state: 'California',
      country: 'United States',
      zipCode: '90265',
      coordinates: { lat: 34.0356, lng: -118.6894 },
    },
    pricePerNight: 485,
    cleaningFee: 95,
    maxGuests: 6,
    bedrooms: 3,
    beds: 3,
    bathrooms: 3.5,
    amenities: ['WiFi', 'Kitchen', 'Pool', 'Air Conditioning', 'Free Parking', 'Workspace', 'Hot Tub'],
    houseRules: ['No smoking indoors', 'Quiet hours after 10 PM', 'No unauthorized parties'],
    isFeatured: true,
    instantBook: true,
    images: [
      { url: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80', caption: 'Infinity pool overlooking the ocean' },
      { url: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80', caption: 'Modern villa exterior' },
      { url: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80', caption: 'Sunlit oceanview living room' },
      { url: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80', caption: 'Primary ocean suite' },
    ],
  },
  {
    title: 'A-Frame Timber Cabin in the Aspen Pines',
    description:
      'Tucked inside a quiet pine grove 10 minutes from Aspen Mountain, this renovated A-frame cabin blends Scandinavian minimalism with cozy alpine warmth. Features a wood-burning fireplace, cedar soaking tub, and high-speed fiber Wi-Fi.',
    propertyType: 'Cabin',
    category: 'Cabins',
    location: {
      address: '412 Timberline Ridge Rd',
      city: 'Aspen',
      state: 'Colorado',
      country: 'United States',
      zipCode: '81611',
      coordinates: { lat: 39.1911, lng: -106.8175 },
    },
    pricePerNight: 320,
    cleaningFee: 75,
    maxGuests: 5,
    bedrooms: 2,
    beds: 3,
    bathrooms: 2,
    amenities: ['WiFi', 'Kitchen', 'Fireplace', 'Hot Tub', 'Free Parking', 'Washer', 'Workspace'],
    houseRules: ['Remove ski boots in mudroom', 'Pets welcome with prior notice'],
    isFeatured: true,
    instantBook: true,
    images: [
      { url: 'https://images.unsplash.com/photo-1542718610-a1d656d1884c?auto=format&fit=crop&w=1200&q=80', caption: 'Timber A-frame exterior' },
      { url: 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1200&q=80', caption: 'Cozy cabin interior' },
      { url: 'https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1200&q=80', caption: 'Forested mountain views' },
      { url: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80', caption: 'Warm bedroom retreat' },
    ],
  },
  {
    title: 'Caldera Cliffside Cave Suite with Plunge Pool',
    description:
      'Carved into volcanic cliffs in Oia, this iconic whitewashed suite offers uninterrupted caldera and sunset views. Enjoy breakfast on your private terrace, a heated cave plunge pool, and steps-away access to artisan boutiques.',
    propertyType: 'Boutique' === 'Boutique' ? 'House' : 'House',
    category: 'Amazing Views',
    location: {
      address: '18 Nik. Nomikou Path',
      city: 'Santorini',
      state: 'South Aegean',
      country: 'Greece',
      zipCode: '84702',
      coordinates: { lat: 36.4618, lng: 25.3753 },
    },
    pricePerNight: 410,
    cleaningFee: 60,
    maxGuests: 4,
    bedrooms: 2,
    beds: 2,
    bathrooms: 2,
    amenities: ['WiFi', 'Pool', 'Air Conditioning', 'Kitchen', 'TV', 'Hot Tub'],
    houseRules: ['No smoking indoors', 'Check-in after 3 PM'],
    isFeatured: true,
    instantBook: true,
    images: [
      { url: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1200&q=80', caption: 'Caldera terrace view' },
      { url: 'https://images.unsplash.com/photo-1602343165117-4f884c11c90b?auto=format&fit=crop&w=1200&q=80', caption: 'Whitewashed cliffside suite' },
      { url: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80', caption: 'Minimalist bedroom' },
      { url: 'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1200&q=80', caption: 'Evening plunge pool' },
    ],
  },
  {
    title: 'Restored Machiya Townhouse in Historic Gion',
    description:
      'Experience timeless Kyoto craftsmanship in a thoughtfully restored cedar machiya townhouse featuring tatami lounging rooms, a tranquil inner moss garden, deep hinoki soaking tub, and fast Wi-Fi.',
    propertyType: 'House',
    category: 'Trending',
    location: {
      address: '570-8 Gionmachi Minamigawa',
      city: 'Kyoto',
      state: 'Kansai',
      country: 'Japan',
      zipCode: '605-0074',
      coordinates: { lat: 35.0037, lng: 135.7785 },
    },
    pricePerNight: 265,
    cleaningFee: 50,
    maxGuests: 4,
    bedrooms: 2,
    beds: 3,
    bathrooms: 1.5,
    amenities: ['WiFi', 'Kitchen', 'Air Conditioning', 'Washer', 'Workspace', 'TV'],
    houseRules: ['Shoes off at the genkan entrance', 'Quiet neighborhood after 9 PM'],
    isFeatured: true,
    instantBook: false,
    images: [
      { url: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=80', caption: 'Historic Kyoto neighborhood' },
      { url: 'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1200&q=80', caption: 'Serene wood-toned bedroom' },
      { url: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1200&q=80', caption: 'Modern Japanese kitchen' },
      { url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80', caption: 'Minimalist living space' },
    ],
  },
  {
    title: 'Designer Sky Loft Overlooking Le Marais',
    description:
      'Bright top-floor Parisian loft with exposed oak beams, tall French windows, espresso bar, and designer furnishings. Walk to Place des Vosges, galleries, bakeries, and Metro Line 1 in under 5 minutes.',
    propertyType: 'Loft',
    category: 'City',
    location: {
      address: '24 Rue de Turenne',
      city: 'Paris',
      state: 'Ile-de-France',
      country: 'France',
      zipCode: '75004',
      coordinates: { lat: 48.8566, lng: 2.3622 },
    },
    pricePerNight: 295,
    cleaningFee: 65,
    maxGuests: 3,
    bedrooms: 1,
    beds: 2,
    bathrooms: 1,
    amenities: ['WiFi', 'Kitchen', 'Air Conditioning', 'Workspace', 'Washer', 'TV'],
    houseRules: ['No smoking', 'No parties or events'],
    isFeatured: false,
    instantBook: true,
    images: [
      { url: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80', caption: 'Sunlit Parisian loft' },
      { url: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80', caption: 'Open living and dining room' },
      { url: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80', caption: 'Loft lounge area' },
      { url: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=80', caption: 'Queen bedroom' },
    ],
  },
  {
    title: 'Bamboo Jungle Sanctuary with River Pool',
    description:
      'Immersed in lush Ubud rainforest canopy, this sustainable bamboo residence features an open-air living pavilion, private emerald lap pool, outdoor rain shower, and daily artisan breakfast options.',
    propertyType: 'Villa',
    category: 'Luxury',
    location: {
      address: 'Jalan Raya Sayan 88',
      city: 'Ubud',
      state: 'Bali',
      country: 'Indonesia',
      zipCode: '80571',
      coordinates: { lat: -8.5069, lng: 115.2625 },
    },
    pricePerNight: 240,
    cleaningFee: 40,
    maxGuests: 4,
    bedrooms: 2,
    beds: 2,
    bathrooms: 2,
    amenities: ['WiFi', 'Pool', 'Kitchen', 'Air Conditioning', 'Workspace', 'Free Parking'],
    houseRules: ['Eco-friendly toiletries provided', 'Respect jungle wildlife'],
    isFeatured: true,
    instantBook: true,
    images: [
      { url: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80', caption: 'Ubud tropical sanctuary' },
      { url: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80', caption: 'Private jungle pool' },
      { url: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80', caption: 'Open-air resort deck' },
      { url: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=80', caption: 'Canopy bedroom suite' },
    ],
  },
  {
    title: 'Lakeside Cedar Dock House on Lake Como',
    description:
      'Set directly along the western shore of Lake Como, this historic stone-and-cedar home boasts a private boat mooring, lakeside dining pergola, espresso kitchen, and breathtaking alpine reflections.',
    propertyType: 'House',
    category: 'Lakefront',
    location: {
      address: 'Via Regina 42',
      city: 'Bellagio',
      state: 'Lombardy',
      country: 'Italy',
      zipCode: '22021',
      coordinates: { lat: 45.9866, lng: 9.2591 },
    },
    pricePerNight: 390,
    cleaningFee: 80,
    maxGuests: 6,
    bedrooms: 3,
    beds: 4,
    bathrooms: 2.5,
    amenities: ['WiFi', 'Kitchen', 'Air Conditioning', 'Free Parking', 'Washer', 'Fireplace'],
    houseRules: ['Life vests available for dock use', 'No smoking indoors'],
    isFeatured: false,
    instantBook: true,
    images: [
      { url: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80', caption: 'Lakeside villa terrace' },
      { url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80', caption: 'Bright lakefront exterior' },
      { url: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80', caption: 'Dining & lounge room' },
      { url: 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1200&q=80', caption: 'Gourmet dining space' },
    ],
  },
  {
    title: 'Stone Vineyard Cottage in Cotswolds Meadow',
    description:
      '18th-century honey-stone cottage surrounded by rolling English countryside, wildflower gardens, and walking trails. Unwind beside the flagstone hearth or enjoy farm-to-table cooking in the sunlit kitchen.',
    propertyType: 'Cottage',
    category: 'Countryside',
    location: {
      address: '14 Sheep Street',
      city: 'Cotswolds',
      state: 'Gloucestershire',
      country: 'United Kingdom',
      zipCode: 'GL54 2AA',
      coordinates: { lat: 51.833, lng: -1.8433 },
    },
    pricePerNight: 215,
    cleaningFee: 45,
    maxGuests: 4,
    bedrooms: 2,
    beds: 2,
    bathrooms: 1.5,
    amenities: ['WiFi', 'Kitchen', 'Fireplace', 'Free Parking', 'Washer', 'Pet Friendly'],
    houseRules: ['Dogs welcome downstairs', 'Keep garden gate closed'],
    isFeatured: false,
    instantBook: true,
    images: [
      { url: 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1200&q=80', caption: 'Countryside stone cottage' },
      { url: 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=80', caption: 'Country kitchen' },
      { url: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=80', caption: 'Cozy guest bedroom' },
      { url: 'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1200&q=80', caption: 'Garden living room' },
    ],
  },
  {
    title: 'Portuguese Heritage Courtyard Villa in Goa',
    description:
      'Restored Indo-Portuguese heritage home in Assagao with laterite arches, private saltwater courtyard pool, lush frangipani veranda, and high-speed fiber internet just 10 minutes from Vagator Beach.',
    propertyType: 'Villa',
    category: 'Pool',
    location: {
      address: 'House 194, Bairo Alto, Assagao',
      city: 'Goa',
      state: 'Goa',
      country: 'India',
      zipCode: '403507',
      coordinates: { lat: 15.596, lng: 73.766 },
    },
    pricePerNight: 185,
    cleaningFee: 35,
    maxGuests: 6,
    bedrooms: 3,
    beds: 3,
    bathrooms: 3,
    amenities: ['WiFi', 'Pool', 'Kitchen', 'Air Conditioning', 'Free Parking', 'Workspace'],
    houseRules: ['Respect peaceful village surroundings', 'No pool glass bottles'],
    isFeatured: true,
    instantBook: true,
    images: [
      { url: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80', caption: 'Courtyard pool villa' },
      { url: 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=80', caption: 'Heritage veranda & lounge' },
      { url: 'https://images.unsplash.com/photo-1615874959474-d609969a20ed?auto=format&fit=crop&w=1200&q=80', caption: 'Airy four-poster bedroom' },
      { url: 'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&w=1200&q=80', caption: 'Evening poolside ambiance' },
    ],
  },
  {
    title: 'Nordic Glass Igloo & Sauna Under Aurora Skies',
    description:
      'Heated panoramic glass cabin in rural Iceland designed for stargazing and Northern Lights viewing from bed. Includes private geothermal hot tub, Nordic kitchenette, and private gravel parking.',
    propertyType: 'Tiny Home',
    category: 'Camping',
    location: {
      address: 'Hraunvegur 9',
      city: 'Reykjavik',
      state: 'Capital Region',
      country: 'Iceland',
      zipCode: '101',
      coordinates: { lat: 64.1466, lng: -21.9426 },
    },
    pricePerNight: 345,
    cleaningFee: 55,
    maxGuests: 2,
    bedrooms: 1,
    beds: 1,
    bathrooms: 1,
    amenities: ['WiFi', 'Hot Tub', 'Free Parking', 'Kitchen', 'Air Conditioning'],
    houseRules: ['4WD vehicle recommended in winter', 'No indoor shoes'],
    isFeatured: false,
    instantBook: true,
    images: [
      { url: 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=1200&q=80', caption: 'Nordic glass cabin' },
      { url: 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=80', caption: 'Surrounding Icelandic landscape' },
      { url: 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1200&q=80', caption: 'Warm minimalist interior' },
      { url: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80', caption: 'Geothermal relaxation deck' },
    ],
  },
];

async function seedDatabase({ reset = false } = {}) {
  const existingCount = await Property.countDocuments();
  if (!reset && existingCount > 0) {
    return { skipped: true };
  }

  if (reset) {
    await Promise.all([
      Review.deleteMany({}),
      BookedNight.deleteMany({}),
      Booking.deleteMany({}),
      Property.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  const host1 = await User.create({
    name: 'Elena Vance',
    email: 'host@stayscape.dev',
    password: 'Password123!',
    role: 'host',
    bio: 'Architectural designer & Superhost curating serene coastal and mountain stays around the world.',
    phone: '+1 (310) 555-0192',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
  });

  const host2 = await User.create({
    name: 'Kenji Takahashi',
    email: 'kenji@stayscape.dev',
    password: 'Password123!',
    role: 'host',
    bio: 'Hospitality architect restoring heritage residences across Kyoto, Bali, and Europe.',
    phone: '+81 75-555-0144',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
  });

  const guest1 = await User.create({
    name: 'Maya Patel',
    email: 'guest@stayscape.dev',
    password: 'Password123!',
    role: 'guest',
    bio: 'Product designer and remote traveler exploring slow living stays.',
    phone: '+1 (415) 555-0188',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80',
  });

  const guest2 = await User.create({
    name: 'Liam OConnor',
    email: 'liam@stayscape.dev',
    password: 'Password123!',
    role: 'guest',
    bio: 'Photographer and mountain hiker.',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
  });

  const createdProperties = [];
  for (let i = 0; i < SAMPLE_PROPERTIES.length; i++) {
    const item = SAMPLE_PROPERTIES[i];
    const host = i % 2 === 0 ? host1 : host2;
    const prop = await Property.create({ ...item, host: host._id });
    createdProperties.push(prop);
  }

  // Add 2 properties to guest1's wishlist
  guest1.wishlist = [createdProperties[0]._id, createdProperties[2]._id];
  await guest1.save();

  const now = new Date();
  const utcDay = (offsetDays) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offsetDays));

  // Create completed bookings for guest1 & guest2 so reviews and host stats work immediately
  const completed1 = await Booking.create({
    property: createdProperties[0]._id,
    guest: guest1._id,
    host: createdProperties[0].host,
    checkIn: utcDay(-25),
    checkOut: utcDay(-21),
    nights: 4,
    guestsCount: 2,
    pricePerNight: createdProperties[0].pricePerNight,
    cleaningFee: createdProperties[0].cleaningFee,
    serviceFee: Math.round(4 * createdProperties[0].pricePerNight * 0.12),
    totalPrice:
      4 * createdProperties[0].pricePerNight +
      createdProperties[0].cleaningFee +
      Math.round(4 * createdProperties[0].pricePerNight * 0.12),
    status: 'completed',
  });

  const completed2 = await Booking.create({
    property: createdProperties[0]._id,
    guest: guest2._id,
    host: createdProperties[0].host,
    checkIn: utcDay(-14),
    checkOut: utcDay(-11),
    nights: 3,
    guestsCount: 4,
    pricePerNight: createdProperties[0].pricePerNight,
    cleaningFee: createdProperties[0].cleaningFee,
    serviceFee: Math.round(3 * createdProperties[0].pricePerNight * 0.12),
    totalPrice:
      3 * createdProperties[0].pricePerNight +
      createdProperties[0].cleaningFee +
      Math.round(3 * createdProperties[0].pricePerNight * 0.12),
    status: 'completed',
  });

  // Eligible completed booking WITHOUT a review yet so guest1 can immediately test submitting a review!
  await Booking.create({
    property: createdProperties[1]._id,
    guest: guest1._id,
    host: createdProperties[1].host,
    checkIn: utcDay(-10),
    checkOut: utcDay(-7),
    nights: 3,
    guestsCount: 2,
    pricePerNight: createdProperties[1].pricePerNight,
    cleaningFee: createdProperties[1].cleaningFee,
    serviceFee: Math.round(3 * createdProperties[1].pricePerNight * 0.12),
    totalPrice:
      3 * createdProperties[1].pricePerNight +
      createdProperties[1].cleaningFee +
      Math.round(3 * createdProperties[1].pricePerNight * 0.12),
    status: 'completed',
  });

  // Upcoming confirmed and pending bookings for Host Dashboard
  const upcomingConfirmed = await Booking.create({
    property: createdProperties[2]._id,
    guest: guest1._id,
    host: createdProperties[2].host,
    checkIn: utcDay(12),
    checkOut: utcDay(16),
    nights: 4,
    guestsCount: 2,
    pricePerNight: createdProperties[2].pricePerNight,
    cleaningFee: createdProperties[2].cleaningFee,
    serviceFee: Math.round(4 * createdProperties[2].pricePerNight * 0.12),
    totalPrice:
      4 * createdProperties[2].pricePerNight +
      createdProperties[2].cleaningFee +
      Math.round(4 * createdProperties[2].pricePerNight * 0.12),
    status: 'confirmed',
    specialRequests: 'Arriving around 4 PM, would love restaurant recommendations!',
  });

  const upcomingPending = await Booking.create({
    property: createdProperties[3]._id,
    guest: guest2._id,
    host: createdProperties[3].host,
    checkIn: utcDay(20),
    checkOut: utcDay(24),
    nights: 4,
    guestsCount: 2,
    pricePerNight: createdProperties[3].pricePerNight,
    cleaningFee: createdProperties[3].cleaningFee,
    serviceFee: Math.round(4 * createdProperties[3].pricePerNight * 0.12),
    totalPrice:
      4 * createdProperties[3].pricePerNight +
      createdProperties[3].cleaningFee +
      Math.round(4 * createdProperties[3].pricePerNight * 0.12),
    status: 'pending',
    specialRequests: 'Early bag drop-off if possible.',
  });

  await Promise.all([
    reserveNightsForBooking(
      upcomingConfirmed.property,
      upcomingConfirmed._id,
      upcomingConfirmed.checkIn,
      upcomingConfirmed.checkOut
    ),
    reserveNightsForBooking(
      upcomingPending.property,
      upcomingPending._id,
      upcomingPending.checkIn,
      upcomingPending.checkOut
    ),
  ]);

  // Create initial reviews
  await Review.create({
    property: createdProperties[0]._id,
    booking: completed1._id,
    author: guest1._id,
    rating: 5,
    subRatings: {
      cleanliness: 5,
      accuracy: 5,
      communication: 5,
      location: 5,
      checkIn: 5,
      value: 5,
    },
    comment:
      'Breathtaking oceanfront glass architecture. Watching the sunset from the heated infinity pool was unforgettable, and Elena gave wonderful local dining tips.',
  });

  await Review.create({
    property: createdProperties[0]._id,
    booking: completed2._id,
    author: guest2._id,
    rating: 5,
    subRatings: {
      cleanliness: 5,
      accuracy: 5,
      communication: 5,
      location: 5,
      checkIn: 4,
      value: 5,
    },
    comment:
      'Spotless kitchen, fast Wi-Fi for remote calls, and effortless self check-in. Truly one of the finest coastal stays in Malibu.',
  });

  return {
    skipped: false,
    users: 4,
    properties: createdProperties.length,
    bookings: 5,
    reviews: 2,
  };
}

module.exports = { seedDatabase, SAMPLE_PROPERTIES };
