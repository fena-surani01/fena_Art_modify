const express = require('express');
const router = express.Router();
const c = require('../controllers/locationController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Mounted at /api/admin/locations
router.use(verifyToken, requireRole('admin'));

router.get('/states', c.getStates);
router.post('/states', c.addState);
router.put('/states/:id/toggle', c.toggleState);
router.delete('/states/:id', c.deleteState);

router.get('/cities', c.getCities);
router.post('/cities', c.addCity);
router.put('/cities/:id/toggle', c.toggleCity);
router.delete('/cities/:id', c.deleteCity);

module.exports = router;
