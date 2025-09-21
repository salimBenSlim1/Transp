// import React, { useState, useRef, useEffect, useCallback } from 'react';
// import { 
//   StyleSheet, 
//   TextInput, 
//   TouchableOpacity, 
//   Text, 
//   View, 
//   Animated, 
//   Dimensions, 
//   ScrollView,
//   KeyboardAvoidingView,
//   Platform,
//   FlatList,
//   Alert,
//   RefreshControl,
//   ActivityIndicator
// } from 'react-native';
// import { LinearGradient } from 'expo-linear-gradient';
// import { useRouter } from 'expo-router';
// import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
// import AsyncStorage from '@react-native-async-storage/async-storage';
// import io from 'socket.io-client';
// import { BlurView } from 'expo-blur';

// const { width, height } = Dimensions.get('window');

// // Configuration
// const SOCKET_URL = __DEV__ ? 'http://localhost:3000' : 'https://your-production-url.com';
// let socket = null;

// // Floating Particle Component
// const FloatingParticle = ({ delay }) => {
//   const animatedValue = useRef(new Animated.Value(0)).current;
//   const opacity = useRef(new Animated.Value(0.2)).current;
//   const scale = useRef(new Animated.Value(0.5)).current;

//   useEffect(() => {
//     const animate = () => {
//       Animated.loop(
//         Animated.parallel([
//           Animated.timing(animatedValue, {
//             toValue: 1,
//             duration: 4000 + Math.random() * 3000,
//             useNativeDriver: true,
//           }),
//           Animated.sequence([
//             Animated.timing(opacity, {
//               toValue: 0.8,
//               duration: 2000,
//               useNativeDriver: true,
//             }),
//             Animated.timing(opacity, {
//               toValue: 0.1,
//               duration: 2000,
//               useNativeDriver: true,
//             }),
//           ]),
//           Animated.sequence([
//             Animated.timing(scale, {
//               toValue: 1,
//               duration: 2000,
//               useNativeDriver: true,
//             }),
//             Animated.timing(scale, {
//               toValue: 0.3,
//               duration: 2000,
//               useNativeDriver: true,
//             }),
//           ]),
//         ])
//       ).start();
//     };

//     const timer = setTimeout(animate, delay);
//     return () => clearTimeout(timer);
//   }, [delay]);

//   const translateY = animatedValue.interpolate({
//     inputRange: [0, 1],
//     outputRange: [height + 50, -150],
//   });

//   const translateX = animatedValue.interpolate({
//     inputRange: [0, 0.3, 0.7, 1],
//     outputRange: [0, 30, -20, 10],
//   });

//   return (
//     <Animated.View
//       style={[
//         styles.particle,
//         {
//           transform: [{ translateY }, { translateX }, { scale }],
//           opacity,
//           left: Math.random() * width,
//         },
//       ]}
//     />
//   );
// };

// // Chat List Item Component
// const ChatListItem = ({ chat, onPress, animatedValue }) => {
//   const formatTime = (timeString) => {
//     const now = new Date();
//     const messageTime = new Date(timeString);
//     const diffInMs = now - messageTime;
//     const diffInHours = diffInMs / (1000 * 60 * 60);
    
//     if (diffInHours < 24) {
//       return messageTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
//     } else {
//       return messageTime.toLocaleDateString([], { month: 'short', day: 'numeric' });
//     }
//   };

//   return (
//     <Animated.View
//       style={[
//         styles.chatListItemContainer,
//         {
//           opacity: animatedValue,
//           transform: [
//             {
//               translateX: animatedValue.interpolate({
//                 inputRange: [0, 1],
//                 outputRange: [-100, 0],
//               }),
//             },
//           ],
//         },
//       ]}
//     >
//       <TouchableOpacity 
//         style={styles.chatListItem} 
//         onPress={() => onPress(chat)}
//         activeOpacity={0.8}
//       >
//         <BlurView intensity={20} style={styles.chatItemBlur}>
//           <View style={styles.avatarContainer}>
//             <LinearGradient
//               colors={[chat.avatarColor, `${chat.avatarColor}80`]}
//               style={styles.avatar}
//             >
//               <Text style={styles.avatarText}>{chat?.name?.charAt(0).toUpperCase()}</Text>
//             </LinearGradient>
//             {chat.isOnline && (
//               <View style={styles.onlineIndicatorSmall}>
//                 <View style={styles.onlineIndicatorInner} />
//               </View>
//             )}
//           </View>
          
