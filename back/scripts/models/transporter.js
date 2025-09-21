const { DataTypes } = require('sequelize');
const sequelize = require('../db/config');
const User = require('./user');

const TransporterProfile = sequelize.define('TransporterProfile', {
  vehicleType: DataTypes.STRING,
  experience: DataTypes.STRING,
  location: DataTypes.STRING,
  rating: {
    type: DataTypes.FLOAT,
    defaultValue: 0
  }
}, {
  tableName: 'transporter_profiles',
  timestamps: true
});

// Associations
User.hasOne(TransporterProfile, { foreignKey: 'userId' });
TransporterProfile.belongsTo(User, { foreignKey: 'userId' });

module.exports = TransporterProfile;
