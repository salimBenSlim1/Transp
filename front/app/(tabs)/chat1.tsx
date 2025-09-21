import React, { useState, useRef, useEffect } from 'react';
import { 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  Text, 
  Image, 
  View, 
  Animated, 
  Dimensions, 
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  FlatList
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
// import io from 'socket.io-client'; // Uncomment when you have socket.io-client installed

const { width, height } = Dimensions.get('window');

// Socket configuration - Replace with your backend URL
const SOCKET_URL = 'ws://localhost:3000'; // Change to your backend URL
let socket = null;

// Mock socket for development - Remove this when using real socket
const createMockSocket = () => {
  const mockSocket = {
    connected: false,
    emit: (event, data) => {
      console.log(`Mock Socket Emit: ${event}`, data);
      
      // Simulate server responses for development
      if (event === 'sendMessage') {
        setTimeout(() => {
          // Simulate message delivery confirmation
          mockSocket.onMessageDelivered?.({ messageId: data.id });
          
          // Simulate auto-response for testing
          setTimeout(() => {
            const responses = [
              "That's interesting! Tell me more.",
              "I see what you mean.",
              "Great point! I hadn't thought of that.",
              "Thanks for sharing that with me.",
              "That sounds really cool!",
              "I totally agree with you on that."
            ];
            
            const responseMessage = {
              id: Date.now().toString(),
              chatId: data.chatId,
              text: responses[Math.floor(Math.random() * responses.length)],
              senderId: 'other_user',
              senderName: 'Test User',
              timestamp: new Date()
            };
            
            mockSocket.onMessage?.(responseMessage);
          }, 1500);
        }, 500);
      }
      
      if (event === 'joinChat') {
        mockSocket.connected = true;
        mockSocket.onConnect?.();
      }
    },
    on: (event, callback) => {
      if (event === 'connect') mockSocket.onConnect = callback;
      if (event === 'disconnect') mockSocket.onDisconnect = callback;
      if (event === 'message') mockSocket.onMessage = callback;
      if (event === 'messageDelivered') mockSocket.onMessageDelivered = callback;
      if (event === 'messageRead') mockSocket.onMessageRead = callback;
      if (event === 'userTyping') mockSocket.onUserTyping = callback;
      if (event === 'userOnline') mockSocket.onUserOnline = callback;
      if (event === 'userOffline') mockSocket.onUserOffline = callback;
    },
    disconnect: () => {
      mockSocket.connected = false;
      mockSocket.onDisconnect?.();
    }
  };
  
  // Auto connect after 1 second
  setTimeout(() => {
    mockSocket.connected = true;
    mockSocket.onConnect?.();
  }, 1000);
  
  return mockSocket;
};

// FloatingParticle component
const FloatingParticle = ({ delay }) => {
  const animatedValue = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animate = () => {
      Animated.loop(
        Animated.parallel([
          Animated.timing(animatedValue, {
            toValue: 1,
            duration: 3000 + Math.random() * 2000,
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(opacity, {
              toValue: 0.8,
              duration: 1500,
              useNativeDriver: true,
            }),
            Animated.timing(opacity, {
              toValue: 0.3,
              duration: 1500,
              useNativeDriver: true,
            }),
          ]),
        ])
      ).start();
    };

    const timer = setTimeout(animate, delay);
    return () => clearTimeout(timer);
  }, [delay]);

  const translateY = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [height, -100],
  });

  const translateX = animatedValue.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 50, -30],
  });

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          transform: [{ translateY }, { translateX }],
          opacity,
          left: Math.random() * width,
        },
      ]}
    />
  );
};

