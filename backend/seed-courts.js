const sequelize = require('./src/config/database');
const { PickleballCourt } = require('./src/models');

const courts = [
  {
    name: "Linkers Pickleball Court",
    address: "8V6P+39Q, Guadalupe, Cebu City, 6000 Cebu",
    latitude: 10.31040943411851,
    longitude: 123.88595108465438,
    status: "active"
  },
  {
    name: "IT Park Pickleball Court",
    address: "8WM5+PV6, Apas, Cebu City, 6000 Cebu",
    latitude: 10.334515227927984,
    longitude: 123.9096726153456,
    status: "active"
  },
  {
    name: "Paddle Ground Pickleball Court Cebu",
    address: "Lot 10310-B and C, Alfonso A. Arcilla St., Sitio Ylaya, Talamban, Cebu City, 6000 Cebu",
    latitude: 10.373051860528857,
    longitude: 123.92503304232721,
    status: "active"
  }
];

async function seed() {
  try {
    await sequelize.sync();

    for (const court of courts) {
      await PickleballCourt.create(court);
      console.log(`Created: ${court.name}`);
    }

    console.log('Seeding complete!');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

seed();