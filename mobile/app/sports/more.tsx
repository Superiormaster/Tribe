import React from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  ArrowLeft,
  BarChart3,
  CalendarDays,
  ChevronRight,
  Goal,
  Medal,
  Newspaper,
  Radio,
  Trophy,
  Users,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";
import SportsAd from "@/components/sports/SportsAd";

const MORE_ITEMS = [
  {
    label: "Live Scores",
    description: "Follow matches currently in progress.",
    href: "/sports/live",
    icon: Radio,
  },
  {
    label: "Matches",
    description: "Browse fixtures, results and match details.",
    href: "/sports/matches",
    icon: CalendarDays,
  },
  {
    label: "Competitions",
    description: "Explore leagues, tournaments and competitions.",
    href: "/sports/competitions",
    icon: Trophy,
  },
  {
    label: "Teams",
    description: "Find teams and view their latest matches.",
    href: "/sports/teams",
    icon: Users,
  },
  {
    label: "Standings",
    description: "Check league tables and competition rankings.",
    href: "/sports/standings",
    icon: BarChart3,
  },
  {
    label: "Top Scorers",
    description: "See leading goalscorers across competitions.",
    href: "/sports/top-scorers",
    icon: Goal,
  },
  {
    label: "Players",
    description: "Explore player information and statistics.",
    href: "/sports/players",
    icon: Medal,
  },
  {
    label: "Sports News",
    description: "Read the latest sports stories and updates.",
    href: "/sports/news",
    icon: Newspaper,
  },
];

export default function SportsMoreScreen() {
  const navigation = useNavigation();

  const [refreshing, setRefreshing] = React.useState(false);

  const handleRefresh = React.useCallback(async () => {
    setRefreshing(true);

    try {
      // Add sports data refresh here later if needed.
    } finally {
      setRefreshing(false);
    }
  }, []);

  const goBack = () => {
    navigation.navigate("/sports");
  };

  const openItem = (href: string) => {
    navigation.navigate(href);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Back */}
        <Pressable
          onPress={goBack}
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.pressed,
          ]}
        >
          <ArrowLeft size={18} color="#6b7280" />

          <Text style={styles.backText}>
            Back to Sports
          </Text>
        </Pressable>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>
            More Sports
          </Text>

          <Text style={styles.subtitle}>
            Explore more sports features, statistics and information.
          </Text>
        </View>

        <SportsAd />

        {/* Items */}
        <View style={styles.list}>
          {MORE_ITEMS.map((item) => {
            const Icon = item.icon;

            return (
              <Pressable
                key={item.href}
                onPress={() => openItem(item.href)}
                style={({ pressed }) => [
                  styles.card,
                  pressed && styles.cardPressed,
                ]}
              >
                <View style={styles.iconContainer}>
                  <Icon
                    size={21}
                    color="#4f46e5"
                  />
                </View>

                <View style={styles.cardContent}>
                  <Text style={styles.cardTitle}>
                    {item.label}
                  </Text>

                  <Text style={styles.cardDescription}>
                    {item.description}
                  </Text>
                </View>

                <ChevronRight
                  size={20}
                  color="#9ca3af"
                />
              </Pressable>
            );
          })}
        </View>

        <View style={styles.bottomAd}>
          <SportsAd />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },

  content: {
    padding: 16,
    paddingBottom: 40,
  },

  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    paddingVertical: 8,
    marginBottom: 14,
  },

  pressed: {
    opacity: 0.65,
  },

  backText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6b7280",
  },

  header: {
    marginBottom: 20,
  },

  title: {
    fontSize: 25,
    fontWeight: "800",
    color: "#111827",
  },

  subtitle: {
    marginTop: 5,
    fontSize: 14,
    lineHeight: 21,
    color: "#6b7280",
  },

  list: {
    marginTop: 20,
    gap: 12,
  },

  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },

  cardPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.99 }],
  },

  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eef2ff",
    marginRight: 14,
  },

  cardContent: {
    flex: 1,
  },

  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },

  cardDescription: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 18,
    color: "#6b7280",
  },

  bottomAd: {
    marginTop: 28,
  },
});