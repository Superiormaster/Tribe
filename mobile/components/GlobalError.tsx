import React, {
  Component,
  ErrorInfo,
  ReactNode,
} from "react";

import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ScrollView,
} from "react-native";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class GlobalError extends Component<
  Props,
  State
> {

  state: State = {
    hasError: false,
    error: null,
  };

  static getDerivedStateFromError(
    error: Error
  ): State {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(
    error: Error,
    errorInfo: ErrorInfo
  ) {

    const diagnostic = {
      error_type: "REACT_ERROR",

      message: error.message || "React rendering error",

      stack_trace: [
        error.stack || "",
        errorInfo.componentStack || "",
      ].join("\n\n").slice(0, 12000),

      is_fatal: true,

      extra_data: {
        source: "REACT_ERROR_BOUNDARY",
        component: "GlobalError",
      },

      timestamp: new Date().toISOString(),
    };

    console.error(
      "[GLOBAL REACT CRASH]",
      JSON.stringify(diagnostic, null, 2)
    );

    // Send the error to the central diagnostics system.
    try {
      const reporter = (
        globalThis as any
      ).__tribeReportDiagnostic;

      if (typeof reporter === "function") {
        Promise.resolve(
          reporter(diagnostic)
        ).catch((reportError) => {
          console.error(
            "[Diagnostics] React error reporting failed:",
            reportError
          );
        });
      }
    } catch (reportError) {
      // Never let diagnostics interfere with error recovery.
      console.error(
        "[Diagnostics] Reporting exception:",
        reportError
      );
    }
  }

  handleReset = () => {

    this.setState({
      hasError: false,
      error: null,
    });

  };

  render() {

    if (this.state.hasError) {

      return (
        <View style={styles.container}>

          <Text style={styles.title}>
            Something went wrong
          </Text>

          <Text style={styles.message}>
            Tribe encountered an unexpected error.
            Please try again.
          </Text>

          <ScrollView style={styles.errorBox}>

            <Text selectable style={styles.errorText}>
              {this.state.error?.message}
            </Text>

            <Text selectable style={styles.stack}>
              {this.state.error?.stack}
            </Text>

          </ScrollView>

          <TouchableOpacity
            style={styles.button}
            onPress={this.handleReset}
            activeOpacity={0.8}
          >

            <Text style={styles.buttonText}>
              Try Again
            </Text>

          </TouchableOpacity>

        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#F9FAFB",
  },

  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#374151",
    textAlign: "center",
  },

  message: {
    marginVertical: 16,
    color: "#6B7280",
    textAlign: "center",
  },

  errorBox: {
    maxHeight: 250,
    marginBottom: 20,
    padding: 12,
    backgroundColor: "#FEE2E2",
    borderRadius: 8,
  },

  errorText: {
    color: "#991B1B",
    fontWeight: "700",
  },

  stack: {
    marginTop: 8,
    fontSize: 11,
    color: "#7F1D1D",
  },

  button: {
    padding: 14,
    borderRadius: 8,
    backgroundColor: "#4F46E5",
  },

  buttonText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontWeight: "600",
  },

});