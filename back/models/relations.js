// models/index.js
const sequelize = require('../db/config');

// Import models
const User = require('./user')
const TransportRequest = require('./request')
const Chat = require('./chat')
const TransporterProfile = require('./transporter');

// Define relationships


// Export all
module.exports = {
  sequelize,
  User,
  TransportRequest,
  Chat,
  TransporterProfile
};
