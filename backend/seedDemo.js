// Demo data for everything except orders: artists, customers, states/cities, past attendance,
// and links the sample arts to the demo artists. Safe to re-run (skips what already exists).
// Run: npm run seed:demo --prefix backend
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const User = require('./models/User');
const Art = require('./models/Art');
const Attendance = require('./models/Attendance');
const { State, City } = require('./models/Location');

dotenv.config();

const DEMO_PASSWORD = 'demo@123';

const artists = [
    { name: 'Riya Shah', email: 'riya.artist@fenaria.com', gender: 'Female', salary: 25000, description: 'Spiritual paintings in warm tones.', join_date: '2025-06-01' },
    { name: 'Aarav Patel', email: 'aarav.artist@fenaria.com', gender: 'Male', salary: 22000, description: 'Pencil and charcoal portraits.', join_date: '2025-09-15' },
    { name: 'Meera Joshi', email: 'meera.artist@fenaria.com', gender: 'Female', salary: 20000, description: 'Colourful custom portraits and sketches.', join_date: '2026-01-10' }
];

const customers = [
    { name: 'Kavya Mehta', email: 'kavya@example.com', phone_number: '9876500001', address: '12 Lake View Road', city: 'Ahmedabad', state: 'Gujarat', zip_code: '380015' },
    { name: 'Rohan Desai', email: 'rohan@example.com', phone_number: '9876500002', address: '45 MG Road', city: 'Mumbai', state: 'Maharashtra', zip_code: '400001' }
];

const locations = {
    Gujarat: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot'],
    Maharashtra: ['Mumbai', 'Pune', 'Nagpur'],
    Rajasthan: ['Jaipur', 'Udaipur', 'Jodhpur'],
    Karnataka: ['Bengaluru', 'Mysuru']
};

// Which demo artist painted which sample art (Art.artist_name links arts to artists, as in the old app)
const artArtist = {
    'Ganpati Bappa': 'Riya Shah',
    Krishna: 'Riya Shah',
    Mahadev: 'Riya Shah',
    Shiva: 'Meera Joshi',
    'Virat Kohli': 'Aarav Patel'
};

const createUsers = async (list, role) => {
    let created = 0;
    for (const data of list) {
        if (await User.exists({ email: data.email })) continue;
        await User.create({ ...data, role, password: DEMO_PASSWORD }); // hashed by the pre-save hook
        created++;
    }
    return created;
};

// Last 5 days (UTC dates, like the Attendance module) with a mix of statuses
const seedAttendance = async () => {
    const pattern = ['Present', 'Present', 'Half Day', 'Present', 'Leave'];
    const artistDocs = await User.find({ email: { $in: artists.map((a) => a.email) } });
    let created = 0;
    for (const [i, artist] of artistDocs.entries()) {
        for (let d = 1; d <= 5; d++) {
            const day = new Date(Date.now() - d * 86400000);
            const date = day.toISOString().slice(0, 10);
            if (await Attendance.exists({ artist: artist._id, date })) continue;

            const status = pattern[(d + i) % pattern.length];
            const doc = { artist: artist._id, date, status };
            if (status !== 'Leave') {
                const hours = status === 'Half Day' ? 4 : 8;
                const checkIn = new Date(`${date}T04:00:00Z`); // 9:30 IST
                const checkOut = new Date(checkIn.getTime() + hours * 3600000);
                Object.assign(doc, {
                    first_check_in: checkIn,
                    last_break_time: checkOut,
                    total_worked_seconds: hours * 3600,
                    logs: [{ action: 'Check In', time: checkIn }, { action: 'Break/Check Out', time: checkOut }]
                });
            }
            await Attendance.create(doc);
            created++;
        }
    }
    return created;
};

(async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/fenaria');

        const artistCount = await createUsers(artists, 'artist');
        const customerCount = await createUsers(customers, 'customer');

        let stateCount = 0;
        let cityCount = 0;
        for (const [stateName, cities] of Object.entries(locations)) {
            let state = await State.findOne({ state_name: stateName });
            if (!state) { state = await State.create({ state_name: stateName }); stateCount++; }
            for (const cityName of cities) {
                if (await City.exists({ state: state._id, city_name: cityName })) continue;
                await City.create({ state: state._id, city_name: cityName });
                cityCount++;
            }
        }

        let artCount = 0;
        for (const [title, artistName] of Object.entries(artArtist)) {
            const res = await Art.updateOne({ title, artist_name: { $ne: artistName } }, { $set: { artist_name: artistName } });
            artCount += res.modifiedCount;
        }

        const attendanceCount = await seedAttendance();

        console.log(`Created: ${artistCount} artists, ${customerCount} customers, ${stateCount} states, ${cityCount} cities, ${attendanceCount} attendance days; linked ${artCount} arts to artists.`);
        console.log(`Demo password for every new artist/customer: ${DEMO_PASSWORD}`);
    } catch (error) {
        console.error('Seed failed:', error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
})();