//           <View style={styles.chatInfo}>
//             <View style={styles.chatHeader}>
//               <Text style={styles.chatName} numberOfLines={1}>{chat.name}</Text>
//               <Text style={styles.chatTime}>{formatTime(chat.lastMessageTime)}</Text>
//             </View>
//             <View style={styles.chatPreview}>
//               <Text style={styles.lastMessage} numberOfLines={1}>
//                 {chat.lastMessage || 'No messages yet'}
//               </Text>
//               {chat.unreadCount > 0 && (
//                 <LinearGradient
//                   colors={['#6A0DAD', '#9F5FDD']}
//                   style={styles.unreadBadge}
//                 >
//                   <Text style={styles.unreadText}>
//                     {chat.unreadCount > 99 ? '99+' : chat.unreadCount}
//                   </Text>
//                 </LinearGradient>
//               )}
//             </View>
//           </View>
//         </BlurView>
//       </TouchableOpacity>
//     </Animated.View>
//   );
// };

// // Message Bubble Component
// const MessageBubble = ({ message, isUser, animatedValue, onReaction }) => {
//   const [showReactions, setShowReactions] = useState(false);
  
//   const formatMessageTime = (timestamp) => {
//     return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
//   };

//   const getStatusIcon = (status) => {
//     switch (status) {
//       case 'sent': return '✓';
//       case 'delivered': return '✓✓';
//       case 'read': return '✓✓';
//       default: return '⏳';
//     }
//   };

//   return (
//     <Animated.View
//       style={[
//         styles.messageContainer,
//         isUser ? styles.userMessage : styles.otherMessage,
//         {
//           opacity: animatedValue,
//           transform: [
//             {
//               translateX: animatedValue.interpolate({
//                 inputRange: [0, 1],
//                 outputRange: [isUser ? 50 : -50, 0],
//               }),
//             },
//             {
//               scale: animatedValue.interpolate({
//                 inputRange: [0, 0.8, 1],
//                 outputRange: [0.8, 1.05, 1],
//               }),
//             },
//           ],
//         },
//       ]}
//     >
//       <TouchableOpacity
//         onLongPress={() => setShowReactions(!showReactions)}
//         activeOpacity={0.8}
//       >
//         {isUser ? (
//           <LinearGradient
//             colors={['#6A0DAD', '#9F5FDD']}
//             style={[styles.messageBubble, styles.userBubble]}
//             start={{ x: 0, y: 0 }}
//             end={{ x: 1, y: 1 }}
//           >
//             <Text style={[styles.messageText, styles.userText]}>
//               {message.text}
//             </Text>
//             <View style={styles.messageFooter}>
//               <Text style={styles.userTimeText}>
//                 {formatMessageTime(message.timestamp || message.time)}
//               </Text>
//               <Text style={[styles.messageStatus, { color: message.status === 'read' ? '#4AFF4A' : 'rgba(255,255,255,0.7)' }]}>
//                 {getStatusIcon(message.status)}
//               </Text>
//             </View>
//           </LinearGradient>
//         ) : (
//           <BlurView intensity={95} style={[styles.messageBubble, styles.otherBubble]}>
//             <Text style={[styles.messageText, styles.otherText]}>
//               {message.text}
//             </Text>
//             <View style={styles.messageFooter}>
//               <Text style={styles.otherTimeText}>
//                 {formatMessageTime(message.timestamp || message.time)}
//               </Text>
//             </View>
//           </BlurView>
//         )}
        
//         {/* Reaction overlay */}
//         {showReactions && (
//           <View style={styles.reactionOverlay}>
//             {['❤️', '👍', '😂', '😮', '😢', '🔥'].map((emoji) => (
//               <TouchableOpacity
//                 key={emoji}
//                 style={styles.reactionButton}
//                 onPress={() => {
//                   onReaction(message.id, emoji);
//                   setShowReactions(false);
//                 }}
//               >
//                 <Text style={styles.reactionEmoji}>{emoji}</Text>
//               </TouchableOpacity>
//             ))}
//           </View>
//         )}
//       </TouchableOpacity>
//     </Animated.View>
//   );
// };

