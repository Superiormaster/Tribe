import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Search,
  ShieldCheck,
  X,
} from "lucide-react-native";

import { useNavigation } from "@/utils/useNavigation";
import { apiRequest } from "@/utils/api";

interface Bank {
  name: string;
  code: string;
  country?: string;
  currency?: string;
  type?: string;
}

interface VerifyBankResponse {
  verified: boolean;
  verification_status: "verified" | "validated";
  provider_verified: boolean;
  account_number: string;
  account_name: string;
  bank_name: string;
  bank_code: string;
  country: string;
  currency: string;
  routing_number?: string;
  swift_code?: string;
  account_type?: string;
  beneficiary_address?: string;
  postal_code?: string;
  street_number?: string;
  street_name?: string;
  city?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  beneficiary_merchant_name?: string;
}

interface SavedBankAccount {
  id: string | number;
  bank_name: string;
  account_name: string;
  account_number: string;
  bank_code: string;
  country: string;
  currency: string;
  is_verified: boolean;
  is_default: boolean;
}

const CURRENCIES = [
  { code: "NGN", name: "Nigerian Naira" },
  { code: "USD", name: "US Dollar" },
  { code: "GBP", name: "British Pound" },
  { code: "EUR", name: "Euro" },
] as const;

type Currency = (typeof CURRENCIES)[number]["code"];

interface CountryOption {
  code: string;
  name: string;
  currencies: readonly Currency[];
}

const COUNTRIES: readonly CountryOption[] = [
  { code: "NG", name: "Nigeria", currencies: ["NGN"] },
  { code: "US", name: "United States", currencies: ["USD"] },
  { code: "GB", name: "United Kingdom", currencies: ["GBP"] },
  { code: "AT", name: "Austria", currencies: ["EUR"] },
  { code: "BE", name: "Belgium", currencies: ["EUR"] },
  { code: "BG", name: "Bulgaria", currencies: ["EUR"] },
  { code: "HR", name: "Croatia", currencies: ["EUR"] },
  { code: "CY", name: "Cyprus", currencies: ["EUR"] },
  { code: "CZ", name: "Czech Republic", currencies: ["EUR"] },
  { code: "DK", name: "Denmark", currencies: ["EUR"] },
  { code: "EE", name: "Estonia", currencies: ["EUR"] },
  { code: "FI", name: "Finland", currencies: ["EUR"] },
  { code: "FR", name: "France", currencies: ["EUR"] },
  { code: "DE", name: "Germany", currencies: ["EUR"] },
  { code: "GR", name: "Greece", currencies: ["EUR"] },
  { code: "HU", name: "Hungary", currencies: ["EUR"] },
  { code: "IE", name: "Ireland", currencies: ["EUR"] },
  { code: "IT", name: "Italy", currencies: ["EUR"] },
  { code: "LV", name: "Latvia", currencies: ["EUR"] },
  { code: "LT", name: "Lithuania", currencies: ["EUR"] },
  { code: "LU", name: "Luxembourg", currencies: ["EUR"] },
  { code: "MT", name: "Malta", currencies: ["EUR"] },
  { code: "NL", name: "Netherlands", currencies: ["EUR"] },
  { code: "PL", name: "Poland", currencies: ["EUR"] },
  { code: "PT", name: "Portugal", currencies: ["EUR"] },
  { code: "RO", name: "Romania", currencies: ["EUR"] },
  { code: "SK", name: "Slovakia", currencies: ["EUR"] },
  { code: "SI", name: "Slovenia", currencies: ["EUR"] },
  { code: "ES", name: "Spain", currencies: ["EUR"] },
];

type PickerType = "country" | "currency" | null;

function FormLabel({ children }: { children: React.ReactNode }) {
  return (
    <Text className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
      {children}
    </Text>
  );
}

