import { View, Text ,StyleSheet,TouchableOpacity} from 'react-native'
import {useState} from 'react'
import {LucideIcon,Sofa,Footprints,Flame,Bike} from "lucide-react-native"
import { SafeAreaView } from "react-native-safe-area-context";
import {setOnboardingData} from "@/store/onboarding/onboardingSlice";
import { useDispatch } from 'react-redux';
import { colors, elevation, radius, fonts } from '@/theme'

interface ChoiceCardProps{
  Icon:LucideIcon,
  title:string,
  description:string,
  selected?:boolean ,
  value:string,
  onPress?:()=>void
}

const ChoiceCard=({Icon,title,description,selected,onPress}:ChoiceCardProps)=>{
    return(
        <TouchableOpacity onPress={onPress}
        style={[styles.card,
        {borderColor:selected?colors.primary:colors.surfaceVariant,
        }]}>
            <View style={[styles.iconContainer,{backgroundColor:selected?colors.primary:colors.surfaceVariant}]}>
                <Icon size={26} color={selected?colors.onPrimary:colors.onSurfaceVariant} />
            </View>
            <View style={styles.textContainer}>
                <Text style={styles.cardTitle}>{title}</Text>
                <Text style={styles.cardDescription}>{description}</Text>
            </View>
        
            <View style={[styles.radioOuter, { borderColor: selected ? colors.primary : colors.outline }]}>
        {selected && <View style={styles.radioInner} />}
      </View>

    
        </TouchableOpacity>
    )
}
const ActiveCard = () => {

const dispatch=useDispatch()
const [selected,setSelected]=useState<number|null>(null);

    const choices=[
        {
            Icon:Sofa,
            title:"Sedentary",
            description:"Mostly sitting,little exercise",
            value:"sedentary"
        },
        {
            Icon:Footprints,
            title:"Lightly active",
            description:"Walks & light workout 1-3 days a week",
            value:"lightly_active"
        },
        {
            Icon:Bike,
            title:"Active",
            description:"Exercise 3-5 days a week",
           value:"active"
        },
        {
            Icon:Flame,
            title:"Very Active",
            description:"Intense training 6-7 days a week",
            value:"very_active"
        }
    ]
  const handleSelect=(index:number)=>{
    setSelected(index);

    dispatch(
      setOnboardingData({
        activity_level:choices[index].value
      })
    )
  }
  return (
      <View style={styles.container}>
          <View style={{width:"100%", alignItems:"center"}}>
            {
                choices.map((choice,index)=>(
                    <ChoiceCard key={index} {...choice} 
                    selected={selected===index}
                    onPress={()=>handleSelect(index)}
                    />
                ))
            }
          </View>
        </View>
  )
}
export default ActiveCard
const styles=StyleSheet.create({
    container:{
        backgroundColor:colors.surface,
        paddingHorizontal:20,
        paddingTop:20,

    },
    header:{
        marginBottom:24,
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

    card:{
        flexDirection:"row",
        marginBottom:12,
        borderColor:colors.outline,
        borderWidth:1.5,
        borderRadius: radius.lg,
        width:"100%",
        alignItems:"center",
            paddingVertical: 12,
    paddingHorizontal: 10,
    backgroundColor: colors.surface,
    ...elevation.level1,

    },
    iconContainer:{
        width:50,
        height:50,
        alignItems:"center",
        justifyContent:"center",
        borderRadius:100,
        marginRight:12,
    },
      textContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: fonts.bold,
    color: colors.onSurface,
    marginBottom: 2,
  },
  cardDescription: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: colors.onSurfaceVariant,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },

})
