const { MongoClient, ServerApiVersion } = require('mongodb');

const uri = process.env.MONGO_URI;
let client;

async function connectMongo() {
  if (!uri) {
    console.warn('MONGO_URI not set. Skipping Mongo native client connection.');
    return null;
  }

  client = new MongoClient(uri, {
    serverApi: {
      version: ServerApiVersion.v1,
      strict: true,
      deprecationErrors: true,
    }
  });

  await client.connect();
  await client.db('admin').command({ ping: 1 });
  console.log('Mongo native client connected and ping successful');
  return client;
}

function getDb(dbName = null) {
  if (!client) throw new Error('MongoClient not connected. Call connectMongo() first.');
  return dbName ? client.db(dbName) : client.db();
}

module.exports = { connectMongo, getDb, client: () => client };
