import type { WorldPackId } from '../types/world';

export interface WorldPackDescriptor {
  id: WorldPackId;
  number: number;
  titleEn: string;
  titleHi: string;
  sizeMb: number;
  sceneLayer: string;
  desc: string;
  assets: Array<{
    key: string;
    kind: 'geometry' | 'texture' | 'audio' | 'animation' | 'environment';
    detail: string;
  }>;
}

export const WORLD_PACKS_CATALOG: WorldPackDescriptor[] = [
  {
    id: 'pack_1_city',
    number: 1,
    titleEn: 'HD City Assets',
    titleHi: 'एचडी शहर और इमारतें पैक',
    sizeMb: 32,
    sceneLayer: 'Mega City Skyscrapers, Flyover & Downtown Lighting',
    desc: 'Skyscraper glass facades, 5-star hotel crowns, highway flyover overpass, underpass & neon billboards.',
    assets: [
      { key: 'city_skyline_towers_lod0', kind: 'geometry', detail: 'High-rise curtain-wall facades & rooftop spires' },
      { key: 'highway_flyover_ramps', kind: 'geometry', detail: 'Elevated city overpass deck, piers & underpass signs' },
      { key: 'city_neon_billboards', kind: 'texture', detail: 'HD illuminated boulevard billboards & gantry signs' },
    ],
  },
  {
    id: 'pack_2_house',
    number: 2,
    titleEn: 'Luxury House Assets',
    titleHi: 'लक्ज़री घर व रूफटॉप पैक',
    sizeMb: 26,
    sceneLayer: 'Villa Rooftop Garden, Garage, Dining, Cinema & Guest Rooms',
    desc: '2-floor villa luxury furnishings, rooftop pergola garden, home cinema lounge, dining set & attached car garage.',
    assets: [
      { key: 'villa_rooftop_pergola', kind: 'geometry', detail: 'Rooftop wooden pergola, flower planters & sky sofa' },
      { key: 'villa_garage_bay', kind: 'geometry', detail: 'Attached garage bay, awning & tool cabinetry' },
      { key: 'villa_dining_cinema', kind: 'geometry', detail: 'Formal dining set, guest suite & projector screen' },
    ],
  },
  {
    id: 'pack_3_vehicles',
    number: 3,
    titleEn: 'Vehicles & Traffic',
    titleHi: 'वाहन और ट्रैफिक सिस्टम पैक',
    sizeMb: 24,
    sceneLayer: 'Police, Ambulance, Sedan, Scooter, Bicycle, Signals & Train',
    desc: 'Drivable fleet (sports, SUV, EV, police, ambulance, sedan, moto, scooter, bicycle) & animated signal traffic.',
    assets: [
      { key: 'fleet_emergency_units', kind: 'geometry', detail: 'Police cruiser & ambulance with active lightbars' },
      { key: 'fleet_commuter_rides', kind: 'geometry', detail: 'Family sedan, electric scooter & mountain bicycle' },
      { key: 'traffic_signal_ai', kind: 'environment', detail: 'Signal-compliant intersection cruising & turn blinkers' },
    ],
  },
  {
    id: 'pack_4_nature',
    number: 4,
    titleEn: 'Nature & Forest',
    titleHi: 'जंगल, झरना व प्रकृति पैक',
    sizeMb: 22,
    sceneLayer: 'Whispering Pine Forest, Waterfall, River, Beach & Island',
    desc: 'Dense pine & cherry forest trail, mountain waterfall, stone bridge, tropical island lagoon & butterflies.',
    assets: [
      { key: 'whispering_pine_forest', kind: 'geometry', detail: 'Multi-canopy pine & cherry grove with mossy trail' },
      { key: 'mountain_waterfall_river', kind: 'environment', detail: 'Animated cascading foam & river stream basin' },
      { key: 'wildlife_flocks', kind: 'animation', detail: 'Soaring bird flocks & meadow butterflies' },
    ],
  },
  {
    id: 'pack_5_animations',
    number: 5,
    titleEn: 'Character Animations',
    titleHi: 'किरदार एनिमेशन पैक',
    sizeMb: 18,
    sceneLayer: 'Expressive Gestures, Dance, Sitting, Driving & Crowd Motion',
    desc: 'Smooth dance routines, expressive hand gestures, eye tracking, lip-sync blend & 24 articulated citizens.',
    assets: [
      { key: 'expressive_talk_gestures', kind: 'animation', detail: 'Natural conversational head tilts & arm gestures' },
      { key: 'dance_celebration_blend', kind: 'animation', detail: 'Synchronized couple dance & jump kinematics' },
      { key: 'crowd_walk_cycles', kind: 'animation', detail: 'Articulated city walkers & shoppers motion set' },
    ],
  },
  {
    id: 'pack_6_sfx',
    number: 6,
    titleEn: 'High-Quality Sound Effects',
    titleHi: 'एचडी साउंड इफ़ेक्ट्स पैक',
    sizeMb: 16,
    sceneLayer: 'Engine Synth, Thunder, Rain, Horn, Chimes & Ambience',
    desc: 'Dynamic vehicle engine RPM synth, rain/thunder ambience, station chimes, camera shutter & dual-tone horns.',
    assets: [
      { key: 'vehicle_rpm_synth', kind: 'audio', detail: 'Speed-reactive engine & nitro boost audio layers' },
      { key: 'weather_storm_ambience', kind: 'audio', detail: 'Filtered rainfall loop & deep thunder rumble' },
      { key: 'city_transit_chimes', kind: 'audio', detail: 'Railway & airport terminal chimes + UI audio' },
    ],
  },
  {
    id: 'pack_7_textures',
    number: 7,
    titleEn: 'Ultra HD Textures',
    titleHi: 'अल्ट्रा एचडी टेक्सचर पैक',
    sizeMb: 28,
    sceneLayer: 'PBR Micro-Grass Tufts, Asphalt Bump, Marble & Rain Puddles',
    desc: 'High-anisotropy asphalt aggregate, marble veining, granite cliff bump maps, micro-grass & reflective rain puddles.',
    assets: [
      { key: 'pbr_road_asphalt_maps', kind: 'texture', detail: 'Aggregate bump & wet clearcoat puddle shaders' },
      { key: 'villa_marble_wood_maps', kind: 'texture', detail: 'High-contrast marble vein & natural timber grain' },
      { key: 'micro_grass_instancing', kind: 'geometry', detail: '420+ sunlit instanced grass tufts across valley' },
    ],
  },
  {
    id: 'pack_8_locations',
    number: 8,
    titleEn: 'Additional City Locations',
    titleHi: 'अतिरिक्त शहर लोकेशन पैक',
    sizeMb: 30,
    sceneLayer: 'Amusement Park, City Stadium, Multi-Level Parking & Interiors',
    desc: 'Animated Ferris Wheel & Carousel amusement park, floodlit football stadium, 3-tier parking deck & mall escalators.',
    assets: [
      { key: 'amusement_ferris_carousel', kind: 'geometry', detail: 'Rotating Ferris wheel gondolas & illuminated carousel' },
      { key: 'city_stadium_floodlights', kind: 'geometry', detail: 'Football pitch, tiered stands & stadium floodlight towers' },
      { key: 'accessible_interiors_kit', kind: 'geometry', detail: 'Mall escalators, glass elevator, food court & cinema seats' },
    ],
  },
  {
    id: 'pack_9_cinematic',
    number: 9,
    titleEn: 'Cinematic Environments',
    titleHi: 'सिनेमैटिक वातावरण पैक',
    sizeMb: 20,
    sceneLayer: 'HDR Bloom, Movie Depth-of-Field, Night Fireflies & Patrol Chopper',
    desc: 'Movie-mode ACES bloom & optional GPU Bokeh Depth-of-Field, sunset sky shaders, starfield & night chopper searchlight.',
    assets: [
      { key: 'movie_dof_bloom_profile', kind: 'environment', detail: 'ACES Filmic HDR bloom & optional GPU Bokeh DOF' },
      { key: 'night_firefly_sky_dome', kind: 'environment', detail: '24h atmospheric sky shader, stars & meadow fireflies' },
      { key: 'patrol_chopper_searchlight', kind: 'geometry', detail: 'Animated helicopter rotor & dusk searchlight beam' },
    ],
  },
  {
    id: 'pack_10_objects',
    number: 10,
    titleEn: 'Additional 3D Objects',
    titleHi: 'अतिरिक्त 3D ऑब्जेक्ट्स पैक',
    sizeMb: 19,
    sceneLayer: 'Street Hydrants, Planters, Wayfinding Signs, Stunt Ramps & Orbs',
    desc: 'City hydrants, shrub planters, roadside crates, hay bales, stunt jump ramps, supply drop flare & nitro orbs.',
    assets: [
      { key: 'street_furniture_props', kind: 'geometry', detail: 'Bus shelter, bistro patio umbrellas, benches & hydrants' },
      { key: 'stunt_ramps_airdrop', kind: 'geometry', detail: 'Highway & airport stunt ramps + parachute supply crate' },
      { key: 'energy_nitro_orbs', kind: 'geometry', detail: 'Collectible floating energy orbs across city routes' },
    ],
  },
];

export const BASE_APP_SIZE_MB = 54.2;
