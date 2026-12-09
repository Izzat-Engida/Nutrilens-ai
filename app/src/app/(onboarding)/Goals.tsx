import { View, Text, StyleSheet, Dimensions, TouchableOpacity, ScrollView } from 'react-native'
import { SafeAreaView } from "react-native-safe-area-context";
import { type ReactNode, useState, useRef } from 'react'
import { Carousel, type CarouselRef } from "react-native-reanimated-carousel"
import { ArrowRight, ChevronLeft } from "lucide-react-native"
import GoalCard from '@/components/GoalCard'
import AboutYou from '@/components/AboutYou'
import TargetCard from '@/components/TargetCard'
import ActiveCard from '@/components/ActiveCard'
import { useRouter } from 'expo-router'
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '@/store';
import { useCreateProfileMutation } from '@/store/onboarding/profileApi';
import { clearOnboarding } from '@/store/onboarding/onboardingSlice';
import type { OnboardingState } from '@/store/onboarding/onboardingSlice';
import { colors, fonts } from '@/theme'

const requiredOnboardingFields = [
  ['goal', 'a goal'],
  ['gender', 'your sex'],
  ['age', 'your age'],
  ['height_cm', 'your height'],
  ['weight_kg', 'your weight'],
  ['activity_level', 'your activity level'],
  ['target_weight_kg', 'your target weight'],
  ['pace', 'a pace'],
] as const;

// Answers each step must have before moving on (indexes match `slides`).
const stepFields: (typeof requiredOnboardingFields[number])[][] = [
  requiredOnboardingFields.filter(([field]) => field === 'goal'),
  requiredOnboardingFields.filter(([field]) => ['gender', 'age', 'height_cm', 'weight_kg'].includes(field)),
  requiredOnboardingFields.filter(([field]) => field === 'activity_level'),
  requiredOnboardingFields.filter(([field]) => ['target_weight_kg', 'pace'].includes(field)),
];

type CompleteOnboardingState = {
  [Key in keyof OnboardingState]: NonNullable<OnboardingState[Key]>
};

const isCompleteOnboarding = (
  data: OnboardingState,
): data is CompleteOnboardingState => requiredOnboardingFields.every(([field]) => {
  const value = data[field];
  return value !== null && value !== undefined && value !== '';
});

interface slide{
  id:string,
  title:string,
  description:string,
  component:ReactNode
}
  const slides:slide[]=[
    {
      id:"1",
      title:"What's your goal?",
      description:"We'll personalize your daily calories and macros around it.",
      component:<GoalCard/>
    },{
       id:"2",
      title:"A bit about you",
      description:"Used to estimate your calorie & macro needs",
      component:<AboutYou/>
    },{
 id:"3",
      title:"How active are you?",
      description:"An honest answer gives the most accurate plan.",
      component:<ActiveCard/>
    },{
 id:"4",
      title:"Your target & pace",
      description:"We'll build a plan to get you there safely.",
      component:<TargetCard/>
    }
  ]

const { width, height } = Dimensions.get('window')
const carouselHeight = Math.min(640, Math.max(360, height - 205))