// // Typing Indicator Component
// const TypingIndicator = () => {
//   const dot1 = useRef(new Animated.Value(0)).current;
//   const dot2 = useRef(new Animated.Value(0)).current;
//   const dot3 = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     const animateDot = (dot, delay) => {
//       Animated.loop(
//         Animated.sequence([
//           Animated.timing(dot, {
//             toValue: 1,
//             duration: 600,
//             delay,
//             useNativeDriver: true,
//           }),
//           Animated.timing(dot, {
//             toValue: 0,
//             duration: 600,
//             useNativeDriver: true,
//           }),
//         ])
//       ).start();
//     };

//     animateDot(dot1, 0);
//     animateDot(dot2, 200);
//     animateDot(dot3, 400);
//   }, []);

//   return (
//     <View style={styles.typingContainer}>
//       <BlurView intensity={95} style={styles.typingBubble}>
//         <View style={styles.typingDots}>
//           <Animated.View style={[styles.typingDot, { opacity: dot1 }]} />
//           <Animated.View style={[styles.typingDot, { opacity: dot2 }]} />
//           <Animated.View style={[styles.typingDot, { opacity: dot3 }]} />
//         </View>
//         <Text style={styles.typingText}>Someone is typing...</Text>
//       </BlurView>
//     </View>
//   );
// };

// // Main Chat App Component
// export default function ChatScreen() {
//   const router = useRouter();
//   const [currentView, setCurrentView] = useState('chatList');
//   const [currentUser, setCurrentUser] = useState({ id: 'user123', name: 'You' });
//   const [selectedChat, setSelectedChat] = useState(null);
//   const [inputText, setInputText] = useState('');
//   const [isConnected, setIsConnected] = useState(false);
//   const [isConnecting, setIsConnecting] = useState(true);
//   const [typingUsers, setTypingUsers] = useState({});
//   const [chatList, setChatList] = useState([]);
//   const [refreshing, setRefreshing] = useState(false);
//   const [authToken, setAuthToken] = useState(null);
//   const scrollViewRef = useRef(null);
//   const typingTimeoutRef = useRef(null);
  
//   // Animation refs
//   const titleOpacity = useRef(new Animated.Value(0)).current;
//   const titleTranslateY = useRef(new Animated.Value(-30)).current;
//   const contentOpacity = useRef(new Animated.Value(0)).current;
//   const messageAnimations = useRef({}).current;
//   const chatListAnimations = useRef({}).current;

//   // Initialize authentication
//   useEffect(() => {
//     initializeAuth();
//   }, []);

//   const initializeAuth = async () => {
//     try {
//       // Try to get stored token
//       const token = await AsyncStorage.getItem('authToken');
//       const userData = await AsyncStorage.getItem('userData');
      
//       if (token && userData) {
//         setAuthToken(token);
//         setCurrentUser(JSON.parse(userData));
//         initializeSocket(token);
//       } else {
//         // Auto-login with test user for development
//         await authenticateUser('user123');
//       }
//     } catch (error) {
//       console.error('Auth initialization error:', error);
//       await authenticateUser('user123');
//     }
//   };

//   const authenticateUser = async (userId, password = null) => {
//     try {
//       const response = await fetch(`${SOCKET_URL}/api/login`, {
//         method: 'POST',
//         headers: {
//           'Content-Type': 'application/json',
//         },
//         body: JSON.stringify({ userId, password }),
//       });

//       const data = await response.json();
      
//       if (response.ok) {
//         await AsyncStorage.setItem('authToken', data.token);
//         await AsyncStorage.setItem('userData', JSON.stringify(data.user));
//         setAuthToken(data.token);
//         setCurrentUser(data.user);
//         initializeSocket(data.token);
//         return data;
//       } else {
//         throw new Error(data.error || 'Authentication failed');
//       }
//     } catch (error) {
//       console.error('Authentication error:', error);
//       Alert.alert('Authentication Error', error.message);
//       throw error;
//     }
//   };

//   const initializeSocket = (token) => {
//     if (socket) {
//       socket.disconnect();
//     }

