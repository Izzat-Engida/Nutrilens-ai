import { View, Text,StyleSheet,TouchableOpacity,
     ScrollView, NativeSyntheticEvent, NativeScrollEvent, LayoutChangeEvent
 } from 'react-native'
import type { ScrollViewInstance } from 'react-native';
import {useState,useRef,useEffect} from 'react'

import { Sparkles, Target } from 'lucide-react-native'
import { SafeAreaView } from "react-native-safe-area-context";
import {setOnboardingData} from "@/store/onboarding/onboardingSlice";
import { useDispatch } from 'react-redux';
import { colors, radius, fonts } from '@/theme'

const kgToLb = (kg: number) => Math.round(kg * 2.20462)
const lbToKg = (lb: number) => Math.round(lb / 2.20462)
const KgtoLb2=(kg: number) => (kg * 2.20462).toFixed(2)
interface UnitToggleProps {
  options: string[]
  selected: string
  onSelect: (unit: string) => void
}
const UnitToggle = ({ options, selected, onSelect }: UnitToggleProps) => (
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
  const scrollRef = useRef<ScrollViewInstance>(null)
  const [containerWidth, setContainerWidth] = useState(0)
  const [liveValue, setLiveValue] = useState(value)
  const hasMounted = useRef(false)

  const onLayout = (e: LayoutChangeEvent) => {
    setContainerWidth(e.nativeEvent.layout.width)
  }

  useEffect(() => {
    if (containerWidth === 0) return
    const x = (value - min) * TICK_WIDTH
    scrollRef.current?.scrollTo({ x, animated: hasMounted.current })
    setLiveValue(value)
    hasMounted.current = true
  }, [containerWidth, min, max])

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
    const [targetWeight,setTargetWeight]=useState(70);
    const [pace,setPace]=useState(-1);
    const [weightUnit, setWeightUnit] = useState<"kg" | "lb">("kg")

    const dispatch=useDispatch()


    const Weight=75;
    const calories=2400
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
    const handlePress=(index:number)=>{
      setPace(index)
      const pvalue=paces[index].label

      dispatch(
        setOnboardingData({
          pace:pvalue
        })
      )
    }
    const selectedPace = pace !== -1 ? paces[pace] : null
    const weightdiff=Math.abs(Weight-targetWeight)
    const KCAL_PER_KG_FAT = 7700

    const weeksToGoal=selectedPace? Math.max(1,Math.ceil(weightdiff/selectedPace.valueinKg)):null

    const dailyCalories = selectedPace
      ? Math.round((calories - (selectedPace.valueinKg * KCAL_PER_KG_FAT) / 7) / 10) * 10
      : null

    
  return (
    <SafeAreaView style={styles.container}>
            <View>
        <View style={styles.labelRow}>
            <Text style={[styles.subheading, { fontFamily: fonts.semibold, fontSize: 14, color: colors.onSurface, }]}>Target weight</Text>
        <UnitToggle options={["kg", "lb"]} selected={weightUnit} onSelect={(u) => setWeightUnit(u as "kg" | "lb")} />
        </View>
         {weightUnit === "kg" ? (
          <RulerPicker min={30} max={300} value={targetWeight} unit="kg" majorEvery={10} onChange={(value)=>{
            setTargetWeight(value);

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
              setTargetWeight(value)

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
                <TouchableOpacity key={index} onPress={()=>handlePress(index)}>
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
            <View style={styles.planIconCircle}>
              <Sparkles size={16} color={colors.primary} />
            </View>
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
                {weeksToGoal}
                <Text style={styles.planStatUnit}> weeks</Text>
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
const styles=StyleSheet.create({
    container: {
    backgroundColor: colors.surface,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  header: {
    marginBottom: 24,
  },
  heading: {
    fontSize: 28,
    fontFamily: fonts.bold,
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
    fontFamily: fonts.bold,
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
  planIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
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
    fontFamily: fonts.bold,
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
