import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { getPdfUrl } from '../config/streamConfig';
import { openPdfWithExternalReader } from '../utils/pdfOpener';

export const InAppPdfViewerModal = () => {
  const { activeInAppPdf, closeInAppPdf, theme, language, isRTL, savePdfOffline, isPdfOfflineSaved } = useApp();
  const isDark = theme === 'dark';
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  if (!activeInAppPdf?.pdfUrl) return null;

  const rawUrl = activeInAppPdf.pdfUrl;
  const resolvedUrl = getPdfUrl(rawUrl) || rawUrl;
  const title = activeInAppPdf.title || 'Kitab PDF';
  const viewerUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(resolvedUrl)}`;
  const isSaved = isPdfOfflineSaved ? isPdfOfflineSaved(rawUrl, title) : false;

  return (
    <Modal visible={Boolean(activeInAppPdf)} animationType="slide" onRequestClose={closeInAppPdf}>
      <SafeAreaView style={[styles.root, isDark && styles.rootDark]} edges={['top', 'left', 'right', 'bottom']}>
        {/* Header */}
        <View style={[styles.header, isDark && styles.headerDark, isRTL && styles.rtlRow]}>
          <TouchableOpacity style={styles.iconBtn} onPress={closeInAppPdf}>
            <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={22} color={isDark ? '#F8FAFC' : '#0F172A'} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, isDark && styles.textLight]} numberOfLines={1}>
              {title}
            </Text>
            <Text style={[styles.sub, isDark && styles.textMutedDark]}>
              {language === 'am' ? 'እዛው መተግበሪያው ላይ (In-App PDF)' : 'In-App PDF Reader'}
            </Text>
          </View>

          <TouchableOpacity style={styles.iconBtn} onPress={() => setReloadKey((k) => k + 1)}>
            <Ionicons name="refresh" size={19} color="#0D9488" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => savePdfOffline && savePdfOffline(rawUrl, title, activeInAppPdf)}
          >
            <Ionicons name={isSaved ? 'checkmark-circle' : 'download-outline'} size={20} color="#0D9488" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.extBtn}
            onPress={() => openPdfWithExternalReader(rawUrl, title, activeInAppPdf.telegramUrl)}
          >
            <Ionicons name="open-outline" size={15} color="#FFFFFF" />
            <Text style={styles.extBtnText}>
              {language === 'am' ? 'ውጭ' : 'External'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Embedded PDF WebView */}
        <View style={{ flex: 1 }}>
          <WebView
            key={reloadKey}
            source={{ uri: viewerUrl }}
            style={{ flex: 1, backgroundColor: isDark ? '#0F172A' : '#FFFFFF' }}
            onLoadStart={() => setLoading(true)}
            onLoadEnd={() => setLoading(false)}
            startInLoadingState={false}
            javaScriptEnabled
            domStorageEnabled
            scalesPageToFit
          />
          {loading && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color="#0D9488" />
              <Text style={[styles.loadingText, isDark && styles.textLight]}>
                {language === 'am' ? 'PDF በመክፈት ላይ...' : 'Loading PDF inside app...'}
              </Text>
            </View>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  rootDark: { backgroundColor: '#0F172A' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerDark: { backgroundColor: '#1E293B', borderBottomColor: '#334155' },
  rtlRow: { flexDirection: 'row-reverse' },
  iconBtn: { padding: 6 },
  title: { fontSize: 14.5, fontWeight: '800', color: '#0F172A' },
  sub: { fontSize: 11, color: '#64748B' },
  textLight: { color: '#F8FAFC' },
  textMutedDark: { color: '#94A3B8' },
  extBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0D9488',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  extBtnText: { fontSize: 11.5, fontWeight: '700', color: '#FFFFFF' },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  loadingText: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
});
