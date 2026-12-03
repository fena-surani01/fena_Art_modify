// Creates an admin account (there is no admin sign up page).
// Run: npm run seed:admin --prefix backend -- <email> <password> [name]
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const User = require('./models/User');

dotenv.config();

const [email, password, name = 'Admin'] = process.argv.slice(2);

(async () => {
    if (!email || !password) {
        console.error('Usage: npm run seed:admin -- <email> <password> [name]');
        process.exit(1);
    }
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/fenaria');
        if (await User.findOne({ email: email.toLowerCase() })) {
            console.log('An account with this email already exists, nothing created.');
        } else {
            // Password is hashed by the User pre-save hook
            await User.create({ name, email, password, role: 'admin' });
            console.log(`Admin created: ${email}`);
        }
    } catch (error) {
        console.error('Seed failed:', error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
})();