//     socket = io(SOCKET_URL, {
//       auth: { token },
//       transports: ['websocket'],
//       timeout: 20000,
//       reconnection: true,
//       reconnectionDelay: 1000,
//       reconnectionDelayMax: 5000,
//       maxReconnectionAttempts: 5
//     });

//     setupSocketListeners();
//   };

//   const setupSocketListeners = () => {
//     // Connection events
//     socket.on('connect', () => {
//       console.log('Connected to server:', socket.id);
//       setIsConnected(true);
//       setIsConnecting(false);
//     });

//     socket.on('disconnect', (reason) => {
//       console.log('Disconnected:', reason);
//       setIsConnected(false);
//     });

//     socket.on('connect_error', (error) => {
//       console.error('Connection error:', error);
//       setIsConnecting(false);
//       Alert.alert('Connection Error', 'Failed to connect to chat server');
//     });

//     // Chat events
//     socket.on('chatList', (chats) => {
//       setChatList(chats);
//       // Initialize animations for chat items
//       chats.forEach((chat, index) => {
//         if (!chatListAnimations[chat.id]) {
//           chatListAnimations[chat.id] = new Animated.Value(0);
//           setTimeout(() => {
//             Animated.spring(chatListAnimations[chat.id], {
//               toValue: 1,
//               tension: 100,
//               friction: 8,
//               useNativeDriver: true,
//             }).start();
//           }, index * 100);
//         }
//       });
//     });

//     socket.on('chatMessages', (data) => {
//       if (selectedChat && selectedChat.id === data.chatId) {
//         // Update selected chat with messages
//         setChatList(prev => prev.map(chat => {
//           if (chat.id === data.chatId) {
//             return {
//               ...chat,
//               messages: data.messages
//             };
//           }
//           return chat;
//         }));

//         // Animate messages
//         data.messages.forEach((message, index) => {
//           if (!messageAnimations[message.id]) {
//             messageAnimations[message.id] = new Animated.Value(0);
//             setTimeout(() => {
//               Animated.spring(messageAnimations[message.id], {
//                 toValue: 1,
//                 tension: 100,
//                 friction: 8,
//                 useNativeDriver: true,
//               }).start();
//             }, index * 50);
//           }
//         });
//       }
//     });

//     socket.on('message', (data) => {
//       handleReceiveMessage(data);
//     });

//     socket.on('messageDelivered', (data) => {
//       updateMessageStatus(data.messageId, 'delivered');
//     });

//     socket.on('messageRead', (data) => {
//       updateMessageStatus(data.messageId, 'read');
//     });

//     socket.on('userTyping', (data) => {
//       setTypingUsers(prev => ({
//         ...prev,
//         [data.chatId]: {
//           ...prev[data.chatId],
//           [data.userId]: data.isTyping
//         }
//       }));
//     });

//     socket.on('userOnline', (data) => {
//       updateUserStatus(data.userId, true);
//     });

//     socket.on('userOffline', (data) => {
//       updateUserStatus(data.userId, false);
//     });

//     socket.on('newChat', (chatData) => {
//       setChatList(prev => [chatData, ...prev]);
//     });

//     socket.on('error', (error) => {
//       console.error('Socket error:', error);
//       Alert.alert('Chat Error', error.message || 'Something went wrong');
//     });
//   };

//   const handleReceiveMessage = (data) => {
//     const newMessage = {
//       id: data.id,
//       text: data.text,
//       senderId: data.senderId,
//       senderName: data.senderName,
//       time: new Date(data.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
//       timestamp: data.timestamp,
//       status: 'delivered'
//     };

//     // Update chat list
//     setChatList(prev => prev.map(chat => {
//       if (chat.id === data.chatId) {
//         const updatedChat = {
//           ...chat,
//           lastMessage: data.text,
//           lastMessageTime: newMessage.time,
//           unreadCount: selectedChat?.id === chat.id ? 0 : chat.unreadCount + 1,
//           messages: [...(chat.messages || []), newMessage]
//         };
//         return updatedChat;
//       }
//       return chat;
//     }));

//     // Animate new message if in current chat
//     if (selectedChat && selectedChat.id === data.chatId) {
//       messageAnimations[newMessage.id] = new Animated.Value(0);
//       setTimeout(() => {
//         Animated.spring(messageAnimations[newMessage.id], {
//           toValue: 1,
//           tension: 100,
//           friction: 8,
//           useNativeDriver: true,
//         }).start();
//       }, 100);

