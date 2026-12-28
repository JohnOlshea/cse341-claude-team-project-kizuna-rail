import trips from './seeds/trips.json' with { type: 'json' };
import schedules from './seeds/schedules.json' with { type: 'json' };
import stations from './seeds/stations.json' with { type: 'json' };
import ticketClasses from './seeds/ticket-classes.json' with { type: 'json' };
import trains from './seeds/trains.json' with { type: 'json' };

const starterCollections = [
  ['trips', trips],
  ['schedules', schedules],
  ['stations', stations],
  ['ticketClasses', ticketClasses],
  ['trains', trains]
];

const standardRoles = ['customer', 'admin'];

const initializeDatabase = async (db) => {
  if (!db) {
    throw new Error('A database connection is required to initialize data.');
  }

  for (const [collectionName, documents] of starterCollections) {
    const collection = db.collection(collectionName);
    await collection.deleteMany({});
    await collection.insertMany(documents);
  }

  // Keyword search on trains needs a text index. Keep it in step with the trains schema.
  await db.collection('trains').createIndex(
    { name: 'text', operator: 'text', type: 'text', bestFor: 'text', description: 'text' },
    { name: 'trains_text' }
  );

  const bookings = db.collection('bookings');
  await bookings.deleteMany({});
  await bookings.createIndex({ id: 1 }, { unique: true });

  // Add each standard role only if it is missing, so existing users keep a valid role id.
  const roles = db.collection('roles');
  await roles.createIndex({ name: 1 }, { unique: true });
  for (const name of standardRoles) {
    await roles.updateOne({ name }, { $setOnInsert: { name } }, { upsert: true });
  }

  // Users are never deleted here, but their unique fields are indexed.
  const users = db.collection('users');
  await users.createIndex({ email: 1 }, { unique: true });
  await users.createIndex({ username: 1 }, { unique: true });
};

export { initializeDatabase, starterCollections };