// Chat List Item Component
const ChatListItem = ({ chat, onPress, animatedValue }) => {
  return (
    <Animated.View
      style={[
        styles.chatListItemContainer,
        {
          opacity: animatedValue,
          transform: [
            {
              translateX: animatedValue.interpolate({
                inputRange: [0, 1],
                outputRange: [-100, 0],
              }),
            },
          ],
        },
      ]}
    >
      <TouchableOpacity style={styles.chatListItem} onPress={() => onPress(chat)}>
        <View style={styles.avatarContainer}>
          <View style={[styles.avatar, { backgroundColor: chat.avatarColor }]}>
            <Text style={styles.avatarText}>{chat.name.charAt(0).toUpperCase()}</Text>
          </View>
          {chat.isOnline && <View style={styles.onlineIndicatorSmall} />}
        </View>
        
        <View style={styles.chatInfo}>
          <View style={styles.chatHeader}>
            <Text style={styles.chatName}>{chat.name}</Text>
            <Text style={styles.chatTime}>{chat.lastMessageTime}</Text>
          </View>
          <View style={styles.chatPreview}>
            <Text style={styles.lastMessage} numberOfLines={1}>
              {chat.lastMessage}
            </Text>
            {chat.unreadCount > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>{chat.unreadCount}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

// Message Bubble Component
const MessageBubble = ({ message, isUser, animatedValue }) => {
  return (
    <Animated.View
      style={[
        styles.messageContainer,
        isUser ? styles.userMessage : styles.otherMessage,
        {
          opacity: animatedValue,
          transform: [
            {
              translateX: animatedValue.interpolate({
                inputRange: [0, 1],
                outputRange: [isUser ? 50 : -50, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View style={[styles.messageBubble, isUser ? styles.userBubble : styles.otherBubble]}>
        <Text style={[styles.messageText, isUser ? styles.userText : styles.otherText]}>
          {message.text}
        </Text>
        <View style={styles.messageFooter}>
          <Text style={[styles.timeText, isUser ? styles.userTimeText : styles.otherTimeText]}>
            {message.time}
          </Text>
          {isUser && (
            <Text style={styles.messageStatus}>
              {message.status === 'sent' ? '✓' : message.status === 'delivered' ? '✓✓' : '✓✓'}
            </Text>
          )}
        </View>
      </View>
    </Animated.View>
  );
};

// Main Chat App Component
export default function TabTwoScreen() {
  const router = useRouter();
  const [currentView, setCurrentView] = useState('chatList'); // 'chatList' or 'chat'
  const [currentUser] = useState({ id: 'user123', name: 'You' }); // Current user info
  const [selectedChat, setSelectedChat] = useState(null);
  const [inputText, setInputText] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [typingUsers, setTypingUsers] = useState({});
  const scrollViewRef = useRef(null);
  
  // Sample chat data with initial messages for testing
  const [chatList, setChatList] = useState([
    {
      id: 'chat1',
      name: 'Alice Johnson',
      lastMessage: 'Hey! How are you doing?',
      lastMessageTime: '2:30 PM',
      unreadCount: 2,
      isOnline: true,
      avatarColor: '#FF6B9D',
      messages: [
        {
          id: 'msg1',
          text: 'Hey! How are you doing today?',
          senderId: 'alice123',
          senderName: 'Alice Johnson',
          time: '2:25 PM',
          status: 'read'
        },
        {
          id: 'msg2',
          text: 'I was thinking about our project discussion yesterday.',
          senderId: 'alice123',
          senderName: 'Alice Johnson',
          time: '2:30 PM',
          status: 'delivered'
        }
      ]
    },
    {
      id: 'chat2',
      name: 'Bob Smith',
      lastMessage: 'See you tomorrow!',
      lastMessageTime: '1:45 PM',
      unreadCount: 0,
      isOnline: false,
      avatarColor: '#4AFF4A',
      messages: [
        {
          id: 'msg3',
          text: 'The meeting went really well!',
          senderId: 'user123',
          senderName: 'You',
          time: '1:40 PM',
          status: 'read'
        },
        {
          id: 'msg4',
          text: 'See you tomorrow!',
          senderId: 'bob456',
          senderName: 'Bob Smith',
          time: '1:45 PM',
          status: 'delivered'
        }
      ]
    },
    {
      id: 'chat3',
      name: 'Dev Team',
      lastMessage: 'Sarah: That sounds great!',
      lastMessageTime: '12:15 PM',
      unreadCount: 5,
      isOnline: true,
      avatarColor: '#FFD700',
      messages: [
        {
          id: 'msg5',
          text: 'Anyone free for a quick sync?',
          senderId: 'user123',
          senderName: 'You',
          time: '12:10 PM',
          status: 'read'
        },
        {
          id: 'msg6',
          text: 'That sounds great!',
          senderId: 'sarah789',
          senderName: 'Sarah',
          time: '12:15 PM',
          status: 'delivered'
        }
      ]
    },
    {
      id: 'chat4',
      name: 'Work Updates',
      lastMessage: 'Meeting at 3 PM',
      lastMessageTime: 'Yesterday',
      unreadCount: 1,
      isOnline: true,
      avatarColor: '#FF4500',
      messages: [
        {
          id: 'msg7',
          text: 'Meeting at 3 PM in conference room A',
          senderId: 'manager001',
          senderName: 'Manager',
          time: 'Yesterday',
          status: 'delivered'
        }
      ]
    }
  ]);

  // Animation refs
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslateY = useRef(new Animated.Value(-30)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const messageAnimations = useRef({}).current;
  const chatListAnimations = useRef({}).current;

  // Socket.IO setup
  useEffect(() => {
    // Initialize socket connection
    // For real implementation, uncomment this and install socket.io-client:
    /*
    socket = io(SOCKET_URL, {
      query: {
        userId: currentUser.id,
        userName: currentUser.name
      }
    });
    */
    
    // Using mock socket for development - Replace with real socket
    socket = createMockSocket();

    // Connection events
    socket.on('connect', () => {
      console.log('Connected to server');
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from server');
      setIsConnected(false);
    });

    // Message events
    socket.on('message', (data) => {
      handleReceiveMessage(data);
    });

    socket.on('messageDelivered', (data) => {
      updateMessageStatus(data.messageId, 'delivered');
    });

    socket.on('messageRead', (data) => {
      updateMessageStatus(data.messageId, 'read');
    });

    // Typing events
    socket.on('userTyping', (data) => {
      setTypingUsers(prev => ({
        ...prev,
        [data.chatId]: { ...prev[data.chatId], [data.userId]: data.isTyping }
      }));
    });

    // User status events
    socket.on('userOnline', (data) => {
      updateUserStatus(data.userId, true);
    });

    socket.on('userOffline', (data) => {
      updateUserStatus(data.userId, false);
    });

    // Chat events
    socket.on('newChat', (data) => {
      setChatList(prev => [data, ...prev]);
    });

    socket.on('chatUpdated', (data) => {
      setChatList(prev => prev.map(chat => 
        chat.id === data.id ? { ...chat, ...data } : chat
      ));
    });

    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, []);

  // Initialize animations
  useEffect(() => {
    const entranceSequence = Animated.sequence([
      Animated.parallel([
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.spring(titleTranslateY, {
          toValue: 0,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 600,
        delay: 200,
        useNativeDriver: true,
      }),
    ]);

    entranceSequence.start();
  }, []);

  // Initialize chat list animations
  useEffect(() => {
    chatList.forEach((chat, index) => {
      if (!chatListAnimations[chat.id]) {
        chatListAnimations[chat.id] = new Animated.Value(0);
        setTimeout(() => {
          Animated.spring(chatListAnimations[chat.id], {
            toValue: 1,
            tension: 100,
            friction: 8,
            useNativeDriver: true,
          }).start();
        }, index * 150);
      }
    });
  }, [chatList]);

  // Socket event handlers
  const handleReceiveMessage = (data) => {
    const newMessage = {
      id: data.id,
      text: data.text,
      senderId: data.senderId,
      senderName: data.senderName,
      time: new Date(data.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'delivered'
    };

    // Update chat list
    setChatList(prev => prev.map(chat => {
      if (chat.id === data.chatId) {
        return {
          ...chat,
          lastMessage: data.text,
          lastMessageTime: newMessage.time,
          unreadCount: selectedChat?.id === chat.id ? 0 : chat.unreadCount + 1,
          messages: [...(chat.messages || []), newMessage]
        };
      }
      return chat;
    }));

    // Animate new message if in current chat
    if (selectedChat && selectedChat.id === data.chatId) {
      messageAnimations[newMessage.id] = new Animated.Value(0);
      setTimeout(() => {
        Animated.spring(messageAnimations[newMessage.id], {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }).start();
      }, 100);
    }

    // Send read receipt if chat is open
    if (selectedChat && selectedChat.id === data.chatId) {
      socket.emit('markAsRead', {
        chatId: data.chatId,
        messageId: data.id
      });
    }
  };

  const updateMessageStatus = (messageId, status) => {
    if (selectedChat) {
      setChatList(prev => prev.map(chat => {
        if (chat.id === selectedChat.id) {
          return {
            ...chat,
            messages: chat.messages.map(msg => 
              msg.id === messageId ? { ...msg, status } : msg
            )
          };
        }
        return chat;
      }));
    }
  };

  const updateUserStatus = (userId, isOnline) => {
    setChatList(prev => prev.map(chat => 
      chat.userId === userId ? { ...chat, isOnline } : chat
    ));
  };

  // Chat functions
  const openChat = (chat) => {
    setSelectedChat(chat);
    setCurrentView('chat');
    
    // Mark messages as read
    if (chat.unreadCount > 0) {
      socket.emit('markAsRead', { chatId: chat.id });
      setChatList(prev => prev.map(c => 
        c.id === chat.id ? { ...c, unreadCount: 0 } : c
      ));
    }

    // Join chat room
    socket.emit('joinChat', { chatId: chat.id });
  };

  const goBackToChatList = () => {
    setCurrentView('chatList');
    setSelectedChat(null);
    if (socket && selectedChat) {
      socket.emit('leaveChat', { chatId: selectedChat.id });
    }
  };

  const sendMessage = () => {
    if (inputText.trim() === '' || !selectedChat || !socket) return;

    const messageId = Date.now().toString();
    const newMessage = {
      id: messageId,
      text: inputText.trim(),
      senderId: currentUser.id,
      senderName: currentUser.name,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'sent'
    };

    // Emit message to server
    socket.emit('sendMessage', {
      id: messageId,
      chatId: selectedChat.id,
      text: newMessage.text,
      senderId: currentUser.id,
      senderName: currentUser.name,
      timestamp: new Date()
    });

    // Update local state
    setChatList(prev => prev.map(chat => {
      if (chat.id === selectedChat.id) {
        return {
          ...chat,
          lastMessage: newMessage.text,
          lastMessageTime: newMessage.time,
          messages: [...(chat.messages || []), newMessage]
        };
      }
      return chat;
    }));

    // Animate new message
    messageAnimations[messageId] = new Animated.Value(0);
    setTimeout(() => {
      Animated.spring(messageAnimations[messageId], {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }).start();
    }, 100);

    setInputText('');
    
    // Scroll to bottom
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 200);
  };

  // Typing indicator
  const handleTyping = (text) => {
    setInputText(text);
    
    if (socket && selectedChat) {
      socket.emit('typing', {
        chatId: selectedChat.id,
        userId: currentUser.id,
        isTyping: text.length > 0
      });
    }
  };

  // Get current chat messages
  const getCurrentChatMessages = () => {
    if (!selectedChat) return [];
    const chat = chatList.find(c => c.id === selectedChat.id);
    return chat?.messages || [];
  };

  // Check if someone is typing
  const isTyping = () => {
    if (!selectedChat || !typingUsers[selectedChat.id]) return false;
    return Object.values(typingUsers[selectedChat.id]).some(typing => typing);
  };

  return (
    <SafeAreaProvider>
      <LinearGradient
        colors={['#6A0DAD', '#9F5FDD']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.container}
      >
        {/* Floating particles background */}
        <View style={StyleSheet.absoluteFill}>
          {Array.from({ length: 6 }).map((_, i) => (
            <FloatingParticle key={i} delay={i * 400} />
          ))}
        </View>

        <SafeAreaView style={styles.safeArea}>
          {/* Header */}
          <Animated.View 
            style={[
              styles.header,
              {
                opacity: titleOpacity,
                transform: [{ translateY: titleTranslateY }]
              }
            ]}
          >
            <View style={styles.headerLeft}>
              {currentView === 'chat' && (
                <TouchableOpacity 
                  style={styles.backButton} 
                  onPress={goBackToChatList}
                >
                  <Text style={styles.backButtonText}>←</Text>
                </TouchableOpacity>
              )}
              <Text style={styles.headerTitle}>
                {currentView === 'chatList' ? 'Chats' : selectedChat?.name}
              </Text>
            </View>
            
            <View style={styles.headerRight}>
              <View style={[
                styles.connectionStatus, 
                { backgroundColor: isConnected ? '#4AFF4A' : '#FF4A4A' }
              ]}>
                <Text style={styles.connectionText}>
                  {isConnected ? 'Online' : 'Offline'}
                </Text>
              </View>
            </View>
          </Animated.View>

          {/* Content Area */}
          <Animated.View 
            style={[
              styles.contentArea,
              { opacity: contentOpacity }
            ]}
          >
            {currentView === 'chatList' ? (
              // Chat List View
              <FlatList
                data={chatList}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => (
                  <ChatListItem
                    chat={item}
                    onPress={openChat}
                    animatedValue={chatListAnimations[item.id] || new Animated.Value(1)}
                  />
                )}
                contentContainerStyle={styles.chatListContainer}
              />
            ) : (
              // Individual Chat View
              <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.chatArea}
              >
                <ScrollView
                  ref={scrollViewRef}
                  style={styles.messagesContainer}
                  showsVerticalScrollIndicator={false}
                  onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
                >
                  {getCurrentChatMessages().map((message) => (
                    <MessageBubble
                      key={message.id}
                      message={message}
                      isUser={message.senderId === currentUser.id}
                      animatedValue={messageAnimations[message.id] || new Animated.Value(1)}
                    />
                  ))}
                  
                  {/* Typing Indicator */}
                  {isTyping() && (
                    <View style={styles.typingContainer}>
                      <View style={styles.typingBubble}>
                        <Text style={styles.typingText}>Someone is typing...</Text>
                      </View>
                    </View>
                  )}
                </ScrollView>

                {/* Input Area */}
                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Type your message..."
                    placeholderTextColor="#999"
                    value={inputText}
                    onChangeText={handleTyping}
                    multiline
                    maxLength={1000}
                    onSubmitEditing={sendMessage}
                    blurOnSubmit={false}
                  />
                  <TouchableOpacity 
                    style={[
                      styles.sendButton,
                      { opacity: inputText.trim() && isConnected ? 1 : 0.5 }
                    ]}
                    onPress={sendMessage}
                    disabled={!inputText.trim() || !isConnected}
                  >
                    <Text style={styles.sendButtonText}>Send</Text>
                  </TouchableOpacity>
                </View>
              </KeyboardAvoidingView>
            )}
          </Animated.View>
        </SafeAreaView>
      </LinearGradient>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: 16,
  },
  particle: {
    position: 'absolute',
    width: 3,
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    borderRadius: 1.5,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 12,
    padding: 4,
  },
  backButtonText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  connectionStatus: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  connectionText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  contentArea: {
    flex: 1,
  },
  
  // Chat List Styles
  chatListContainer: {
    paddingVertical: 8,
  },
  chatListItemContainer: {
    marginVertical: 4,
  },
  chatListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 4,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  onlineIndicatorSmall: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    backgroundColor: '#4AFF4A',
    borderRadius: 6,
    borderWidth: 2,
    borderColor: 'white',
  },
  chatInfo: {
    flex: 1,
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  chatName: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  chatTime: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
  },
  chatPreview: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    flex: 1,
  },
  unreadBadge: {
    backgroundColor: '#FF6B9D',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  unreadText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  
  // Chat View Styles
  chatArea: {
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: 4,
  },
  messageContainer: {
    marginVertical: 4,
    maxWidth: '80%',
  },
  userMessage: {
    alignSelf: 'flex-end',
  },
  otherMessage: {
    alignSelf: 'flex-start',
  },
  messageBubble: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  userBubble: {
    backgroundColor: '#FF6B9D',
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  userText: {
    color: 'white',
  },
  otherText: {
    color: '#333',
  },
  messageFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 4,
  },
  timeText: {
    fontSize: 11,
  },
  userTimeText: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  otherTimeText: {
    color: '#666',
  },
  messageStatus: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 10,
    marginLeft: 4,
  },
  typingContainer: {
    alignSelf: 'flex-start',
    marginVertical: 4,
  },
  typingBubble: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderBottomLeftRadius: 4,
  },
  typingText: {
    color: '#666',
    fontSize: 14,
    fontStyle: 'italic',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingVertical: 12,
    paddingHorizontal: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 25,
    marginBottom: 8,
  },
  textInput: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    maxHeight: 100,
    marginRight: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  sendButton: {
    backgroundColor: '#FF6B9D',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  sendButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
});