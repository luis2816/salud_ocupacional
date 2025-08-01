import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  StatusBar,
} from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Ionicons } from "@expo/vector-icons";

type Estado = "Bien" | "Medio" | "Malo";

interface Participante {
  identificacion: string;
  nombre: string;
  area: string;
  cargo: string;
  elementos: Elemento[];
}

interface Elemento {
  nombre: string;
  estado: Estado;
  observacion?: string;
}

const PARTICIPANTES: Participante[] = [
  {
    identificacion: "123",
    nombre: "Juan Pérez",
    area: "Mantenimiento",
    cargo: "Técnico",
    elementos: [
      { nombre: "Casco", estado: "Bien" },
      { nombre: "Guantes", estado: "Bien" },
      { nombre: "Botas", estado: "Bien" },
      { nombre: "Chaleco Reflectivo", estado: "Bien" },
      { nombre: "Gafas de Seguridad", estado: "Bien" },
    ],
  },
  {
    identificacion: "456",
    nombre: "Ana Torres",
    area: "Seguridad",
    cargo: "Supervisor",
    elementos: [
      { nombre: "Chaleco", estado: "Bien" },
      { nombre: "Linterna", estado: "Bien" },
      { nombre: "Radio", estado: "Bien" },
      { nombre: "Silbato", estado: "Bien" },
    ],
  },
];

