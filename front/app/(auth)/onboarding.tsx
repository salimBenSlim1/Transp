import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Animated,
  Dimensions,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';

const { width, height } = Dimensions.get('window');

// Modern floating orbs component
function FloatingOrb({ delay, size = 40 }: { delay: number; size?: number }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    const animateOrb = () => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0.15,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: -150,
          duration: 8000,
          useNativeDriver: true,
        }),
        Animated.timing(translateX, {
          toValue: Math.random() * 100 - 50,
          duration: 8000,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1.2,
          duration: 4000,
          useNativeDriver: true,
        }),
      ]).start(() => {
        opacity.setValue(0);
        translateY.setValue(0);
        translateX.setValue(0);
        scale.setValue(0.8);
        setTimeout(animateOrb, Math.random() * 4000);
      });
    };

    setTimeout(animateOrb, delay);
  }, []);

  return (
    <Animated.View
      style={[
        styles.orb,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          opacity,
          transform: [{ translateY }, { translateX }, { scale }],
          left: Math.random() * width,
          top: Math.random() * height,
        },
      ]}
    />
  );
}

// Main Login Page Component
function LoginPage({ setCurrentScreen }) {
  const [isTransitioning, setIsTransitioning] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.5)).current;
  const clientCardAnim = useRef(new Animated.Value(0)).current;
  const transporterCardAnim = useRef(new Animated.Value(0)).current;
  const slideOutAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          tension: 40,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.spring(clientCardAnim, {
          toValue: 1,
          tension: 40,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.spring(transporterCardAnim, {
          toValue: 1,
          tension: 40,
          friction: 8,
          delay: 200,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  const handleClientLogin = () => {
    animateTransition(() => {
      router.push('/client-login');
    });
  };

  const handleTransporterLogin = () => {
    animateTransition(() => {
      router.push('/transporter-login');
    });
  };

  const handleClientRegister = () => {
    animateTransition(() => {
      setCurrentScreen('client-register');
    });
  };

  const handleTransporterRegister = () => {
    animateTransition(() => {
      setCurrentScreen('transporter-register');
    });
  };

  const animateTransition = (callback) => {
    if (isTransitioning) return;
    
    setIsTransitioning(true);
    
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideOutAnim, {
        toValue: -50,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      callback();
      setIsTransitioning(false);
    });
  };

  return (
    <ScrollView 
      style={styles.scrollView}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View
        style={[
          styles.contentContainer,
          { 
            opacity: fadeAnim,
            transform: [{ translateY: slideOutAnim }]
          },
        ]}
      >
        {/* Simple Text Logo */}
        <Animated.View
          style={[
            styles.textLogo,
            { transform: [{ scale: logoScale }] },
          ]}
        >
          <Text style={styles.modernTitle}>let it</Text>
        </Animated.View>
        <Text style={styles.modernSubtitle}>
          Choose your role to get started
        </Text>

        <View style={styles.userTypeContainer}>
          {/* Client Card */}
          <Animated.View 
            style={{ 
              transform: [
                { scale: clientCardAnim },
                { translateY: clientCardAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [50, 0]
                })}
              ]
            }}
          >
            <TouchableOpacity
              style={[
                styles.userTypeCard,
                isTransitioning && styles.userTypeCardPressed
              ]}
              onPress={handleClientLogin}
              activeOpacity={0.8}
            >
              <View style={styles.userTypeGradient}>
                <View style={styles.userTypeIcon}>
                  <Text style={styles.userTypeEmoji}>🎯</Text>
                </View>
                
                <Text style={styles.userTypeTitle}>I'm a Client</Text>
                <Text style={styles.userTypeSubtitle}>Book rides & deliveries</Text>
                
                <View style={styles.buttonContainer}>
                  <TouchableOpacity 
                    style={styles.primaryButton}
                    onPress={handleClientLogin}
                  >
                    <Text style={styles.primaryButtonText}>Login</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.secondaryButton}
                    onPress={handleClientRegister}
                  >
                    <Text style={styles.secondaryButtonText}>Register</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          </Animated.View>

          {/* Transporter Card */}
          <Animated.View 
            style={{ 
              transform: [
                { scale: transporterCardAnim },
                { translateY: transporterCardAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [50, 0]
                })}
              ]
            }}
          >
            <TouchableOpacity
              style={[
                styles.userTypeCard,
                isTransitioning && styles.userTypeCardPressed
              ]}
              onPress={handleTransporterLogin}
              activeOpacity={0.8}
            >
              <View style={styles.userTypeGradient}>
                <View style={styles.userTypeIcon}>
                  <Text style={styles.userTypeEmoji}>🚗</Text>
                </View>
                
                <Text style={styles.userTypeTitle}>I'm a Transporter</Text>
                <Text style={styles.userTypeSubtitle}>Start earning today</Text>
                
                <View style={styles.buttonContainer}>
                  <TouchableOpacity 
                    style={styles.primaryButton}
                    onPress={handleTransporterLogin}
                  >
                    <Text style={styles.primaryButtonText}>Login</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.secondaryButton}
                    onPress={handleTransporterRegister}
                  >
                    <Text style={styles.secondaryButtonText}>Register</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Animated.View>
    </ScrollView>
  );
}

