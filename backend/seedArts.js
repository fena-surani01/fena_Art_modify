// Seeds sample arts so the home page has data before arts are added from the admin panel.
// Run: npm run seed --prefix backend   (skips if arts already exist)
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const Art = require('./models/Art');
const ArtImage = require('./models/ArtImage');

dotenv.config();

const samples = [
    { title: 'Ganpati Bappa', description: 'Hand-painted Ganesha in warm festive tones.', category: 'Religious', art_type: 'Painting', artist_name: 'Fena', price: 1499, art_size: 'A4', images: ['/images/arts/ganpati-1.jpg'], rating: 4.5, stock: 3 },
    { title: 'Krishna', description: 'Krishna with flute, detailed sketch work.', category: 'Religious', art_type: 'Sketch', artist_name: 'Fena', price: 1799, art_size: 'A3', images: ['/images/arts/krishna-1.jpg'], rating: 4.8, stock: 2 },
    { title: 'Mahadev', description: 'Mahadev in deep meditation. Two views of the piece.', category: 'Religious', art_type: 'Painting', artist_name: 'Fena', price: 1999, art_size: 'A3', images: ['/images/arts/mahadev-1.jpg', '/images/arts/shiva-1.jpg'], rating: 5, stock: 1 },
    { title: 'Shiva', description: 'Shiva portrait with bold strokes.', category: 'Religious', art_type: 'Painting', artist_name: 'Fena', price: 1599, art_size: 'A4', images: ['/images/arts/shiva-1.jpg'], rating: 4.6, stock: 2 },
    { title: 'Virat Kohli', description: 'Realistic pencil portrait of Virat Kohli.', category: 'Portrait', art_type: 'Sketch', artist_name: 'Fena', price: 2499, art_size: 'A3', images: ['/images/arts/virat-kohli-1.jpg'], rating: 4.9, stock: 0 }
];

(async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/fenaria');
        if (await Art.countDocuments()) {
            console.log('Arts already exist, nothing seeded.');
        } else {
            for (const { images, ...fields } of samples) {
                const art = await Art.create(fields);
                await ArtImage.insertMany(images.map((url) => ({ category: 'Art', art: art._id, url })));
            }
            console.log(`Seeded ${samples.length} arts.`);
        }
    } catch (error) {
        console.error('Seed failed:', error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
})();