export default function VerificacionElementos() {
  const [busqueda, setBusqueda] = useState("");
  const [participante, setParticipante] = useState<Participante | null>(null);
  const [estadoElementos, setEstadoElementos] = useState<Record<string, Estado>>({});
  const [observaciones, setObservaciones] = useState<Record<string, string>>({});
  const [cargando, setCargando] = useState(false);

  const buscarParticipante = () => {
    if (!busqueda.trim()) {
      Alert.alert("Error", "Por favor ingrese una identificación válida");
      return;
    }

    const encontrado = PARTICIPANTES.find((p) => p.identificacion === busqueda.trim());
    
    if (encontrado) {
      setParticipante(encontrado);
      const estados: Record<string, Estado> = {};
      encontrado.elementos.forEach((e) => {
        estados[e.nombre] = e.estado;
      });
      setEstadoElementos(estados);
      setObservaciones({});
    } else {
      Alert.alert("No encontrado", "No se encontró ningún participante con esa identificación");
      setParticipante(null);
    }
  };

  const limpiarBusqueda = () => {
    setBusqueda("");
    setParticipante(null);
    setEstadoElementos({});
    setObservaciones({});
  };

  const cambiarEstado = (nombreElemento: string, nuevoEstado: Estado) => {
    setEstadoElementos({ ...estadoElementos, [nombreElemento]: nuevoEstado });
  };

  const getIconoEstado = (estado: Estado) => {
    switch (estado) {
      case "Bien":
        return "checkmark-circle";
      case "Medio":
        return "warning";
      case "Malo":
        return "close-circle";
      default:
        return "help-circle";
    }
  };

  const generarPDF = async () => {
    if (!participante) return;

    setCargando(true);
    
    try {
      const fecha = new Date().toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      const html = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="UTF-8">
            <style>
              body {
                font-family: Arial, sans-serif;
                margin: 20px;
                line-height: 1.4;
              }
              .header {
                text-align: center;
                border-bottom: 3px solid #2196F3;
                padding-bottom: 20px;
                margin-bottom: 30px;
              }
              .title {
                color: #2196F3;
                font-size: 24px;
                font-weight: bold;
                margin: 0;
              }
              .subtitle {
                color: #666;
                font-size: 14px;
                margin: 5px 0 0 0;
              }
              .info-section {
                background-color: #f8f9fa;
                padding: 20px;
                border-radius: 8px;
                margin-bottom: 30px;
                border-left: 4px solid #2196F3;
              }
              .info-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 15px;
              }
              .info-item {
                margin: 0;
              }
              .info-label {
                font-weight: bold;
                color: #333;
              }
              table {
                width: 100%;
                border-collapse: collapse;
                margin-bottom: 40px;
                box-shadow: 0 2px 8px rgba(0,0,0,0.1);
              }
              th {
                background-color: #2196F3;
                color: white;
                padding: 15px;
                text-align: left;
                font-weight: bold;
              }
              td {
                padding: 12px 15px;
                border-bottom: 1px solid #ddd;
              }
              tr:nth-child(even) {
                background-color: #f8f9fa;
              }
              .estado-bien {
                background-color: #d4edda;
                color: #155724;
                padding: 4px 8px;
                border-radius: 4px;
                font-weight: bold;
              }
              .estado-medio {
                background-color: #fff3cd;
                color: #856404;
                padding: 4px 8px;
                border-radius: 4px;
                font-weight: bold;
              }
              .estado-malo {
                background-color: #f8d7da;
                color: #721c24;
                padding: 4px 8px;
                border-radius: 4px;
                font-weight: bold;
              }
              .firmas-section {
                margin-top: 50px;
                page-break-inside: avoid;
              }
              .firmas-title {
                font-size: 18px;
                font-weight: bold;
                color: #2196F3;
                margin-bottom: 30px;
                text-align: center;
                border-bottom: 2px solid #eee;
                padding-bottom: 10px;
              }
              .firmas-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 50px;
                margin-top: 40px;
              }
              .firma-box {
                text-align: center;
                padding: 20px;
                border: 1px solid #ddd;
                border-radius: 8px;
                background-color: #fafafa;
              }
              .firma-linea {
                border-top: 2px solid #333;
                width: 200px;
                margin: 40px auto 10px auto;
              }
              .firma-label {
                font-weight: bold;
                color: #333;
                margin-bottom: 5px;
              }
              .firma-info {
                font-size: 12px;
                color: #666;
              }
              .footer {
                margin-top: 30px;
                text-align: center;
                font-size: 12px;
                color: #666;
                border-top: 1px solid #eee;
                padding-top: 20px;
              }
            </style>
          </head>
          <body>
            <div class="header">
              <h1 class="title">VERIFICACIÓN DE ELEMENTOS DE SEGURIDAD</h1>
              <p class="subtitle">Inspección de Equipos de Protección Personal</p>
            </div>

            <div class="info-section">
              <div class="info-grid">
                <p class="info-item"><span class="info-label">Nombre:</span> ${participante.nombre}</p>
                <p class="info-item"><span class="info-label">Identificación:</span> ${participante.identificacion}</p>
                <p class="info-item"><span class="info-label">Área:</span> ${participante.area}</p>
                <p class="info-item"><span class="info-label">Cargo:</span> ${participante.cargo}</p>
              </div>
              <p class="info-item" style="margin-top: 15px;"><span class="info-label">Fecha de inspección:</span> ${fecha}</p>
            </div>

            <table>
              <thead>
                <tr>
                  <th style="width: 35%;">Elemento de Seguridad</th>
                  <th style="width: 15%;">Estado</th>
                  <th style="width: 50%;">Observaciones</th>
                </tr>
              </thead>
              <tbody>
                ${participante.elementos
                  .map(
                    (e) => `
                  <tr>
                    <td><strong>${e.nombre}</strong></td>
                    <td><span class="estado-${estadoElementos[e.nombre]?.toLowerCase()}">${estadoElementos[e.nombre]}</span></td>
                    <td>${observaciones[e.nombre] || "Sin observaciones"}</td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>

            <div class="firmas-section">
              <h2 class="firmas-title">FIRMAS Y AUTORIZACIONES</h2>
              
              <div class="firmas-grid">
                <div class="firma-box">
                  <div class="firma-linea"></div>
                  <p class="firma-label">TRABAJADOR</p>
                  <p class="firma-info">Nombre: ${participante.nombre}</p>
                  <p class="firma-info">Cédula: ${participante.identificacion}</p>
                  <p class="firma-info">Fecha: _______________</p>
                </div>
                
                <div class="firma-box">
                  <div class="firma-linea"></div>
                  <p class="firma-label">SUPERVISOR DE SEGURIDAD</p>
                  <p class="firma-info">Nombre: ___________________________</p>
                  <p class="firma-info">Cédula: ___________________________</p>
                  <p class="firma-info">Fecha: _______________</p>
                </div>
              </div>

              <div style="margin-top: 30px; padding: 15px; background-color: #e3f2fd; border-radius: 8px; border-left: 4px solid #2196F3;">
                <p style="margin: 0; font-size: 12px; color: #1565C0;"><strong>Nota:</strong> Este documento certifica que se ha realizado la verificación de los elementos de protección personal según los estándares de seguridad establecidos.</p>
              </div>
            </div>

            <div class="footer">
              <p>Documento generado automáticamente - Sistema de Verificación de EPP</p>
              <p>Página 1 de 1</p>
            </div>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ 
        html,
        width: 612,
        height: 792,
        margins: {
          left: 20,
          top: 20,
          right: 20,
          bottom: 20,
        },
      });
      
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Compartir Verificación de Elementos'
      });
      
      Alert.alert("Éxito", "PDF generado y compartido correctamente");
    } catch (error) {
      Alert.alert("Error", "No se pudo generar el PDF");
      console.error(error);
    } finally {
      setCargando(false);
    }
  };

  const contarElementosPorEstado = () => {
    if (!participante) return { bien: 0, medio: 0, malo: 0 };
    
    const conteo = { bien: 0, medio: 0, malo: 0 };
    participante.elementos.forEach((e) => {
      const estado = estadoElementos[e.nombre]?.toLowerCase() as keyof typeof conteo;
      if (estado) conteo[estado]++;
    });
    return conteo;
  };

  const resumen = contarElementosPorEstado();

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#1976D2" />
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Verificación EPP</Text>
          <Text style={styles.headerSubtitle}>Elementos de Protección Personal</Text>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.searchSection}>
            <Text style={styles.sectionTitle}>Buscar Trabajador</Text>
            <View style={styles.searchContainer}>
              <TextInput
                style={styles.searchInput}
                placeholder="Ingrese número de identificación"
                value={busqueda}
                onChangeText={setBusqueda}
                keyboardType="numeric"
              />
              <TouchableOpacity style={styles.searchButton} onPress={buscarParticipante}>
                <Ionicons name="search" size={20} color="white" />
              </TouchableOpacity>
              {busqueda.length > 0 && (
                <TouchableOpacity style={styles.clearButton} onPress={limpiarBusqueda}>
                  <Ionicons name="close" size={20} color="#666" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {participante && (
            <>
              <View style={styles.participanteCard}>
                <View style={styles.participanteHeader}>
                  <Ionicons name="person-circle" size={40} color="#2196F3" />
                  <View style={styles.participanteInfo}>
                    <Text style={styles.participanteNombre}>{participante.nombre}</Text>
                    <Text style={styles.participanteDetalle}>{participante.cargo} • {participante.area}</Text>
                    <Text style={styles.participanteId}>ID: {participante.identificacion}</Text>
                  </View>
                </View>

                {(resumen.bien > 0 || resumen.medio > 0 || resumen.malo > 0) && (
                  <View style={styles.resumenContainer}>
                    <Text style={styles.resumenTitle}>Resumen del Estado</Text>
                    <View style={styles.resumenStats}>
                      <View style={[styles.statItem, styles.statBien]}>
                        <Text style={styles.statNumber}>{resumen.bien}</Text>
                        <Text style={styles.statLabel}>Bien</Text>
                      </View>
                      <View style={[styles.statItem, styles.statMedio]}>
                        <Text style={styles.statNumber}>{resumen.medio}</Text>
                        <Text style={styles.statLabel}>Medio</Text>
                      </View>
                      <View style={[styles.statItem, styles.statMalo]}>
                        <Text style={styles.statNumber}>{resumen.malo}</Text>
                        <Text style={styles.statLabel}>Malo</Text>
                      </View>
                    </View>
                  </View>
                )}
              </View>

              <View style={styles.elementosSection}>
                <Text style={styles.sectionTitle}>Elementos de Seguridad</Text>
                
                {participante.elementos.map((elemento, index) => (
                  <View key={index} style={styles.elementoCard}>
                    <View style={styles.elementoHeader}>
                      <Ionicons 
                        name={getIconoEstado(estadoElementos[elemento.nombre])} 
                        size={24} 
                        color={getColorEstado(estadoElementos[elemento.nombre])} 
                      />
                      <Text style={styles.elementoNombre}>{elemento.nombre}</Text>
                    </View>

                    <View style={styles.estadoContainer}>
                      {(["Bien", "Medio", "Malo"] as Estado[]).map((estado) => (
                        <TouchableOpacity
                          key={estado}
                          style={[
                            styles.estadoButton,
                            estadoElementos[elemento.nombre] === estado && getEstadoButtonStyle(estado),
                          ]}
                          onPress={() => cambiarEstado(elemento.nombre, estado)}
                        >
                          <Text
                            style={[
                              styles.estadoText,
                              estadoElementos[elemento.nombre] === estado && styles.estadoTextSelected,
                            ]}
                          >
                            {estado}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    <TextInput
                      style={styles.observacionInput}
                      placeholder="Agregar observación (opcional)"
                      value={observaciones[elemento.nombre] || ""}
                      onChangeText={(text) =>
                        setObservaciones({ ...observaciones, [elemento.nombre]: text })
                      }
                      multiline
                      numberOfLines={2}
                    />
                  </View>
                ))}
              </View>

              <TouchableOpacity 
                style={[styles.pdfButton, cargando && styles.pdfButtonDisabled]} 
                onPress={generarPDF}
                disabled={cargando}
              >
                <Ionicons name="document-text" size={24} color="white" />
                <Text style={styles.pdfButtonText}>
                  {cargando ? "Generando PDF..." : "Generar Reporte PDF"}
                </Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </View>
    </>
  );
}

const getColorEstado = (estado: Estado) => {
  switch (estado) {
    case "Bien":
      return "#4CAF50";
    case "Medio":
      return "#FF9800";
    case "Malo":
      return "#F44336";
    default:
      return "#9E9E9E";
  }
};

const getEstadoButtonStyle = (estado: Estado) => {
  switch (estado) {
    case "Bien":
      return { backgroundColor: "#4CAF50", borderColor: "#4CAF50" };
    case "Medio":
      return { backgroundColor: "#FF9800", borderColor: "#FF9800" };
    case "Malo":
      return { backgroundColor: "#F44336", borderColor: "#F44336" };
    default:
      return {};
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    backgroundColor: "#2196F3",
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "white",
    textAlign: "center",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.9)",
    textAlign: "center",
    marginTop: 4,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  searchSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 12,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },
  searchInput: {
    flex: 1,
    backgroundColor: "white",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    marginRight: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  searchButton: {
    backgroundColor: "#2196F3",
    borderRadius: 12,
    width: 48,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  clearButton: {
    position: "absolute",
    right: 60,
    backgroundColor: "white",
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: "center",
    alignItems: "center",
  },
  participanteCard: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  participanteHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  participanteInfo: {
    marginLeft: 16,
    flex: 1,
  },
  participanteNombre: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  participanteDetalle: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  participanteId: {
    fontSize: 12,
    color: "#999",
    marginTop: 2,
  },
  resumenContainer: {
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
    paddingTop: 16,
  },
  resumenTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 12,
  },
  resumenStats: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  statItem: {
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    minWidth: 60,
  },
  statBien: {
    backgroundColor: "#E8F5E8",
  },
  statMedio: {
    backgroundColor: "#FFF3E0",
  },
  statMalo: {
    backgroundColor: "#FFEBEE",
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  elementosSection: {
    marginBottom: 20,
  },
  elementoCard: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  elementoHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  elementoNombre: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginLeft: 12,
  },
  estadoContainer: {
    flexDirection: "row",
    marginBottom: 12,
    gap: 8,
  },
  estadoButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#E0E0E0",
    backgroundColor: "white",
    alignItems: "center",
  },
  estadoText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
  },
  estadoTextSelected: {
    color: "white",
  },
  observacionInput: {
    backgroundColor: "#F8F9FA",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    textAlignVertical: "top",
  },
  pdfButton: {
    backgroundColor: "#4CAF50",
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  pdfButtonDisabled: {
    backgroundColor: "#9E9E9E",
  },
  pdfButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 8,
  },
});