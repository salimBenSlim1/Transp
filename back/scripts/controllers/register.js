const bcrypt = require('bcrypt');
const User = require('../models/user');

module.exports = {
    register: async (req, res) => {
        const { username, email, password, confirmedPassword } = req.body;

        // Validate input
        if (!username || !email || !password || !confirmedPassword) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        if (password !== confirmedPassword) {
            return res.status(400).json({ error: 'Passwords do not match' });
        }

        try {
            // Check if user already exists
            const existingUser = await User.findOne({ where: { name: username } });
            if (existingUser) {
                return res.status(409).json({ error: 'Username already taken' });
            }

            const existingEmail = await User.findOne({ where: { email } });
            if (existingEmail) {
                return res.status(409).json({ error: 'Email already registered' });
            }

            // Hash password
            const hashedPassword = await bcrypt.hash(password, 10);

            // Create new user
            const newUser = await User.create({ name: username, email, password: hashedPassword });

            return res.status(201).json({ message: 'User registered successfully', user: newUser });
        } catch (error) {
            console.error('Registration error:', error);
            return res.status(500).json({ error: 'Internal server error' });
        }
    }
};
