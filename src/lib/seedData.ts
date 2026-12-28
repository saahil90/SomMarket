import { Coupon, StoreSettings } from '../types';

export const STUDIO_IMAGES = {
  hero: '/src/assets/images/hero_sommarket_flagship_1798473098160.jpg',
  // Smartphones (exact brand & model matched)
  iphone17Desert: '/src/assets/images/iphone_17_pro_max_1798484794110.jpg',
  iphone17Black: '/src/assets/images/iphone_17_pro_max_black_1798484903746.jpg',
  iphone: '/src/assets/images/cat_smartphones_flagship_1798475744584.jpg',
  iphone16Base: '/src/assets/images/iphone_16_base_1798484793868.jpg',
  iphone16Black: '/src/assets/images/iphone_16_black_1798484904004.jpg',
  samsungUltra: '/src/assets/images/prod_samsung_ultra_1798480037912.jpg',
  samsungA56Graphite: '/src/assets/images/samsung_a56_5g_1798484794480.jpg',
  samsungA56Olive: '/src/assets/images/samsung_a56_olive_1798484904258.jpg',
  pixelPhone: '/src/assets/images/prod_pixel_phone_1798480038603.jpg',
  pixelObsidian: '/src/assets/images/pixel_10_pro_obsidian_1798484905104.jpg',
  xiaomi15ProGreen: '/src/assets/images/xiaomi_15_pro_1798484794830.jpg',
  xiaomi15ProSilver: '/src/assets/images/xiaomi_15_pro_silver_1798484904974.jpg',
  // Computers & Laptops
  macbook: '/src/assets/images/cat_computers_macbook_1798475744322.jpg',
  macbookProBlack: '/src/assets/images/prod_laptop_business_1798483300286.jpg',
  dellXps14: '/src/assets/images/dell_xps_14_1798484795687.jpg',
  hpEliteBook840: '/src/assets/images/hp_elitebook_840_1798484796225.jpg',
  lenovoThinkPadX1: '/src/assets/images/lenovo_thinkpad_x1_1798484796472.jpg',
  gamingLaptop: '/src/assets/images/cat_gaming_laptop_1798475745104.jpg',
  monitorDesktop: '/src/assets/images/prod_monitor_desktop_1798480039550.jpg',
  // Audio, Smartwatches & Electronics
  airpodsPro2Solo: '/src/assets/images/airpods_pro_2_solo_1798484906479.jpg',
  headphones: '/src/assets/images/prod_headphones_obsidian_1798473098919.jpg',
  sonyXm5Silver: '/src/assets/images/sony_xm5_silver_1798484905597.jpg',
  jblSpeaker: '/src/assets/images/prod_jbl_speaker_1798483269227.jpg',
  jblCharge6Gray: '/src/assets/images/jbl_charge_6_gray_1798484906613.jpg',
  powerBank: '/src/assets/images/prod_power_bank_1798483269951.jpg',
  appleSmartwatch: '/src/assets/images/prod_apple_smartwatch_1798483269634.jpg',
  galaxyWatch7: '/src/assets/images/galaxy_watch_7_1798484796837.jpg',
  // Gaming Accessories
  gamingKeyboard: '/src/assets/images/prod_gaming_keyboard_1798483269716.jpg',
  wirelessMouse: '/src/assets/images/prod_wireless_mouse_1798483269629.jpg',
  gamingAccessories: '/src/assets/images/prod_gaming_accessories_1798483269733.jpg',
  playstation5: '/src/assets/images/prod_playstation_5_1798483992435.jpg',
  ps5DualSense: '/src/assets/images/prod_ps5_dualsense_1798484005162.jpg',
  // Fashion & Clothing (solo product shots)
  fashionFieldJacket: '/src/assets/images/fashion_field_jacket_solo_1798484851489.jpg',
  fashionSneakers: '/src/assets/images/fashion_sneakers_solo_1798484852826.jpg',
  fashionHoodie: '/src/assets/images/fashion_hoodie_solo_1798484851546.jpg',
  fashionTshirtWhite: '/src/assets/images/fashion_tshirt_solo_1798484852338.jpg',
  fashionTshirtCharcoal: '/src/assets/images/tshirt_charcoal_solo_1798484906692.jpg',
  casualShirt: '/src/assets/images/prod_casual_shirt_1798483300792.jpg',
  denimJeans: '/src/assets/images/prod_denim_jeans_1798483286283.jpg',
  // Bags & Accessories
  womensHandbag: '/src/assets/images/prod_womens_handbag_1798483285794.jpg',
  handbagCognac: '/src/assets/images/handbag_cognac_solo_1798484852301.jpg',
  weekender: '/src/assets/images/prod_leather_weekender_1798473099256.jpg',
  // Watches (solo product shots)
  chronoWatch: '/src/assets/images/prod_chronograph_watch_1798473099212.jpg',
  watchCasioGshock: '/src/assets/images/watch_casio_gshock_1798484850792.jpg',
  watchTissotPrx: '/src/assets/images/watch_tissot_prx_1798484849889.jpg',
  watchSeiko5: '/src/assets/images/watch_seiko_5_auto_1798484850676.jpg',
  watchGoldMesh: '/src/assets/images/watch_gold_mesh_1798484850189.jpg',
  // Perfumes & Fragrances (individual single-bottle studio shots)
  perfumesBanner: '/src/assets/images/cat_mens_womens_perfume_1798475745764.jpg',
  perfumeDiorSauvage: '/src/assets/images/perfume_dior_sauvage_1798484835318.jpg',
  perfumeCreedAventus: '/src/assets/images/perfume_creed_aventus_1798484835475.jpg',
  perfumeBleuDeChanel: '/src/assets/images/perfume_bleu_de_chanel_1798484835872.jpg',
  perfumeTomFordOud: '/src/assets/images/perfume_tom_ford_oud_wood_1798484836046.jpg',
  perfumeLattafaAsad: '/src/assets/images/perfume_lattafa_asad_1798484837985.jpg',
  perfumeYslLibre: '/src/assets/images/perfume_ysl_libre_1798484837384.jpg',
  perfumeLancomeLveb: '/src/assets/images/perfume_lancome_lveb_1798484837719.jpg',
};

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'SomMarket',
  tagline:
    'Smartphones, computers, electronics, audio, fashion, watches, gaming gear, and fine fragrances delivered across East Africa.',
  announcementText: 'Free express delivery on orders over $250 · Official warranty coverage',
  showAnnouncement: true,
  supportEmail: 'support@sommarket.shop',
  supportPhone: '+252 61 400 8820',
  whatsappNumber: '',
  businessHours: 'Sat – Thu: 8:00 AM – 8:00 PM EAT · Fri: 2:00 PM – 8:00 PM EAT',
  storeAddress: 'Maka Al Mukarama Rd, Hodan District, Mogadishu',
  currencySymbol: '$',
  freeShippingThreshold: 250,
  standardShippingFee: 12,
  taxRatePercent: 5,
  codEnabled: true,
  mobileMoneyEnabled: true,
  bankTransferEnabled: true,
  mobileMoneyInstructions: '',
  bankAccountInfo: '',
};

export const DEFAULT_COUPONS: Coupon[] = [];

export const POPULAR_BRANDS = [
  'Apple',
  'Samsung',
  'Google',
  'Xiaomi',
  'Dell',
  'Lenovo',
  'ASUS',
  'Sony',
  'Dior',
  'Tissot',
];
