// screens/ProfileScreen.tsx
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  SafeAreaView,
  ActivityIndicator,
} from "react-native";

import { doc ,onSnapshot} from "firebase/firestore";
import { auth, db } from "../config/firebaseConfig";
import { NativeStackScreenProps } from "@react-navigation/native-stack";

const menuItems = [
  { id: "1", title: "Editar Perfil", icon: "✏️", color: "#4A90E2" },
  { id: "2", title: "Configuración", icon: "⚙️", color: "#50C878" },
  { id: "3", title: "Notificaciones", icon: "🔔", color: "#FFB347" },
  { id: "4", title: "Privacidad", icon: "🔒", color: "#9B59B6" },
  { id: "5", title: "Ayuda y Soporte", icon: "❓", color: "#E74C3C" },
  { id: "6", title: "Acerca de", icon: "ℹ️", color: "#34495E" },
];

// Tipo para la navegación (ajusta según tu RootStackParamList)
type RootStackParamList = {
  Login: undefined;
  Main: undefined;
};

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;


export default function ProfileScreen({ navigation }: Props) {
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

useEffect(() => {
  const user = auth.currentUser;
  if (!user) return;

  const ref = doc(db, "users", user.uid);

  const unsubscribe = onSnapshot(ref, (snapshot) => {
    if (snapshot.exists()) {
      const profile = snapshot.data();

      console.log("Perfil de usuario:", profile);
      setUserData({
        name: profile.displayName || "Usuario sin nombre",
        email: profile.email,
        phone: profile.phoneNumber || "No disponible",
        role: profile.role || "No disponible",
        avatar:
          profile.photoURL ||
          "https://ui-avatars.com/api/?name=U&background=random",
        location: profile.ubicacion || "Popayán, Cauca",
      });
    } else {
    }

    setLoading(false);
  });

  // Cleanup al desmontar
  return () => unsubscribe();
}, []);


  const handleMenuPress = (itemTitle: string) => {
  };

  const handleLogout = () => {
    auth.signOut();
    navigation.replace("Login");
    // Redireccionar si lo deseas
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6C5CE7" />
        <Text>Cargando perfil...</Text>
      </View>
    );
  }

  if (!userData) {
    return (
      <View style={styles.center}>
        <Text>No se encontró información del usuario.</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#6C5CE7" />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.avatarContainer}>
            <Image source={{ uri: userData.avatar }} style={styles.avatar} />
            <View style={styles.onlineIndicator} />
          </View>
          <Text style={styles.userName}>{userData.name}</Text>
          <Text style={styles.userEmail}>{userData.email}</Text>
          <View style={styles.memberInfo}>
            <Text style={styles.memberText}>
              Rol: {userData.role || "Empleado"}
            </Text>
          </View>
        </View>

        {/* Info */}
        <View style={styles.infoSection}>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>📱 Teléfono</Text>
              <Text style={styles.infoValue}>{userData.phone}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>📍 Ubicación</Text>
              <Text style={styles.infoValue}>{userData.location}</Text>
            </View>
          </View>
        </View>

        {/* Menú */}
        <View style={styles.menuSection}>
          <Text style={styles.sectionTitle}>Opciones</Text>
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.menuItem}
              onPress={() => handleMenuPress(item.title)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.menuIcon,
                  { backgroundColor: item.color + "20" },
                ]}
              >
                <Text style={styles.menuIconText}>{item.icon}</Text>
              </View>
              <Text style={styles.menuText}>{item.title}</Text>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Cerrar sesión */}
        <View style={styles.logoutSection}>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
            activeOpacity={0.8}
          >
            <Text style={styles.logoutText}>Cerrar Sesión</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  safeArea: {
    flex: 1,
    backgroundColor: "#6C5CE7",
  },
  container: {
    flex: 1,
    backgroundColor: "#F8F9FA",
  },
  header: {
    backgroundColor: "#6C5CE7",
    paddingTop: 20,
    paddingBottom: 30,
    paddingHorizontal: 20,
    alignItems: "center",
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  avatarContainer: {
    position: "relative",
    marginBottom: 15,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: "#FFFFFF",
  },
  onlineIndicator: {
    position: "absolute",
    bottom: 5,
    right: 5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#4CAF50",
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  userName: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 5,
  },
  userEmail: {
    fontSize: 16,
    color: "#E8E8E8",
    marginBottom: 10,
  },
  memberInfo: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    paddingHorizontal: 15,
    paddingVertical: 5,
    borderRadius: 15,
  },
  memberText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "500",
  },
  infoSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  infoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
  },
  infoLabel: {
    fontSize: 16,
    color: "#666666",
    fontWeight: "500",
  },
  infoValue: {
    fontSize: 16,
    color: "#333333",
    fontWeight: "600",
  },
  divider: {
    height: 1,
    backgroundColor: "#E0E0E0",
    marginVertical: 5,
  },
  menuSection: {
    paddingHorizontal: 20,
    paddingTop: 25,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333333",
    marginBottom: 15,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingVertical: 15,
    paddingHorizontal: 20,
    marginBottom: 10,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 15,
  },
  menuIconText: {
    fontSize: 18,
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    color: "#333333",
    fontWeight: "500",
  },
  menuArrow: {
    fontSize: 20,
    color: "#CCCCCC",
    fontWeight: "bold",
  },
  logoutSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  logoutButton: {
    backgroundColor: "#FF6B6B",
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#FF6B6B",
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  logoutText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  bottomPadding: {
    height: 30,
  },
});