//       // Auto-scroll to bottom
//       setTimeout(() => {
//         scrollViewRef.current?.scrollToEnd({ animated: true });
//       }, 200);

//       // Send read receipt if chat is active
//       socket.emit('markAsRead', {
//         chatId: data.chatId,
//         messageId: data.id
//       });
//     }
//   };

//   const updateMessageStatus = (messageId:any, status:any) => {
//     setChatList(prev => prev.map(chat => ({
//       ...chat,
//       messages: chat.messages?.map(msg => 
//         msg.id === messageId ? { ...msg, status } : msg
//       ) || []
//     })));
//   };

//   const updateUserStatus = (userId, isOnline) => {
//     setChatList(prev => prev.map(chat => 
//       chat.participants?.some(p => p.userId === userId) 
//         ? { ...chat, isOnline } 
//         : chat
//     ));
//   };

//   // Initialize animations
//   useEffect(() => {
//     const entranceSequence = Animated.sequence([
//       Animated.parallel([
//         Animated.timing(titleOpacity, {
//           toValue: 1,
//           duration: 1000,
//           useNativeDriver: true,
//         }),
//         Animated.spring(titleTranslateY, {
//           toValue: 0,
//           tension: 50,
//           friction: 8,
//           useNativeDriver: true,
//         }),
//       ]),
//       Animated.timing(contentOpacity, {
//         toValue: 1,
//         duration: 800,
//         delay: 300,
//         useNativeDriver: true,
//       }),
//     ]);

//     entranceSequence.start();
//   }, []);

//   // Chat functions
//   const openChat = (chat) => {
//     setSelectedChat(chat);
//     setCurrentView('chat');
    
//     // Join chat room and request messages
//     if (socket && socket.connected) {
//       socket.emit('joinChat', { chatId: chat.id });
//     }
//   };

//   const goBackToChatList = () => {
//     setCurrentView('chatList');
//     if (socket && selectedChat) {
//       socket.emit('leaveChat', { chatId: selectedChat.id });
//     }
//     setSelectedChat(null);
//   };

//   const sendMessage = () => {
//     if (inputText.trim() === '' || !selectedChat || !socket || !socket.connected) return;

//     const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
//     const newMessage = {
//       id: messageId,
//       text: inputText.trim(),
//       senderId: currentUser.userId,
//       senderName: currentUser.name,
//       time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
//       timestamp: new Date().toISOString(),
//       status: 'sent'
//     };

//     // Emit message to server
//     socket.emit('sendMessage', {
//       id: messageId,
//       chatId: selectedChat.id,
//       text: newMessage.text,
//       senderId: currentUser.userId,
//       senderName: currentUser.name,
//       timestamp: new Date()
//     });

//     // Update local state immediately
//     setChatList(prev => prev.map(chat => {
//       if (chat.id === selectedChat.id) {
//         return {
//           ...chat,
//           lastMessage: newMessage.text,
//           lastMessageTime: newMessage.time,
//           messages: [...(chat.messages || []), newMessage]
//         };
//       }
//       return chat;
//     }));

//     // Animate new message
//     messageAnimations[messageId] = new Animated.Value(0);
//     setTimeout(() => {
//       Animated.spring(messageAnimations[messageId], {
//         toValue: 1,
//         tension: 100,
//         friction: 8,
//         useNativeDriver: true,
//       }).start();
//     }, 100);

//     setInputText('');
    
//     // Stop typing indicator
//     if (typingTimeoutRef.current) {
//       clearTimeout(typingTimeoutRef.current);
//       typingTimeoutRef.current = null;
//     }
//     socket.emit('typing', {
//       chatId: selectedChat.id,
//       userId: currentUser.userId,
//       isTyping: false
//     });
    
//     // Auto-scroll to bottom
//     setTimeout(() => {
//       scrollViewRef.current?.scrollToEnd({ animated: true });
//     }, 200);
//   };

//   const handleTyping = (text) => {
//     setInputText(text);
    
//     if (socket && selectedChat && socket.connected) {
//       socket.emit('typing', {
//         chatId: selectedChat.id,
//         userId: currentUser.userId,
//         isTyping: text.length > 0
//       });

