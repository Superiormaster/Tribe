import {
  ActivityIndicator,
  Dimensions,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  useEffect,
  useContext,
  useState,
  useRef,
} from "react";
import { ChevronDown, ChevronLeft } from "lucide-react-native";
import { countries } from "countries-list";
import {
  useMediaPicker,
} from "@/components/media/GlobalMediaPickerContext";

import { useNavigation } from "@/utils/useNavigation";
import { useOnboardingGuard } from "@/utils/useOnboardingGuard";
import { normalizeWebsite } from "@/utils/normalizeWebsite";
import { apiRequest } from "@/utils/api";
import { uploadProfileMedia } from "@/utils/r2";
import { UserContext } from "@/components/UserContext";

type ImageAsset = {
  uri: string;
  name?: string;
  type?: string;
  width?: number;
  height?: number;
  fileSize?: number;
};

type DropdownOption = {
  label: string;
  value: string;
};

type ApiError = {
  message?: string;
  response?: {
    data?: {
      detail?: string;
      message?: string;
    } | string;
  };
};

function getErrorMessage(error: unknown): string {
  if (typeof error === "string") {
    return error;
  }

  if (error && typeof error === "object") {
    const apiError = error as ApiError;
    const responseData = apiError.response?.data;

    if (typeof responseData === "string") {
      return responseData;
    }

    if (responseData?.detail) {
      return responseData.detail;
    }

    if (responseData?.message) {
      return responseData.message;
    }

    if (apiError.message) {
      return apiError.message;
    }
  }

  return "Something went wrong while completing your profile.";
}

