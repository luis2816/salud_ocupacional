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
  ActivityIndicator,
} from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Ionicons } from "@expo/vector-icons";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  addDoc,
  Timestamp,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";

type Estado = "Bien" | "Medio" | "Malo";

interface Usuario {
  uid: string;
  displayName: string;
  email: string;
  phoneNumber: string;
  ubicacion: string;
  areaId: string;
  cargoId: string;
  identificacion: string;
  area?: Area;
  cargo?: Cargo;
}

interface Area {
  id: string;
  nombre: string;
}

interface Cargo {
  id: string;
  nombre: string;
  descripcion: string;
  eppObligatorios: string[];
}

interface Epp {
  id: string;
  nombre: string;
  descripcion: string;
}

interface ElementoVerificacion {
  eppId: string;
  nombre: string;
  estado: Estado;
  observacion?: string;
}

interface RegistroControl {
  usuarioId: string;
  nombreUsuario: string;
  identificacion: string;
  area: string;
  cargo: string;
  elementos: ElementoVerificacion[];
  fechaVerificacion: Timestamp;
  supervisorId?: string;
  observacionesGenerales?: string;
}

export default function VerificacionElementos() {
  const [busqueda, setBusqueda] = useState("");
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [eppsRequeridos, setEppsRequeridos] = useState<Epp[]>([]);
  const [estadoElementos, setEstadoElementos] = useState<Record<string, Estado>>({});
  const [observaciones, setObservaciones] = useState<Record<string, string>>({});
  const [observacionesGenerales, setObservacionesGenerales] = useState("");
  const [cargandoBusqueda, setCargandoBusqueda] = useState(false);
  const [cargandoPDF, setCargandoPDF] = useState(false);
  const [guardandoRegistro, setGuardandoRegistro] = useState(false);

  const buscarUsuario = async () => {
    if (!busqueda.trim()) {
      Alert.alert("Error", "Por favor ingrese un número de identificación válido");
      return;
    }

    setCargandoBusqueda(true);
    try {
      console.log('Buscando usuario con identificación:', busqueda.trim());

      // Buscar usuario por identificación
      const usuariosRef = collection(db, "users");
      const q = query(usuariosRef, where("identificacion", "==", busqueda.trim()));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        Alert.alert("No encontrado", "No se encontró ningún usuario con esa identificación");
        setUsuario(null);
        setEppsRequeridos([]);
        return;
      }

      // Obtener los datos del usuario
      const userDoc = querySnapshot.docs[0];
      const userData = { id: userDoc.id, ...userDoc.data() } as any;
      console.log('Usuario encontrado:', userData);

      // Obtener información del área
      let areaData: Area | undefined;
      if (userData.areaId) {
        const areaDoc = await getDoc(doc(db, "areas", userData.areaId));
        if (areaDoc.exists()) {
          areaData = { id: areaDoc.id, ...areaDoc.data() } as Area;
        }
      }

      // Obtener información del cargo
      let cargoData: Cargo | undefined;
      if (userData.cargoId) {
        const cargoDoc = await getDoc(doc(db, "cargos", userData.cargoId));
        if (cargoDoc.exists()) {
          cargoData = { id: cargoDoc.id, ...cargoDoc.data() } as Cargo;
        }
      }

      const usuarioCompleto: Usuario = {
        uid: userData.uid,
        displayName: userData.displayName,
        email: userData.email,
        phoneNumber: userData.phoneNumber || "",
        ubicacion: userData.ubicacion || "",
        areaId: userData.areaId,
        cargoId: userData.cargoId,
        identificacion: userData.identificacion || busqueda.trim(),
        area: areaData,
        cargo: cargoData,
      };

      setUsuario(usuarioCompleto);
      console.log('Usuario completo configurado:', usuarioCompleto);

      // Obtener EPPs requeridos para el cargo
      if (cargoData && cargoData.eppObligatorios && cargoData.eppObligatorios.length > 0) {
        await obtenerEppsRequeridos(cargoData.eppObligatorios);
      } else {
        setEppsRequeridos([]);
        Alert.alert("Información", "Este cargo no tiene EPPs obligatorios definidos");
      }

    } catch (error) {
      console.error('Error al buscar usuario:', error);
      Alert.alert("Error", "Error al buscar el usuario. Intente nuevamente.");
    } finally {
      setCargandoBusqueda(false);
    }
  };

  const obtenerEppsRequeridos = async (eppIds: string[]) => {
    try {
      console.log('Obteniendo EPPs:', eppIds);
      
      const eppPromises = eppIds.map(async (eppId: string) => {
        try {
          const eppDoc = await getDoc(doc(db, "epp", eppId));
          if (eppDoc.exists()) {
            return { id: eppDoc.id, ...eppDoc.data() } as Epp;
          }
          return null;
        } catch (error) {
          console.error(`Error obteniendo EPP ${eppId}:`, error);
          return null;
        }
      });

      const eppResults = await Promise.all(eppPromises);
      const eppsValidos = eppResults.filter(Boolean) as Epp[];
      
      console.log('EPPs obtenidos:', eppsValidos);
      setEppsRequeridos(eppsValidos);

      // Inicializar estados por defecto
      const estadosIniciales: Record<string, Estado> = {};
      eppsValidos.forEach(epp => {
        estadosIniciales[epp.id] = "Bien";
      });
      setEstadoElementos(estadosIniciales);
      setObservaciones({});

    } catch (error) {
      console.error('Error al obtener EPPs requeridos:', error);
      Alert.alert("Error", "Error al cargar los EPPs requeridos");
    }
  };

  const limpiarBusqueda = () => {
    setBusqueda("");
    setUsuario(null);
    setEppsRequeridos([]);
    setEstadoElementos({});
    setObservaciones({});
    setObservacionesGenerales("");
  };

  const cambiarEstado = (eppId: string, nuevoEstado: Estado) => {
    setEstadoElementos({ ...estadoElementos, [eppId]: nuevoEstado });
  };

  const guardarRegistroControl = async () => {
    if (!usuario || eppsRequeridos.length === 0) {
      Alert.alert("Error", "No hay datos para guardar");
      return;
    }

    // Validar que todos los elementos tengan estado asignado
    const elementosSinEstado = eppsRequeridos.filter(epp => !estadoElementos[epp.id]);
    if (elementosSinEstado.length > 0) {
      Alert.alert(
        "Verificación incompleta", 
        `Falta definir el estado de: ${elementosSinEstado.map(e => e.nombre).join(', ')}`
      );
      return;
    }

    setGuardandoRegistro(true);
    try {
      const elementos: ElementoVerificacion[] = eppsRequeridos.map(epp => ({
        eppId: epp.id,
        nombre: epp.nombre,
        estado: estadoElementos[epp.id],
        observacion: observaciones[epp.id] || ""
      }));

      const registroControl: RegistroControl = {
        usuarioId: usuario.uid,
        nombreUsuario: usuario.displayName,
        identificacion: usuario.identificacion,
        area: usuario.area?.nombre || "Sin área",
        cargo: usuario.cargo?.nombre || "Sin cargo",
        elementos,
        fechaVerificacion: Timestamp.now(),
        observacionesGenerales: observacionesGenerales.trim() || ""
      };

      const docRef = await addDoc(collection(db, "registrosControl"), registroControl);
      console.log('Registro guardado con ID:', docRef.id);

      Alert.alert(
        "Registro guardado",
        "La verificación se ha guardado correctamente",
        [
          {
            text: "Generar PDF",
            onPress: () => generarPDF(docRef.id)
          },
          {
            text: "Continuar",
            style: "cancel"
          }
        ]
      );

    } catch (error) {
      console.error('Error al guardar registro:', error);
      Alert.alert("Error", "No se pudo guardar el registro. Intente nuevamente.");
    } finally {
      setGuardandoRegistro(false);
    }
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

  const generarPDF = async (registroId?: string) => {
    if (!usuario || eppsRequeridos.length === 0) return;

    setCargandoPDF(true);
    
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
              .observaciones-generales {
                background-color: #e3f2fd;
                padding: 15px;
                border-radius: 8px;
                margin: 20px 0;
                border-left: 4px solid #2196F3;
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
              ${registroId ? `<p class="subtitle">Registro ID: ${registroId}</p>` : ''}
            </div>

            <div class="info-section">
              <div class="info-grid">
                <p class="info-item"><span class="info-label">Nombre:</span> ${usuario.displayName}</p>
                <p class="info-item"><span class="info-label">Identificación:</span> ${usuario.identificacion}</p>
                <p class="info-item"><span class="info-label">Área:</span> ${usuario.area?.nombre || 'No asignada'}</p>
                <p class="info-item"><span class="info-label">Cargo:</span> ${usuario.cargo?.nombre || 'No asignado'}</p>
              </div>
              <p class="info-item" style="margin-top: 15px;"><span class="info-label">Fecha de inspección:</span> ${fecha}</p>
              <p class="info-item"><span class="info-label">Email:</span> ${usuario.email}</p>
              <p class="info-item"><span class="info-label">Teléfono:</span> ${usuario.phoneNumber || 'No registrado'}</p>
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
                ${eppsRequeridos
                  .map(
                    (epp) => `
                  <tr>
                    <td><strong>${epp.nombre}</strong><br><small style="color: #666;">${epp.descripcion}</small></td>
                    <td><span class="estado-${estadoElementos[epp.id]?.toLowerCase()}">${estadoElementos[epp.id]}</span></td>
                    <td>${observaciones[epp.id] || "Sin observaciones"}</td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>

            ${observacionesGenerales ? `
            <div class="observaciones-generales">
              <h3 style="margin: 0 0 10px 0; color: #1565C0;">Observaciones Generales:</h3>
              <p style="margin: 0;">${observacionesGenerales}</p>
            </div>
            ` : ''}

            <div class="firmas-section">
              <h2 class="firmas-title">FIRMAS Y AUTORIZACIONES</h2>
              
              <div class="firmas-grid">
                <div class="firma-box">
                  <div class="firma-linea"></div>
                  <p class="firma-label">TRABAJADOR</p>
                  <p class="firma-info">Nombre: ${usuario.displayName}</p>
                  <p class="firma-info">Identificación: ${usuario.identificacion}</p>
                  <p class="firma-info">Fecha: _______________</p>
                </div>
                
                <div class="firma-box">
                  <div class="firma-linea"></div>
                  <p class="firma-label">SUPERVISOR DE SEGURIDAD</p>
                  <p class="firma-info">Nombre: ___________________________</p>
                  <p class="firma-info">Identificación: ___________________________</p>
                  <p class="firma-info">Fecha: _______________</p>
                </div>
              </div>

              <div style="margin-top: 30px; padding: 15px; background-color: #e3f2fd; border-radius: 8px; border-left: 4px solid #2196F3;">
                <p style="margin: 0; font-size: 12px; color: #1565C0;"><strong>Nota:</strong> Este documento certifica que se ha realizado la verificación de los elementos de protección personal según los estándares de seguridad establecidos.</p>
              </div>
            </div>

            <div class="footer">
              <p>Documento generado automáticamente - Sistema de Verificación de EPP</p>
              <p>Generado el ${fecha}</p>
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
        dialogTitle: `Verificación EPP - ${usuario.displayName}`
      });
      
      Alert.alert("Éxito", "PDF generado y compartido correctamente");
    } catch (error) {
      Alert.alert("Error", "No se pudo generar el PDF");
      console.error(error);
    } finally {
      setCargandoPDF(false);
    }
  };

  const contarElementosPorEstado = () => {
    if (eppsRequeridos.length === 0) return { bien: 0, medio: 0, malo: 0 };
    
    const conteo = { bien: 0, medio: 0, malo: 0 };
    eppsRequeridos.forEach((epp) => {
      const estado = estadoElementos[epp.id]?.toLowerCase() as keyof typeof conteo;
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
                editable={!cargandoBusqueda}
              />
              <TouchableOpacity 
                style={[styles.searchButton, cargandoBusqueda && styles.searchButtonDisabled]} 
                onPress={buscarUsuario}
                disabled={cargandoBusqueda}
              >
                {cargandoBusqueda ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Ionicons name="search" size={20} color="white" />
                )}
              </TouchableOpacity>
              {busqueda.length > 0 && (
                <TouchableOpacity style={styles.clearButton} onPress={limpiarBusqueda}>
                  <Ionicons name="close" size={20} color="#666" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {usuario && (
            <>
              <View style={styles.participanteCard}>
                <View style={styles.participanteHeader}>
                  <Ionicons name="person-circle" size={40} color="#2196F3" />
                  <View style={styles.participanteInfo}>
                    <Text style={styles.participanteNombre}>{usuario.displayName}</Text>
                    <Text style={styles.participanteDetalle}>
                      {usuario.cargo?.nombre || 'Sin cargo'} • {usuario.area?.nombre || 'Sin área'}
                    </Text>
                    <Text style={styles.participanteId}>ID: {usuario.identificacion}</Text>
                    <Text style={styles.participanteEmail}>{usuario.email}</Text>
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

              {eppsRequeridos.length > 0 ? (
                <View style={styles.elementosSection}>
                  <Text style={styles.sectionTitle}>
                    Elementos de Seguridad ({eppsRequeridos.length})
                  </Text>
                  
                  {eppsRequeridos.map((epp) => (
                    <View key={epp.id} style={styles.elementoCard}>
                      <View style={styles.elementoHeader}>
                        <Ionicons 
                          name={getIconoEstado(estadoElementos[epp.id])} 
                          size={24} 
                          color={getColorEstado(estadoElementos[epp.id])} 
                        />
                        <View style={styles.elementoInfo}>
                          <Text style={styles.elementoNombre}>{epp.nombre}</Text>
                          <Text style={styles.elementoDescripcion}>{epp.descripcion}</Text>
                        </View>
                      </View>

                      <View style={styles.estadoContainer}>
                        {(["Bien", "Medio", "Malo"] as Estado[]).map((estado) => (
                          <TouchableOpacity
                            key={estado}
                            style={[
                              styles.estadoButton,
                              estadoElementos[epp.id] === estado && getEstadoButtonStyle(estado),
                            ]}
                            onPress={() => cambiarEstado(epp.id, estado)}
                          >
                            <Text
                              style={[
                                styles.estadoText,
                                estadoElementos[epp.id] === estado && styles.estadoTextSelected,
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
                        value={observaciones[epp.id] || ""}
                        onChangeText={(text) =>
                          setObservaciones({ ...observaciones, [epp.id]: text })
                        }
                        multiline
                        numberOfLines={2}
                      />
                    </View>
                  ))}

                  <View style={styles.observacionesGeneralesContainer}>
                    <Text style={styles.observacionesGeneralesLabel}>
                      Observaciones Generales
                    </Text>
                    <TextInput
                      style={styles.observacionesGeneralesInput}
                      placeholder="Comentarios adicionales sobre la verificación..."
                      value={observacionesGenerales}
                      onChangeText={setObservacionesGenerales}
                      multiline
                      numberOfLines={3}
                      textAlignVertical="top"
                    />
                  </View>

                  <View style={styles.actionButtons}>
                    <TouchableOpacity 
                      style={[styles.saveButton, guardandoRegistro && styles.buttonDisabled]} 
                      onPress={guardarRegistroControl}
                      disabled={guardandoRegistro}
                    >
                      {guardandoRegistro ? (
                        <ActivityIndicator color="white" size="small" />
                      ) : (
                        <Ionicons name="save" size={20} color="white" />
                      )}
                      <Text style={styles.saveButtonText}>
                        {guardandoRegistro ? "Guardando..." : "Guardar Verificación"}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={[styles.pdfButton, cargandoPDF && styles.buttonDisabled]} 
                      onPress={() => generarPDF()}
                      disabled={cargandoPDF}
                    >
                      {cargandoPDF ? (
                        <ActivityIndicator color="white" size="small" />
                      ) : (
                        <Ionicons name="document-text" size={20} color="white" />
                      )}
                      <Text style={styles.pdfButtonText}>
                        {cargandoPDF ? "Generando..." : "Generar PDF"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View style={styles.noEppsContainer}>
                  <Ionicons name="information-circle" size={48} color="#666" />
                  <Text style={styles.noEppsTitle}>Sin EPPs Definidos</Text>
                  <Text style={styles.noEppsText}>
                    Este usuario no tiene elementos de protección personal asignados en su cargo.
                  </Text>
                </View>
              )}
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
  searchButtonDisabled: {
    backgroundColor: "#9E9E9E",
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
  participanteEmail: {
    fontSize: 12,
    color: "#2196F3",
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
    alignItems: "flex-start",
    marginBottom: 12,
  },
  elementoInfo: {
    marginLeft: 12,
    flex: 1,
  },
  elementoNombre: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  elementoDescripcion: {
    fontSize: 13,
    color: "#666",
    marginTop: 2,
    lineHeight: 18,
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
  observacionesGeneralesContainer: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  observacionesGeneralesLabel: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  observacionesGeneralesInput: {
    backgroundColor: "#F8F9FA",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    minHeight: 80,
    textAlignVertical: "top",
  },
  actionButtons: {
    gap: 12,
  },
  saveButton: {
    backgroundColor: "#4CAF50",
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  saveButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 8,
  },
  pdfButton: {
    backgroundColor: "#FF9800",
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  pdfButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 8,
  },
  buttonDisabled: {
    backgroundColor: "#9E9E9E",
    shadowOpacity: 0,
    elevation: 0,
  },
  noEppsContainer: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 40,
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  noEppsTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginTop: 16,
    marginBottom: 8,
  },
  noEppsText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    lineHeight: 20,
  },
});