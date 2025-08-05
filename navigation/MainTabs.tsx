import React from "react";
import { createDrawerNavigator } from "@react-navigation/drawer";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { Platform, View, Text, TouchableOpacity } from "react-native";

// Importa tus pantallas
import HomeScreen from "../screens/HomeScreen";
import ProfileScreen from "../screens/ProfileScreen";
import SettingsScreen from "../screens/SettingsScreen";
import RegistrarScreen from "../screens/RegistrarScreen";
import VerificacionScreen from "../screens/VerificacionScreen";
import ReportsScreen from "../screens/ReportsScreen";
import { useUserRole } from "../services/useUserRole";
import RegisterUserScreen from "../screens/RegisterUserScreen";

const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

// Componente para el botón central flotante
interface CentralButtonProps {
  focused: boolean;
  onPress: () => void;
}

const CentralButton: React.FC<CentralButtonProps> = ({ focused, onPress }) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.8}
    style={{
      top: -15,
      justifyContent: "center",
      alignItems: "center",
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: focused ? "#4CAF50" : "#2196F3",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 8,
      borderWidth: 3,
      borderColor: "white",
    }}
  >
    <Ionicons name="shield-checkmark" size={28} color="white" />
  </TouchableOpacity>
);

// Bottom Tabs con botón flotante
function MainTabs() {
  const { rol, loading } = useUserRole();
  if (loading) return null; // O puedes mostrar un loading spinner
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          switch (route.name) {
            case "Inicio":
              iconName = focused ? "home" : "home-outline";
              break;
            case "Registrar":
              iconName = focused ? "person-add" : "person-add-outline";
              break;
            case "Verificar":
              // No retornamos icono para el botón central
              return <View />;
            case "Reportes":
              iconName = focused ? "bar-chart" : "bar-chart-outline";
              break;
            case "Perfil":
              iconName = focused ? "person" : "person-outline";
              break;
            default:
              iconName = "help-outline";
              break;
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: "#2196F3",
        tabBarInactiveTintColor: "#8E8E93",
        tabBarStyle: {
          backgroundColor: "white",
          borderTopWidth: 0,
          height: Platform.OS === "ios" ? 90 : 70,
          paddingBottom: Platform.OS === "ios" ? 25 : 10,
          paddingTop: 10,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 10,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "600",
          marginTop: 4,
        },
        headerShown: false,
        tabBarHideOnKeyboard: true,
      })}
    >
      <Tab.Screen
        name="Inicio"
        component={HomeScreen}
        options={{ tabBarLabel: "Inicio" }}
      />

      {rol === "Profesional" && (
        <>
          <Tab.Screen
            name="Registrar"
            component={RegistrarScreen}
            options={{ tabBarLabel: "Registrar" }}
          />

          <Tab.Screen
            name="Reporte"
            component={ReportsScreen}
            options={{ tabBarLabel: "Reporte" }}
          />
        </>
      )}

      <Tab.Screen
        name="Verificar"
        component={VerificacionScreen}
        options={{
          tabBarLabel: "Verificar",
          tabBarButton: (props) => (
            <View style={{ flex: 1, alignItems: "center" }}>
              <CentralButton
                focused={props.accessibilityState?.selected || false}
                onPress={() => props.onPress}
              />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "600",
                  color: props.accessibilityState?.selected
                    ? "#2196F3"
                    : "#8E8E93",
                  marginTop: Platform.OS === "ios" ? -10 : -5,
                }}
              >
                Verificar
              </Text>
            </View>
          ),
        }}
      />

      {rol === "Profesional" && (
        <>
          <Tab.Screen
            name="Reportes"
            component={ReportsScreen} // Reutiliza HomeScreen o crea ReportsScreen
            options={{ tabBarLabel: "Reportes" }}
          />
      

        
          <Tab.Screen
            name="Registrar usuario"
            component={RegisterUserScreen} // Reutiliza HomeScreen o crea ReportsScreen
            options={{ tabBarLabel: "Registrar usuario" }}
          />
        </>
      )}

      <Tab.Screen
        name="Perfil"
        component={ProfileScreen}
        options={{ tabBarLabel: "Perfil" }}
      />
    </Tab.Navigator>
  );
}

// Drawer Navigator principal
export default function MainNavigation() {
  return (
    <Drawer.Navigator
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: "#2196F3",
          height: 100,
        },
        headerTintColor: "white",
        headerTitleStyle: {
          fontWeight: "bold",
          fontSize: 18,
        },
        drawerStyle: {
          backgroundColor: "white",
          width: 280,
        },
        drawerActiveTintColor: "#2196F3",
        drawerInactiveTintColor: "#666",
        drawerLabelStyle: {
          fontSize: 16,
          fontWeight: "600",
          marginLeft: -10,
        },
        drawerItemStyle: {
          borderRadius: 8,
          marginHorizontal: 12,
          marginVertical: 4,
        },
        drawerActiveBackgroundColor: "#E3F2FD",
      }}
    >
      {/* Pantalla principal con tabs */}
      <Drawer.Screen
        name="MainTabs"
        component={MainTabs}
        options={{
          drawerLabel: "Panel Principal",
          drawerIcon: ({ color, size }) => (
            <Ionicons name="home-outline" size={size} color={color} />
          ),
          headerTitle: "SafetyCheck Pro",
        }}
      />

      {/* Configuración en el drawer */}
      <Drawer.Screen
        name="Configuración"
        component={SettingsScreen}
        options={{
          drawerLabel: "Configuración",
          drawerIcon: ({ color, size }) => (
            <Ionicons name="settings-outline" size={size} color={color} />
          ),
        }}
      />

      {/* Ayuda en el drawer */}
      <Drawer.Screen
        name="Ayuda"
        component={SettingsScreen} // Reutiliza o crea HelpScreen
        options={{
          drawerLabel: "Ayuda y Soporte",
          drawerIcon: ({ color, size }) => (
            <Ionicons name="help-circle-outline" size={size} color={color} />
          ),
        }}
      />

      {/* Acerca de en el drawer */}
      <Drawer.Screen
        name="Acerca"
        component={SettingsScreen} // Reutiliza o crea AboutScreen
        options={{
          drawerLabel: "Acerca de",
          drawerIcon: ({ color, size }) => (
            <Ionicons
              name="information-circle-outline"
              size={size}
              color={color}
            />
          ),
        }}
      />
    </Drawer.Navigator>
  );
}
