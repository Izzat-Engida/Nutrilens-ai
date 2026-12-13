import { View, Text, StyleSheet, ScrollView } from 'react-native'
import { SafeAreaView } from "react-native-safe-area-context";
import { type ReactNode, useEffect, useState } from 'react'
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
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
import Button from '@/components/ui/Button'
import PressableScale from '@/components/ui/PressableScale'
import { fonts, radius, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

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

const easeOut = Easing.bezier(0.22, 1, 0.36, 1)

const Goals = () => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const router=useRouter()
  const dispatch = useDispatch()
  const reduceMotion = useReducedMotion()
  const [activeIndex,setActiveIndex]=useState(0)
  // Steps stay mounted (they keep their own answers); the visible one slides in.
  const offset = useSharedValue(0)
  const opacity = useSharedValue(1)
  const progress = useSharedValue(1 / slides.length)
  const [direction, setDirection] = useState<1 | -1>(1)

  useEffect(() => {
    progress.set(reduceMotion ? (activeIndex + 1) / slides.length : withTiming((activeIndex + 1) / slides.length, { duration: 420, easing: easeOut }))
    if (reduceMotion) return
    offset.set(direction * 28)
    opacity.set(0)
    offset.set(withTiming(0, { duration: 380, easing: easeOut }))
    opacity.set(withTiming(1, { duration: 300 }))
  }, [activeIndex, direction, offset, opacity, progress, reduceMotion])

  const stepStyle = useAnimatedStyle(() => ({ opacity: opacity.get(), transform: [{ translateX: offset.get() }] }))
  const barStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: progress.get() }] }))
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
        setDirection(1)
        setActiveIndex(activeIndex + 1)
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
        setDirection(-1)
        setActiveIndex(activeIndex - 1)
    }
  }
  const step = slides[activeIndex]
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <PressableScale
          style={[styles.backButton, activeIndex === 0 && styles.backButtonHidden]}
          accessibilityLabel="Previous step"
          accessibilityRole="button"
          onPress={handlePrev}
          disabled={activeIndex === 0}
        >
          <ChevronLeft size={24} color={colors.onSurface} />
        </PressableScale>
        <Text style={styles.stepText}>
          Step {activeIndex + 1} of {slides.length}
        </Text>
        <View style={styles.backButtonSpacer} />
      </View>
      <View style={styles.track} accessibilityRole="progressbar" accessibilityLabel={`Step ${activeIndex + 1} of ${slides.length}`}>
        <Animated.View style={[styles.trackFill, barStyle]} />
      </View>

      <Animated.View style={[styles.stepArea, stepStyle]}>
        <View style={styles.header}>
          <Text style={styles.heading} accessibilityRole="header">{step.title}</Text>
          <Text style={styles.subheading}>{step.description}</Text>
        </View>
        {slides.map((item, index) => (
          <ScrollView
            key={item.id}
            style={[styles.slide, index !== activeIndex && styles.hidden]}
            contentContainerStyle={styles.slideContent}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
          >
            {item.component}
          </ScrollView>
        ))}
      </Animated.View>

      <View style={styles.buttonWrapper}>
        {errorMessage && <Text style={styles.errorText} accessibilityLiveRegion="polite">{errorMessage}</Text>}
        <Button
          label={activeIndex === slides.length - 1 ? 'Create my plan' : 'Continue'}
          size="lg"
          loading={isLoading}
          loadingLabel="Building your plan…"
          trailingIcon={<ArrowRight size={20} color={colors.onPrimary} />}
          onPress={() => void handleNext()}
        />
      </View>
    </SafeAreaView>
  )
}

export default Goals

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent', paddingTop: spacing.sm },
  topBar: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.lg },
  backButton: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderRadius: 24,
    borderWidth: 1,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  backButtonHidden: { opacity: 0 },
  backButtonSpacer: { width: 48 },
  stepText: { color: colors.onSurfaceVariant, fontFamily: fonts.semibold, fontSize: 14 },
  track: {
    backgroundColor: colors.outlineVariant,
    borderRadius: radius.full,
    height: 6,
    marginHorizontal: spacing.xl,
    marginTop: spacing.md,
    overflow: 'hidden',
  },
  trackFill: { backgroundColor: colors.primary, height: 6, transformOrigin: 'left', width: '100%' },
  stepArea: { flex: 1, marginTop: spacing.xl },
  header: { marginBottom: spacing.sm, paddingHorizontal: spacing.xl },
  heading: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 30, letterSpacing: -0.5, lineHeight: 36 },
  subheading: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, marginTop: spacing.xs },
  slide: { flex: 1 },
  hidden: { display: 'none' },
  slideContent: { flexGrow: 1, paddingBottom: spacing.xxl },
  buttonWrapper: { paddingBottom: spacing.xl, paddingHorizontal: spacing.xl },
  errorText: { color: colors.error, fontFamily: fonts.medium, fontSize: 14, marginBottom: spacing.md, textAlign: 'center' },
})
