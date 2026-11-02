import {
  useState,
  useEffect,
  useContext,
} from "react";

import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import * as ImagePicker from "expo-image-picker";

import { useNavigation } from "@/utils/useNavigation";
import { apiRequest } from "@/utils/api";
import Skeleton from "@/components/Skeleton";
import { UserContext } from "@/components/UserContext";
import { uploadProfileMedia } from "@/utils/r2";
import { normalizeWebsite } from "@/utils/normalizeWebsite";

type NativeImageAsset = {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  fileSize?: number;
  width?: number;
  height?: number;
};

type DropdownOption = {
  label: string;
  value: string;
};

function Dropdown({
  value,
  placeholder,
  options,
  onChange,
}: {
  value: string;
  placeholder: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
}) {
  const [visible, setVisible] =
    useState(false);

  const selected =
    options.find(
      (option) =>
        option.value === value,
    );

  return (
    <>
      <Pressable
        onPress={() =>
          setVisible(true)
        }
        className="w-full rounded-lg border border-gray-300 bg-gray-100 px-4 py-3 dark:border-gray-700 dark:bg-gray-800"
      >
        <Text
          className={
            selected
              ? "text-gray-900 dark:text-gray-100"
              : "text-gray-400 dark:text-gray-500"
          }
        >
          {selected?.label ||
            placeholder}
        </Text>
      </Pressable>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() =>
          setVisible(false)
        }
      >
        <Pressable
          onPress={() =>
            setVisible(false)
          }
          className="flex-1 justify-center bg-black/50 px-6"
        >
          <Pressable
            onPress={() => {}}
            className="max-h-[75%] overflow-hidden rounded-2xl bg-white dark:bg-gray-900"
          >
            <Text className="border-b border-gray-200 px-5 py-4 text-lg font-semibold text-gray-900 dark:border-gray-800 dark:text-white">
              {placeholder}
            </Text>

            <ScrollView>
              {options.map((option) => (
                <Pressable
                  key={option.value}
                  onPress={() => {
                    onChange(
                      option.value,
                    );
                    setVisible(false);
                  }}
                  className={`border-b border-gray-100 px-5 py-4 dark:border-gray-800 ${
                    option.value === value
                      ? "bg-indigo-50 dark:bg-indigo-900/30"
                      : ""
                  }`}
                >
                  <Text
                    className={`${
                      option.value ===
                      value
                        ? "font-semibold text-indigo-600"
                        : "text-gray-800 dark:text-gray-200"
                    }`}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Pressable
              onPress={() =>
                setVisible(false)
              }
              className="items-center border-t border-gray-200 px-5 py-4 dark:border-gray-800"
            >
              <Text className="font-semibold text-gray-500">
                Cancel
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

function FormInput({
  placeholder,
  value,
  onChangeText,
  keyboardType,
  autoCapitalize = "sentences",
  secureTextEntry = false,
  maxLength,
}: {
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: "default" | "email-address" | "url";
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  secureTextEntry?: boolean;
  maxLength?: number;
}) {
  return (
    <TextInput
      placeholder={placeholder}
      placeholderTextColor="#9ca3af"
      value={value}
      onChangeText={onChangeText}
      keyboardType={keyboardType}
      autoCapitalize={autoCapitalize}
      secureTextEntry={secureTextEntry}
      maxLength={maxLength}
      className="w-full rounded-lg border border-gray-300 bg-gray-100 px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
    />
  );
}

export default function EditProfile() {
  const { push } = useNavigation();

  const userContext =
    useContext(UserContext);

  const user = userContext?.user;
  const setUser = userContext?.setUser;

  // -----------------------------
  // PROFILE STATES
  // -----------------------------

  const [username, setUsername] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [fullName, setFullName] =
    useState("");

  const [bio, setBio] =
    useState("");

  const [country, setCountry] =
    useState("");

  const [city, setCity] =
    useState("");

  const [website, setWebsite] =
    useState("");

  const [whatDoYouDo, setWhatDoYouDo] =
    useState("");

  const [gender, setGender] =
    useState("");

  const [day, setDay] =
    useState("");

  const [month, setMonth] =
    useState("");

  const [year, setYear] =
    useState("");

  const [interests, setInterests] =
    useState<string[]>([]);

  // -----------------------------
  // MEDIA STATES
  // -----------------------------

  const [avatar, setAvatar] =
    useState<NativeImageAsset | null>(
      null,
    );

  const [cover, setCover] =
    useState<NativeImageAsset | null>(
      null,
    );

  const [avatarUrl, setAvatarUrl] =
    useState("");

  const [coverUrl, setCoverUrl] =
    useState("");

  const [avatarAssetId, setAvatarAssetId] =
    useState<string | null>(null);

  const [coverAssetId, setCoverAssetId] =
    useState<string | null>(null);

  const [preview, setPreview] =
    useState<string | null>(null);

  const [coverPreview, setCoverPreview] =
    useState<string | null>(null);

  // -----------------------------
  // UPLOAD STATES
  // -----------------------------

  const [
    avatarUploading,
    setAvatarUploading,
  ] = useState(false);

  const [
    coverUploading,
    setCoverUploading,
  ] = useState(false);

  const [
    avatarProgress,
    setAvatarProgress,
  ] = useState(0);

  const [
    coverProgress,
    setCoverProgress,
  ] = useState(0);

  // -----------------------------
  // GENERAL STATES
  // -----------------------------

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  // -----------------------------
  // FETCH PROFILE
  // -----------------------------

  useEffect(() => {
    const fetchProfile =
      async () => {
        try {
          const profile =
            await apiRequest(
              "api/users/me/",
            );

          setUsername(
            profile.username || "",
          );

          setEmail(
            profile.email || "",
          );

          setFullName(
            profile.full_name || "",
          );

          setBio(profile.bio || "");

          setCountry(
            profile.country || "",
          );

          setCity(profile.city || "");

          setWebsite(
            profile.website || "",
          );

          setWhatDoYouDo(
            profile.what_do_you_do ||
              "",
          );

          setGender(
            profile.gender || "",
          );

          if (profile.date_of_birth) {
            const [y, m, d] =
              profile.date_of_birth.split(
                "-",
              );

            setYear(y);
            setMonth(m);
            setDay(d);
          }

          if (profile.avatar) {
            setAvatarUrl(
              profile.avatar,
            );

            setPreview(
              profile.avatar,
            );
          }

          if (profile.cover_photo) {
            setCoverUrl(
              profile.cover_photo,
            );

            setCoverPreview(
              profile.cover_photo,
            );
          }

          setAvatarAssetId(
            profile.avatar_asset_id ||
              null,
          );

          setCoverAssetId(
            profile.cover_asset_id ||
              null,
          );

          if (profile.interests) {
            setInterests(
              profile.interests,
            );
          }
        } catch (err) {
          console.error(
            "Failed to load profile:",
            err,
          );

          setError(
            "Failed to load profile",
          );
        } finally {
          setLoading(false);
        }
      };

    fetchProfile();
  }, []);

  // -----------------------------
  // PICK IMAGE
  // -----------------------------

  const pickImage =
    async (
      mediaType: "avatar" | "cover",
    ) => {
      try {
        setError("");

        const permission =
          await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
          setError(
            "Permission to access your photos is required.",
          );
          return;
        }

        const result =
          await ImagePicker.launchImageLibraryAsync(
            {
              mediaTypes: [
                "images",
              ],
              allowsEditing:
                mediaType === "avatar",
              aspect:
                mediaType === "avatar"
                  ? [1, 1]
                  : [16, 9],
              quality: 0.9,
            },
          );

        if (
          result.canceled ||
          !result.assets?.[0]
        ) {
          return;
        }

        const asset =
          result.assets[0];

        const nativeAsset: NativeImageAsset =
          {
            uri: asset.uri,
            fileName:
              asset.fileName,
            mimeType:
              asset.mimeType,
            fileSize:
              asset.fileSize,
            width: asset.width,
            height: asset.height,
          };

        if (
          mediaType === "avatar"
        ) {
          await handleAvatarChange(
            nativeAsset,
          );
        } else {
          await handleCoverChange(
            nativeAsset,
          );
        }
      } catch (err) {
        console.error(
          "Image picker failed:",
          err,
        );

        setError(
          "Failed to select image.",
        );
      }
    };

  // -----------------------------
  // AVATAR UPLOAD
  // -----------------------------

  const handleAvatarChange =
    async (
      file: NativeImageAsset,
    ) => {
      if (!file?.uri) return;

      setError("");

      setAvatar(file);
      setPreview(file.uri);

      try {
        setAvatarUploading(true);
        setAvatarProgress(0);

        const completed =
          await uploadProfileMedia({
            file: file as any,
            mediaType: "avatar",
            onProgress:
              setAvatarProgress,
          });

        if (
          !completed?.original_url
        ) {
          throw new Error(
            "Avatar upload did not return a URL.",
          );
        }

        const uploadedUrl =
          completed.original_url;

        console.log(
          "AVATAR UPLOAD SUCCESS:",
          uploadedUrl,
        );

        setAvatarUrl(
          uploadedUrl,
        );

        setAvatarAssetId(
          completed.media_id,
        );

        setAvatarProgress(100);
      } catch (err) {
        console.error(
          "Avatar upload failed:",
          err,
        );

        setAvatar(null);
        setAvatarUrl("");

        if (user?.avatar) {
          setPreview(user.avatar);
          setAvatarUrl(
            user.avatar,
          );
        } else {
          setPreview(null);
        }

        setError(
          err instanceof Error
            ? err.message
            : "Failed to upload profile picture.",
        );
      } finally {
        setAvatarUploading(false);
      }
    };

  // -----------------------------
  // COVER UPLOAD
  // -----------------------------

  const handleCoverChange =
    async (
      file: NativeImageAsset,
    ) => {
      if (!file?.uri) return;

      setError("");

      setCover(file);
      setCoverPreview(file.uri);

      try {
        setCoverUploading(true);
        setCoverProgress(0);

        const completed =
          await uploadProfileMedia({
            file: file as any,
            mediaType: "cover",
            onProgress:
              setCoverProgress,
          });

        if (
          !completed?.original_url
        ) {
          throw new Error(
            "Cover upload did not return a URL.",
          );
        }

        const uploadedUrl =
          completed.original_url;

        console.log(
          "COVER UPLOAD SUCCESS:",
          uploadedUrl,
        );

        setCoverUrl(
          uploadedUrl,
        );

        setCoverAssetId(
          completed.media_id,
        );

        setCoverProgress(100);
      } catch (err) {
        console.error(
          "Cover upload failed:",
          err,
        );

        setCover(null);
        setCoverUrl("");

        if (user?.cover_photo) {
          setCoverPreview(
            user.cover_photo,
          );

          setCoverUrl(
            user.cover_photo,
          );
        } else {
          setCoverPreview(null);
        }

        setError(
          err instanceof Error
            ? err.message
            : "Failed to upload cover photo.",
        );
      } finally {
        setCoverUploading(false);
      }
    };

  // -----------------------------
  // SAVE PROFILE
  // -----------------------------

  const handleSave =
    async () => {
      setError("");

      if (!username.trim()) {
        setError(
          "Username is required",
        );
        return;
      }

      if (!email.trim()) {
        setError(
          "Email is required",
        );
        return;
      }

      if (
        avatarUploading ||
        coverUploading
      ) {
        setError(
          "Please wait for image upload to finish.",
        );
        return;
      }

      setSaving(true);

      try {
        const formData: any = {
          username:
            username.trim(),
          email: email.trim(),
          full_name:
            fullName.trim(),
          bio,
          country,
          city,
          website:
            normalizeWebsite(
              website,
            ),
          what_do_you_do:
            whatDoYouDo.trim(),
          gender,
          interests,
        };

        if (
          year &&
          month &&
          day
        ) {
          formData.date_of_birth =
            `${year}-${String(
              month,
            ).padStart(
              2,
              "0",
            )}-${String(
              day,
            ).padStart(
              2,
              "0",
            )}`;
        }

        if (avatarUrl) {
          formData.avatar =
            avatarUrl;
        }

        if (coverUrl) {
          formData.cover_photo =
            coverUrl;
        }

        console.log(
          "FINAL PROFILE DATA BEING SENT TO DJANGO:",
          formData,
        );

        const updatedUser =
          await apiRequest(
            "api/users/me/",
            {
              method: "PATCH",
              data: formData,
            },
          );

        console.log(
          "DJANGO PROFILE RESPONSE:",
          updatedUser,
        );

        if (setUser) {
          setUser(
            (prev: any) => ({
              ...prev,
              ...updatedUser,

              username:
                updatedUser?.username ??
                username,

              full_name:
                updatedUser?.full_name ??
                fullName,

              email:
                updatedUser?.email ??
                email,

              bio:
                updatedUser?.bio ??
                bio,

              country:
                updatedUser?.country ??
                country,

              city:
                updatedUser?.city ??
                city,

              website:
                updatedUser?.website ??
                normalizeWebsite(
                  website,
                ),

              what_do_you_do:
                updatedUser?.what_do_you_do ??
                whatDoYouDo,

              gender:
                updatedUser?.gender ??
                gender,

              avatar:
                updatedUser?.avatar ??
                avatarUrl ??
                prev.avatar,

              cover_photo:
                updatedUser?.cover_photo ??
                coverUrl ??
                prev.cover_photo,
            }),
          );
        }

        push(
          `/main/profile/${username}`,
        );
      } catch (err: any) {
        console.error(
          "Profile save failed:",
          err,
        );

        console.error(
          "Profile save response:",
          err?.response?.data,
        );

        if (
          err?.message ===
          "Failed to fetch"
        ) {
          setError(
            "Network error. Please check your internet connection and try again.",
          );
        } else {
          setError(
            err?.response?.data
              ?.detail ||
              err?.response?.data
                ?.message ||
              err?.message ||
              "Something went wrong.",
          );
        }
      } finally {
        setSaving(false);
      }
    };

  // -----------------------------
  // SUGGESTIONS
  // -----------------------------

  const suggestions = [
    "Student",
    "Software Engineer",
    "Content Creator",
    "Business Owner",
    "Entrepreneur",
    "Football Writer",
    "Teacher",
    "Nurse",
    "Photographer",
    "Artist",
  ];

  // -----------------------------
  // LOADING
  // -----------------------------

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Skeleton
          onComplete={() =>
            setLoading(false)
          }
        />
      </View>
    );
  }

  // -----------------------------
  // OPTIONS
  // -----------------------------

  const dayOptions: DropdownOption[] =
    [
      {
        label: "Day",
        value: "",
      },
      ...Array.from(
        { length: 31 },
        (_, i) => ({
          label: String(i + 1),
          value: String(i + 1),
        }),
      ),
    ];

  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const monthOptions: DropdownOption[] =
    [
      {
        label: "Month",
        value: "",
      },
      ...monthNames.map(
        (name, index) => ({
          label: name,
          value: String(index + 1),
        }),
      ),
    ];

  const currentYear =
    new Date().getFullYear();

  const yearOptions: DropdownOption[] =
    [
      {
        label: "Year",
        value: "",
      },
      ...Array.from(
        { length: 100 },
        (_, i) => {
          const y =
            currentYear - i;

          return {
            label: String(y),
            value: String(y),
          };
        },
      ),
    ];

  const genderOptions: DropdownOption[] =
    [
      {
        label: "Select Gender",
        value: "",
      },
      {
        label: "Male",
        value: "male",
      },
      {
        label: "Female",
        value: "female",
      },
      {
        label: "Other",
        value: "other",
      },
      {
        label: "Prefer not to say",
        value: "prefer_not",
      },
    ];

  // -----------------------------
  // UI
  // -----------------------------

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 80,
          paddingBottom: 50,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={
          false
        }
      >
        <View className="w-full max-w-md self-center rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-900">
          {/* HEADER */}

          <Text className="mb-6 text-center text-3xl font-bold text-gray-900 dark:text-gray-100">
            Edit Your Profile
          </Text>

          {/* ERROR */}

          {error && (
            <View className="mb-6 rounded-lg bg-red-100 px-3 py-2 dark:bg-red-900/30">
              <Text className="text-center text-sm text-red-600 dark:text-red-400">
                {error}
              </Text>
            </View>
          )}

          {/* COVER */}

          <View className="mb-6">
            <Text className="font-medium text-gray-700 dark:text-gray-300">
              Cover Photo
            </Text>

            <Pressable
              onPress={() =>
                pickImage("cover")
              }
              disabled={
                coverUploading
              }
              className="relative mt-2 h-40 w-full overflow-hidden rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 active:border-indigo-500"
            >
              {coverPreview ? (
                <Image
                  source={{
                    uri: coverPreview,
                  }}
                  className="h-full w-full"
                  resizeMode="cover"
                />
              ) : (
                <View className="flex-1 items-center justify-center">
                  <Text className="text-sm text-gray-400 dark:text-gray-500">
                    Tap to upload
                  </Text>
                </View>
              )}

              {coverUploading && (
                <View className="absolute inset-0 items-center justify-center bg-black/50">
                  <Text className="text-sm font-semibold text-white">
                    Uploading...
                  </Text>

                  <Text className="mt-1 text-xs text-white">
                    {coverProgress}%
                  </Text>
                </View>
              )}
            </Pressable>

            {coverUploading && (
              <View className="mt-2 h-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                <View
                  className="h-full bg-indigo-600"
                  style={{
                    width: `${coverProgress}%`,
                  }}
                />
              </View>
            )}
          </View>

          {/* AVATAR */}

          <View className="mb-6 items-center">
            <Text className="mb-2 font-medium text-gray-700 dark:text-gray-300">
              Profile Picture
            </Text>

            <Pressable
              onPress={() =>
                pickImage("avatar")
              }
              disabled={
                avatarUploading
              }
              className="relative h-32 w-32 overflow-hidden rounded-full border-2 border-dashed border-gray-300 dark:border-gray-600 active:border-indigo-500"
            >
              {preview ? (
                <Image
                  source={{
                    uri: preview,
                  }}
                  className="h-full w-full rounded-full"
                  resizeMode="cover"
                />
              ) : (
                <View className="flex-1 items-center justify-center">
                  <Text className="px-3 text-center text-sm text-gray-400 dark:text-gray-500">
                    Tap to upload
                  </Text>
                </View>
              )}

              {avatarUploading && (
                <View className="absolute inset-0 items-center justify-center rounded-full bg-black/50">
                  <Text className="text-sm font-semibold text-white">
                    {avatarProgress}%
                  </Text>
                </View>
              )}
            </Pressable>

            {avatarUploading && (
              <View className="mt-2 h-1 w-32 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                <View
                  className="h-full bg-indigo-600"
                  style={{
                    width: `${avatarProgress}%`,
                  }}
                />
              </View>
            )}
          </View>

          {/* USERNAME / NAME / EMAIL */}

          <View className="mb-6 gap-2">
            <FormInput
              placeholder="Username"
              value={username}
              onChangeText={
                setUsername
              }
              autoCapitalize="none"
            />

            <FormInput
              placeholder="Full Name"
              value={fullName}
              onChangeText={
                setFullName
              }
            />

            <FormInput
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          {/* DATE OF BIRTH */}

          <View className="mb-6">
            <Text className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              Date of Birth
            </Text>

            <View className="flex-row gap-2">
              <View className="flex-1">
                <Dropdown
                  value={day}
                  placeholder="Day"
                  options={
                    dayOptions
                  }
                  onChange={setDay}
                />
              </View>

              <View className="flex-1">
                <Dropdown
                  value={month}
                  placeholder="Month"
                  options={
                    monthOptions
                  }
                  onChange={setMonth}
                />
              </View>

              <View className="flex-1">
                <Dropdown
                  value={year}
                  placeholder="Year"
                  options={
                    yearOptions
                  }
                  onChange={setYear}
                />
              </View>
            </View>
          </View>

          {/* GENDER */}

          <View className="mb-6">
            <Dropdown
              value={gender}
              placeholder="Select Gender"
              options={
                genderOptions
              }
              onChange={setGender}
            />
          </View>

          {/* BIO */}

          <TextInput
            placeholder="Bio"
            placeholderTextColor="#9ca3af"
            value={bio}
            onChangeText={setBio}
            multiline
            textAlignVertical="top"
            className="mb-6 min-h-[110px] w-full rounded-lg border border-gray-300 bg-gray-100 px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          />

          {/* COUNTRY / CITY */}

          <View className="mb-6 flex-row gap-4">
            <View className="flex-1">
              <FormInput
                placeholder="Country"
                value={country}
                onChangeText={
                  setCountry
                }
              />
            </View>

            <View className="flex-1">
              <FormInput
                placeholder="City"
                value={city}
                onChangeText={setCity}
              />
            </View>
          </View>

          {/* WEBSITE */}

          <View className="mb-6">
            <FormInput
              placeholder="Website"
              value={website}
              onChangeText={
                setWebsite
              }
              keyboardType="url"
              autoCapitalize="none"
            />
          </View>

          {/* WHAT DO YOU DO */}

          <View className="mb-6">
            <Text className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
              What do you do?{" "}
              <Text className="font-normal text-gray-500">
                (Optional)
              </Text>
            </Text>

            <FormInput
              placeholder="e.g. Software Engineer, Student, Nurse..."
              value={whatDoYouDo}
              onChangeText={
                setWhatDoYouDo
              }
              maxLength={100}
            />

            <Text className="mt-2 text-xs text-gray-500">
              Examples:
            </Text>

            <View className="mt-2 flex-row flex-wrap gap-2">
              {suggestions.map(
                (item) => (
                  <Pressable
                    key={item}
                    onPress={() =>
                      setWhatDoYouDo(
                        item,
                      )
                    }
                    className={`rounded-full px-3 py-2 ${
                      whatDoYouDo ===
                      item
                        ? "bg-indigo-600"
                        : "bg-gray-200 dark:bg-gray-700"
                    } active:opacity-80`}
                  >
                    <Text
                      className={`text-sm ${
                        whatDoYouDo ===
                        item
                          ? "font-medium text-white"
                          : "text-gray-700 dark:text-gray-200"
                      }`}
                    >
                      {item}
                    </Text>
                  </Pressable>
                ),
              )}
            </View>
          </View>

          {/* SAVE */}

          <Pressable
            onPress={handleSave}
            disabled={
              saving ||
              avatarUploading ||
              coverUploading
            }
            className={`w-full items-center rounded-lg py-3 ${
              saving ||
              avatarUploading ||
              coverUploading
                ? "bg-indigo-400"
                : "bg-indigo-600 active:bg-indigo-700"
            }`}
          >
            {saving ||
            avatarUploading ||
            coverUploading ? (
              <View className="flex-row items-center">
                <ActivityIndicator
                  size="small"
                  color="#ffffff"
                />

                <Text className="ml-2 font-semibold text-white">
                  {avatarUploading ||
                  coverUploading
                    ? "Uploading..."
                    : "Saving..."}
                </Text>
              </View>
            ) : (
              <Text className="font-semibold text-white">
                Save Changes
              </Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}