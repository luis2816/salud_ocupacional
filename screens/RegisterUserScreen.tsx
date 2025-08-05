// FormularioRegistroUsuario.tsx
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  SafeAreaView,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import { createUserWithEmailAndPassword } from "firebase/auth";
import {
  collection,
  getDocs,
  addDoc,
  doc,
  getDoc,
  setDoc,
  Timestamp,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { auth, db } from "../config/firebaseConfig";

interface FormData {
  displayName: string;
  identificacion: string;
  email: string;
  password: string;
  confirmPassword: string;
  phoneNumber: string;
  ubicacion: string;
  areaId: string;
  cargoId: string;
}

interface Area {
  id: string;
  nombre: string;
}

interface Cargo {
  id: string;
  nombre: string;
  areaId: string;
}

interface Epp {
  id: string;
  nombre: string;
  descripcion: string;
}

export default function FormularioRegistroUsuario() {
  const [form, setForm] = useState<FormData>({
    displayName: "",
    identificacion: "",
    email: "",
    password: "",
    confirmPassword: "",
    phoneNumber: "",
    ubicacion: "",
    areaId: "",
    cargoId: "",
  });

  const [areas, setAreas] = useState<Area[]>([]);
  const [cargos, setCargos] = useState<Cargo[]>([]);
  const [epps, setEpps] = useState<Epp[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingEpps, setLoadingEpps] = useState(false);
  const [errors, setErrors] = useState<Partial<FormData>>({});
  const [currentStep, setCurrentStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const totalSteps = 3;

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "areas"), (snapshot) => {
      const areasData = snapshot.docs.map((doc) => ({
        id: doc.id,
        nombre: doc.data().nombre,
      }));
      setAreas(areasData);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    console.log('Área seleccionada:', form.areaId);
    if (!form.areaId) {
      setCargos([]);
      return;
    }

    const q = query(
      collection(db, "cargos"),
      where("areaId", "==", form.areaId)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const filtered = snapshot.docs.map((doc) => ({
        id: doc.id,
        nombre: doc.data().nombre,
        areaId: doc.data().areaId,
      }));
      console.log('Cargos obtenidos:', filtered);
      setCargos(filtered);
    });

    return () => unsubscribe();
  }, [form.areaId]);

  useEffect(() => {
    if (!form.cargoId) {
      setEpps([]);
      return;
    }

    console.log('Obteniendo EPPs para cargo:', form.cargoId);

    const fetchEpps = async () => {
      setLoadingEpps(true);
      try {
        // Obtener datos del cargo
        const cargoRef = doc(db, "cargos", form.cargoId);
        const cargoSnap = await getDoc(cargoRef);
        
        console.log('Cargo encontrado:', cargoSnap.exists());
        
        if (cargoSnap.exists()) {
          const cargoData = cargoSnap.data();
          console.log('Datos completos del cargo:', cargoData);
          
          // Obtener array de IDs de EPPs obligatorios
          const eppIds = cargoData.eppObligatorios || [];
          console.log('EPP IDs encontrados:', eppIds);
          console.log('Cantidad de EPPs:', eppIds.length);
          
          if (eppIds.length === 0) {
            console.log('No hay EPPs obligatorios para este cargo');
            setEpps([]);
            setLoadingEpps(false);
            return;
          }

          // Obtener datos de cada EPP
          const eppPromises = eppIds.map(async (eppId: string) => {
            try {
              console.log(`Buscando EPP con ID: ${eppId}`);
              const eppRef = doc(db, "epp", eppId);
              const eppSnap = await getDoc(eppRef);
              
              if (eppSnap.exists()) {
                const eppData = eppSnap.data();
                console.log(`EPP ${eppId} encontrado:`, eppData);
                return { 
                  id: eppSnap.id, 
                  nombre: eppData.nombre || 'Sin nombre',
                  descripcion: eppData.descripcion || 'Sin descripción'
                } as Epp;
              } else {
                console.log(`EPP ${eppId} no encontrado`);
                return null;
              }
            } catch (error) {
              console.error(`Error obteniendo EPP ${eppId}:`, error);
              return null;
            }
          });

          const eppResults = await Promise.all(eppPromises);
          const validEpps = eppResults.filter(Boolean) as Epp[];
          
          console.log('EPPs finales obtenidos:', validEpps);
          console.log('Cantidad de EPPs válidos:', validEpps.length);
          setEpps(validEpps);
        } else {
          console.log('Documento de cargo no encontrado');
          setEpps([]);
        }
      } catch (error) {
        console.error('Error general al obtener EPPs:', error);
        setEpps([]);
      } finally {
        setLoadingEpps(false);
      }
    };

    fetchEpps();
  }, [form.cargoId]);

  const validateField = (name: keyof FormData, value: string): string => {
    switch (name) {
      case 'displayName':
        return value.length < 2 ? 'El nombre debe tener al menos 2 caracteres' : '';
      case 'email':
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return !emailRegex.test(value) ? 'Ingresa un email válido' : '';
      case 'password':
        return value.length < 6 ? 'La contraseña debe tener al menos 6 caracteres' : '';
      case 'confirmPassword':
        return value !== form.password ? 'Las contraseñas no coinciden' : '';
      case 'phoneNumber':
        const phoneRegex = /^[+]?[\d\s-()]+$/;
        return value && !phoneRegex.test(value) ? 'Formato de teléfono inválido' : '';
      default:
        return '';
    }
  };

  const handleChange = (name: keyof FormData, value: string) => {
    setForm({ ...form, [name]: value });
    
    // Validación en tiempo real
    const error = validateField(name, value);
    setErrors(prev => ({
      ...prev,
      [name]: error
    }));

    // Si cambió el área, reset cargo
    if (name === 'areaId') {
      setForm(prev => ({ ...prev, cargoId: '' }));
    }
  };

  const validateStep = (step: number): boolean => {
    const newErrors: Partial<FormData> = {};
    
    switch (step) {
      case 1:
        if (!form.displayName) newErrors.displayName = 'Campo requerido';
        else newErrors.displayName = validateField('displayName', form.displayName);
        
        if (!form.email) newErrors.email = 'Campo requerido';
        else newErrors.email = validateField('email', form.email);
        
        if (!form.password) newErrors.password = 'Campo requerido';
        else newErrors.password = validateField('password', form.password);
        
        if (!form.confirmPassword) newErrors.confirmPassword = 'Campo requerido';
        else newErrors.confirmPassword = validateField('confirmPassword', form.confirmPassword);
        break;
        
      case 2:
        if (form.phoneNumber) {
          newErrors.phoneNumber = validateField('phoneNumber', form.phoneNumber);
        }
        if (!form.ubicacion) newErrors.ubicacion = 'Campo requerido';
        break;
        
      case 3:
        if (!form.areaId) newErrors.areaId = 'Campo requerido';
        if (!form.cargoId) newErrors.cargoId = 'Campo requerido';
        break;
    }
    
    setErrors(newErrors);
    return Object.values(newErrors).every(error => !error);
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, totalSteps));
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;

    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        form.email,
        form.password
      );

      await setDoc(doc(db, "users", cred.user.uid), {
        uid: cred.user.uid,
        displayName: form.displayName,
        email: form.email,
        phoneNumber: form.phoneNumber,
        ubicacion: form.ubicacion,
        areaId: form.areaId,
        cargoId: form.cargoId,
        role: "Empleado",
        estado: "Activo",
        photoURL: "",
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

      Alert.alert(
        "¡Éxito!",
        "Usuario registrado correctamente",
        [{ text: "OK", onPress: resetForm }]
      );
    } catch (error: any) {
      let errorMessage = "Error al crear el usuario";
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = "Este email ya está registrado";
      } else if (error.code === 'auth/weak-password') {
        errorMessage = "La contraseña es muy débil";
      }
      Alert.alert("Error", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({
      displayName: "",
      identificacion: "",
      email: "",
      password: "",
      confirmPassword: "",
      phoneNumber: "",
      ubicacion: "",
      areaId: "",
      cargoId: "",
    });
    setErrors({});
    setEpps([]);
    setCurrentStep(1);
  };

  const renderProgressBar = () => (
    <View style={styles.progressContainer}>
      {Array.from({ length: totalSteps }, (_, index) => (
        <View
          key={index}
          style={[
            styles.progressStep,
            index + 1 <= currentStep && styles.progressStepActive,
          ]}
        >
          <Text style={[
            styles.progressStepText,
            index + 1 <= currentStep && styles.progressStepTextActive
          ]}>
            {index + 1}
          </Text>
        </View>
      ))}
    </View>
  );

  const renderInput = (
    placeholder: string,
    value: string,
    onChangeText: (text: string) => void,
    keyboardType: any = 'default',
    secureTextEntry: boolean = false,
    showPasswordToggle: boolean = false,
    togglePassword?: () => void
  ) => (
    <View style={styles.inputContainer}>
      <TextInput
        style={[styles.input, (errors as any)[value] && styles.inputError]}
        placeholder={placeholder}
        placeholderTextColor="#999"
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        autoCapitalize={keyboardType === 'email-address' ? 'none' : 'words'}
      />
      {showPasswordToggle && (
        <TouchableOpacity style={styles.eyeButton} onPress={togglePassword}>
          <Text style={styles.eyeIcon}>{secureTextEntry ? '👁️' : '🔒'}</Text>
        </TouchableOpacity>
      )}
      {(errors as any)[value] && (
        <Text style={styles.errorText}>{(errors as any)[value]}</Text>
      )}
    </View>
  );

  const renderPickerContainer = (
    label: string,
    selectedValue: string,
    onValueChange: (value: string) => void,
    items: any[],
    placeholder: string,
    error?: string
  ) => (
    <View style={styles.pickerContainer}>
      <Text style={styles.pickerLabel}>{label}</Text>
      <View style={[styles.pickerWrapper, error && styles.inputError]}>
        <Picker
          selectedValue={selectedValue}
          onValueChange={onValueChange}
          style={styles.picker}
        >
          <Picker.Item label={placeholder} value="" color="#999" />
          {items.map((item) => (
            <Picker.Item key={item.id} label={item.nombre} value={item.id} />
          ))}
        </Picker>
      </View>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Información Personal</Text>
      <Text style={styles.stepSubtitle}>Ingresa tus datos básicos</Text>
      
      {renderInput(
        "Nombre completo *",
        form.displayName,
        (text) => handleChange('displayName', text)
      )}

            {renderInput(
        "Nombre completo *",
        form.displayName,
        (text) => handleChange('displayName', text)
      )}
      
      {renderInput(
        "Identificación *",
        form.identificacion,
        (text) => handleChange('identificacion', text),
        'number-pad'
      )}
      
      {renderInput(
        "Contraseña *",
        form.password,
        (text) => handleChange('password', text),
        'default',
        !showPassword,
        true,
        () => setShowPassword(!showPassword)
      )}
      
      {renderInput(
        "Confirmar contraseña *",
        form.confirmPassword,
        (text) => handleChange('confirmPassword', text),
        'default',
        !showConfirmPassword,
        true,
        () => setShowConfirmPassword(!showConfirmPassword)
      )}
    </View>
  );

  const renderStep2= () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Información de Contacto</Text>
      <Text style={styles.stepSubtitle}>Datos adicionales opcionales</Text>
      
      {renderInput(
        "Número de teléfono",
        form.phoneNumber,
        (text) => handleChange('phoneNumber', text),
        'phone-pad'
      )}
      
      {renderInput(
        "Ubicación *",
        form.ubicacion,
        (text) => handleChange('ubicacion', text)
      )}
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Información Laboral</Text>
      <Text style={styles.stepSubtitle}>Selecciona tu área y cargo</Text>
      
      {renderPickerContainer(
        "Área de trabajo",
        form.areaId,
        (value) => handleChange('areaId', value),
        areas,
        "Selecciona un área *",
        errors.areaId
      )}
      
      { renderPickerContainer(
        "Cargo",
        form.cargoId,
        (value) => handleChange('cargoId', value),
        cargos,
        "Selecciona un cargo *",
        errors.cargoId
      )}

      {form.cargoId && (
        <View style={styles.eppContainer}>
          <Text style={styles.eppTitle}>EPP Obligatorios para este cargo:</Text>
          
          {loadingEpps ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color="#6C5CE7" />
              <Text style={styles.loadingText}>Cargando EPPs...</Text>
            </View>
          ) : epps.length > 0 ? (
            <>
              <Text style={styles.debugText}>Se encontraron {epps.length} EPPs:</Text>
              {epps.map((epp) => (
                <View key={epp.id} style={styles.eppItem}>
                  <View style={styles.eppIcon}>
                    <Text style={styles.eppIconText}>🛡️</Text>
                  </View>
                  <View style={styles.eppContent}>
                    <Text style={styles.eppName}>{epp.nombre}</Text>
                    <Text style={styles.eppDesc}>{epp.descripcion}</Text>
                    <Text style={styles.eppId}>ID: {epp.id}</Text>
                  </View>
                </View>
              ))}
            </>
          ) : (
            <View style={styles.noEppContainer}>
              <Text style={styles.noEppText}>No se encontraron EPPs para este cargo</Text>
              <Text style={styles.debugText}>Revisa la consola para más detalles</Text>
            </View>
          )}
        </View>
      )}
    </View>
  );

  const renderButtons = () => (
    <View style={styles.buttonContainer}>
      {currentStep > 1 && (
        <TouchableOpacity style={styles.backButton} onPress={prevStep}>
          <Text style={styles.backButtonText}>Anterior</Text>
        </TouchableOpacity>
      )}
      
      {currentStep < totalSteps ? (
        <TouchableOpacity 
          style={[styles.nextButton, currentStep === 1 && styles.fullWidthButton]} 
          onPress={nextStep}
        >
          <Text style={styles.nextButtonText}>Siguiente</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitButtonText}>Registrar Usuario</Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#6C5CE7" />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Registro de Usuario</Text>
          <Text style={styles.headerSubtitle}>Paso {currentStep} de {totalSteps}</Text>
        </View>

        {renderProgressBar()}

        <ScrollView 
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}
        </ScrollView>

        {renderButtons()}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#6C5CE7',
  },
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    backgroundColor: '#6C5CE7',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 25,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginTop: -15,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  progressStep: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E9ECEF',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 10,
  },
  progressStepActive: {
    backgroundColor: '#6C5CE7',
  },
  progressStepText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#999',
  },
  progressStepTextActive: {
    color: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  stepContainer: {
    paddingVertical: 20,
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
    textAlign: 'center',
  },
  stepSubtitle: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    marginBottom: 30,
  },
  inputContainer: {
    marginBottom: 20,
    position: 'relative',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E9ECEF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#333333',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  inputError: {
    borderColor: '#FF6B6B',
  },
  eyeButton: {
    position: 'absolute',
    right: 16,
    top: 14,
    padding: 4,
  },
  eyeIcon: {
    fontSize: 18,
  },
  errorText: {
    color: '#FF6B6B',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  pickerContainer: {
    marginBottom: 20,
  },
  pickerLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  pickerWrapper: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E9ECEF',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  picker: {
    height: 50,
  },
  eppContainer: {
    marginTop: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  eppTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 12,
  },
  eppItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    padding: 12,
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
  },
  eppIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#6C5CE7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  eppIconText: {
    fontSize: 18,
  },
  eppContent: {
    flex: 1,
  },
  eppName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 2,
  },
  eppDesc: {
    fontSize: 12,
    color: '#666666',
    lineHeight: 16,
  },
  buttonContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 12,
  },
  backButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#6C5CE7',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  backButtonText: {
    color: '#6C5CE7',
    fontSize: 16,
    fontWeight: '600',
  },
  nextButton: {
    flex: 1,
    backgroundColor: '#6C5CE7',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  submitButton: {
    flex: 1,
    backgroundColor: '#4CAF50',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonDisabled: {
    backgroundColor: '#CCCCCC',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  fullWidthButton: {
    flex: 1,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    marginLeft: 10,
    fontSize: 14,
    color: '#666666',
  },
  noEppContainer: {
    padding: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    alignItems: 'center',
  },
  noEppText: {
    fontSize: 14,
    color: '#666666',
    fontStyle: 'italic',
  },
  debugText: {
    fontSize: 12,
    color: '#888888',
    marginBottom: 8,
    fontStyle: 'italic',
  },
  eppId: {
    fontSize: 10,
    color: '#999999',
    marginTop: 2,
  },
});