// Transporter Registration Page Component


// Main App Component
export default function AuthFlow() {
  const [currentScreen, setCurrentScreen] = useState('login'); // 'login', 'transporter-register', 'client-register'

  const renderScreen = () => {
    switch (currentScreen) {
      case 'login':
        return <LoginPage setCurrentScreen={setCurrentScreen} />;
      case 'transporter-register':
             default:
        return <LoginPage setCurrentScreen={setCurrentScreen} />;
    }
  };

  return (
    <LinearGradient
      colors={['#6A0DAD', '#9F5FDD']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* Modern floating orbs */}
        <View style={StyleSheet.absoluteFill}>
          {Array.from({ length: 8 }).map((_, i) => (
            <FloatingOrb key={i} delay={i * 800} size={30 + Math.random() * 40} />
          ))}
        </View>

        {renderScreen()}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    minHeight: height - 100,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textLogo: {
    marginBottom: 30,
  },
  modernTitle: {
    fontSize: 42,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: -1,
  },
  modernSubtitle: {
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'center',
    opacity: 0.8,
    lineHeight: 24,
    marginBottom: 40,
    fontWeight: '300',
  },
  userTypeContainer: {
    width: '100%',
    gap: 20,
  },
  userTypeCard: {
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    shadowColor: 'rgba(255, 255, 255, 0.2)',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
    overflow: 'hidden',
  },
  userTypeGradient: {
    padding: 24,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  userTypeIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  userTypeEmoji: {
    fontSize: 28,
  },
  userTypeTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  userTypeSubtitle: {
    fontSize: 14,
    color: '#FFFFFF',
    opacity: 0.9,
    marginBottom: 20,
    fontWeight: '300',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  primaryButton: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  userTypeCardPressed: {
    borderColor: 'rgba(255, 255, 255, 0.6)',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    transform: [{ scale: 0.98 }],
  },
  // Registration Page Styles
  registerContainer: {
    flex: 1,
  },
  registerSafeArea: {
    flex: 1,
  },
  registerScrollView: {
    flex: 1,
  },
  registerScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  registerFormContainer: {
    flex: 1,
  },
  registerHeader: {
    alignItems: 'center',
    marginBottom: 40,
  },
  registerTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  registerSubtitle: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.8,
    textAlign: 'center',
    fontWeight: '300',
  },
  registerForm: {
    flex: 1,
    justifyContent: 'center',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  inputContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  inputPlaceholder: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.6,
  },
  registerButton: {
    marginTop: 20,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: 'rgba(17, 153, 142, 0.5)',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
  },
  registerButtonGradient: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  registerButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  backToLogin: {
    alignItems: 'center',
    paddingVertical: 20,
    marginTop: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  backToLoginText: {
    color: '#FFFFFF',
    fontSize: 16,
    opacity: 0.8,
    fontWeight: '400',
  },
  orb: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
});