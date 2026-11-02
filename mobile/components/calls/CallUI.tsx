import React from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  Phone,
  PhoneOff,
  Radio,
  Wifi,
  WifiOff,
} from "lucide-react-native";

import type { CallState } from "@/lib/calls/callStore";

interface CallUIProps {
  callState: CallState;
  onAccept: () => void;
  onReject: () => void;
}

export default function CallUI({
  callState,
  onAccept,
  onReject,
}: CallUIProps) {
  if (callState === "idle") return null;

  const isRinging = callState === "ringing";
  const isConnecting = callState === "connecting";
  const isConnected = callState === "connected";
  const isReconnecting = callState === "reconnecting";

  return (
    <Modal
      visible={callState !== "idle"}
      transparent
      animationType={isRinging ? "slide" : "fade"}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={isRinging ? onReject : undefined}
    >
      <View style={styles.overlay}>
        {/* Incoming call */}
        {isRinging && (
          <View style={styles.content}>
            <View style={styles.avatarCircle}>
              <Phone size={42} color="#22c55e" />
            </View>

            <Text style={styles.title}>Incoming Call</Text>

            <View style={styles.statusRow}>
              <View style={styles.pulseDot} />
              <Text style={styles.statusText}>
                Someone is calling you
              </Text>
            </View>

            <View style={styles.actions}>
              <View style={styles.actionContainer}>
                <Pressable
                  onPress={onReject}
                  accessibilityRole="button"
                  accessibilityLabel="Reject call"
                  android_ripple={{ color: "rgba(255,255,255,0.15)" }}
                  style={({ pressed }) => [
                    styles.callButton,
                    styles.rejectButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <PhoneOff size={28} color="#fff" />
                </Pressable>

                <Text style={styles.actionLabel}>Reject</Text>
              </View>

              <View style={styles.actionContainer}>
                <Pressable
                  onPress={onAccept}
                  accessibilityRole="button"
                  accessibilityLabel="Accept call"
                  android_ripple={{ color: "rgba(255,255,255,0.15)" }}
                  style={({ pressed }) => [
                    styles.callButton,
                    styles.acceptButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Phone size={28} color="#fff" />
                </Pressable>

                <Text style={styles.actionLabel}>Accept</Text>
              </View>
            </View>
          </View>
        )}

        {/* Connecting */}
        {isConnecting && (
          <View style={styles.content}>
            <View style={styles.avatarCircle}>
              <Wifi size={38} color="#60a5fa" />
            </View>

            <Text style={styles.title}>Connecting...</Text>

            <Text style={styles.statusText}>
              Establishing a secure call connection
            </Text>

            <Pressable
              onPress={onReject}
              accessibilityRole="button"
              accessibilityLabel="Cancel call"
              style={({ pressed }) => [
                styles.cancelButton,
                pressed && styles.pressed,
              ]}
            >
              <PhoneOff size={20} color="#fff" />
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        )}

        {/* Connected */}
        {isConnected && (
          <View style={styles.content}>
            <View style={styles.connectedCircle}>
              <Radio size={40} color="#22c55e" />
            </View>

            <Text style={styles.title}>Live Call Active</Text>

            <View style={styles.liveRow}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>Connected</Text>
            </View>

            <Pressable
              onPress={onReject}
              accessibilityRole="button"
              accessibilityLabel="End call"
              style={({ pressed }) => [
                styles.endCallButton,
                pressed && styles.pressed,
              ]}
            >
              <PhoneOff size={24} color="#fff" />
              <Text style={styles.endCallText}>End Call</Text>
            </Pressable>
          </View>
        )}

        {/* Reconnecting */}
        {isReconnecting && (
          <View style={styles.content}>
            <View style={styles.avatarCircle}>
              <WifiOff size={38} color="#facc15" />
            </View>

            <Text style={styles.title}>Reconnecting...</Text>

            <Text style={styles.statusText}>
              Your connection was interrupted.
            </Text>

            <Text style={styles.secondaryText}>
              Trying to restore the call.
            </Text>

            <Pressable
              onPress={onReject}
              accessibilityRole="button"
              accessibilityLabel="End call"
              style={({ pressed }) => [
                styles.cancelButton,
                pressed && styles.pressed,
              ]}
            >
              <PhoneOff size={20} color="#fff" />
              <Text style={styles.cancelText}>End Call</Text>
            </Pressable>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.94)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },

  content: {
    width: "100%",
    maxWidth: 420,
    alignItems: "center",
    justifyContent: "center",
  },

  avatarCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(34, 197, 94, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.25)",
    marginBottom: 28,
  },

  connectedCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(34, 197, 94, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(34, 197, 94, 0.35)",
    marginBottom: 28,
  },

  title: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 12,
  },

  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  statusText: {
    color: "#d1d5db",
    fontSize: 16,
    textAlign: "center",
    lineHeight: 24,
  },

  secondaryText: {
    color: "#9ca3af",
    fontSize: 14,
    textAlign: "center",
    marginTop: 6,
  },

  pulseDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#22c55e",
  },

  liveRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 36,
  },

  liveDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#ef4444",
  },

  liveText: {
    color: "#22c55e",
    fontSize: 16,
    fontWeight: "600",
  },

  actions: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "flex-start",
    gap: 56,
    marginTop: 44,
  },

  actionContainer: {
    alignItems: "center",
  },

  callButton: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
  },

  rejectButton: {
    backgroundColor: "#ef4444",
  },

  acceptButton: {
    backgroundColor: "#22c55e",
  },

  actionLabel: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    marginTop: 10,
  },

  cancelButton: {
    marginTop: 36,
    minWidth: 150,
    height: 52,
    paddingHorizontal: 22,
    borderRadius: 26,
    backgroundColor: "#374151",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  cancelText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },

  endCallButton: {
    minWidth: 160,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#ef4444",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  endCallText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "700",
  },

  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.97 }],
  },
});