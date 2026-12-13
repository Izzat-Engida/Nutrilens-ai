import { View, Text,StyleSheet,TouchableOpacity,
     ScrollView, NativeSyntheticEvent, NativeScrollEvent, LayoutChangeEvent
 } from 'react-native'
import type { ScrollViewInstance } from 'react-native';
import {useState,useRef,useEffect} from 'react'

import { Target } from 'lucide-react-native'
import { SafeAreaView } from "react-native-safe-area-context";
import {setOnboardingData} from "@/store/onboarding/onboardingSlice";
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '@/store';
import { unitSystemFor, weightUnitFor } from '@/store/utils/units';
import { dailyTargetsFor, weeksToTarget } from '@/store/utils/dailyTargets';
import { radius, fonts, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

const kgToLb = (kg: number) => Math.round(kg * 2.20462)
const lbToKg = (lb: number) => Math.round(lb / 2.20462)
const KgtoLb2=(kg: number) => (kg * 2.20462).toFixed(2)
interface UnitToggleProps {
  options: string[]
  selected: string
  onSelect: (unit: string) => void
}
const UnitToggle = ({ options, selected, onSelect }: UnitToggleProps) => {
  const styles = useThemedStyles(createStyles)
  return (
  <View style={styles.unitToggle}>
    {options.map((opt) => (
      <TouchableOpacity
        key={opt}
        onPress={() => onSelect(opt)}
        style={[styles.unitToggleOption, selected === opt && styles.unitToggleOptionActive]}
      >
        <Text style={[styles.unitToggleText, selected === opt && styles.unitToggleTextActive]}>
          {opt}
        </Text>
      </TouchableOpacity>
    ))}
  </View>
  )
}
const TICK_WIDTH = 12 ;

interface RulerPickerProps {
  min: number
  max: number
  value: number
  unit: string
  onChange: (v: number) => void
  majorEvery?: number         
  formatMajorLabel?: (v: number) => string
  formatBigValue?: (v: number) => string  
}

const RulerPicker = ({
  min, max, value, unit, onChange,
  majorEvery = 5, formatMajorLabel, formatBigValue,
}: RulerPickerProps) => {
  const styles = useThemedStyles(createStyles)
  const scrollRef = useRef<ScrollViewInstance>(null)
  const [containerWidth, setContainerWidth] = useState(0)
  const [liveValue, setLiveValue] = useState(value)
  // When the committed value changes (a unit switch, a reset), show it straight away, adjusted during render.
  const [syncedValue, setSyncedValue] = useState(value)
  if (value !== syncedValue) {
    setSyncedValue(value)
    setLiveValue(value)
  }
  const hasMounted = useRef(false)

  const onLayout = (e: LayoutChangeEvent) => {
    setContainerWidth(e.nativeEvent.layout.width)
  }

  // Keep the ruler scrolled to the committed value once it has a width.
  useEffect(() => {
    if (containerWidth === 0) return
    const x = (value - min) * TICK_WIDTH
    scrollRef.current?.scrollTo({ x, animated: hasMounted.current })
    hasMounted.current = true
  }, [containerWidth, min, max, value])

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x
    const idx = Math.round(x / TICK_WIDTH)
    const v = Math.min(max, Math.max(min, min + idx))
    setLiveValue(v)
  }

  const commit = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x
    const idx = Math.round(x / TICK_WIDTH)
    const v = Math.min(max, Math.max(min, min + idx))
    onChange(v)
    
    scrollRef.current?.scrollTo({ x: (v - min) * TICK_WIDTH, animated: true })
  }

  const sidePadding = containerWidth / 2

  const ticks = []
  for (let v = min; v <= max; v++) {
    const isMajor = v % majorEvery === 0
    ticks.push(
      <View key={v} style={{ width: TICK_WIDTH, alignItems: "center" }}>
        <View style={[styles.tick, isMajor ? styles.tickMajor : styles.tickMinor]} />
        {isMajor && (
          <Text style={styles.tickLabel}>
            {formatMajorLabel ? formatMajorLabel(v) : v}
          </Text>
        )}
      </View>
    )
  }

  return (
    <View>
      <Text style={styles.rulerBigValue}>
        {formatBigValue ? formatBigValue(liveValue) : `${liveValue}`}
        {!formatBigValue && <Text style={styles.rulerUnit}> {unit}</Text>}
      </Text>

      <View style={styles.rulerContainer} onLayout={onLayout}>
        {containerWidth > 0 && (
          <ScrollView
            ref={scrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={TICK_WIDTH}
            decelerationRate="fast"
            scrollEventThrottle={16}
            onScroll={handleScroll}
            onMomentumScrollEnd={commit}
            onScrollEndDrag={commit}
            contentContainerStyle={{ paddingHorizontal: sidePadding }}
          >
            {ticks}
          </ScrollView>
        )}

        <View style={styles.centerIndicator} pointerEvents="none" />
      </View>
    </View>
  )
}

