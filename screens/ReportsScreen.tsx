import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  RefreshControl,
  Alert,
  Dimensions,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  LineChart,
  BarChart,
  PieChart,
  ProgressChart,
} from 'react-native-chart-kit';

const { width } = Dimensions.get('window');
const chartWidth = width - 40;

// Tipos de datos
interface DailyStats {
  date: string;
  verificaciones: number;
  elementos_bien: number;
  elementos_malo: number;
}

interface ElementStats {
  nombre: string;
  total: number;
  bien: number;
  medio: number;
  malo: number;
  porcentaje_bien: number;
}

interface AreaStats {
  area: string;
  verificaciones: number;
  elementos_problemas: number;
  color: string;
}

// Datos simulados (en producción vendrían de tu API)
const DAILY_DATA: DailyStats[] = [
  { date: '2024-01-01', verificaciones: 45, elementos_bien: 180, elementos_malo: 15 },
  { date: '2024-01-02', verificaciones: 52, elementos_bien: 195, elementos_malo: 25 },
  { date: '2024-01-03', verificaciones: 38, elementos_bien: 145, elementos_malo: 8 },
  { date: '2024-01-04', verificaciones: 61, elementos_bien: 220, elementos_malo: 35 },
  { date: '2024-01-05', verificaciones: 43, elementos_bien: 165, elementos_malo: 12 },
  { date: '2024-01-06', verificaciones: 55, elementos_bien: 210, elementos_malo: 18 },
  { date: '2024-01-07', verificaciones: 67, elementos_bien: 245, elementos_malo: 22 },
];

const ELEMENT_STATS: ElementStats[] = [
  { nombre: 'Casco', total: 150, bien: 142, medio: 6, malo: 2, porcentaje_bien: 94.7 },
  { nombre: 'Guantes', total: 150, bien: 138, medio: 8, malo: 4, porcentaje_bien: 92.0 },
  { nombre: 'Botas', total: 150, bien: 145, medio: 3, malo: 2, porcentaje_bien: 96.7 },
  { nombre: 'Chaleco', total: 150, bien: 135, medio: 12, malo: 3, porcentaje_bien: 90.0 },
  { nombre: 'Gafas', total: 150, bien: 140, medio: 7, malo: 3, porcentaje_bien: 93.3 },
];

const AREA_STATS: AreaStats[] = [
  { area: 'Mantenimiento', verificaciones: 85, elementos_problemas: 12, color: '#FF6B6B' },
  { area: 'Producción', verificaciones: 92, elementos_problemas: 8, color: '#4ECDC4' },
  { area: 'Seguridad', verificaciones: 45, elementos_problemas: 3, color: '#45B7D1' },
  { area: 'Calidad', verificaciones: 38, elementos_problemas: 5, color: '#96CEB4' },
  { area: 'Logística', verificaciones: 52, elementos_problemas: 7, color: '#FFEAA7' },
];