//       // Clear previous timeout
//       if (typingTimeoutRef.current) {
//         clearTimeout(typingTimeoutRef.current);
//       }

//       // Set new timeout to stop typing indicator
//       if (text.length > 0) {
//         typingTimeoutRef.current = setTimeout(() => {
//           socket.emit('typing', {
//             chatId: selectedChat.id,
//             userId: currentUser.userId,
//             isTyping: false
//           });
//         }, 2000);
//       }
//     }
//   };

//   const getCurrentChatMessages = () => {
//     if (!selectedChat) return [];
//     const chat = chatList.find(c => c.id === selectedChat.id);
//     return chat?.messages || [];
//   };

//   const isTyping = () => {
//     if (!selectedChat || !typingUsers[selectedChat.id]) return false;
//     return Object.entries(typingUsers[selectedChat.id]).some(([userId, typing]) => 
//       userId !== currentUser.userId && typing
//     );
//   };

//   const onRefresh = useCallback(async () => {
//     setRefreshing(true);
//     try {
//       if (socket && socket.connected) {
//         // Request updated chat list
//         socket.emit('refreshChats');
//       }
//     } catch (error) {
//       console.error('Refresh error:', error);
//     }
//     setRefreshing(false);
//   }, []);

//   const handleReaction = (messageId, emoji) => {
//     if (socket && selectedChat && socket.connected) {
//       socket.emit('messageReaction', {
//         chatId: selectedChat.id,
//         messageId,
//         emoji,
//         userId: currentUser.userId
//       });
//     }
//   };

//   if (isConnecting) {
//     return (
//       <LinearGradient
//         colors={['#667eea', '#764ba2']}
//         style={styles.loadingContainer}
//       >
//         <ActivityIndicator size="large" color="white" />
//         <Text style={styles.loadingText}>Connecting to chat...</Text>
//       </LinearGradient>
//     );
//   }

//   return (
//    <SafeAreaProvider>
//          <LinearGradient
//            colors={['#6A0DAD', '#9F5FDD']}
//            start={{ x: 0, y: 0 }}
//            end={{ x: 1, y: 0 }}
//            style={styles.container}
//          >
//            {/* Floating particles background */}
//            <View style={StyleSheet.absoluteFill}>
//              {Array.from({ length: 6 }).map((_, i) => (
//                <FloatingParticle key={i} delay={i * 400} />
//              ))}
//            </View>
   
//            <SafeAreaView style={styles.safeArea}>
//              {/* Header */}
//              <Animated.View 
//                style={[
//                  styles.header,
//                  {
//                    opacity: titleOpacity,
//                    transform: [{ translateY: titleTranslateY }]
//                  }
//                ]}
//              >
//                <View style={styles.headerLeft}>
//                  {currentView === 'chat' && (
//                    <TouchableOpacity 
//                      style={styles.backButton} 
//                      onPress={goBackToChatList}
//                    >
//                      <Text style={styles.backButtonText}>←</Text>
//                    </TouchableOpacity>
//                  )}
//                  <Text style={styles.headerTitle}>
//                    {currentView === 'chatList' ? 'Chats' : selectedChat?.name}
//                  </Text>
//                </View>
               
//                <View style={styles.headerRight}>
//                  <View style={[
//                    styles.connectionStatus, 
//                    { backgroundColor: isConnected ? '#4AFF4A' : '#FF4A4A' }
//                  ]}>
//                    <Text style={styles.connectionText}>
//                      {isConnected ? 'Online' : 'Offline'}
//                    </Text>
//                  </View>
//                </View>
//              </Animated.View>
   