export default function ProfileSetup() {
  const { back, push } = useNavigation();
  const { setUser } = useContext(UserContext)!;

  const [fullName, setFullName] = useState("");
  const [country, setCountry] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [city, setCity] = useState("");
  const [website, setWebsite] = useState("");
  const [whatDoYouDo, setWhatDoYouDo] = useState("");
  const { openMediaPicker } = useMediaPicker();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [bio, setBio] = useState("");
  const [gender, setGender] = useState("");

  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");

  const [avatar, setAvatar] = useState<ImageAsset | null>(null);
  const [cover, setCover] = useState<ImageAsset | null>(null);

  const [avatarUrl, setAvatarUrl] = useState("");
  const [coverUrl, setCoverUrl] = useState("");

  const [avatarAssetId, setAvatarAssetId] =
    useState<string | null>(null);

  const [coverAssetId, setCoverAssetId] =
    useState<string | null>(null);

  const [preview, setPreview] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] =
    useState<string | null>(null);

  const [avatarUploading, setAvatarUploading] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);

  const [avatarProgress, setAvatarProgress] = useState(0);
  const [coverProgress, setCoverProgress] = useState(0);

  const [loading, setLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);

  const [error, setError] = useState("");

  const [countryOpen, setCountryOpen] = useState(false);
  const [genderOpen, setGenderOpen] = useState(false);
  const [dayOpen, setDayOpen] = useState(false);
  const [monthOpen, setMonthOpen] = useState(false);
  const [yearOpen, setYearOpen] = useState(false);

  useOnboardingGuard("profile");

  const countryList = Object.entries(countries)
    .map(([code, item]) => ({
      code,
      name: item.name,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const genderOptions: DropdownOption[] = [
    { label: "Male", value: "male" },
    { label: "Female", value: "female" },
    { label: "Other", value: "other" },
    { label: "Prefer not to say", value: "prefer_not" },
  ];

  const months = [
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

  const days = Array.from(
    { length: 31 },
    (_, index) => String(index + 1)
  );

  const years = Array.from(
    { length: 100 },
    (_, index) => String(new Date().getFullYear() - index)
  );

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

  const selectedCountryCode =
    countryCode ||
    countryList.find(
      (item) => item.name.toLowerCase() === country.toLowerCase()
    )?.code ||
    "";

  const selectedCountryName =
    countryList.find(
      (item) => item.code === selectedCountryCode
    )?.name || country;

  useEffect(() => {
    let mounted = true;

    const fetchProfile = async () => {
      try {
        setProfileLoading(true);

        const profile = await apiRequest("api/users/me/");

        if (!mounted) return;

        setUsername(profile.username || "");
        setEmail(profile.email || "");
        setFullName(profile.full_name || "");
        setBio(profile.bio || "");
        setCountry(profile.country || "");
        setCountryCode(profile.country_code || "");
        setCity(profile.city || "");
        setWebsite(profile.website || "");
        setWhatDoYouDo(profile.what_do_you_do || "");
        setGender(profile.gender || "");

        if (profile.date_of_birth) {
          const [y, m, d] = profile.date_of_birth.split("-");

          setYear(y);
          setMonth(String(Number(m)));
          setDay(String(Number(d)));
        }

        if (profile.avatar) {
          setAvatarUrl(profile.avatar);
          setPreview(profile.avatar);
        }

        if (profile.cover_photo) {
          setCoverUrl(profile.cover_photo);
          setCoverPreview(profile.cover_photo);
        }
      } catch (err) {
        console.error("Failed to load profile:", err);

        if (mounted) {
          setError("Failed to load your profile.");
        }
      } finally {
        if (mounted) {
          setProfileLoading(false);
        }
      }
    };

    fetchProfile();

    return () => {
      mounted = false;
    };
  }, []);

  const pickImage = async (mediaType: "avatar" | "cover") => {
    try {
      setError("");
  
      // Open the global media selection modal
      const selectedMedia = await openMediaPicker({
        type: "image",
      });
  
      // User cancelled selection
      if (!selectedMedia?.uri) {
        return;
      }
  
      const selectedAsset: ImageAsset = {
        uri: selectedMedia.uri,
        name:
          selectedMedia.name ||
          `${mediaType}-${Date.now()}.jpg`,
        type: selectedMedia.type || "image/jpeg",
        width: selectedMedia.width,
        height: selectedMedia.height,
      };
  
      // Upload the selected image
      if (mediaType === "avatar") {
        await handleAvatarChange(selectedAsset);
      } else {
        await handleCoverChange(selectedAsset);
      }
    } catch (err) {
      console.error("Image selection failed:", err);
      setError("Failed to select the image.");
    }
  };

  const handleAvatarChange = async (selectedFile: ImageAsset) => {
    if (!selectedFile?.uri) return;

    setError("");
    setAvatar(selectedFile);
    setPreview(selectedFile.uri);

    try {
      setAvatarUploading(true);
      setAvatarProgress(0);

      const completed = await uploadProfileMedia({
        file: selectedFile as any,
        mediaType: "avatar",
        onProgress: setAvatarProgress,
      });

      if (!completed?.original_url) {
        throw new Error(
          "Avatar upload completed but no URL was returned."
        );
      }

      setAvatarUrl(completed.original_url);
      setAvatarAssetId(completed.media_id);
      setPreview(completed.original_url);
      setAvatarProgress(100);
    } catch (err) {
      console.error("Avatar upload failed:", err);

      setAvatar(null);
      setAvatarUrl("");
      setAvatarAssetId(null);
      setAvatarProgress(0);
      setPreview(null);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to upload profile picture."
      );
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleCoverChange = async (selectedFile: ImageAsset) => {
    if (!selectedFile?.uri) return;

    setError("");
    setCover(selectedFile);
    setCoverPreview(selectedFile.uri);

    try {
      setCoverUploading(true);
      setCoverProgress(0);

      const completed = await uploadProfileMedia({
        file: selectedFile as any,
        mediaType: "cover",
        onProgress: setCoverProgress,
      });

      if (!completed?.original_url) {
        throw new Error(
          "Cover upload completed but no URL was returned."
        );
      }

      setCoverUrl(completed.original_url);
      setCoverAssetId(completed.media_id);
      setCoverPreview(completed.original_url);
      setCoverProgress(100);
    } catch (err) {
      console.error("Cover upload failed:", err);

      setCover(null);
      setCoverUrl("");
      setCoverAssetId(null);
      setCoverProgress(0);
      setCoverPreview(null);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to upload cover photo."
      );
    } finally {
      setCoverUploading(false);
    }
  };

  const handleSubmit = async () => {
    setError("");

    if (!fullName.trim()) {
      setError("Full Name is required.");
      return;
    }

    if (!email.trim()) {
      setError("Email is required.");
      return;
    }

    if (!username.trim()) {
      setError("Username is required.");
      return;
    }

    if (!country.trim()) {
      setError("Country is required.");
      return;
    }

    if (!gender.trim()) {
      setError("Gender is required.");
      return;
    }

    if (avatarUploading || coverUploading) {
      setError(
        "Please wait for your image uploads to finish."
      );
      return;
    }

    setLoading(true);

    try {
      const dob =
        year && month && day
          ? `${year}-${String(month).padStart(2, "0")}-${String(
              day
            ).padStart(2, "0")}`
          : null;

      const formData: Record<string, unknown> = {
        username: username.trim(),
        email: email.trim(),
        full_name: fullName.trim(),
        country: country.trim(),
        country_code: countryCode.trim().toUpperCase(),
        city: city.trim(),
        gender: gender.trim(),
        what_do_you_do: whatDoYouDo.trim(),
      };

      if (bio.trim()) {
        formData.bio = bio.trim();
      }

      if (website.trim()) {
        formData.website = normalizeWebsite(website.trim());
      }

      if (dob) {
        formData.date_of_birth = dob;
      }

      console.log("Submitting profile:", formData);

      await apiRequest("api/users/me/", {
        method: "PATCH",
        data: formData,
      });

      const updatedUser = await apiRequest("api/users/me/");

      console.log("UPDATED USER:", updatedUser);

      setUser(updatedUser);
      push("/auth/discover");
    } catch (err: unknown) {
      console.error("Profile setup failed:", err);

      const responseData =
        err && typeof err === "object"
          ? (err as ApiError).response?.data
          : undefined;

      console.error("Response:", responseData);

      const message = getErrorMessage(err);

      if (
        message.toLowerCase().includes("network") ||
        message.toLowerCase().includes("fetch") ||
        message.toLowerCase().includes("internet")
      ) {
        setError(
          "Network error. Please check your internet connection and try again."
        );
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  if (profileLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-gray-950">
        <ActivityIndicator size="small" color="#4f46e5" />

        <Text className="mt-3 text-gray-500 dark:text-gray-400">
          Loading profile...
        </Text>
      </View>
    );
  }

  const isBusy = loading || avatarUploading || coverUploading;

  const canSubmit =
    !isBusy &&
    !!fullName.trim() &&
    !!email.trim() &&
    !!username.trim() &&
    !!country.trim() &&
    !!gender.trim();

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingVertical: 20,
          paddingBottom: 40,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full self-center rounded-2xl bg-white px-5 py-4 dark:bg-gray-900">
          {/* BACK */}

          <Pressable
            onPress={back}
            disabled={isBusy}
            className="mb-5 h-9 w-9 items-center justify-center rounded-lg border border-indigo-500"
          >
            <ChevronLeft size={20} color="#4f46e5" />
          </Pressable>

          {/* TITLE */}

          <View className="mb-5">
            <Text className="text-center text-3xl font-bold text-gray-900 dark:text-gray-100">
              Complete Your Profile
            </Text>
          </View>

          {/* ERROR */}

          {error ? (
            <View className="mb-5 rounded-lg bg-red-100 px-3 py-2 dark:bg-red-900/30">
              <Text className="text-center text-sm text-red-600 dark:text-red-400">
                {error}
              </Text>
            </View>
          ) : null}

          {/* COVER */}

          <View className="mb-6">
            <Text className="font-medium text-gray-700 dark:text-gray-300">
              Cover Photo
            </Text>

            <Pressable
              onPress={() => pickImage("cover")}
              disabled={isBusy}
              className="relative mt-2 h-40 overflow-hidden rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600"
            >
              {coverPreview ? (
                <Image
                  source={{ uri: coverPreview }}
                  className="h-full w-full"
                  resizeMode="cover"
                />
              ) : (
                <View className="h-full w-full items-center justify-center">
                  <Text className="text-gray-400">
                    Tap to upload
                  </Text>
                </View>
              )}

              {coverUploading ? (
                <View className="absolute inset-0 items-center justify-center bg-black/50">
                  <ActivityIndicator size="small" color="#ffffff" />

                  <Text className="mt-2 text-sm font-semibold text-white">
                    Uploading...
                  </Text>

                  <Text className="mt-1 text-xs text-white">
                    {coverProgress}%
                  </Text>
                </View>
              ) : null}
            </Pressable>

            {coverUploading ? (
              <View className="mt-2 h-1 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                <View
                  className="h-full bg-indigo-600"
                  style={{ width: `${coverProgress}%` }}
                />
              </View>
            ) : null}
          </View>

          {/* AVATAR */}

          <View className="mb-6 items-center">
            <Text className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              Profile Picture
            </Text>

            <Pressable
              onPress={() => pickImage("avatar")}
              disabled={isBusy}
              className="relative h-32 w-32 overflow-hidden rounded-full border-2 border-dashed border-gray-300 bg-gray-100 dark:border-gray-600 dark:bg-gray-800"
            >
              {preview ? (
                <Image
                  source={{ uri: preview }}
                  className="h-full w-full rounded-full"
                  resizeMode="cover"
                />
              ) : (
                <View className="h-full w-full items-center justify-center px-3">
                  <Text className="text-center text-sm text-gray-400">
                    Tap to upload
                  </Text>
                </View>
              )}

              {avatarUploading ? (
                <View className="absolute inset-0 items-center justify-center rounded-full bg-black/50">
                  <ActivityIndicator size="small" color="#ffffff" />
                </View>
              ) : null}
            </Pressable>

            {avatarUploading ? (
              <View className="mt-2 w-32">
                <View className="h-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                  <View
                    className="h-full bg-indigo-600"
                    style={{ width: `${avatarProgress}%` }}
                  />
                </View>

                <Text className="mt-1 text-center text-xs text-gray-500 dark:text-gray-400">
                  {avatarProgress}%
                </Text>
              </View>
            ) : null}
          </View>

          {/* USERNAME */}

          <FormLabel label="Username" required />

          <TextInput
            value={username}
            onChangeText={setUsername}
            placeholder="Username"
            placeholderTextColor="#9ca3af"
            editable={!isBusy}
            autoCapitalize="none"
            className="mb-5 w-full rounded-lg border border-gray-300 bg-gray-100 px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />

          {/* FULL NAME */}

          <FormLabel label="Full name" required />

          <TextInput
            value={fullName}
            onChangeText={setFullName}
            placeholder="Full name"
            placeholderTextColor="#9ca3af"
            editable={!isBusy}
            className="mb-5 w-full rounded-lg border border-gray-300 bg-gray-100 px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />

          {/* EMAIL */}

          <FormLabel label="Email" required />

          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor="#9ca3af"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!isBusy}
            className="mb-5 w-full rounded-lg border border-gray-300 bg-gray-100 px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />

          {/* DATE OF BIRTH */}

          <Text className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            Date of Birth
          </Text>

          <View className="mb-5 flex-row gap-2">
            <View className="flex-1">
              <Dropdown
                value={day ? `Day ${day}` : "Day"}
                open={dayOpen}
                setOpen={(value) => {
                  setDayOpen(value);

                  if (value) {
                    setMonthOpen(false);
                    setYearOpen(false);
                    setGenderOpen(false);
                    setCountryOpen(false);
                  }
                }}
                options={days.map((item) => ({
                  label: item,
                  value: item,
                }))}
                onSelect={(value) => {
                  setDay(value);
                  setDayOpen(false);
                }}
              />
            </View>

            <View className="flex-[1.5]">
              <Dropdown
                value={
                  month
                    ? months[Number(month) - 1]
                    : "Month"
                }
                open={monthOpen}
                setOpen={(value) => {
                  setMonthOpen(value);

                  if (value) {
                    setDayOpen(false);
                    setYearOpen(false);
                    setGenderOpen(false);
                    setCountryOpen(false);
                  }
                }}
                options={months.map((item, index) => ({
                  label: item,
                  value: String(index + 1),
                }))}
                onSelect={(value) => {
                  setMonth(value);
                  setMonthOpen(false);
                }}
              />
            </View>

            <View className="flex-1">
              <Dropdown
                value={year || "Year"}
                open={yearOpen}
                setOpen={(value) => {
                  setYearOpen(value);

                  if (value) {
                    setDayOpen(false);
                    setMonthOpen(false);
                    setGenderOpen(false);
                    setCountryOpen(false);
                  }
                }}
                options={years.map((item) => ({
                  label: item,
                  value: item,
                }))}
                onSelect={(value) => {
                  setYear(value);
                  setYearOpen(false);
                }}
              />
            </View>
          </View>

          {/* GENDER */}

          <FormLabel label="Gender" required />

          <Dropdown
            value={
              genderOptions.find((item) => item.value === gender)
                ?.label || "Select Gender"
            }
            open={genderOpen}
            setOpen={(value) => {
              setGenderOpen(value);

              if (value) {
                setCountryOpen(false);
                setDayOpen(false);
                setMonthOpen(false);
                setYearOpen(false);
              }
            }}
            options={genderOptions}
            onSelect={(value) => {
              setGender(value);
              setGenderOpen(false);
            }}
          />

          {/* BIO */}

          <View className="mt-5">
            <Text className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
              Bio{" "}
              <Text className="text-gray-500">
                (Optional)
              </Text>
            </Text>

            <TextInput
              value={bio}
              onChangeText={setBio}
              placeholder="Tell us something about yourself..."
              placeholderTextColor="#9ca3af"
              editable={!isBusy}
              multiline
              textAlignVertical="top"
              className="min-h-[110px] w-full rounded-lg border border-gray-300 bg-gray-100 px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </View>

          {/* COUNTRY / CITY */}

          <View className="mt-5">
            <Text className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
              Country{" "}
              <Text className="text-red-500">*</Text>
            </Text>

            <Dropdown
              value={selectedCountryName || "Select Country"}
              open={countryOpen}
              setOpen={(value) => {
                setCountryOpen(value);

                if (value) {
                  setGenderOpen(false);
                  setDayOpen(false);
                  setMonthOpen(false);
                  setYearOpen(false);
                }
              }}
              options={countryList.map((item) => ({
                label: item.name,
                value: item.code,
              }))}
              onSelect={(selectedCode) => {
                const selectedCountry = countryList.find(
                  (item) => item.code === selectedCode
                );

                setCountryCode(selectedCode);
                setCountry(selectedCountry?.name || "");
                setCountryOpen(false);
              }}
            />

            <TextInput
              value={city}
              onChangeText={setCity}
              placeholder="City"
              placeholderTextColor="#9ca3af"
              editable={!isBusy}
              className="mt-3 w-full rounded-lg border border-gray-300 bg-gray-100 px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </View>

          {/* WEBSITE */}

          <View className="mt-5">
            <TextInput
              value={website}
              onChangeText={setWebsite}
              placeholder="Website"
              placeholderTextColor="#9ca3af"
              editable={!isBusy}
              autoCapitalize="none"
              keyboardType="url"
              className="w-full rounded-lg border border-gray-300 bg-gray-100 px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </View>

          {/* WHAT DO YOU DO */}

          <View className="mt-5">
            <Text className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
              What do you do?{" "}
              <Text className="text-gray-500">
                (Optional)
              </Text>
            </Text>

            <TextInput
              value={whatDoYouDo}
              onChangeText={setWhatDoYouDo}
              placeholder="e.g. Software Engineer, Student, Nurse, Football Writer..."
              placeholderTextColor="#9ca3af"
              editable={!isBusy}
              maxLength={100}
              className="w-full rounded-lg border border-gray-300 bg-gray-100 px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />

            <Text className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              Examples:
            </Text>

            <View className="mt-2 flex-row flex-wrap">
              {suggestions.map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setWhatDoYouDo(item)}
                  disabled={isBusy}
                  className="mb-2 mr-2 rounded-full bg-gray-200 px-3 py-2 dark:bg-gray-700"
                >
                  <Text className="text-sm text-gray-700 dark:text-gray-200">
                    {item}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* SUBMIT */}

          <Pressable
            onPress={handleSubmit}
            disabled={!canSubmit}
            className={[
              "mt-5 w-full items-center rounded-lg py-3",
              canSubmit ? "bg-indigo-600" : "bg-gray-400",
            ].join(" ")}
          >
            {avatarUploading || coverUploading ? (
              <View className="flex-row items-center">
                <ActivityIndicator size="small" color="#ffffff" />

                <Text className="ml-2 font-semibold text-white">
                  Uploading...
                </Text>
              </View>
            ) : loading ? (
              <View className="flex-row items-center">
                <ActivityIndicator size="small" color="#ffffff" />

                <Text className="ml-2 font-semibold text-white">
                  Saving...
                </Text>
              </View>
            ) : (
              <Text className="font-semibold text-white">
                Complete Profile
              </Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

function FormLabel({
  label,
  required = false,
}: {
  label: string;
  required?: boolean;
}) {
  return (
    <Text className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
      {label}{" "}
      {required ? (
        <Text className="text-red-500">*</Text>
      ) : null}
    </Text>
  );
}

function Dropdown({
  value,
  open,
  setOpen,
  options,
  onSelect,
}: {
  value: string;
  open: boolean;
  setOpen: (value: boolean) => void;
  options: DropdownOption[];
  onSelect: (value: string) => void;
}) {
  const triggerRef = useRef<View>(null);

  const [position, setPosition] = useState({
    top: 0,
    left: 0,
    width: 0,
  });

  const [menuHeight, setMenuHeight] = useState(280);

  const isPlaceholder =
    value.startsWith("Select ") ||
    value === "Day" ||
    value === "Month" ||
    value === "Year";

  const screenHeight = Dimensions.get("window").height;

  const openDropdown = () => {
    triggerRef.current?.measureInWindow(
      (x, y, width, height) => {
        const availableBelow =
          screenHeight - (y + height) - 20;

        const availableAbove = y - 20;

        const desiredHeight = Math.min(
          options.length * 48,
          280
        );

        const showAbove =
          availableBelow < Math.min(desiredHeight, 180) &&
          availableAbove > availableBelow;

        const calculatedHeight = Math.min(
          desiredHeight,
          showAbove ? availableAbove : availableBelow
        );

        const calculatedTop = showAbove
          ? Math.max(10, y - calculatedHeight - 5)
          : y + height + 5;

        setPosition({
          top: calculatedTop,
          left: x,
          width,
        });

        setMenuHeight(calculatedHeight);

        setOpen(true);
      }
    );
  };

  return (
    <>
      {/* DROPDOWN TRIGGER */}

      <View ref={triggerRef} collapsable={false}>
        <Pressable
          onPress={openDropdown}
          className="min-h-[48px] flex-row items-center justify-between rounded-lg border border-gray-300 bg-gray-100 px-4 dark:border-gray-700 dark:bg-gray-800"
        >
          <Text
            numberOfLines={1}
            className={[
              "flex-1 text-sm",
              isPlaceholder
                ? "text-gray-400"
                : "text-gray-900 dark:text-white",
            ].join(" ")}
          >
            {value}
          </Text>

          <ChevronDown size={18} color="#9ca3af" />
        </Pressable>
      </View>

      {/* DROPDOWN MODAL */}

      <Modal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent={false}
        onRequestClose={() => setOpen(false)}
      >
        <View className="flex-1">
          {/* BACKDROP */}

          <Pressable
            onPress={() => setOpen(false)}
            className="absolute inset-0 bg-black/20"
          />

          {/* DROPDOWN MENU */}

          <View
            style={{
              position: "absolute",
              top: position.top,
              left: position.left,
              width: position.width,
              height: menuHeight,
              zIndex: 99999,
              elevation: 30,
            }}
            className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-900"
          >
            <ScrollView
              style={{ flex: 1 }}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator
              persistentScrollbar
            >
              {options.map((option) => (
                <Pressable
                  key={option.value}
                  onPress={() => {
                    onSelect(option.value);
                    setOpen(false);
                  }}
                  className="min-h-[48px] justify-center border-b border-gray-100 px-4 py-3 dark:border-gray-800"
                >
                  <Text className="text-sm text-gray-900 dark:text-gray-100">
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}