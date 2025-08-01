import React, { useState } from "react";
import { View, Button, ActivityIndicator, Platform, Alert } from "react-native";
import * as Print from "expo-print";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";

export default function HomeScreen() {
  const [loading, setLoading] = useState(false);

  const generarYAbrirPDF = async () => {
    const html = `
      <html>
        <body>
          <h1>Reporte de prueba</h1>
          <ul><li>Elemento A</li><li>Elemento B</li></ul>
          <table border="1" style="width:100%;border-collapse:collapse;">
            <tr><th>Columna 1</th><th>Columna 2</th></tr>
            <tr><td>Dato 1</td><td>Dato 2</td></tr>
          </table>
        </body>
      </html>
    `;

    try {
      setLoading(true);
      const { uri } = await Print.printToFileAsync({ html });

      const pdfUri = `${FileSystem.documentDirectory}reporte.pdf`;
      await FileSystem.moveAsync({ from: uri, to: pdfUri });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(pdfUri);
      } else {
        Alert.alert("No se puede compartir", "La funcionalidad de compartir no está disponible en este dispositivo.");
      }
    } catch (err) {
      console.error("Error generando o compartiendo PDF:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Button title="Generar y abrir PDF" onPress={generarYAbrirPDF} />
      {loading && <ActivityIndicator style={{ marginTop: 20 }} />}
    </View>
  );
}
