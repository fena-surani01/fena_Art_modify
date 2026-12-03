const mongoose = require('mongoose');

// Old MySQL `states` + `cities`
const stateSchema = new mongoose.Schema({
    state_name: { type: String, required: true, unique: true, trim: true },
    is_active: { type: Boolean, default: true }
}, { timestamps: true });

const citySchema = new mongoose.Schema({
    state: { type: mongoose.Schema.Types.ObjectId, ref: 'State', required: true },
    city_name: { type: String, required: true, trim: true },
    is_active: { type: Boolean, default: true }
}, { timestamps: true });
citySchema.index({ state: 1, city_name: 1 }, { unique: true });

module.exports = {
    State: mongoose.model('State', stateSchema),
    City: mongoose.model('City', citySchema)
};