//              {/* Content Area */}
//              <Animated.View 
//                style={[
//                  styles.contentArea,
//                  { opacity: contentOpacity }
//                ]}
//              >
//                {currentView === 'chatList' ? (
//                  // Chat List View
//                  <FlatList
//                    data={chatList}
//                    keyExtractor={(item) => item.id}
//                    showsVerticalScrollIndicator={false}
//                    renderItem={({ item }) => (
//                      <ChatListItem
//                        chat={item}
//                        onPress={openChat}
//                        animatedValue={chatListAnimations[item.id] || new Animated.Value(1)}
//                      />
//                    )}
//                    contentContainerStyle={styles.chatListContainer}
//                  />
//                ) : (
//                  // Individual Chat View
//                  <KeyboardAvoidingView 
//                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
//                    style={styles.chatArea}
//                  >
//                    <ScrollView
//                      ref={scrollViewRef}
//                      style={styles.messagesContainer}
//                      showsVerticalScrollIndicator={false}
//                      onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
//                    >
//                      {getCurrentChatMessages().map((message) => (
//                        <MessageBubble
//                          key={message.id}
//                          message={message}
//                          isUser={message.senderId === currentUser.id}
//                          animatedValue={messageAnimations[message.id] || new Animated.Value(1)}
//                        />
//                      ))}
                     
//                      {/* Typing Indicator */}
//                      {isTyping() && (
//                        <View style={styles.typingContainer}>
//                          <View style={styles.typingBubble}>
//                            <Text style={styles.typingText}>Someone is typing...</Text>
//                          </View>
//                        </View>
//                      )}
//                    </ScrollView>
   
//                    {/* Input Area */}
//                    <View style={styles.inputContainer}>
//                      <TextInput
//                        style={styles.textInput}
//                        placeholder="Type your message..."
//                        placeholderTextColor="#999"
//                        value={inputText}
//                        onChangeText={handleTyping}
//                        multiline
//                        maxLength={1000}
//                        onSubmitEditing={sendMessage}
//                        blurOnSubmit={false}
//                      />
//                      <TouchableOpacity 
//                        style={[
//                          styles.sendButton,
//                          { opacity: inputText.trim() && isConnected ? 1 : 0.5 }
//                        ]}
//                        onPress={sendMessage}
//                        disabled={!inputText.trim() || !isConnected}
//                      >
//                        <Text style={styles.sendButtonText}>Send</Text>
//                      </TouchableOpacity>
//                    </View>
//                  </KeyboardAvoidingView>
//                )}
//              </Animated.View>
//            </SafeAreaView>
//          </LinearGradient>
//        </SafeAreaProvider>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },
//   safeArea: {
//     flex: 1,
//     paddingHorizontal: 16,
//   },
//   particle: {
//     position: 'absolute',
//     width: 3,
//     height: 3,
//     backgroundColor: 'rgba(255, 255, 255, 0.4)',
//     borderRadius: 1.5,
//   },
//   header: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     paddingVertical: 16,
//     paddingHorizontal: 8,
//   },
//   headerLeft: {
//     flexDirection: 'row',
//     alignItems: 'center',
//   },
//   headerRight: {
//     flexDirection: 'row',
//     alignItems: 'center',
//   },
//   backButton: {
//     marginRight: 12,
//     padding: 4,
//   },
//   backButtonText: {
//     color: 'white',
//     fontSize: 24,
//     fontWeight: 'bold',
//   },
//   headerTitle: {
//     fontSize: 24,
//     fontWeight: 'bold',
//     color: 'white',
//   },
//   connectionStatus: {
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//     borderRadius: 12,
//   },
//   connectionText: {
//     color: 'white',
//     fontSize: 12,
//     fontWeight: '600',
//   },
//   contentArea: {
//     flex: 1,
//   },
  
//   // Chat List Styles
//   chatListContainer: {
//     paddingVertical: 8,
//   },
//   chatListItemContainer: {
//     marginVertical: 4,
//   },
//   chatListItem: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: 'rgba(255, 255, 255, 0.1)',
//     borderRadius: 16,
//     padding: 16,
//     marginHorizontal: 4,
//   },
//   avatarContainer: {
//     position: 'relative',
//     marginRight: 12,
//   },
//   avatar: {
//     width: 50,
//     height: 50,
//     borderRadius: 25,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   avatarText: {
//     color: 'white',
//     fontSize: 18,
//     fontWeight: 'bold',
//   },
//   onlineIndicatorSmall: {
//     position: 'absolute',
//     bottom: 2,
//     right: 2,
//     width: 12,
//     height: 12,
//     backgroundColor: '#4AFF4A',
//     borderRadius: 6,
//     borderWidth: 2,
//     borderColor: 'white',
//   },
//   chatInfo: {
//     flex: 1,
//   },
//   chatHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 4,
//   },
//   chatName: {
//     color: 'white',
//     fontSize: 16,
//     fontWeight: '600',
//   },
//   chatTime: {
//     color: 'rgba(255, 255, 255, 0.7)',
//     fontSize: 12,
//   },
//   chatPreview: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//   },
//   lastMessage: {
//     color: 'rgba(255, 255, 255, 0.8)',
//     fontSize: 14,
//     flex: 1,
//   },
//   unreadBadge: {
//     backgroundColor: '#FF6B9D',
//     borderRadius: 10,
//     minWidth: 20,
//     height: 20,
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginLeft: 8,
//   },
//   unreadText: {
//     color: 'white',
//     fontSize: 12,
//     fontWeight: 'bold',
//   },
  
