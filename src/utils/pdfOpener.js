import { Platform, Linking, Alert } from 'react-native';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Sharing from 'expo-sharing';
import { getPdfUrl } from '../config/streamConfig';
import {
  getLocalPdfFileIfExists,
  downloadPdfToOfflineStorage,
} from './offlineStorage';

/**
 * Ensures the PDF is downloaded into persistent offline storage (Paths.document/offline_pdfs),
 * or loads an already-cached local copy when offline, then launches an external native
 * PDF reader chooser (Android VIEW intent with FLAG_GRANT_READ_URI_PERMISSION, or iOS share sheet).
 */
export async function openPdfWithExternalReader(pdfUrl, fallbackTitle = 'Kitab PDF', telegramUrl = null) {
  const resolvedPdfUrl = getPdfUrl(pdfUrl);
  if (!resolvedPdfUrl) {
    if (telegramUrl) {
      await Linking.openURL(telegramUrl).catch(() => { });
      return true;
    }
    return false;
  }

  try {
    if (Platform.OS === 'web') {
      await Linking.openURL(resolvedPdfUrl);
      return true;
    }

    let targetFile = getLocalPdfFileIfExists(pdfUrl, fallbackTitle);
    if (!targetFile) {
      targetFile = await downloadPdfToOfflineStorage(pdfUrl, fallbackTitle);
    }

    if (Platform.OS === 'android') {
      try {
        await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
          data: targetFile.contentUri,
          type: 'application/pdf',
          flags: 1, // Intent.FLAG_GRANT_READ_URI_PERMISSION
        });
        return true;
      } catch {
        // Fall through to Sharing sheet if no default VIEW chooser responded
      }
    }

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(targetFile.uri, {
        mimeType: 'application/pdf',
        UTI: 'com.adobe.pdf',
        dialogTitle: fallbackTitle || 'Open PDF with...',
      });
      return true;
    }

    await Linking.openURL(pdfUrl);
    return true;
  } catch (err) {
    console.warn('External PDF open failed:', err);
    Alert.alert(
      'Offline / PDF Unavailable',
      'Could not open this PDF offline because it has not been downloaded yet and no connection to the server was found.'
    );
    return false;
  }
}
