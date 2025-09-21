const { DataTypes } = require('sequelize');
const sequelize = require('../db/config');
const User = require('./user');

const TransportRequest = sequelize.define('TransportRequest', {
  title: DataTypes.STRING,
  description: DataTypes.TEXT,
  fromLocation: DataTypes.STRING,
  toLocation: DataTypes.STRING,
  date: DataTypes.DATE,
  status: {
    type: DataTypes.ENUM('pending', 'accepted', 'completed', 'cancelled'),
    defaultValue: 'pending'
  },
  images: {
    type: DataTypes.JSON, // use JSON for MySQL or SQLite
    allowNull: true,
    defaultValue: []
  }
}, {
  tableName: 'transport_requests',
  timestamps: true
});

// Associations
User.hasMany(TransportRequest, { foreignKey: 'userId' });
TransportRequest.belongsTo(User, { as: 'requester', foreignKey: 'userId' });

TransportRequest.belongsTo(User, { as: 'transporter', foreignKey: 'acceptedBy' });

module.exports = TransportRequest;