const TargetCard = () => {
  const styles = useThemedStyles(createStyles)
  const { colors } = useTheme()
    // Answers live in the store; the target starts at the weight entered on the previous step.
    const onboarding = useSelector((state: RootState) => state.onboarding)
    const currentWeight = onboarding.weight_kg ?? 70
    const targetWeight = onboarding.target_weight_kg ?? currentWeight
    // Shared across onboarding and saved with the profile, so the app shows weights in the unit chosen here.
    const unitSystem = useSelector((state: RootState) => state.onboarding.unit_system)
    const weightUnit = weightUnitFor(unitSystem)

    const dispatch=useDispatch()

    // The ruler shows a starting target, so save it: keeping it untouched must count as an answer.
    useEffect(() => {
      if (onboarding.target_weight_kg == null) dispatch(setOnboardingData({ target_weight_kg: currentWeight }))
    }, [dispatch, onboarding.target_weight_kg, currentWeight])
    const paces=[
        {
            label:"Easy",
            valueinKg:0.25,
            valueinLbs:KgtoLb2(0.25),
        },{
            label:"Steady",
            valueinKg:0.5,
            valueinLbs:KgtoLb2(0.5)
        },{
            label:"Fast",
            valueinKg:0.75,
            valueinLbs:KgtoLb2(0.75)
        }
    ]
    const pace = paces.findIndex((option) => option.label === onboarding.pace)
    const handlePress=(index:number)=>{
      const pvalue=paces[index].label

      dispatch(
        setOnboardingData({
          pace:pvalue
        })
      )
    }
    const selectedPace = pace !== -1 ? paces[pace] : null
    // Same formula the app uses once the profile is saved, from this user's answers.
    const dailyCalories = selectedPace ? dailyTargetsFor({ ...onboarding, pace: selectedPace.label }).calories : null
    const weeksToGoal = selectedPace ? weeksToTarget(currentWeight, targetWeight, selectedPace.label) : null

    
  return (
    <SafeAreaView style={styles.container}>
            <View>
        <View style={styles.labelRow}>
            <Text style={[styles.subheading, { fontFamily: fonts.semibold, fontSize: 14, color: colors.onSurface, }]}>Target weight</Text>
        <UnitToggle options={["kg", "lb"]} selected={weightUnit} onSelect={(u) => dispatch(setOnboardingData({ unit_system: unitSystemFor(u as "kg" | "lb") }))} />
        </View>
         {weightUnit === "kg" ? (
          <RulerPicker min={30} max={300} value={targetWeight} unit="kg" majorEvery={10} onChange={(value)=>{

            dispatch(
              setOnboardingData({
                target_weight_kg:value
              })
            )
          }} />
        ) : (
          <RulerPicker
            min={kgToLb(30)}
            max={kgToLb(300)}
            value={kgToLb(targetWeight)}
            unit="lb"
            majorEvery={20}
            onChange={(value)=>{
              const temp=lbToKg(value)

              dispatch(
                setOnboardingData({
                  target_weight_kg:temp
                })
              )
            }}
          />
        )}
      </View>
      <View>
        <Text style={[styles.subheading, { fontFamily: fonts.semibold, fontSize: 14, color: colors.onSurface, marginBottom: 10, }]}>Pace</Text>
        <View style={{flexDirection:"row",justifyContent:"space-between",marginBottom:24}}>
        {
            paces.map((data,index)=>(
                <TouchableOpacity key={index} accessibilityRole="radio" accessibilityState={{ checked: pace === index }} onPress={()=>handlePress(index)}>
                <View style={[styles.paceCard,{
                borderColor: (pace === index) ? colors.primary : colors.surfaceVariant,
                backgroundColor: (pace === index) ? colors.primaryContainer : colors.surfaceVariant
                }]}>
                    <Text style={[styles.subheading,{fontSize:16,fontFamily: fonts.bold,color:(pace===index)?colors.primary:colors.onSurface}]}>{data.label}</Text>
                    <Text style={[styles.subheading,{fontSize:16,fontFamily: fonts.bold,color:(pace===index)?colors.primary:colors.onSurface}]}>{(weightUnit==="kg")?data.valueinKg:data.valueinLbs} {weightUnit==="kg"?"kg/wk":"lb/wk"}</Text>
                </View>
                </TouchableOpacity>
            ))
        }
        </View>
      </View>
        {selectedPace && (
        <View style={styles.planCard}>
          <View style={styles.planHeaderRow}>
            <Text style={styles.planHeaderText}>Your plan</Text>
          </View>
          <View style={styles.planStatsRow}>
            <View style={styles.planStatBox}>
              <Text style={styles.planStatLabel}>Daily calories</Text>
              <Text style={styles.planStatValue}>
                {dailyCalories}
                <Text style={styles.planStatUnit}> kcal</Text>
              </Text>
            </View>
            <View style={[styles.planStatBox, { marginLeft: 12 }]}>
              <Text style={styles.planStatLabel}>Time to goal</Text>
              <Text style={styles.planStatValue}>
                {weeksToGoal === 0 ? 'At target' : weeksToGoal}
                {weeksToGoal !== 0 && <Text style={styles.planStatUnit}> {weeksToGoal === 1 ? 'week' : 'weeks'}</Text>}
              </Text>
            </View>
          </View>

          <View style={styles.planFooterPill}>
            <Target size={14} color={colors.primary} />
            <Text style={styles.planFooterText}>Adjustable anytime in Profile</Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  )
}

export default TargetCard
const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: {
    backgroundColor: 'transparent',
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  header: {
    marginBottom: 24,
  },
  heading: {
    fontSize: 28,
    fontFamily: fonts.displayBold,
    color: colors.onSurface,
    marginBottom: 8,
  },
  subheading: {
    fontSize: 15,
    fontFamily: fonts.regular,
    color: colors.onSurfaceVariant,
    lineHeight: 20,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 24,
    marginBottom: 4,
  },
    unitToggle: {
    flexDirection: "row",
    backgroundColor: colors.surfaceVariant,
    borderRadius: radius.lg,
    padding: 3,
  },
  unitToggleOption: {
    paddingVertical: 5,
    paddingHorizontal: 14,
    borderRadius: 17,
  },
  unitToggleOptionActive: {
    backgroundColor: colors.surface,
  },
  unitToggleText: {
    fontSize: 13,
    fontFamily: fonts.semibold,
    color: colors.onSurfaceVariant,
  },
  unitToggleTextActive: {
    color: colors.onSurface,
  },
    rulerBigValue: {
    fontSize: 34,
    fontFamily: fonts.displayBold,
    color: colors.onSurface,
    textAlign: "center",
    marginBottom: 6,
  },
  rulerUnit: {
    fontSize: 16,
    fontFamily: fonts.medium,
    color: colors.onSurfaceVariant,
  },
  rulerContainer: {
    height: 70,
    justifyContent: "center",
  },
  tick: {
    backgroundColor: colors.outline,
    borderRadius: 2,
  },
  tickMinor: {
    width: 2,
    height: 18,
  },
  tickMajor: {
    width: 2,
    height: 32,
    backgroundColor: colors.disabled,
  },
  tickLabel: {
    fontFamily: fonts.regular, fontSize: 11,
    color: colors.onSurfaceVariant,
    marginTop: 4,
    position: "absolute",
    top: 34,
    width: 40,
    left: -19,
    textAlign: "center",
  },
  centerIndicator: {
    position: "absolute",
    left: "50%",
    top: 0,
    bottom: 14,
    width: 3,
    marginLeft: -1.5,
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  paceCard:{
        borderWidth: 2,
    borderColor: colors.outline,
    borderRadius: 50,
    paddingVertical: 14,
    paddingHorizontal: 18,
    minWidth: 100,
    alignItems: "center",
    justifyContent: "center",
  },
  planCard: {
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radius.lg,
    padding: 16,
    marginTop: 4,
  },
  planHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
   planHeaderText: {
    fontSize: 13,
    fontFamily: fonts.bold,
    color: colors.primary,
  },
   planStatsRow: {
    flexDirection: "row",
    marginBottom: 14,
  },
  planStatBox: {
    flex: 1,
    backgroundColor: colors.surfaceVariant,
    borderRadius: 16,
    padding: 14,
  },
   planStatLabel: {
    fontSize: 11,
    fontFamily: fonts.semibold,
    color: colors.onSurfaceVariant,
    marginBottom: 6,
  },
   planStatValue: {
    fontSize: 22,
    fontFamily: fonts.displayBold,
    color: colors.onSurface,
  },
   planStatUnit: {
    fontSize: 13,
    fontFamily: fonts.semibold,
    color: colors.onSurfaceVariant,
  },
  planFooterPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primaryContainer,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  planFooterText: {
    fontSize: 13,
    fontFamily: fonts.semibold,
    color: colors.primary,
    marginLeft: 8,
  },
})
