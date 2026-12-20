import React from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useResponsiveLayout } from '../utils/responsive';

const COPY = {
  am: {
    title: 'አዲስ የመተግበሪያ ማሻሻያ ያስፈልጋል',
    subtitle:
      'ሁሉንም የድምፅ ደርሶች፣ ተፍሲሮች እና ኪታቦች (PDF) በቀጥታ ለማውረድና ለመጠቀም እባክዎ መተግበሪያውን አሁኑኑ ያዘምኑ።',
    installed: 'አሁን ያለው',
    latest: 'አዲሱ ሥሪት',
    updateNow: 'አሁኑኑ አዘምን (Install)',
    downloading: 'በማውረድ ላይ...',
    openBrowser: 'በብራውዘር አውርድ',
  },
  ar: {
    title: 'تحديث إجباري للتطبيق',
    subtitle:
      'يرجى تحديث التطبيق الآن لضمان تحميل وتشغيل جميع الدروس الصوتية والتفسير والكتب (PDF) بشكل مستمر.',
    installed: 'الإصدار الحالي',
    latest: 'الإصدار الجديد',
    updateNow: 'تحديث الآن',
    downloading: 'جاري التحميل...',
    openBrowser: 'التحميل عبر المتصفح',
  },
  en: {
    title: 'Update Required',
    subtitle:
      'A newer version of SeHletmo is available. Please update now to continue downloading and streaming all lessons, tafsir, and PDFs.',
    installed: 'Current',
    latest: 'New Version',
    updateNow: 'Update Now',
    downloading: 'Downloading update...',
    openBrowser: 'Download in Browser',
  },
};

export default function ForceUpdateModal() {
  const { appUpdateInfo, apkDownloadProgress, installPendingAppUpdate, theme, language, isRTL } =
    useApp();
  const { width, isSmallPhone } = useResponsiveLayout();
  const [dismissed, setDismissed] = React.useState(false);

  const isForced = Boolean(appUpdateInfo?.isForced);
  const visible = Boolean(appUpdateInfo?.hasUpdate && appUpdateInfo?.apkUrl && (isForced || !dismissed));
  if (!visible) return null;

  const isDark = theme === 'dark';
  const copy = COPY[language] || COPY.en;
  const isDownloading = apkDownloadProgress !== null;
  const cardWidth = Math.min(width - 36, 420);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => {}}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            isDark && styles.cardDark,
            { width: cardWidth, padding: isSmallPhone ? 20 : 24 },
          ]}
        >
          <View style={[styles.iconBadge, isDark && styles.iconBadgeDark]}>
            <Ionicons name="cloud-download-outline" size={32} color="#0D9488" />
          </View>

          <Text style={[styles.title, isDark && styles.textDark, isRTL && styles.rtlText]}>
            {copy.title}
          </Text>
          <Text style={[styles.subtitle, isDark && styles.subtextDark, isRTL && styles.rtlText]}>
            {copy.subtitle}
          </Text>

          <View style={[styles.versionBox, isDark && styles.versionBoxDark, isRTL && styles.rtlRow]}>
            <View style={styles.versionCol}>
              <Text style={[styles.versionLabel, isDark && styles.subtextDark]}>
                {copy.installed}
              </Text>
              <Text style={[styles.versionVal, isDark && styles.textDark]}>
                v{appUpdateInfo.installedVersion}
              </Text>
            </View>
            <Ionicons
              name={isRTL ? 'arrow-back' : 'arrow-forward'}
              size={18}
              color="#0D9488"
            />
            <View style={styles.versionCol}>
              <Text style={[styles.versionLabel, isDark && styles.subtextDark]}>
                {copy.latest}
              </Text>
              <Text style={[styles.versionVal, styles.versionNew]}>
                v{appUpdateInfo.remoteVersion}
                {appUpdateInfo.apkSizeMB ? ` (${appUpdateInfo.apkSizeMB} MB)` : ''}
              </Text>
            </View>
          </View>

          {isDownloading && (
            <View style={styles.progressWrap}>
              <View style={[styles.progressTrack, isDark && styles.progressTrackDark]}>
                <View style={[styles.progressFill, { width: `${apkDownloadProgress}%` }]} />
              </View>
              <Text style={[styles.progressText, isDark && styles.subtextDark]}>
                {copy.downloading} {apkDownloadProgress}%
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.primaryBtn, isDownloading && styles.primaryBtnDisabled]}
            disabled={isDownloading}
            onPress={() => installPendingAppUpdate(appUpdateInfo.apkUrl)}
            activeOpacity={0.85}
          >
            {isDownloading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="download-outline" size={20} color="#FFFFFF" />
            )}
            <Text style={styles.primaryBtnText}>
              {isDownloading ? `${copy.downloading} ${apkDownloadProgress}%` : copy.updateNow}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => Linking.openURL(appUpdateInfo.apkUrl).catch(() => {})}
            activeOpacity={0.7}
          >
            <Text style={[styles.secondaryBtnText, isDark && styles.subtextDark]}>
              {copy.openBrowser}
            </Text>
          </TouchableOpacity>

          {!isForced && (
            <TouchableOpacity
              style={styles.laterBtn}
              onPress={() => setDismissed(true)}
              activeOpacity={0.7}
            >
              <Text style={[styles.laterBtnText, isDark && styles.subtextDark]}>
                {language === 'am' ? 'በኋላ (Later)' : language === 'ar' ? 'لاحقاً' : 'Later'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#99F6E4',
    elevation: 14,
    shadowColor: '#0D9488',
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  cardDark: {
    backgroundColor: '#101D2C',
    borderWidth: 1.5,
    borderColor: '#14B8A6',
  },
  iconBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  iconBadgeDark: {
    backgroundColor: '#134E4A',
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: '#475569',
    textAlign: 'center',
    marginBottom: 16,
  },
  textDark: {
    color: '#F8FAFC',
  },
  subtextDark: {
    color: '#94A3B8',
  },
  rtlText: {
    writingDirection: 'rtl',
  },
  rtlRow: {
    flexDirection: 'row-reverse',
  },
  versionBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  versionBoxDark: {
    backgroundColor: '#0F172A',
    borderColor: '#334155',
  },
  versionCol: {
    alignItems: 'center',
  },
  versionLabel: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 2,
  },
  versionVal: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  versionNew: {
    color: '#0D9488',
  },
  progressWrap: {
    width: '100%',
    marginBottom: 14,
  },
  progressTrack: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressTrackDark: {
    backgroundColor: '#334155',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#0D9488',
  },
  progressText: {
    fontSize: 12,
    color: '#475569',
    textAlign: 'center',
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: '#0D9488',
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnDisabled: {
    opacity: 0.75,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    marginTop: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  secondaryBtnText: {
    fontSize: 13,
    color: '#64748B',
    textDecorationLine: 'underline',
  },
  laterBtn: {
    marginTop: 8,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  laterBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0D9488',
  },
});