function FormInput({
  value,
  onChangeText,
  placeholder,
  keyboardType = "default",
  autoCapitalize = "sentences",
  maxLength,
  editable = true,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  keyboardType?: "default" | "numeric" | "email-address";
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  maxLength?: number;
  editable?: boolean;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#9CA3AF"
      keyboardType={keyboardType}
      autoCapitalize={autoCapitalize}
      maxLength={maxLength}
      editable={editable}
      className="h-12 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
    />
  );
}

function SelectField({
  value,
  placeholder,
  onPress,
}: {
  value: string;
  placeholder: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="h-12 flex-row items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-4 dark:border-gray-700 dark:bg-gray-800"
    >
      <Text
        numberOfLines={1}
        className={[
          "flex-1 text-sm",
          value
            ? "text-gray-900 dark:text-white"
            : "text-gray-400",
        ].join(" ")}
      >
        {value || placeholder}
      </Text>

      <ChevronDown size={18} color="#9CA3AF" />
    </Pressable>
  );
}

export default function AddBankAccountPage() {
  const { push, back } = useNavigation();

  const [banks, setBanks] = useState<Bank[]>([]);
  const [banksLoading, setBanksLoading] = useState(true);
  const [banksError, setBanksError] = useState("");

  const [currency, setCurrency] = useState<Currency>("NGN");
  const [country, setCountry] = useState("NG");

  const [bankName, setBankName] = useState("");
  const [routingNumber, setRoutingNumber] = useState("");
  const [swiftCode, setSwiftCode] = useState("");
  const [accountType, setAccountType] = useState("");

  const [beneficiaryName, setBeneficiaryName] = useState("");
  const [beneficiaryAddress, setBeneficiaryAddress] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [streetNumber, setStreetNumber] = useState("");
  const [streetName, setStreetName] = useState("");
  const [city, setCity] = useState("");
  const [beneficiaryEmail, setBeneficiaryEmail] = useState("");

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [beneficiaryMerchantName, setBeneficiaryMerchantName] =
    useState("");

  const [bankSearch, setBankSearch] = useState("");
  const [bankOpen, setBankOpen] = useState(false);

  const [selectedBank, setSelectedBank] = useState<Bank | null>(null);
  const [accountNumber, setAccountNumber] = useState("");

  const [verifiedAccount, setVerifiedAccount] =
    useState<VerifyBankResponse | null>(null);

  const [verifying, setVerifying] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [pickerType, setPickerType] = useState<PickerType>(null);

  const isNigeriaNGN = country === "NG" && currency === "NGN";
  const isForeignAccount = !isNigeriaNGN;

  const requiresAccountType =
    currency === "USD" || currency === "GBP";

  const accountTypeOptions =
    currency === "USD"
      ? [
          { value: "checking", label: "Checking" },
          { value: "depository", label: "Depository" },
        ]
      : [
          { value: "personal", label: "Personal" },
          { value: "corporate", label: "Corporate" },
        ];

  const availableCountries = COUNTRIES;
  const availableCurrencies = CURRENCIES;

  const selectedCountryName =
    COUNTRIES.find((item) => item.code === country)?.name ?? country;

  const selectedCurrencyName =
    CURRENCIES.find((item) => item.code === currency)?.name ?? currency;

  const filteredBanks = useMemo(() => {
    const query = bankSearch.trim().toLowerCase();

    if (!query) return banks;

    return banks.filter((bank) =>
      bank.name.toLowerCase().includes(query)
    );
  }, [banks, bankSearch]);

  /**
   * Load Nigerian NGN banks.
   */
  const loadBanks = useCallback(async () => {
    if (currency !== "NGN" || country !== "NG") {
      setBanks([]);
      setSelectedBank(null);
      setBanksLoading(false);
      return;
    }

    try {
      setBanksLoading(true);
      setBanksError("");

      const data = await apiRequest<Bank[]>(
        "api/wallets/bank-accounts/banks/?country=NG&currency=NGN",
        {
          method: "GET",
        }
      );

      setBanks(data);
    } catch (err: unknown) {
      setBanksError(
        err instanceof Error
          ? err.message
          : "Failed to load banks."
      );
    } finally {
      setBanksLoading(false);
    }
  }, [currency, country]);

  useEffect(() => {
    loadBanks();
  }, [loadBanks]);

  const resetForeignFields = () => {
    setRoutingNumber("");
    setSwiftCode("");
    setAccountType("");
    setBeneficiaryName("");
    setBeneficiaryAddress("");
    setPostalCode("");
    setStreetNumber("");
    setStreetName("");
    setCity("");
    setBeneficiaryEmail("");
    setFirstName("");
    setLastName("");
    setBeneficiaryMerchantName("");
  };

  const resetBankAndAccount = () => {
    setSelectedBank(null);
    setBankName("");
    setBankSearch("");
    setBankOpen(false);
    setAccountNumber("");
    setVerifiedAccount(null);
  };

  const handleCurrencyChange = (nextCurrency: Currency) => {
    setCurrency(nextCurrency);

    const matchingCountry = COUNTRIES.find((item) =>
      item.currencies.includes(nextCurrency)
    );

    if (matchingCountry) {
      setCountry(matchingCountry.code);
    }

    resetBankAndAccount();
    resetForeignFields();

    setError("");
    setSuccess("");
    setPickerType(null);
  };

  const handleCountryChange = (nextCountry: string) => {
    setCountry(nextCountry);

    const countryItem = COUNTRIES.find(
      (item) => item.code === nextCountry
    );

    if (countryItem) {
      const firstCurrency = countryItem.currencies[0];
      setCurrency(firstCurrency);
    }

    resetBankAndAccount();

    setError("");
    setSuccess("");
    setPickerType(null);
  };

  const handleBankSelect = (bank: Bank) => {
    setSelectedBank(bank);
    setBankOpen(false);
    setBankSearch("");

    setVerifiedAccount(null);
    setError("");
    setSuccess("");
  };

  const handleAccountNumberChange = (value: string) => {
    const cleaned = isNigeriaNGN
      ? value.replace(/\D/g, "")
      : value.toUpperCase();

    setAccountNumber(cleaned);
    setVerifiedAccount(null);
    setError("");
    setSuccess("");
  };

  /**
   * Verify account through Django.
   */
  const handleVerify = async () => {
    setError("");
    setSuccess("");
    setVerifiedAccount(null);

    if (isNigeriaNGN) {
      if (!selectedBank) {
        setError("Please select your bank.");
        return;
      }

      if (accountNumber.length !== 10) {
        setError(
          "Please enter a valid 10-digit Nigerian account number."
        );
        return;
      }
    } else {
      if (!bankName.trim()) {
        setError("Please enter your bank name.");
        return;
      }

      if (!accountNumber.trim()) {
        setError("Please enter your account number.");
        return;
      }

      if (!beneficiaryName.trim()) {
        setError("Please enter the beneficiary name.");
        return;
      }
    }

    setVerifying(true);

    const payload = {
      account_number: accountNumber,

      bank_code: isNigeriaNGN
        ? selectedBank?.code ?? ""
        : "",

      bank_name: isNigeriaNGN
        ? selectedBank?.name ?? ""
        : bankName,

      beneficiary_name: isNigeriaNGN
        ? ""
        : beneficiaryName,

      country,
      currency,

      routing_number: routingNumber,
      swift_code: swiftCode,
      account_type: accountType,

      beneficiary_address: beneficiaryAddress,
      postal_code: postalCode,
      street_number: streetNumber,
      street_name: streetName,
      city,

      email: beneficiaryEmail,

      first_name: firstName,
      last_name: lastName,

      beneficiary_merchant_name: beneficiaryMerchantName,
    };

    console.log("BANK VERIFICATION PAYLOAD:", payload);

    try {
      const response = await apiRequest<VerifyBankResponse>(
        "api/wallets/bank-accounts/verify/",
        {
          method: "POST",
          data: payload,
        }
      );

      setVerifiedAccount(response);

      if (response.verified) {
        setSuccess("Bank account verified successfully.");
      } else if (
        response.verification_status === "validated"
      ) {
        setSuccess(
          "Bank account details validated successfully."
        );
      } else {
        setSuccess("Bank account details accepted.");
      }
    } catch (err: unknown) {
      console.error("Bank verification failed:", err);

      setVerifiedAccount(null);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to verify this account. Check your details and try again."
      );
    } finally {
      setVerifying(false);
    }
  };

  /**
   * Save the verified bank account.
   */
  const handleSave = async () => {
    setError("");
    setSuccess("");

    if (!verifiedAccount) {
      setError("Please verify your bank account first.");
      return;
    }

    if (isNigeriaNGN && !selectedBank) {
      setError("Please select your bank.");
      return;
    }

    setSaving(true);

    try {
      const data = {
        bank_name: isNigeriaNGN
          ? selectedBank?.name ?? ""
          : bankName,

        bank_code: isNigeriaNGN
          ? selectedBank?.code ?? ""
          : "",

        account_number: verifiedAccount.account_number,
        account_name: verifiedAccount.account_name,

        beneficiary_name: isNigeriaNGN
          ? verifiedAccount.account_name
          : beneficiaryName,

        country,
        currency,

        routing_number:
          verifiedAccount.routing_number ?? routingNumber,

        swift_code:
          verifiedAccount.swift_code ?? swiftCode,

        account_type:
          verifiedAccount.account_type ?? accountType,

        beneficiary_address:
          verifiedAccount.beneficiary_address ?? beneficiaryAddress,

        postal_code:
          verifiedAccount.postal_code ?? postalCode,

        street_number:
          verifiedAccount.street_number ?? streetNumber,

        street_name:
          verifiedAccount.street_name ?? streetName,

        city: verifiedAccount.city ?? city,

        email: verifiedAccount.email ?? beneficiaryEmail,

        first_name: verifiedAccount.first_name ?? firstName,

        last_name: verifiedAccount.last_name ?? lastName,

        beneficiary_merchant_name:
          verifiedAccount.beneficiary_merchant_name ??
          beneficiaryMerchantName,
      };

      await apiRequest<SavedBankAccount>(
        "api/wallets/bank-accounts/",
        {
          method: "POST",
          data,
        }
      );

      setSuccess("Bank account saved successfully.");

      setTimeout(() => {
        push("/main/monetization/bank-accounts");
      }, 700);
    } catch (err: unknown) {
      console.error("Failed to save bank account:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to save your bank account."
      );
    } finally {
      setSaving(false);
    }
  };

  const renderPickerModal = () => {
    const isCountryPicker = pickerType === "country";

    if (!pickerType) return null;

    return (
      <Modal
        visible
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setPickerType(null)}
      >
        <View className="flex-1 justify-end bg-black/60">
          <Pressable
            className="flex-1"
            onPress={() => setPickerType(null)}
          />

          <View className="max-h-[75%] rounded-t-3xl border-t border-gray-200 bg-white px-4 pb-8 pt-5 dark:border-gray-800 dark:bg-[#111111]">
            <View className="mb-5 flex-row items-center justify-between">
              <Text className="text-lg font-bold text-gray-900 dark:text-white">
                Select {isCountryPicker ? "country" : "currency"}
              </Text>

              <Pressable
                onPress={() => setPickerType(null)}
                className="h-9 w-9 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800"
              >
                <X size={18} color="#9CA3AF" />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {isCountryPicker
                ? availableCountries.map((item) => {
                    const active = country === item.code;

                    return (
                      <Pressable
                        key={item.code}
                        onPress={() => handleCountryChange(item.code)}
                        className="flex-row items-center justify-between border-b border-gray-100 py-4 dark:border-gray-800"
                      >
                        <View>
                          <Text className="text-sm font-medium text-gray-900 dark:text-white">
                            {item.name}
                          </Text>

                          <Text className="mt-1 text-xs text-gray-400">
                            {item.code}
                          </Text>
                        </View>

                        {active && (
                          <CheckCircle2
                            size={19}
                            color="#22C55E"
                          />
                        )}
                      </Pressable>
                    );
                  })
                : availableCurrencies.map((item) => {
                    const active = currency === item.code;

                    return (
                      <Pressable
                        key={item.code}
                        onPress={() =>
                          handleCurrencyChange(item.code)
                        }
                        className="flex-row items-center justify-between border-b border-gray-100 py-4 dark:border-gray-800"
                      >
                        <View>
                          <Text className="text-sm font-medium text-gray-900 dark:text-white">
                            {item.code}
                          </Text>

                          <Text className="mt-1 text-xs text-gray-400">
                            {item.name}
                          </Text>
                        </View>

                        {active && (
                          <CheckCircle2
                            size={19}
                            color="#22C55E"
                          />
                        )}
                      </Pressable>
                    );
                  })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  const renderBankModal = () => (
    <Modal
      visible={bankOpen}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={() => setBankOpen(false)}
    >
      <View className="flex-1 justify-end bg-black/60">
        <Pressable
          className="flex-1"
          onPress={() => setBankOpen(false)}
        />

        <View className="max-h-[80%] rounded-t-3xl border-t border-gray-200 bg-white px-4 pb-8 pt-5 dark:border-gray-800 dark:bg-[#111111]">
          <View className="mb-5 flex-row items-center justify-between">
            <Text className="text-lg font-bold text-gray-900 dark:text-white">
              Select bank
            </Text>

            <Pressable
              onPress={() => setBankOpen(false)}
              className="h-9 w-9 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800"
            >
              <X size={18} color="#9CA3AF" />
            </Pressable>
          </View>

          <View className="mb-4 flex-row items-center rounded-xl border border-gray-200 bg-gray-50 px-3 dark:border-gray-700 dark:bg-gray-800">
            <Search size={17} color="#9CA3AF" />

            <TextInput
              value={bankSearch}
              onChangeText={setBankSearch}
              placeholder="Search bank..."
              placeholderTextColor="#9CA3AF"
              autoCapitalize="none"
              className="h-12 flex-1 px-3 text-sm text-gray-900 dark:text-white"
            />
          </View>

          {banksLoading ? (
            <View className="items-center justify-center py-10">
              <ActivityIndicator color="#6366F1" />

              <Text className="mt-3 text-sm text-gray-500">
                Loading banks...
              </Text>
            </View>
          ) : banksError ? (
            <View className="items-center py-8">
              <Text className="text-center text-sm text-red-500">
                {banksError}
              </Text>

              <Pressable
                onPress={loadBanks}
                className="mt-4 rounded-xl bg-indigo-500 px-5 py-3"
              >
                <Text className="text-sm font-semibold text-white">
                  Try again
                </Text>
              </Pressable>
            </View>
          ) : filteredBanks.length === 0 ? (
            <View className="items-center py-10">
              <Text className="text-sm text-gray-500">
                No banks found.
              </Text>
            </View>
          ) : (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {filteredBanks.map((bank) => (
                <Pressable
                  key={bank.code}
                  onPress={() => handleBankSelect(bank)}
                  className="flex-row items-center justify-between border-b border-gray-100 py-4 dark:border-gray-800"
                >
                  <Text className="flex-1 text-sm text-gray-800 dark:text-gray-200">
                    {bank.name}
                  </Text>

                  {selectedBank?.code === bank.code && (
                    <CheckCircle2
                      size={18}
                      color="#22C55E"
                    />
                  )}
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-gray-100 dark:bg-[#090909]"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-6 pb-12"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="mx-auto w-full max-w-2xl">
          {/* Header */}
          <View className="mb-6 flex-row items-center gap-3">
            <Pressable
              onPress={back}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              className="h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
            >
              <ArrowLeft size={19} color="#9CA3AF" />
            </Pressable>

            <View className="flex-1">
              <Text className="text-xl font-semibold text-gray-800 dark:text-white">
                Add Bank Account
              </Text>

              <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Add a verified account for future payouts.
              </Text>
            </View>
          </View>

          {/* Main Card */}
          <View className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            {/* Country */}
            <View className="mb-5">
              <FormLabel>Country</FormLabel>

              <SelectField
                value={selectedCountryName}
                placeholder="Select country"
                onPress={() => setPickerType("country")}
              />
            </View>

            {/* Currency */}
            <View className="mb-5">
              <FormLabel>Currency</FormLabel>

              <SelectField
                value={`${currency} — ${selectedCurrencyName}`}
                placeholder="Select currency"
                onPress={() => setPickerType("currency")}
              />
            </View>

            {/* Bank */}
            {isNigeriaNGN ? (
              <View className="mb-5">
                <FormLabel>Bank</FormLabel>

                <Pressable
                  onPress={() => setBankOpen(true)}
                  className="h-12 flex-row items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-4 dark:border-gray-700 dark:bg-gray-800"
                >
                  <Text
                    numberOfLines={1}
                    className={[
                      "flex-1 text-sm",
                      selectedBank
                        ? "text-gray-900 dark:text-white"
                        : "text-gray-400",
                    ].join(" ")}
                  >
                    {selectedBank?.name || "Select bank"}
                  </Text>

                  <ChevronDown size={18} color="#9CA3AF" />
                </Pressable>
              </View>
            ) : (
              <View className="mb-5">
                <FormLabel>Bank name</FormLabel>

                <FormInput
                  value={bankName}
                  onChangeText={(value) => {
                    setBankName(value);
                    setVerifiedAccount(null);
                    setError("");
                    setSuccess("");
                  }}
                  placeholder="Enter bank name"
                />
              </View>
            )}

            {/* Account Number */}
            <View className="mb-5">
              <FormLabel>Account number</FormLabel>

              <FormInput
                value={accountNumber}
                onChangeText={handleAccountNumberChange}
                placeholder={
                  isNigeriaNGN
                    ? "Enter 10-digit account number"
                    : "Enter account number"
                }
                keyboardType={
                  isNigeriaNGN ? "numeric" : "default"
                }
                autoCapitalize="characters"
                maxLength={isNigeriaNGN ? 10 : 34}
              />

              <View className="mt-2 flex-row justify-between">
                <Text className="flex-1 text-xs text-gray-400">
                  Enter the account number registered with your bank.
                </Text>

                <Text className="ml-2 text-xs text-gray-400">
                  {accountNumber.length}/{isNigeriaNGN ? 10 : 34}
                </Text>
              </View>
            </View>

            {/* Foreign Account Fields */}
            {isForeignAccount && (
              <View className="gap-5">
                {/* Beneficiary Name */}
                <View>
                  <FormLabel>Beneficiary name</FormLabel>

                  <FormInput
                    value={beneficiaryName}
                    onChangeText={(value) => {
                      setBeneficiaryName(value);
                      setVerifiedAccount(null);
                      setError("");
                    }}
                    placeholder="Enter account holder name"
                  />
                </View>

                {/* Routing Number */}
                <View>
                  <FormLabel>Routing number</FormLabel>

                  <FormInput
                    value={routingNumber}
                    onChangeText={setRoutingNumber}
                    placeholder="Enter routing number"
                  />
                </View>

                {/* SWIFT */}
                {(currency === "USD" || currency === "EUR") && (
                  <View>
                    <FormLabel>SWIFT / BIC code</FormLabel>

                    <FormInput
                      value={swiftCode}
                      onChangeText={(value) =>
                        setSwiftCode(value.toUpperCase())
                      }
                      placeholder="Enter SWIFT / BIC"
                      autoCapitalize="characters"
                    />
                  </View>
                )}

                {/* Account Type */}
                {requiresAccountType && (
                  <View>
                    <FormLabel>Account type</FormLabel>

                    <SelectField
                      value={
                        accountTypeOptions.find(
                          (option) =>
                            option.value === accountType
                        )?.label ?? ""
                      }
                      placeholder="Select account type"
                      onPress={() => setPickerType("accountType" as PickerType)}
                    />

                    {accountTypeOptions.map((option) => (
                      <Pressable
                        key={option.value}
                        onPress={() => setAccountType(option.value)}
                        className="hidden"
                      />
                    ))}
                  </View>
                )}

                {/* GBP Personal */}
                {currency === "GBP" &&
                  accountType === "personal" && (
                    <View className="gap-3">
                      <View>
                        <FormLabel>First name</FormLabel>

                        <FormInput
                          value={firstName}
                          onChangeText={setFirstName}
                          placeholder="First name"
                        />
                      </View>

                      <View>
                        <FormLabel>Last name</FormLabel>

                        <FormInput
                          value={lastName}
                          onChangeText={setLastName}
                          placeholder="Last name"
                        />
                      </View>
                    </View>
                  )}

                {/* GBP Corporate */}
                {currency === "GBP" &&
                  accountType === "corporate" && (
                    <View>
                      <FormLabel>Business name</FormLabel>

                      <FormInput
                        value={beneficiaryMerchantName}
                        onChangeText={setBeneficiaryMerchantName}
                        placeholder="Enter business name"
                      />
                    </View>
                  )}

                {/* Address */}
                {(currency === "USD" || currency === "EUR") && (
                  <View className="gap-4">
                    <Text className="text-sm font-semibold text-gray-800 dark:text-white">
                      Beneficiary address
                    </Text>

                    <View>
                      <FormLabel>Street number</FormLabel>

                      <FormInput
                        value={streetNumber}
                        onChangeText={setStreetNumber}
                        placeholder="Street number"
                      />
                    </View>

                    <View>
                      <FormLabel>Street name</FormLabel>

                      <FormInput
                        value={streetName}
                        onChangeText={setStreetName}
                        placeholder="Street name"
                      />
                    </View>

                    <View>
                      <FormLabel>City</FormLabel>

                      <FormInput
                        value={city}
                        onChangeText={setCity}
                        placeholder="City"
                      />
                    </View>

                    <View>
                      <FormLabel>Postal code</FormLabel>

                      <FormInput
                        value={postalCode}
                        onChangeText={setPostalCode}
                        placeholder="Postal code"
                      />
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* Verify */}
            <Pressable
              onPress={handleVerify}
              disabled={
                verifying ||
                (isNigeriaNGN
                  ? !selectedBank || accountNumber.length !== 10
                  : !bankName.trim() ||
                    !accountNumber.trim() ||
                    !beneficiaryName.trim())
              }
              className="mt-6 h-12 flex-row items-center justify-center gap-2 rounded-xl bg-indigo-500 px-4 disabled:opacity-50 dark:bg-indigo-600"
            >
              {verifying ? (
                <>
                  <ActivityIndicator color="#FFFFFF" size="small" />

                  <Text className="text-sm font-semibold text-white">
                    Verifying account...
                  </Text>
                </>
              ) : (
                <>
                  <ShieldCheck size={18} color="#FFFFFF" />

                  <Text className="text-sm font-semibold text-white">
                    Verify account
                  </Text>
                </>
              )}
            </Pressable>

            {/* Divider */}
            <View className="my-6 border-t border-gray-200 dark:border-gray-800" />

            {/* Account Name */}
            <View>
              <FormLabel>Account name</FormLabel>

              <View
                className={[
                  "min-h-14 rounded-xl border px-4 py-3",
                  verifiedAccount
                    ? "border-green-200 bg-green-50 dark:border-green-900/50 dark:bg-green-950/20"
                    : "border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-800/50",
                ].join(" ")}
              >
                {verifiedAccount ? (
                  <>
                    <View className="flex-row items-center gap-2">
                      <CheckCircle2
                        size={18}
                        color="#16A34A"
                      />

                      <Text className="flex-1 font-medium text-gray-900 dark:text-white">
                        {verifiedAccount.account_name}
                      </Text>
                    </View>

                    <Text className="mt-1 pl-6 text-xs text-green-700 dark:text-green-400">
                      {verifiedAccount.provider_verified
                        ? "Account verified"
                        : "Account details validated"}
                    </Text>
                  </>
                ) : (
                  <Text className="text-sm text-gray-400">
                    {isNigeriaNGN
                      ? "Account name will appear after verification."
                      : "Beneficiary details will appear after validation."}
                  </Text>
                )}
              </View>
            </View>

            {/* Error */}
            {!!error && (
              <View className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-900/50 dark:bg-red-950/20">
                <Text className="text-sm text-red-600 dark:text-red-400">
                  {error}
                </Text>
              </View>
            )}

            {/* Success */}
            {!!success && !error && (
              <View className="mt-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 dark:border-green-900/50 dark:bg-green-950/20">
                <Text className="text-sm text-green-700 dark:text-green-400">
                  {success}
                </Text>
              </View>
            )}

            {/* Save */}
            <Pressable
              onPress={handleSave}
              disabled={saving || !verifiedAccount}
              className="mt-6 h-12 flex-row items-center justify-center gap-2 rounded-xl bg-indigo-500 px-4 disabled:opacity-40 dark:bg-[#FFD84D]"
            >
              {saving ? (
                <>
                  <ActivityIndicator color="#111827" size="small" />

                  <Text className="text-sm font-semibold text-white dark:text-gray-900">
                    Saving bank account...
                  </Text>
                </>
              ) : (
                <>
                  <CheckCircle2
                    size={18}
                    color="#111827"
                  />

                  <Text className="text-sm font-semibold text-white dark:text-gray-900">
                    Save bank account
                  </Text>
                </>
              )}
            </Pressable>

            {/* Security Note */}
            <View className="mt-5 flex-row gap-2">
              <ShieldCheck
                size={15}
                color="#9CA3AF"
                style={{ marginTop: 2 }}
              />

              <Text className="flex-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
                Your bank account is verified before it can be used
                for Tribe payouts.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {renderPickerModal()}
      {renderBankModal()}

      {/* Account type picker */}
      <Modal
        visible={pickerType === ("accountType" as PickerType)}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerType(null)}
      >
        <View className="flex-1 justify-end bg-black/60">
          <Pressable
            className="flex-1"
            onPress={() => setPickerType(null)}
          />

          <View className="rounded-t-3xl bg-white px-4 pb-8 pt-5 dark:bg-[#111111]">
            <View className="mb-5 flex-row items-center justify-between">
              <Text className="text-lg font-bold text-gray-900 dark:text-white">
                Select account type
              </Text>

              <Pressable
                onPress={() => setPickerType(null)}
                className="h-9 w-9 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800"
              >
                <X size={18} color="#9CA3AF" />
              </Pressable>
            </View>

            {accountTypeOptions.map((option) => (
              <Pressable
                key={option.value}
                onPress={() => {
                  setAccountType(option.value);
                  setVerifiedAccount(null);
                  setPickerType(null);
                }}
                className="flex-row items-center justify-between border-b border-gray-100 py-4 dark:border-gray-800"
              >
                <Text className="text-sm font-medium text-gray-900 dark:text-white">
                  {option.label}
                </Text>

                {accountType === option.value && (
                  <CheckCircle2 size={19} color="#22C55E" />
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}