const Goals = () => {
  const router=useRouter()
  const dispatch = useDispatch()
  const [activeIndex,setActiveIndex]=useState(0)
  const carouselRef=useRef<CarouselRef>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  
  const onboarding = useSelector( 
    (state:RootState)=>state.onboarding
  )
  const [createProfile,{isLoading}]=useCreateProfileMutation()
  const handleNext=async()=>{
    const missingHere = stepFields[activeIndex]?.find(([field]) => {
      const value = onboarding[field];
      return value === null || value === undefined || value === '';
    });
    if (missingHere) {
      setErrorMessage(`Choose ${missingHere[1]} to continue.`)
      return
    }
    if(activeIndex<slides.length-1){
        setErrorMessage(null)
        carouselRef.current?.next()
        return;
    }
    if (!isCompleteOnboarding(onboarding)) {
      const missingField = requiredOnboardingFields.find(([field]) => {
        const value = onboarding[field];
        return value === null || value === undefined || value === '';
      });
      setErrorMessage(`Please provide ${missingField?.[1] ?? 'all required information'} before continuing.`)
      return
    }

    setErrorMessage(null)
    try{
      await createProfile({
        goal:onboarding.goal,
        height_cm:onboarding.height_cm,
        weight_kg:onboarding.weight_kg,
        gender:onboarding.gender,
        age:onboarding.age,
        activity_level:onboarding.activity_level,
        target_weight_kg:onboarding.target_weight_kg,
        pace:onboarding.pace,
        unit_system:onboarding.unit_system,
      }).unwrap();
      dispatch(clearOnboarding())
      router.replace('/pages/Home')
    }catch(error){
      console.log("profile creation failed: ",error)
      setErrorMessage('We could not save your profile. Please check your answers and try again.')
    }
  }
  const handlePrev=()=>{
    setErrorMessage(null)
    if(activeIndex>0 && activeIndex<slides.length){
        carouselRef.current?.prev()
    }
  }
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={[styles.backButton, activeIndex === 0 && styles.backButtonHidden]}
          accessibilityLabel="Previous step"
          accessibilityRole="button"
          onPress={handlePrev}
          disabled={activeIndex === 0}
          activeOpacity={0.75}
        >
          <ChevronLeft size={24} color={colors.onSurfaceVariant} />
        </TouchableOpacity>

        <View style={styles.lineContainer}>
          {slides.map((_,index)=>(
            <View
              key={index}
              style={[
                styles.line,
                {
                  backgroundColor:index===activeIndex? colors.primary:colors.outline,
                  flex:index===activeIndex? 1.45:1,
                }
              ]}
            />
          ))}
        </View>

        <Text style={styles.stepText}>{activeIndex + 1}/{slides.length}</Text>
      </View>

    <Carousel
      ref={carouselRef}
      style={{ width, height: carouselHeight }}
      data={slides}
      loop={false}
      onSnapToItem={(index) => setActiveIndex(index)}
      // Steps advance only through Continue, so each one is answered.
      scrollEnabled={false}
      layout={{ type: "parallax", scale: 0.9, offset: 50 }}
      renderItem={({item})=>(
        <ScrollView
          style={[styles.slide, { height: carouselHeight }]}
          contentContainerStyle={styles.slideContent}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >
          <View style={styles.header}>
            <Text style={styles.heading}>{item.title}</Text>
            <Text style={styles.subheading}>{item.description}</Text>
          </View>
          <View style={styles.componentWrapper}>
            {item.component}
          </View>
        </ScrollView>
      )}
      />
      <View style={styles.buttonWrapper}>
        {errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}
        <TouchableOpacity style={styles.button} onPress={handleNext} disabled={isLoading}>
            <Text style={styles.buttonText}>
              {activeIndex === slides.length - 1 ? 'Get Started' : 'Continue'}
                </Text>
              <ArrowRight size={20} color={colors.onPrimary} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

export default Goals

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
    paddingTop: 16,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 22,
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  backButtonHidden: {
    opacity: 0,
  },
  stepText: {
    width: 48,
    fontSize: 13,
    fontFamily: fonts.bold,
    color: colors.onSurfaceVariant,
    textAlign: "right",
  },
  lineContainer:{
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginHorizontal: 14,
  },
  line:{
    height: 6,
    borderRadius: 3,
  },
  slide: {
    flex: 1,
  },
  slideContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  componentWrapper: {
    flexGrow: 1,
  },
  header:{
    paddingHorizontal: 20,
    marginBottom: 4,
  },
  heading: {
    fontSize: 28,
    fontFamily: fonts.bold,
    color: colors.onSurface,
    marginBottom: 8,
  },
  subheading: {
    fontSize: 16,
    fontFamily: fonts.regular,
    color: colors.onSurfaceVariant,
    lineHeight: 22,
  },
  buttonWrapper: {
    marginTop: "auto",
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  errorText: {
    color: colors.error,
    fontFamily: fonts.regular, fontSize: 14,
    textAlign: 'center',
    marginBottom: 10,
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
