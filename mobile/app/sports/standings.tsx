"use client";

import {
ActivityIndicator,
Pressable,
ScrollView,
StyleSheet,
Text,
View,
} from "react-native";

import { useEffect, useState } from "react";

import { useNavigation } from "@/utils/useNavigation";

import SportsHeader from "@/components/sports/SportsHeader";
import SportsMobileNav from "@/components/sports/SportsMobileNav";
import SportsAd from "@/components/sports/SportsAd";
import LeagueTable from "@/components/sports/LeagueTable";

import { useCompetitions } from "@/hooks/sports/useCompetitions";
import { useStandings } from "@/hooks/sports/useStandings";

export default function SportsStandingsScreen() {
const navigation = useNavigation();

const {
competitions,
loading: competitionsLoading,
error: competitionsError,
refetch: refetchCompetitions,
} = useCompetitions();

const [competitionId, setCompetitionId] =
useState<string>("");

useEffect(() => {
if (
!competitionId &&
competitions.length > 0
) {
setCompetitionId(
String(competitions[0].id)
);
}
}, [competitions, competitionId]);

const {
standings,
competition,
season,
loading: standingsLoading,
error: standingsError,
refetch: refetchStandings,
} = useStandings({
competitionId,
enabled: Boolean(competitionId),
});

const selectedCompetition =
competitions.find(
(item) =>
String(item.id) === competitionId
) ?? null;

const loading =
competitionsLoading || standingsLoading;

return (
<View style={styles.container}>
<SportsHeader />

  <ScrollView
    style={styles.scroll}
    contentContainerStyle={styles.content}
    showsVerticalScrollIndicator={false}
  >
    <View style={styles.titleSection}>
      <Text style={styles.title}>
        Standings
      </Text>

      <Text style={styles.subtitle}>
        Check league tables and competition
        rankings.
      </Text>
    </View>

    <SportsAd />

    {competitionsLoading && (
      <View style={styles.card}>
        <ActivityIndicator size="small" />

        <Text style={styles.loadingText}>
          Loading competitions...
        </Text>
      </View>
    )}

    {!competitionsLoading &&
      competitionsError && (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>
            {competitionsError}
          </Text>

          <Pressable
            onPress={refetchCompetitions}
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>
              Try again
            </Text>
          </Pressable>
        </View>
      )}

    {!competitionsLoading &&
      !competitionsError &&
      competitions.length === 0 && (
        <View style={styles.card}>
          <Text style={styles.emptyTitle}>
            No competitions available
          </Text>

          <Text style={styles.emptyText}>
            There are currently no competitions
            available for standings.
          </Text>

          <Pressable
            onPress={refetchCompetitions}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>
              Refresh
            </Text>
          </Pressable>
        </View>
      )}

    {competitions.length > 0 && (
      <>
        <View style={styles.card}>
          <Text style={styles.label}>
            Competition
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={
              styles.competitionList
            }
          >
            {competitions.map((item) => {
              const id = String(item.id);
              const active =
                id === competitionId;

              return (
                <Pressable
                  key={id}
                  onPress={() =>
                    setCompetitionId(id)
                  }
                  style={[
                    styles.competitionButton,
                    active &&
                      styles.competitionButtonActive,
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.competitionText,
                      active &&
                        styles.competitionTextActive,
                    ]}
                  >
                    {item.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {selectedCompetition && (
          <View style={styles.card}>
            <Text style={styles.competitionName}>
              {competition?.name ??
                selectedCompetition.name}
            </Text>

            <Text style={styles.season}>
              {season
                ? `Season ${season}`
                : "Current standings"}
            </Text>
          </View>
        )}

        {standingsError && (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>
              {standingsError}
            </Text>

            <Pressable
              onPress={refetchStandings}
              style={styles.retryButton}
            >
              <Text style={styles.retryText}>
                Try again
              </Text>
            </Pressable>
          </View>
        )}

        {standingsLoading ? (
          <View style={styles.card}>
            <ActivityIndicator size="small" />

            <Text style={styles.loadingText}>
              Loading standings...
            </Text>
          </View>
        ) : standings.length > 0 ? (
          <LeagueTable standings={standings} />
        ) : (
          !standingsError && (
            <View style={styles.card}>
              <Text style={styles.emptyTitle}>
                No standings available
              </Text>

              <Text style={styles.emptyText}>
                No table data is currently
                available for this competition.
              </Text>
            </View>
          )
        )}
      </>
    )}

    <View style={styles.bottomAd}>
      <SportsAd />
    </View>
  </ScrollView>

  <SportsMobileNav />
</View>

);
}

const styles = StyleSheet.create({
container: {
flex: 1,
backgroundColor: "#f8fafc",
},

scroll: {
flex: 1,
},

content: {
padding: 16,
paddingBottom: 100,
},

titleSection: {
marginBottom: 18,
},

title: {
fontSize: 26,
fontWeight: "700",
color: "#111827",
},

subtitle: {
marginTop: 5,
fontSize: 14,
lineHeight: 20,
color: "#6b7280",
},

card: {
marginTop: 16,
padding: 16,
borderRadius: 14,
backgroundColor: "#ffffff",
borderWidth: 1,
borderColor: "#e5e7eb",
},

label: {
marginBottom: 10,
fontSize: 14,
fontWeight: "600",
color: "#374151",
},

competitionList: {
gap: 8,
paddingRight: 8,
},

competitionButton: {
maxWidth: 180,
paddingHorizontal: 14,
paddingVertical: 10,
borderRadius: 10,
backgroundColor: "#f3f4f6",
},

competitionButtonActive: {
backgroundColor: "#4f46e5",
},

competitionText: {
fontSize: 13,
fontWeight: "600",
color: "#374151",
},

competitionTextActive: {
color: "#ffffff",
},

competitionName: {
fontSize: 19,
fontWeight: "700",
color: "#111827",
},

season: {
marginTop: 4,
fontSize: 13,
color: "#6b7280",
},

loadingText: {
marginTop: 10,
textAlign: "center",
fontSize: 14,
color: "#6b7280",
},

errorCard: {
marginTop: 16,
padding: 16,
borderRadius: 14,
backgroundColor: "#fef2f2",
borderWidth: 1,
borderColor: "#fecaca",
},

errorText: {
fontSize: 14,
color: "#b91c1c",
},

retryButton: {
alignSelf: "flex-start",
marginTop: 12,
paddingHorizontal: 14,
paddingVertical: 9,
borderRadius: 9,
backgroundColor: "#dc2626",
},

retryText: {
fontSize: 13,
fontWeight: "600",
color: "#ffffff",
},

emptyTitle: {
fontSize: 17,
fontWeight: "700",
textAlign: "center",
color: "#111827",
},

emptyText: {
marginTop: 6,
fontSize: 14,
lineHeight: 20,
textAlign: "center",
color: "#6b7280",
},

primaryButton: {
alignSelf: "center",
marginTop: 14,
paddingHorizontal: 16,
paddingVertical: 10,
borderRadius: 9,
backgroundColor: "#4f46e5",
},

primaryButtonText: {
fontSize: 13,
fontWeight: "600",
color: "#ffffff",
},

bottomAd: {
marginTop: 24,
},
});