export default function ReportsScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<'dia' | 'semana' | 'mes'>('semana');
  const [animatedValue] = useState(new Animated.Value(0));

  useEffect(() => {
    // Animación de entrada
    Animated.timing(animatedValue, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    // Simular carga de datos
    await new Promise(resolve => setTimeout(resolve, 2000));
    setRefreshing(false);
    Alert.alert('Actualizado', 'Los reportes han sido actualizados');
  };

  const exportReport = () => {
    Alert.alert(
      'Exportar Reporte',
      '¿En qué formato deseas exportar el reporte?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'PDF', onPress: () => Alert.alert('Éxito', 'Reporte PDF generado') },
        { text: 'Excel', onPress: () => Alert.alert('Éxito', 'Reporte Excel generado') },
      ]
    );
  };

  // Configuración de gráficos
  const chartConfig = {
    backgroundColor: '#ffffff',
    backgroundGradientFrom: '#ffffff',
    backgroundGradientTo: '#ffffff',
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(33, 150, 243, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: '6',
      strokeWidth: '2',
      stroke: '#2196F3',
    },
  };

  // Datos para gráficos
  const lineData = {
    labels: DAILY_DATA.map(d => d.date.split('-')[2]),
    datasets: [
      {
        data: DAILY_DATA.map(d => d.verificaciones),
        color: (opacity = 1) => `rgba(33, 150, 243, ${opacity})`,
        strokeWidth: 3,
      },
    ],
  };

  const barData = {
    labels: ELEMENT_STATS.map(e => e.nombre.substring(0, 6)),
    datasets: [
      {
        data: ELEMENT_STATS.map(e => e.porcentaje_bien),
      },
    ],
  };

  const pieData = AREA_STATS.map((area, index) => ({
    name: area.area,
    population: area.verificaciones,
    color: area.color,
    legendFontColor: '#333',
    legendFontSize: 12,
  }));

  const progressData = {
    labels: ['Cumplimiento'],
    data: [0.94], // 94% de cumplimiento general
  };

  // Cálculos estadísticos
  const totalVerificaciones = DAILY_DATA.reduce((sum, day) => sum + day.verificaciones, 0);
  const promedioVerificaciones = Math.round(totalVerificaciones / DAILY_DATA.length);
  const totalElementos = ELEMENT_STATS.reduce((sum, el) => sum + el.total, 0);
  const elementosBien = ELEMENT_STATS.reduce((sum, el) => sum + el.bien, 0);
  const cumplimientoGeneral = Math.round((elementosBien / totalElementos) * 100);

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#2196F3" />
      <LinearGradient colors={['#2196F3', '#21CBF3']} style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Reportes y Estadísticas</Text>
          <Text style={styles.headerSubtitle}>Dashboard de Seguridad EPP</Text>
          
          <TouchableOpacity style={styles.exportButton} onPress={exportReport}>
            <Ionicons name="download-outline" size={20} color="white" />
            <Text style={styles.exportButtonText}>Exportar</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.container}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Selector de período */}
        <View style={styles.periodSelector}>
          {(['dia', 'semana', 'mes'] as const).map((period) => (
            <TouchableOpacity
              key={period}
              style={[
                styles.periodButton,
                selectedPeriod === period && styles.periodButtonActive,
              ]}
              onPress={() => setSelectedPeriod(period)}
            >
              <Text
                style={[
                  styles.periodText,
                  selectedPeriod === period && styles.periodTextActive,
                ]}
              >
                {period.charAt(0).toUpperCase() + period.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tarjetas de resumen */}
        <Animated.View style={[styles.summaryContainer, { opacity: animatedValue }]}>
          <View style={styles.summaryGrid}>
            <LinearGradient colors={['#4CAF50', '#45A049']} style={styles.summaryCard}>
              <Ionicons name="checkmark-circle-outline" size={32} color="white" />
              <Text style={styles.summaryNumber}>{cumplimientoGeneral}%</Text>
              <Text style={styles.summaryLabel}>Cumplimiento</Text>
            </LinearGradient>

            <LinearGradient colors={['#2196F3', '#1976D2']} style={styles.summaryCard}>
              <Ionicons name="shield-checkmark-outline" size={32} color="white" />
              <Text style={styles.summaryNumber}>{totalVerificaciones}</Text>
              <Text style={styles.summaryLabel}>Verificaciones</Text>
            </LinearGradient>

            <LinearGradient colors={['#FF9800', '#F57C00']} style={styles.summaryCard}>
              <Ionicons name="trending-up-outline" size={32} color="white" />
              <Text style={styles.summaryNumber}>{promedioVerificaciones}</Text>
              <Text style={styles.summaryLabel}>Promedio/Día</Text>
            </LinearGradient>

            <LinearGradient colors={['#9C27B0', '#7B1FA2']} style={styles.summaryCard}>
              <Ionicons name="people-outline" size={32} color="white" />
              <Text style={styles.summaryNumber}>247</Text>
              <Text style={styles.summaryLabel}>Trabajadores</Text>
            </LinearGradient>
          </View>
        </Animated.View>

        {/* Gráfico de líneas - Verificaciones por día */}
        <View style={styles.chartContainer}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Verificaciones Diarias</Text>
            <TouchableOpacity>
              <Ionicons name="information-circle-outline" size={20} color="#666" />
            </TouchableOpacity>
          </View>
          <LineChart
            data={lineData}
            width={chartWidth}
            height={200}
            chartConfig={chartConfig}
            style={styles.chart}
            bezier
          />
        </View>



        {/* Gráfico circular - Verificaciones por área */}
        <View style={styles.chartContainer}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Verificaciones por Área</Text>
          </View>
          <PieChart
            data={pieData}
            width={chartWidth}
            height={220}
            chartConfig={chartConfig}
            accessor="population"
            backgroundColor="transparent"
            paddingLeft="15"
            style={styles.chart}
          />
        </View>

        {/* Progreso general */}
        <View style={styles.chartContainer}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Cumplimiento General</Text>
            <Text style={styles.chartSubtitle}>Meta: 95%</Text>
          </View>
          <ProgressChart
            data={progressData}
            width={chartWidth}
            height={200}
            strokeWidth={16}
            radius={80}
            chartConfig={{
              ...chartConfig,
              color: (opacity = 1) => `rgba(76, 175, 80, ${opacity})`,
              fillShadowGradient: '#4CAF50',
              fillShadowGradientOpacity: 1,
            }}
            style={styles.chart}
          />
          <Text style={styles.progressText}>94% Cumplimiento Actual</Text>
        </View>

        {/* Lista de elementos críticos */}
        <View style={styles.criticalSection}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="warning-outline" size={20} color="#FF5722" />
            {' '}Elementos que Requieren Atención
          </Text>
          
          {ELEMENT_STATS
            .filter(el => el.porcentaje_bien < 95)
            .map((elemento, index) => (
              <View key={index} style={styles.criticalCard}>
                <View style={styles.criticalHeader}>
                  <Text style={styles.criticalName}>{elemento.nombre}</Text>
                  <Text style={[
                    styles.criticalPercentage,
                    { color: elemento.porcentaje_bien < 90 ? '#F44336' : '#FF9800' }
                  ]}>
                    {elemento.porcentaje_bien}%
                  </Text>
                </View>
                <View style={styles.criticalDetails}>
                  <Text style={styles.criticalText}>
                    {elemento.malo} elementos en mal estado, {elemento.medio} regulares
                  </Text>
                  <Text style={styles.criticalRecommendation}>
                    💡 Recomendación: Revisar inventario y reemplazar elementos dañados
                  </Text>
                </View>
              </View>
            ))}
        </View>

        {/* Tendencias y alertas */}
        <View style={styles.trendsSection}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="analytics-outline" size={20} color="#2196F3" />
            {' '}Tendencias y Alertas
          </Text>
          
          <View style={styles.trendCard}>
            <View style={styles.trendIcon}>
              <Ionicons name="trending-up" size={24} color="#4CAF50" />
            </View>
            <View style={styles.trendContent}>
              <Text style={styles.trendTitle}>Mejora Continua</Text>
              <Text style={styles.trendText}>
                El cumplimiento ha mejorado un 8% en la última semana
              </Text>
            </View>
          </View>

          <View style={styles.trendCard}>
            <View style={[styles.trendIcon, { backgroundColor: '#FFE0B2' }]}>
              <Ionicons name="alert-circle" size={24} color="#FF9800" />
            </View>
            <View style={styles.trendContent}>
              <Text style={styles.trendTitle}>Atención Requerida</Text>
              <Text style={styles.trendText}>
                Área de Mantenimiento tiene 12 elementos que necesitan reemplazo
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    flex: 1,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    position: 'absolute',
    top: 30,
    left: 0,
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  exportButtonText: {
    color: 'white',
    marginLeft: 6,
    fontWeight: '600',
  },
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  periodSelector: {
    flexDirection: 'row',
    margin: 20,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  periodButtonActive: {
    backgroundColor: '#2196F3',
  },
  periodText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  periodTextActive: {
    color: 'white',
  },
  summaryContainer: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  summaryCard: {
    width: (width - 50) / 2,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  summaryNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 8,
  },
  summaryLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
    textAlign: 'center',
  },
  chartContainer: {
    backgroundColor: 'white',
    margin: 20,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  chartSubtitle: {
    fontSize: 12,
    color: '#666',
  },
  chart: {
    borderRadius: 8,
  },
  progressText: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginTop: 10,
  },
  criticalSection: {
    margin: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  criticalCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#FF5722',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  criticalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  criticalName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  criticalPercentage: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  criticalDetails: {
    gap: 4,
  },
  criticalText: {
    fontSize: 14,
    color: '#666',
  },
  criticalRecommendation: {
    fontSize: 12,
    color: '#FF9800',
    fontStyle: 'italic',
  },
  trendsSection: {
    margin: 20,
  },
  trendCard: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  trendIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E8F5E8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  trendContent: {
    flex: 1,
  },
  trendTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  trendText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  bottomPadding: {
    height: 20,
  },
});