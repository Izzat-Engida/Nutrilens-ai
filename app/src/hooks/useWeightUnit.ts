import { useGetProfileQuery } from '@/store/onboarding/profileApi';
import { weightUnitFor, type WeightUnit } from '@/store/utils/units';

/** The signed-in user's weight unit (kg or lb), from their profile. Defaults to kg. */
export const useWeightUnit = (): WeightUnit => {
  const { data } = useGetProfileQuery();
  return weightUnitFor(data?.unit_system);
};