//   // Chat View Styles
//   chatArea: {
//     flex: 1,
//   },
//   messagesContainer: {
//     flex: 1,
//     paddingHorizontal: 4,
//   },
//   messageContainer: {
//     marginVertical: 4,
//     maxWidth: '80%',
//   },
//   userMessage: {
//     alignSelf: 'flex-end',
//   },
//   otherMessage: {
//     alignSelf: 'flex-start',
//   },
//   messageBubble: {
//     paddingHorizontal: 16,
//     paddingVertical: 10,
//     borderRadius: 20,
//     shadowColor: '#000',
//     shadowOffset: {
//       width: 0,
//       height: 2,
//     },
//     shadowOpacity: 0.1,
//     shadowRadius: 3,
//     elevation: 3,
//   },
//   userBubble: {
//     backgroundColor: '#FF6B9D',
//     borderBottomRightRadius: 4,
//   },
//   otherBubble: {
//     backgroundColor: 'rgba(255, 255, 255, 0.95)',
//     borderBottomLeftRadius: 4,
//   },
//   messageText: {
//     fontSize: 16,
//     lineHeight: 20,
//   },
//   userText: {
//     color: 'white',
//   },
//   otherText: {
//     color: '#333',
//   },
//   messageFooter: {
//     flexDirection: 'row',
//     justifyContent: 'flex-end',
//     alignItems: 'center',
//     marginTop: 4,
//   },
//   timeText: {
//     fontSize: 11,
//   },
//   userTimeText: {
//     color: 'rgba(255, 255, 255, 0.7)',
//   },
//   otherTimeText: {
//     color: '#666',
//   },
//   messageStatus: {
//     color: 'rgba(255, 255, 255, 0.7)',
//     fontSize: 10,
//     marginLeft: 4,
//   },
//   typingContainer: {
//     alignSelf: 'flex-start',
//     marginVertical: 4,
//   },
//   typingBubble: {
//     backgroundColor: 'rgba(255, 255, 255, 0.9)',
//     paddingHorizontal: 16,
//     paddingVertical: 8,
//     borderRadius: 20,
//     borderBottomLeftRadius: 4,
//   },
//   typingText: {
//     color: '#666',
//     fontSize: 14,
//     fontStyle: 'italic',
//   },
//   inputContainer: {
//     flexDirection: 'row',
//     alignItems: 'flex-end',
//     paddingVertical: 12,
//     paddingHorizontal: 4,
//     backgroundColor: 'rgba(255, 255, 255, 0.1)',
//     borderRadius: 25,
//     marginBottom: 8,
//   },
//   textInput: {
//     flex: 1,
//     backgroundColor: 'white',
//     borderRadius: 20,
//     paddingHorizontal: 16,
//     paddingVertical: 12,
//     fontSize: 16,
//     maxHeight: 100,
//     marginRight: 8,
//     shadowColor: '#000',
//     shadowOffset: {
//       width: 0,
//       height: 1,
//     },
//     shadowOpacity: 0.1,
//     shadowRadius: 2,
//     elevation: 2,
//   },
//   sendButton: {
//     backgroundColor: '#FF6B9D',
//     paddingHorizontal: 20,
//     paddingVertical: 12,
//     borderRadius: 20,
//     shadowColor: '#000',
//     shadowOffset: {
//       width: 0,
//       height: 2,
//     },
//     shadowOpacity: 0.2,
//     shadowRadius: 3,
//     elevation: 3,
//   },
//   sendButtonText: {
//     color: 'white',
//     fontWeight: '600',
//     fontSize: 16,
//   },
// });