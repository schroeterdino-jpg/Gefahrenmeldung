import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { datumText, uhrzeitText, fehlendeFelder, pdfHtml, dateiname } from './src/bericht';

function neueMeldung() {
  const jetzt = new Date();
  return {
    datum: datumText(jetzt),
    uhrzeit: uhrzeitText(jetzt),
    ort: '',
    name: '',
    gefahr: '',
    folgen: '',
    abhilfe: '',
    fotoUri: '',
  };
}

function Feld({ titel, hinweis, wert, onChange, mehrzeilig, pflicht, klein }) {
  return (
    <View style={styles.feld}>
      <Text style={styles.titel}>
        {titel}
        {pflicht ? <Text style={styles.stern}> *</Text> : null}
      </Text>
      <TextInput
        style={[styles.eingabe, mehrzeilig && styles.mehrzeilig, klein && styles.klein]}
        value={wert}
        onChangeText={onChange}
        placeholder={hinweis}
        placeholderTextColor="#9ca3af"
        multiline={!!mehrzeilig}
        textAlignVertical={mehrzeilig ? 'top' : 'center'}
      />
    </View>
  );
}

export default function App() {
  const [m, setM] = useState(neueMeldung);
  const [busy, setBusy] = useState(false);

  const setze = (key) => (text) => setM((alt) => ({ ...alt, [key]: text }));

  async function foto(quelle) {
    try {
      let erlaubnis;
      if (quelle === 'kamera') {
        erlaubnis = await ImagePicker.requestCameraPermissionsAsync();
      } else {
        erlaubnis = await ImagePicker.requestMediaLibraryPermissionsAsync();
      }
      if (!erlaubnis.granted) {
        Alert.alert('Keine Erlaubnis', 'Bitte erlaube der App den Zugriff in den Handy-Einstellungen.');
        return;
      }
      const optionen = { mediaTypes: ['images'], quality: 0.5, base64: true };
      const res =
        quelle === 'kamera'
          ? await ImagePicker.launchCameraAsync(optionen)
          : await ImagePicker.launchImageLibraryAsync(optionen);
      if (res.canceled || !res.assets || !res.assets[0]) return;
      const a = res.assets[0];
      if (!a.base64) {
        Alert.alert('Foto nicht lesbar', 'Bitte versuche es noch einmal.');
        return;
      }
      setM((alt) => ({ ...alt, fotoUri: `data:image/jpeg;base64,${a.base64}` }));
    } catch (e) {
      Alert.alert('Foto hat nicht geklappt', String((e && e.message) || e));
    }
  }

  async function pdfErstellen(aktion) {
    const fehlt = fehlendeFelder(m);
    if (fehlt.length) {
      Alert.alert('Bitte noch ausfüllen', fehlt.join('\n'));
      return;
    }
    setBusy(true);
    try {
      if (aktion === 'drucken') {
        await Print.printAsync({ html: pdfHtml(m) });
      } else {
        const { uri } = await Print.printToFileAsync({ html: pdfHtml(m) });
        if (!(await Sharing.isAvailableAsync())) {
          Alert.alert('Teilen geht nicht', 'Auf diesem Handy kann nichts geteilt werden.');
        } else {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            dialogTitle: dateiname(m),
            UTI: 'com.adobe.pdf',
          });
        }
      }
    } catch (e) {
      Alert.alert('PDF hat nicht geklappt', String((e && e.message) || e));
    } finally {
      setBusy(false);
    }
  }

  function leeren() {
    Alert.alert('Neue Meldung?', 'Alles, was du eingetragen hast, wird gelöscht.', [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Neu anfangen', style: 'destructive', onPress: () => setM((alt) => ({ ...neueMeldung(), name: alt.name })) },
    ]);
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.seite} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.inhalt} keyboardShouldPersistTaps="handled">
            <Text style={styles.kopf}>⚠️ Gefahrenmeldung</Text>
            <Text style={styles.unterkopf}>Felder mit * müssen ausgefüllt werden.</Text>

            <View style={styles.reihe}>
              <View style={{ flex: 1 }}>
                <Feld titel="Datum" wert={m.datum} onChange={setze('datum')} />
              </View>
              <View style={{ flex: 1 }}>
                <Feld titel="Uhrzeit" wert={m.uhrzeit} onChange={setze('uhrzeit')} />
              </View>
            </View>
            <Feld titel="Wo ist die Gefahr?" hinweis="z. B. Halle 2, Regal 14" wert={m.ort} onChange={setze('ort')} pflicht />
            <Feld titel="Gemeldet von" hinweis="Dein Name" wert={m.name} onChange={setze('name')} />
            <Feld
              titel="Was ist die Gefahr?"
              hinweis="Beschreibe, was du gesehen hast"
              wert={m.gefahr}
              onChange={setze('gefahr')}
              mehrzeilig
              pflicht
            />
            <Feld
              titel="Was hätte passieren können?"
              hinweis="z. B. Jemand rutscht aus und verletzt sich"
              wert={m.folgen}
              onChange={setze('folgen')}
              mehrzeilig
              pflicht
            />
            <Feld
              titel="Vorschlag zur Abhilfe"
              hinweis="Wie könnte man die Gefahr beseitigen?"
              wert={m.abhilfe}
              onChange={setze('abhilfe')}
              mehrzeilig
            />

            <Text style={styles.titel}>Foto</Text>
            {m.fotoUri ? (
              <View>
                <Image source={{ uri: m.fotoUri }} style={styles.foto} resizeMode="contain" />
                <Pressable style={styles.knopfGrau} onPress={() => setM((alt) => ({ ...alt, fotoUri: '' }))}>
                  <Text style={styles.knopfGrauText}>Foto entfernen</Text>
                </Pressable>
              </View>
            ) : null}
            <View style={styles.reihe}>
              <Pressable style={[styles.knopfGelb, { flex: 1 }]} onPress={() => foto('kamera')}>
                <Text style={styles.knopfText}>📷 Foto machen</Text>
              </Pressable>
              <Pressable style={[styles.knopfGelb, { flex: 1 }]} onPress={() => foto('galerie')}>
                <Text style={styles.knopfText}>🖼️ Aus Galerie</Text>
              </Pressable>
            </View>

            <Pressable style={[styles.knopfGruen, busy && { opacity: 0.5 }]} disabled={busy} onPress={() => pdfErstellen('teilen')}>
              <Text style={styles.knopfWeiss}>{busy ? 'Moment …' : 'PDF erstellen und teilen'}</Text>
            </Pressable>
            <Pressable style={[styles.knopfGrau, busy && { opacity: 0.5 }]} disabled={busy} onPress={() => pdfErstellen('drucken')}>
              <Text style={styles.knopfGrauText}>Drucken</Text>
            </Pressable>
            <Pressable style={styles.knopfLink} onPress={leeren}>
              <Text style={styles.linkText}>Neue Meldung (alles leeren)</Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  seite: { flex: 1, backgroundColor: '#fffbeb' },
  inhalt: { padding: 16, paddingBottom: 40 },
  kopf: { fontSize: 28, fontWeight: '800', color: '#b45309' },
  unterkopf: { fontSize: 15, color: '#6b7280', marginBottom: 14, marginTop: 2 },
  reihe: { flexDirection: 'row', gap: 12 },
  feld: { marginBottom: 14 },
  titel: { fontSize: 16, fontWeight: '700', color: '#374151', marginBottom: 6 },
  stern: { color: '#dc2626' },
  eingabe: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#d1d5db',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 18,
    color: '#111827',
  },
  mehrzeilig: { minHeight: 110 },
  foto: { width: '100%', height: 260, backgroundColor: '#e5e7eb', borderRadius: 12, marginBottom: 8 },
  knopfGelb: { backgroundColor: '#fde68a', borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginBottom: 14 },
  knopfText: { fontSize: 17, fontWeight: '700', color: '#78350f' },
  knopfGruen: { backgroundColor: '#15803d', borderRadius: 14, paddingVertical: 18, alignItems: 'center', marginTop: 6, marginBottom: 12 },
  knopfWeiss: { fontSize: 19, fontWeight: '800', color: '#fff' },
  knopfGrau: { backgroundColor: '#e5e7eb', borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginBottom: 12 },
  knopfGrauText: { fontSize: 17, fontWeight: '700', color: '#374151' },
  knopfLink: { alignItems: 'center', padding: 12 },
  linkText: { fontSize: 16, color: '#b91c1c', fontWeight: '600' },
});
