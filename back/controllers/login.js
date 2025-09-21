const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User=require('../models/user'); // Adjust your path
module.exports = {
  login: async (req, res) => {
    const { username, password } = req.body;

    // Validate input
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    try {
      // Find user by username
      const user = await User.findOne({ where: { name:username } });

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Check password (assuming you have a method to compare passwords)
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Invalid password' });
      }
      const token=jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '24h' });  
      return res.status(200).json(token);
    } catch (error) {
      console.error('Login error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
};
