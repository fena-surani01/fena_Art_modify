// Ported from Art/admin/views/profile.ejs + adminController.updateProfileAPI.
// Admins and artists edit their own name/email/password; artist salary/join date stay read-only.

// @desc    Get own profile
// @route   GET /api/admin/profile
// @access  Private (Admin, Artist)
exports.getProfile = (req, res) => {
    res.status(200).json({ success: true, user: req.user });
};

// @desc    Update own name, email and (optionally) password
// @route   PUT /api/admin/profile
// @access  Private (Admin, Artist)
exports.updateProfile = async (req, res) => {
    const { name, email, password } = req.body;

    if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !email.trim()) {
        return res.status(400).json({ success: false, message: 'Name and email are required' });
    }
    if (password !== undefined && typeof password !== 'string') {
        return res.status(400).json({ success: false, message: 'Invalid password' });
    }

    try {
        const user = req.user; // loaded fresh by verifyToken
        user.name = name.trim();
        user.email = email.trim();
        if (password) user.password = password; // blank keeps the current one
        await user.save(); // pre-save hook hashes the password

        res.status(200).json({ success: true, message: 'Profile updated successfully', user });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ success: false, message: 'Email is already registered' });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ success: false, message: Object.values(error.errors)[0].message });
        }
        console.error('Update Profile Error:', error);
        res.status(500).json({ success: false, message: 'Failed to update profile' });
    }
};
