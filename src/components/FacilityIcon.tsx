import {
  AppWindow,
  Bath,
  BedDouble,
  Coffee,
  Crown,
  Droplets,
  Fan,
  Home,
  Mountain,
  MountainSnow,
  Snowflake,
  Sun,
  Tv,
  Users,
  Utensils,
  UtensilsCrossed,
  Waves,
  Wifi,
} from 'lucide-react';
import { FacilityIconKey } from '../types/booking';

interface FacilityIconProps {
  icon: FacilityIconKey;
  className?: string;
}

export function FacilityIcon({ icon, className = 'w-4 h-4' }: FacilityIconProps) {
  switch (icon) {
    case 'ac':
      return <Snowflake className={className} aria-hidden="true" />;
    case 'breakfast':
      return <Coffee className={className} aria-hidden="true" />;
    case 'meals_two':
      return <Utensils className={className} aria-hidden="true" />;
    case 'meals_all':
      return <UtensilsCrossed className={className} aria-hidden="true" />;
    case 'wifi':
      return <Wifi className={className} aria-hidden="true" />;
    case 'fan':
      return <Fan className={className} aria-hidden="true" />;
    case 'tv':
      return <Tv className={className} aria-hidden="true" />;
    case 'bathroom':
    case 'bathtub':
      return <Bath className={className} aria-hidden="true" />;
    case 'guests':
      return <Users className={className} aria-hidden="true" />;
    case 'window':
      return <AppWindow className={className} aria-hidden="true" />;
    case 'scenic':
      return <Sun className={className} aria-hidden="true" />;
    case 'valley':
      return <Mountain className={className} aria-hidden="true" />;
    case 'mountain':
      return <MountainSnow className={className} aria-hidden="true" />;
    case 'beds':
    case 'kingbeds':
      return <BedDouble className={className} aria-hidden="true" />;
    case 'cottage':
      return <Home className={className} aria-hidden="true" />;
    case 'balcony':
      return <Sun className={className} aria-hidden="true" />;
    case 'pool':
      return <Waves className={className} aria-hidden="true" />;
    case 'hotwater':
      return <Droplets className={className} aria-hidden="true" />;
    case 'premium':
      return <Crown className={className} aria-hidden="true" />;
    default:
      return <Home className={className} aria-hidden="true" />;
  }
}
