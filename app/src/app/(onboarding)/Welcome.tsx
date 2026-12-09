import { View, Text,StyleSheet,Dimensions,TouchableOpacity } from 'react-native'
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useRef, type ReactNode } from 'react'
import { Carousel, type CarouselRef } from "react-native-reanimated-carousel"
import { useRouter } from "expo-router"
import { Sparkles, ArrowRight } from "lucide-react-native"
import WelcomeIllustration from '@/components/WelcomeIllustration'
import ScanIllustration from '@/components/ScanIllustration'
import InsightsIllustration from '@/components/InsightIllustration'
import { colors, radius, fonts } from '@/theme'

const { width } = Dimensions.get('window')
interface Slide{
    component: ReactNode,
    id:string,
    title:string, 
    smallText:string,
    description:string
}

const slides:Slide[]=[
    {
        component:<WelcomeIllustration/>,
        id:'1',
        title:'WELCOME',
        smallText:'Log meals with a photo',
        description:'Snap your plate and NutriLens estimates the calories and macros. Change anything that looks off.'
    },
    {
        component:<ScanIllustration/>,
        id:'2',
        title:'SMART SCAN',
        smallText:'Made for Ethiopian plates too',
        description:'Injera, shiro, tibs and more. If the scan isn\'t sure, pick the dish and set your portion.'
    },{
        component:<InsightsIllustration/>,
        id:'3',
        title:'INSIGHTS',
        smallText:'See what\'s left today',
        description:'Your calorie budget, macros and weight trend, plus tips based on what you\'ve logged.'
    }
]
const Welcome = () => {
    const router=useRouter()
    const [activeIndex,setActiveIndex]=useState(0)
    const carouselRef=useRef<CarouselRef>(null)

    const handleNext=()=>{
        if(activeIndex<slides.length-1){
            carouselRef.current?.next()
        }
        else{
            router.replace('/(auth)/sign-in')
        }
    }
    const handleSkip=()=>{
      router.replace('/(auth)/sign-in')
    }
  return (
    <SafeAreaView style={styles.container}>
       <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.logoCircle}>
            <Sparkles size={16} color={colors.onPrimary} />
          </View>
          <Text style={styles.brandText}>NutriLens</Text>
        </View>
        <TouchableOpacity accessibilityRole="button" hitSlop={14} onPress={handleSkip}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>
      <Carousel
      ref={carouselRef}
      style={{ width, height: 600 }}
      data={slides}
      loop={false}
      onSnapToItem={(index) => setActiveIndex(index)}
      layout={{ type: "parallax", scale: 0.9, offset: 50 }}
      renderItem={({item})=>(
        <View style={styles.slide}>
            {item.component}
            <View style={styles.textBlock}>
              <Text style={styles.slideSmallText}>{item.smallText}</Text>
              <Text style={styles.slideDescription}>{item.description}</Text>
            </View>
          </View>
      )}
      />
      <View style={styles.dotsContainer}>
        {slides.map((_, index) => (
          <View
            key={index}
            style={[
              styles.dot,
              {
                backgroundColor:index===activeIndex? colors.primary:colors.outline,
                width:index===activeIndex? 20:8
              }
              
            ]}
          />
        ))}
      </View>
      <View style={styles.buttonWrapper}>
        <TouchableOpacity style={styles.button} onPress={handleNext}>
          <Text style={styles.buttonText}>
            {activeIndex === slides.length - 1 ? 'Get Started' : 'Continue'}
          </Text>
          <ArrowRight size={20} color={colors.onPrimary} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

export default Welcome
const styles=StyleSheet.create({
container:{
    flex:1,
    backgroundColor:colors.surface,
    paddingTop:16,
},
 header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  logoCircle: {
    width: 28,
    height: 28,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  brandText: {
    fontSize: 16,
    fontFamily: fonts.bold,
    color: colors.onSurface,
  },
  skipText: {
    fontSize: 16,
    color: colors.onSurfaceVariant,
    fontFamily: fonts.medium,
  },
   slide: {
    flex: 1,
    paddingHorizontal: 0,
    height: "100%",
  },
  textBlock: {
    marginTop: 50,
    alignItems: "center",
  },
  slideSmallText: {
    fontSize: 28,
    fontFamily: fonts.bold,
    color: colors.onSurface,
    textAlign: "center",
    marginBottom: 12,
  },
   slideDescription: {
    fontFamily: fonts.regular, fontSize: 16,
    color: colors.onSurfaceVariant,
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 10,
  },
 dotsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginBottom: 24,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
   buttonWrapper: {
    marginTop: "auto",
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  button: {
    flexDirection: "row",
    backgroundColor: colors.primary,
    paddingVertical: 18,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
   buttonText: {
    color: colors.onPrimary,
    fontSize: 16,
    fontFamily: fonts.bold,
  },
})