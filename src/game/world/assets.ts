// Studio Polished Game Asset Registry
import founderRoomImg from '../../assets/images/founder_room_iso_1794389283832.jpg';
import startupOfficeImg from '../../assets/images/startup_office_iso_1794389298149.jpg';
import researchLabImg from '../../assets/images/research_lab_iso_1794389313093.jpg';
import datacenterImg from '../../assets/images/datacenter_iso_1794389326218.jpg';
import executiveSuiteImg from '../../assets/images/executive_suite_iso_1794389341895.jpg';
import titleHeroImg from '../../assets/images/title_hero_art_1794389356542.jpg';
import gpuCardsLineupImg from '../../assets/images/gpu_cards_lineup_1794394057764.jpg';
import employeeAvatarsGridImg from '../../assets/images/employee_avatars_grid_1794394074212.jpg';
import techLogosSheetImg from '../../assets/images/tech_logos_sheet_1794394089735.jpg';

// Physical Hardware Studio Photography
import gpuV100Img from '../../assets/images/gpu_v100_pcie_1794483416596.jpg';
import gpuA100Img from '../../assets/images/gpu_a100_sxm_1794483417660.jpg';
import gpuH100Img from '../../assets/images/gpu_h100_hopper_1794483418935.jpg';
import gpuB200Img from '../../assets/images/gpu_b200_blackwell_1794483418964.jpg';
import gpuMi300xImg from '../../assets/images/gpu_amd_mi300x_1794483433980.jpg';
import gpuTpuV5pImg from '../../assets/images/gpu_google_tpuv5p_1794483434487.jpg';
import gpuGaudi3Img from '../../assets/images/gpu_intel_gaudi3_1794483435565.jpg';
import gpuCustomAsicImg from '../../assets/images/gpu_custom_asic_1794483435554.jpg';

// Office Real Estate Architectural Cutaways
import officeTier1GarageImg from '../../assets/images/office_tier1_garage_1794483452356.jpg';
import officeTier2IncubatorImg from '../../assets/images/office_tier2_incubator_1794483451467.jpg';
import officeTier3LoftImg from '../../assets/images/office_tier3_loft_1794483452249.jpg';
import officeTier4SkyscraperImg from '../../assets/images/office_tier4_skyscraper_1794483483425.jpg';
import officeTier5CampusImg from '../../assets/images/office_tier5_campus_1794483469007.jpg';

// Contact & Talent Studio Portraits
import avatarElenaImg from '../../assets/images/avatar_elena_wife_1794483503758.jpg';
import avatarMarcImg from '../../assets/images/avatar_marc_vc_1794483503941.jpg';
import avatarAlexImg from '../../assets/images/avatar_alex_researcher_1794483504809.jpg';
import avatarKaraImg from '../../assets/images/avatar_kara_journalist_1794483504835.jpg';
import reviewerAvatarsGridImg from '../../assets/images/reviewer_avatars_grid_1794838947741.jpg';

export const ENVIRONMENT_ASSETS = {
  founderRoom: founderRoomImg,
  startupOffice: startupOfficeImg,
  researchLab: researchLabImg,
  datacenter: datacenterImg,
  executiveSuite: executiveSuiteImg,
  titleHero: titleHeroImg,
  gpuCardsLineup: gpuCardsLineupImg,
  employeeAvatarsGrid: employeeAvatarsGridImg,
  reviewerAvatarsGrid: reviewerAvatarsGridImg,
  techLogosSheet: techLogosSheetImg,

  // Hardware
  gpus: {
    gpu_v100: gpuV100Img,
    gpu_a100: gpuA100Img,
    gpu_h100: gpuH100Img,
    gpu_b200: gpuB200Img,
    gpu_mi300x: gpuMi300xImg,
    gpu_tpu_v5p: gpuTpuV5pImg,
    gpu_gaudi_3: gpuGaudi3Img,
    custom_asic: gpuCustomAsicImg,
  },

  // Offices
  offices: {
    1: officeTier1GarageImg,
    2: officeTier2IncubatorImg,
    3: officeTier3LoftImg,
    4: officeTier4SkyscraperImg,
    5: officeTier5CampusImg,
  },

  // Avatars
  contacts: {
    contact_wife: avatarElenaImg,
    contact_investor: avatarMarcImg,
    contact_alex: avatarAlexImg,
    contact_kara: avatarKaraImg,
  },
};

export type RoomViewMode = 'primary' | 'lab' | 'datacenter';
