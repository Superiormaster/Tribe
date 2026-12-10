import {
  CameraView,
  useCameraPermissions,
} from "expo-camera";

import {
  Camera,
  X,
  Send,
  RotateCcw,
  RefreshCw,
} from "lucide-react-native";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Alert,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";

type NativeCameraFile = {
  uri: string;
  name: string;
  type: string;
  size: number;
};

type Props = {
  onClose: () => void;
  onCapture: (file: NativeCameraFile) => void;
};

export default function CameraCaptureModal({
  onClose,
  onCapture,
}: Props) {
  const cameraRef = useRef<CameraView | null>(null);

  const [permission, requestPermission] =
    useCameraPermissions();

  const [facing, setFacing] =
    useState<"back" | "front">("back");

  const [preview, setPreview] =
    useState<string | null>(null);

  const [cameraReady, setCameraReady] =
    useState(false);

  const [capturing, setCapturing] =
    useState(false);

  useEffect(() => {
    if (permission && !permission.granted) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  const takePhoto = async () => {
    if (
      !cameraRef.current ||
      !cameraReady ||
      capturing
    ) {
      return;
    }

    try {
      setCapturing(true);

      const photo =
        await cameraRef.current.takePictureAsync({
          quality: 0.9,
          skipProcessing: false,
        });

      if (!photo?.uri) {
        throw new Error("Camera did not return a photo.");
      }

      setPreview(photo.uri);
    } catch (error) {
      console.error("Camera capture failed:", error);

      Alert.alert(
        "Camera Error",
        "Unable to capture the photo. Please try again."
      );
    } finally {
      setCapturing(false);
    }
  };

  const switchCamera = () => {
    setFacing((current) =>
      current === "back" ? "front" : "back"
    );
  };

  const retakePhoto = () => {
    setPreview(null);
    setCameraReady(false);
  };

  const sendPhoto = () => {
    if (!preview) return;

    const file: NativeCameraFile = {
      uri: preview,
      name: `camera-${Date.now()}.jpg`,
      type: "image/jpeg",
      size: 0,
    };

    onCapture(file);
  };

  if (!permission) {
    return (
      <View className="flex-1 items-center justify-center bg-black">
        <Text className="text-white">
          Requesting camera permission...
        </Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View className="flex-1 items-center justify-center bg-black px-6">
        <Camera size={48} color="#ffffff" />

        <Text className="mt-4 text-center text-lg font-semibold text-white">
          Camera permission is required
        </Text>

        <Text className="mt-2 text-center text-gray-400">
          Allow Tribe to access your camera.
        </Text>

        <Pressable
          onPress={requestPermission}
          className="mt-6 rounded-xl bg-indigo-600 px-6 py-3"
        >
          <Text className="font-semibold text-white">
            Allow Camera
          </Text>
        </Pressable>

        <Pressable
          onPress={onClose}
          className="mt-3 px-6 py-3"
        >
          <Text className="text-gray-300">
            Cancel
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-black">

      {/* CAMERA / PREVIEW */}
      <View className="absolute inset-0">
        {!preview ? (
          <CameraView
            ref={cameraRef}
            style={{ flex: 1 }}
            facing={facing}
            mode="picture"
            onCameraReady={() => {
              console.log("Camera ready:", facing);
              setCameraReady(true);
            }}
            onMountError={(error) => {
              console.error("Camera mount error:", error);
              setCameraReady(false);
            }}
          />
        ) : (
          <Image
            source={{ uri: preview }}
            style={{
              width: "100%",
              height: "100%",
            }}
            resizeMode="contain"
          />
        )}
      </View>

      {/* TOP CONTROLS */}
      <View className="absolute left-0 right-0 top-0 z-20 flex-row items-center justify-between px-5 pt-12">

        <Pressable
          onPress={onClose}
          className="h-12 w-12 items-center justify-center rounded-full bg-black/40"
          hitSlop={10}
        >
          <X size={26} color="#ffffff" />
        </Pressable>

        {!preview && (
          <Pressable
            onPress={switchCamera}
            disabled={capturing}
            className="h-12 w-12 items-center justify-center rounded-full bg-black/40"
          >
            <RefreshCw
              size={24}
              color="#ffffff"
            />
          </Pressable>
        )}
      </View>

      {/* BOTTOM CONTROLS */}
      <View className="absolute bottom-0 left-0 right-0 z-20 flex-row items-center justify-center gap-10 bg-black/30 px-6 pb-10 pt-8">

        {!preview ? (
          <Pressable
            onPress={takePhoto}
            disabled={!cameraReady || capturing}
            className={`h-20 w-20 items-center justify-center rounded-full border-4 border-white ${
              !cameraReady || capturing
                ? "opacity-50"
                : ""
            }`}
          >
            <View className="h-14 w-14 rounded-full bg-white" />
          </Pressable>
        ) : (
          <>
            <Pressable
              onPress={retakePhoto}
              className="h-14 w-14 items-center justify-center rounded-full bg-white/20"
            >
              <RotateCcw
                size={24}
                color="#ffffff"
              />
            </Pressable>

            <Pressable
              onPress={sendPhoto}
              className="h-16 w-16 items-center justify-center rounded-full bg-indigo-600"
            >
              <Send
                size={26}
                color="#ffffff"
              />
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}