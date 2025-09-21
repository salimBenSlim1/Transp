const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  userId: { 
    type: String, 
    required: true, 
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 50
  },
  name: { 
    type: String, 
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 100
  },
  email: { 
    type: String, 
    unique: true, 
    sparse: true,
    trim: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: { 
    type: String,
    minlength: 6
  },
  avatarColor: { 
    type: String, 
    default: '#FF6B9D',
    match: [/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, 'Please enter a valid hex color']
  },
  avatarUrl: {
    type: String,
    default: null
  },
  bio: {
    type: String,
    maxlength: 500,
    default: ''
  },
  isOnline: { 
    type: Boolean, 
    default: false 
  },
  lastSeen: { 
    type: Date, 
    default: Date.now 
  },
  socketId: {
    type: String,
    default: null
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'banned'],
    default: 'active'
  },
  preferences: {
    notifications: {
      type: Boolean,
      default: true
    },
    soundEnabled: {
      type: Boolean,
      default: true
    },
    theme: {
      type: String,
      enum: ['light', 'dark', 'auto'],
      default: 'auto'
    }
  },
  blockedUsers: [{
    type: String, // userId
    blockedAt: {
      type: Date,
      default: Date.now
    }
  }],
  deviceTokens: [{
    token: String,
    platform: {
      type: String,
      enum: ['ios', 'android', 'web']
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }]
}, { 
  timestamps: true,
  toJSON: {
    transform: function(doc, ret) {
      delete ret.password;
      delete ret.deviceTokens;
      delete ret.__v;
      return ret;
    }
  }
});

// Indexes for better query performance
userSchema.index({ userId: 1 });
userSchema.index({ email: 1 });
userSchema.index({ isOnline: 1 });
userSchema.index({ name: 'text' }); // For text search

// Instance methods
userSchema.methods.toSafeObject = function() {
  const user = this.toObject();
  delete user.password;
  delete user.deviceTokens;
  delete user.socketId;
  return user;
};

userSchema.methods.isBlocked = function(userId) {
  return this.blockedUsers.some(blocked => blocked.userId === userId);
};

userSchema.methods.blockUser = function(userId) {
  if (!this.isBlocked(userId)) {
    this.blockedUsers.push({ userId, blockedAt: new Date() });
  }
};

userSchema.methods.unblockUser = function(userId) {
  this.blockedUsers = this.blockedUsers.filter(blocked => blocked.userId !== userId);
};

// Static methods
userSchema.statics.findByUserId = function(userId) {
  return this.findOne({ userId });
};

userSchema.statics.findOnlineUsers = function() {
  return this.find({ isOnline: true }).select('userId name avatarColor');
};

userSchema.statics.searchUsers = function(query, excludeUserId = null) {
  const searchQuery = {
    $and: [
      { status: 'active' },
      {
        $or: [
          { name: { $regex: query, $options: 'i' } },
          { userId: { $regex: query, $options: 'i' } }
        ]
      }
    ]
  };

  if (excludeUserId) {
    searchQuery.$and.push({ userId: { $ne: excludeUserId } });
  }

  return this.find(searchQuery)
    .select('userId name avatarColor isOnline lastSeen bio')
    .limit(20);
};

// Pre-save middleware
userSchema.pre('save', function(next) {
  if (this.isModified('isOnline')) {
    this.lastSeen = new Date();
  }
  next();
});

const User = mongoose.model('User', userSchema);

module.exports = User;