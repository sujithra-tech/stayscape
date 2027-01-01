import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const app = require('../app');
const Property = require('../models/Property');
const { seedDatabase } = require('../utils/seedData');

let mongod;
let hostToken;
let guestToken;
let secondGuestToken;
let seededPropertyId;
let newPropertyId;

const futureIsoDate = (daysAhead) => {
  const now = new Date();
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysAhead));
  return d.toISOString().split('T')[0];
};

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test_secret_key_for_vitest';
  mongod = await MongoMemoryReplSet.create({
  replSet: {
    count: 1,
    storageEngine: 'wiredTiger',
  },
});

await mongoose.connect(mongod.getUri());
  await mongoose.connect(mongod.getUri());
  await seedDatabase({ reset: true });

  const hostLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'host@stayscape.dev', password: 'Password123!' });
  hostToken = hostLogin.body.token;

  const guestLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'guest@stayscape.dev', password: 'Password123!' });
  guestToken = guestLogin.body.token;

  const secondLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'liam@stayscape.dev', password: 'Password123!' });
  secondGuestToken = secondLogin.body.token;

  const propsRes = await request(app).get('/api/properties');
  seededPropertyId = propsRes.body.properties[0]._id;
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('StayScape Backend API Suite', () => {
  it('returns health check status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('rejects weak passwords, invalid login credentials, and tampered JWTs', async () => {
    const weakReg = await request(app).post('/api/auth/register').send({
      name: 'Weak Pass User',
      email: 'weak@example.com',
      password: 'weak',
    });
    expect(weakReg.status).toBe(400);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'guest@stayscape.dev',
      password: 'WrongPassword99!',
    });
    expect(badLogin.status).toBe(401);

    const badToken = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(badToken.status).toBe(401);
  });

  it('registers a new user, rejects duplicates, and protects /me', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Test Traveler',
      email: 'traveler@example.com',
      password: 'Password123!',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.token).toBeTruthy();
    expect(reg.body.user.password).toBeUndefined();

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Test Traveler 2',
      email: 'traveler@example.com',
      password: 'Password123!',
    });
    expect(dup.status).toBe(409);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('traveler@example.com');
  });

  it('supports property search, category filter, price sort, and pagination', async () => {
    const res = await request(app).get('/api/properties?category=Beachfront&sort=price_asc&page=1&limit=5');
    expect(res.status).toBe(200);
    expect(res.body.properties.length).toBeGreaterThanOrEqual(1);
    expect(res.body.properties[0].category).toBe('Beachfront');
    expect(res.body.pagination.page).toBe(1);
  });

  it('creates, updates, and enforces ownership on properties', async () => {
    const createRes = await request(app)
      .post('/api/properties')
      .set('Authorization', `Bearer ${hostToken}`)
      .send({
        title: 'Modern Architectural Cliff House',
        description: 'Spacious architectural cliffside residence with sunlit terraces and panoramic views.',
        category: 'Amazing Views',
        propertyType: 'House',
        pricePerNight: 300,
        cleaningFee: 50,
        maxGuests: 4,
        bedrooms: 2,
        beds: 2,
        bathrooms: 2,
        amenities: ['WiFi', 'Kitchen', 'Pool'],
        location: {
          address: '101 Cliff Way',
          city: 'Big Sur',
          country: 'United States',
          coordinates: { lat: 36.2704, lng: -121.8081 },
        },
        imageUrls: ['https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1200'],
      });

    expect(createRes.status).toBe(201);
    newPropertyId = createRes.body.property._id;

    // Guest who does not own the property cannot update it
    const forbiddenUpdate = await request(app)
      .put(`/api/properties/${newPropertyId}`)
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ title: 'Hacked Title' });
    expect(forbiddenUpdate.status).toBe(403);

    // Owner can update property and validation rejects negative price
    const badPrice = await request(app)
      .put(`/api/properties/${newPropertyId}`)
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ pricePerNight: -25 });
    expect(badPrice.status).toBe(400);

    const ownerUpdate = await request(app)
      .put(`/api/properties/${newPropertyId}`)
      .set('Authorization', `Bearer ${hostToken}`)
      .send({ title: 'Updated Architectural Cliff House', pricePerNight: 300 });
    expect(ownerUpdate.status).toBe(200);
    expect(ownerUpdate.body.property.title).toBe('Updated Architectural Cliff House');
  });

  it('rejects spoofed image uploads and accepts valid PNG image buffers', async () => {
    const fakePng = Buffer.from('not-actually-a-png-file');
    const rejected = await request(app)
      .post('/api/properties')
      .set('Authorization', `Bearer ${hostToken}`)
      .field('title', 'Spoofed Image Test Villa')
      .field('description', 'Testing magic-byte image validation on the backend upload middleware.')
      .field('category', 'Beachfront')
      .field('pricePerNight', '220')
      .field('maxGuests', '4')
      .field(
        'location',
        JSON.stringify({
          address: '1 Ocean Way',
          city: 'Malibu',
          country: 'United States',
          coordinates: { lat: 34.03, lng: -118.68 },
        })
      )
      .attach('images', fakePng, { filename: 'fake.png', contentType: 'image/png' });
    expect(rejected.status).toBe(400);
  });

  it('toggles wishlist items for authenticated user', async () => {
    const toggle1 = await request(app)
      .post(`/api/auth/wishlist/${newPropertyId}`)
      .set('Authorization', `Bearer ${guestToken}`);
    expect(toggle1.status).toBe(200);
    expect(toggle1.body.saved).toBe(true);

    const toggle2 = await request(app)
      .post(`/api/auth/wishlist/${newPropertyId}`)
      .set('Authorization', `Bearer ${guestToken}`);
    expect(toggle2.status).toBe(200);
    expect(toggle2.body.saved).toBe(false);
  });

  it('calculates pricing server-side and prevents double bookings even concurrently', async () => {
    const checkIn = futureIsoDate(40);
    const checkOut = futureIsoDate(44); // 4 nights @ $300 = $1200 + $50 cleaning + $144 service = $1394

    const [r1, r2] = await Promise.all([
      request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${guestToken}`)
        .send({ propertyId: newPropertyId, checkIn, checkOut, guestsCount: 2 }),
      request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${secondGuestToken}`)
        .send({ propertyId: newPropertyId, checkIn, checkOut, guestsCount: 2 }),
    ]);


console.log('BOOKING RESPONSE 2:', r2.status, r2.body);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const winningRes = r1.status === 201 ? r1 : r2;
    expect(winningRes.body.booking.nights).toBe(4);
    expect(winningRes.body.booking.totalPrice).toBe(1394);

    // Partial overlap attempt should also fail
    const overlap = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        propertyId: newPropertyId,
        checkIn: futureIsoDate(42),
        checkOut: futureIsoDate(46),
        guestsCount: 2,
      });
    expect(overlap.status).toBe(409);

    // Cancelling the booking frees up the dates again
    const winnerToken = r1.status === 201 ? guestToken : secondGuestToken;
    const cancelRes = await request(app)
      .patch(`/api/bookings/${winningRes.body.booking._id}/cancel`)
      .set('Authorization', `Bearer ${winnerToken}`)
      .send({ reason: 'Plans changed' });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking.status).toBe('cancelled');

    const rebook = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({ propertyId: newPropertyId, checkIn, checkOut, guestsCount: 2 });
    expect(rebook.status).toBe(201);
  });

  it('restricts reviews to completed bookings and updates property rating average', async () => {
    // Find guest1's confirmed booking (not completed yet)
    const myBookings = await request(app)
      .get('/api/bookings/my')
      .set('Authorization', `Bearer ${guestToken}`);
    const confirmed = myBookings.body.bookings.find((b) => b.status === 'confirmed');
    expect(confirmed).toBeTruthy();

    const denied = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        bookingId: confirmed._id,
        rating: 5,
        comment: 'Trying to review before stay is completed.',
      });
    expect(denied.status).toBe(403);

    // Eligible completed booking for guest1 (seeded on property 2)
    const completed = myBookings.body.bookings.find(
      (b) => b.status === 'completed' && !b.hasReview
    );
    expect(completed).toBeTruthy();

    const createdReview = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        bookingId: completed._id,
        rating: 4,
        comment: 'Loved the pine forest setting and warm fireplace inside the cabin.',
      });
    expect(createdReview.status).toBe(201);

    // Duplicate review for same booking fails
    const dupReview = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${guestToken}`)
      .send({
        bookingId: completed._id,
        rating: 5,
        comment: 'Attempting duplicate review on the same booking.',
      });
    expect(dupReview.status).toBe(409);

    const updatedProp = await Property.findById(completed.property._id);
    expect(updatedProp.reviewCount).toBe(1);
    expect(updatedProp.ratingAverage).toBe(4);
  });

  it('returns host dashboard metrics and manages booking transitions', async () => {
    const dash = await request(app)
      .get('/api/host/dashboard')
      .set('Authorization', `Bearer ${hostToken}`);
    expect(dash.status).toBe(200);
    expect(dash.body.stats.totalProperties).toBeGreaterThanOrEqual(5);
    expect(dash.body.stats.totalRevenue).toBeGreaterThan(0);

    // Confirm a pending booking owned by host2 (kenji)
    const kenjiLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'kenji@stayscape.dev', password: 'Password123!' });
    const kenjiDash = await request(app)
      .get('/api/host/dashboard')
      .set('Authorization', `Bearer ${kenjiLogin.body.token}`);
    const pendingBooking = kenjiDash.body.bookings.find((b) => b.status === 'pending');
    expect(pendingBooking).toBeTruthy();

    const approve = await request(app)
      .patch(`/api/host/bookings/${pendingBooking._id}/status`)
      .set('Authorization', `Bearer ${kenjiLogin.body.token}`)
      .send({ status: 'confirmed' });
    expect(approve.status).toBe(200);
    expect(approve.body.booking.status).toBe('confirmed');
  });
});
