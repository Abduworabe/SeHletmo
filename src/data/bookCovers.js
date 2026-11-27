/**
 * Book Covers Mapping for all Classical Kitab & Curated Series
 * Provides high-resolution artwork and covers for the app.
 */

export const BOOK_COVERS = {
  ser_alaa_allah: require('../../assets/covers/alaa_allah.png'),
  ser_haqq_awkad: require('../../assets/covers/haqq_awkad.png'),
  ser_haqq_awkad_course: require('../../assets/covers/haqq_awkad.png'),
  ser_sullam_wusul: require('../../assets/covers/sullam_wusul.png'),
  ser_qawlul_mufid: require('../../assets/covers/qawlul_mufid.png'),
  ser_kashf_shubuhat: require('../../assets/covers/kashf_shubuhat.png'),
  ser_iqtisad_itiqad: require('../../assets/covers/iqtisad_itiqad.png'),
  ser_aqidat_salaf: require('../../assets/covers/aqidat_salaf.png'),
  ser_aqeedah_tawheed: require('../../assets/covers/aqeedah_tawheed.png'),
  ser_barahin: require('../../assets/covers/barahin.png'),
  ser_siyanat_salafi: require('../../assets/covers/siyanat_salafi.png'),
  ser_ilam_duat: require('../../assets/covers/ilam_duat.png'),
  ser_irshad_berya: require('../../assets/covers/irshad_berya.png'),
  ser_rad_mumayyiah: require('../../assets/covers/rad_mumayyiah.png'),
  ser_ajwibat_mufidah: require('../../assets/covers/ajwibat_mufidah.png'),
  ser_ajwibat_mufidah_archive: require('../../assets/covers/ajwibat_mufidah.png'),
  ser_tafsir_s01_fatihah: require('../../assets/covers/tafsir_quran.png'),
  ser_tafsir_s02_baqarah: require('../../assets/covers/tafsir_quran.png'),
  ser_tafsir_s03_imran: require('../../assets/covers/tafsir_quran.png'),
  ser_tafsir_s04_nisa: require('../../assets/covers/tafsir_quran.png'),
  ser_tafsir_s05_maidah: require('../../assets/covers/tafsir_quran.png'),
  ser_tafsir_s06_anam: require('../../assets/covers/tafsir_quran.png'),
  ser_tafsir_quran: require('../../assets/covers/tafsir_quran.png'),
  ser_tafsir_surahs: require('../../assets/covers/tafsir_surahs.png'),
  ser_arbain_latamiyyah: require('../../assets/covers/arbain_latamiyyah.png'),
  ser_arbain_latamiyyah_2022: require('../../assets/covers/arbain_latamiyyah.png'),
  ser_urjuzat_miiyyah: require('../../assets/covers/urjuzat_miiyyah.png'),
  ser_shurut_salah: require('../../assets/covers/shurut_salah.png'),
  ser_bulugh_maram_siyam: require('../../assets/covers/bulugh_maram.png'),
  ser_fatawa_series: require('../../assets/covers/fatawa_series.png'),
  ser_hadi_arwah: require('../../assets/covers/hadi_arwah.png'),
  ser_akhirah_jannah: require('../../assets/covers/akhirah_jannah.png'),
  ser_ramadan_siyam: require('../../assets/covers/ramadan_siyam.png'),
  ser_hajj_umrah: require('../../assets/covers/ramadan_siyam.png'),
  ser_debre_birhan: require('../../assets/covers/debre_birhan.png'),
  ser_silte_dawa: require('../../assets/covers/silte_dawa.png'),
  default: require('../../assets/icon.png'),
};

export const getBookCover = (seriesId) => {
  if (seriesId && BOOK_COVERS[seriesId]) {
    return BOOK_COVERS[seriesId];
  }
  return BOOK_COVERS.default;
};
