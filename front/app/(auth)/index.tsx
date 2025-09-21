import { StyleSheet, Text, Image, View, Animated, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';

const { width, height } = Dimensions.get('window');

export default function Welcome() {
  const router = useRouter();
  const vehicleOpacity = useRef(new Animated.Value(0)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslateY = useRef(new Animated.Value(-30)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Set up navigation timeout
    const navigationTimer = setTimeout(() => {
      router.push('/login');
    }, 5000);

    // Staggered entrance animations
    const entranceSequence = Animated.sequence([
      // Title animation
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
      // Tagline animation (slight delay)
      Animated.timing(taglineOpacity, {
        toValue: 1,
        duration: 600,
        delay: 200,
        useNativeDriver: true,
      }),
      // Vehicle simple fade in then fade out once
      Animated.sequence([
        Animated.timing(vehicleOpacity, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(vehicleOpacity, {
          toValue: 0.7,
          duration: 1500,
          useNativeDriver: true,
        }),
      ]),
    ]);

    entranceSequence.start();
  }, []);

  return (
    <LinearGradient
      colors={['#6A0DAD', '#9F5FDD']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={styles.container}
    >
      {/* Mini animated lines scattered randomly */}
      <View style={styles.linesContainer}>
        {Array.from({ length: 25 }, (_, i) => (
          <MiniLine key={i} index={i} />
        ))}
      </View>

      {/* Header with staggered animations */}
      <View style={styles.headerContainer}>
        <Animated.Text 
          style={[
            styles.title,
            {
              opacity: titleOpacity,
              transform: [{ translateY: titleTranslateY }],
            },
          ]}
        >
          Welcome to Transporti
        </Animated.Text>
        <Animated.Text 
          style={[
            styles.tagline,
            { opacity: taglineOpacity },
          ]}
        >
          Your journey, packages, and rides made easy.
        </Animated.Text>
      </View>

      {/* Vehicle with simple fade animation */}
      <Animated.View
        style={[
          styles.vehicleContainer,
          {
            opacity: vehicleOpacity,
          },
        ]}
      >
        <Image
          style={styles.vehicleImage}
          source={require('../../assets/images/vehicule.png')}
        />
      </Animated.View>
    </LinearGradient>
  );
}

// Mini Line component that moves continuously from left to right
function MiniLine({ index }: { index: number }) {
  const translateX = useRef(new Animated.Value(-50)).current;

  useEffect(() => {
    const animateLine = () => {
      translateX.setValue(-50);
      
      Animated.timing(translateX, {
        toValue: width + 50,
        duration: Math.random() * 2000 + 3000, // Random speed between 3-5 seconds (much faster!)
        useNativeDriver: true,
      }).start(() => {
        // Restart immediately for continuous movement
        animateLine();
      });
    };

    // Start with random delay
    setTimeout(() => animateLine(), Math.random() * 5000);
  }, []);

  // Random position and size for each line
  const randomTop = Math.random() * height;
  const randomWidth = Math.random() * 30 + 20; // Width between 20-50
  const randomOpacity = Math.random() * 0.4 + 0.1; // Opacity between 0.1-0.5

  return (
    <Animated.View
      style={[
        styles.miniLine,
        {
          transform: [{ translateX }],
          top: randomTop,
          width: randomWidth,
          opacity: randomOpacity,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  headerContainer: {
    marginTop: 60,
    alignItems: 'center',
    zIndex: 3,
    marginBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    letterSpacing: 1,
    marginBottom: 8,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  tagline: {
    fontSize: 18,
    color: '#fff',
    opacity: 0.9,
    marginBottom: 18,
    textAlign: 'center',
    paddingHorizontal: 24,
    lineHeight: 24,
  },
  vehicleContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  vehicleImage: {
    width: 220,
    height: 220,
    borderRadius: 110,
  },
  linesContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: 1,
    overflow: 'hidden',
  },
  miniLine: {
    position: 'absolute',
    height: 2.5,
    backgroundColor: '#FFFFFF',
    borderRadius: 1.25,
  },
});