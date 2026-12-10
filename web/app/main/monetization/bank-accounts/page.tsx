"use client";

import {
useCallback,
useEffect,
useMemo,
useState,
} from "react";
import {
ArrowLeft,
CheckCircle2,
ChevronDown,
Loader2,
Search,
ShieldCheck,
} from "lucide-react";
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
  {
    code: "NGN",
    name: "Nigerian Naira",
  },
  {
    code: "USD",
    name: "US Dollar",
  },
  {
    code: "GBP",
    name: "British Pound",
  },
  {
    code: "EUR",
    name: "Euro",
  },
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

  {
    code: "AT",
    name: "Austria",
    currencies: ["EUR"],
  },
  {
    code: "BE",
    name: "Belgium",
    currencies: ["EUR"],
  },
  {
    code: "BG",
    name: "Bulgaria",
    currencies: ["EUR"],
  },
  {
    code: "HR",
    name: "Croatia",
    currencies: ["EUR"],
  },
  {
    code: "CY",
    name: "Cyprus",
    currencies: ["EUR"],
  },
  {
    code: "CZ",
    name: "Czech Republic",
    currencies: ["EUR"],
  },
  {
    code: "DK",
    name: "Denmark",
    currencies: ["EUR"],
  },
  {
    code: "EE",
    name: "Estonia",
    currencies: ["EUR"],
  },
  {
    code: "FI",
    name: "Finland",
    currencies: ["EUR"],
  },
  {
    code: "FR",
    name: "France",
    currencies: ["EUR"],
  },
  {
    code: "DE",
    name: "Germany",
    currencies: ["EUR"],
  },
  {
    code: "GR",
    name: "Greece",
    currencies: ["EUR"],
  },
  {
    code: "HU",
    name: "Hungary",
    currencies: ["EUR"],
  },
  {
    code: "IE",
    name: "Ireland",
    currencies: ["EUR"],
  },
  {
    code: "IT",
    name: "Italy",
    currencies: ["EUR"],
  },
  {
    code: "LV",
    name: "Latvia",
    currencies: ["EUR"],
  },
  {
    code: "LT",
    name: "Lithuania",
    currencies: ["EUR"],
  },
  {
    code: "LU",
    name: "Luxembourg",
    currencies: ["EUR"],
  },
  {
    code: "MT",
    name: "Malta",
    currencies: ["EUR"],
  },
  {
    code: "NL",
    name: "Netherlands",
    currencies: ["EUR"],
  },
  {
    code: "PL",
    name: "Poland",
    currencies: ["EUR"],
  },
  {
    code: "PT",
    name: "Portugal",
    currencies: ["EUR"],
  },
  {
    code: "RO",
    name: "Romania",
    currencies: ["EUR"],
  },
  {
    code: "SK",
    name: "Slovakia",
    currencies: ["EUR"],
  },
  {
    code: "SI",
    name: "Slovenia",
    currencies: ["EUR"],
  },
  {
    code: "ES",
    name: "Spain",
    currencies: ["EUR"],
  },
] as const;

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

const [selectedBank, setSelectedBank] = useState<Bank | null>(
null,
);

const [accountNumber, setAccountNumber] = useState("");

const [verifiedAccount, setVerifiedAccount] =
useState<VerifyBankResponse | null>(null);

const [verifying, setVerifying] = useState(false);
const [saving, setSaving] = useState(false);

const [error, setError] = useState("");
const [success, setSuccess] = useState("");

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

/**

* Load Nigerian NGN banks.
  */
  const loadBanks = useCallback(async () => {
  if (currency !== "NGN" || country !== "NG") {
    setBanks([]);
    setSelectedBank(null);
    return;
  }

  try {
    setBanksLoading(true);
    setBanksError("");

    const data = await apiRequest<Bank[]>(
      "api/wallets/bank-accounts/banks/?country=NG&currency=NGN",
      {
        method: "GET",
      },
    );

    setBanks(data);
  } catch (err) {
    setBanksError(
      err instanceof Error
        ? err.message
        : "Failed to load banks.",
    );
  } finally {
    setBanksLoading(false);
  }
}, [currency, country]);

useEffect(() => {
  loadBanks();
}, [loadBanks]);

/**

* Filter banks by search text.
  */
  const filteredBanks = useMemo(() => {
  const query = bankSearch.trim().toLowerCase();

if (!query) {
  return banks;
}

return banks.filter((bank) =>
  bank.name.toLowerCase().includes(query),
);

}, [banks, bankSearch]);

const handleCurrencyChange = (
  nextCurrency: Currency,
) => {
  setCurrency(nextCurrency);

  const matchingCountry = COUNTRIES.find(
    (item) =>
      item.currencies.includes(nextCurrency),
  );

  if (matchingCountry) {
    setCountry(matchingCountry.code);
  }

  setSelectedBank(null);
  setBankName("");
  setBankSearch("");
  setBankOpen(false);

  setAccountNumber("");
  setVerifiedAccount(null);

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

  setError("");
  setSuccess("");
};

/**

* Changing the bank invalidates verification.
  */
  const handleBankSelect = (bank: Bank) => {
  setSelectedBank(bank);
  setBankOpen(false);
  setBankSearch("");

setVerifiedAccount(null);
setError("");
setSuccess("");

};

const handleCountryChange = (
  nextCountry: string,
) => {
  setCountry(nextCountry);

  const countryItem = COUNTRIES.find(
    (item) => item.code === nextCountry,
  );

  if (countryItem) {
    const firstCurrency = countryItem.currencies[0] as Currency;

    setCurrency(firstCurrency);
  }

  setSelectedBank(null);
  setBankName("");
  setBankSearch("");
  setBankOpen(false);

  setAccountNumber("");
  setVerifiedAccount(null);

  setError("");
  setSuccess("");
};

/**

* Account number changes invalidate previous verification.
  */
const handleAccountNumberChange = (
  value: string,
) => {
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
        "Please enter a valid 10-digit Nigerian account number.",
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

    beneficiary_merchant_name:
      beneficiaryMerchantName,
  };

  console.log(
    "BANK VERIFICATION PAYLOAD:",
    payload,
  );

  try {
    const response =
      await apiRequest<VerifyBankResponse>(
        "api/wallets/bank-accounts/verify/",
        {
          method: "POST",

          // IMPORTANT:
          // NOT { payload }
          data: payload,
        },
      );

    setVerifiedAccount(response);

    if (response.verified) {
      setSuccess(
        "Bank account verified successfully.",
      );
    } else if (
      response.verification_status ===
      "validated"
    ) {
      setSuccess(
        "Bank account details validated successfully.",
      );
    } else {
      setSuccess(
        "Bank account details accepted.",
      );
    }
  } catch (err: any) {
    console.error(
      "Bank verification failed:",
      err,
    );

    setVerifiedAccount(null);

    setError(
      err?.message ||
        "Unable to verify this account. Check your details and try again.",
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
  setError(
    "Please verify your bank account first.",
  );
  return;
}

if (
  isNigeriaNGN &&
  !selectedBank
) {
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
  
    account_number:
      verifiedAccount.account_number,
  
    account_name:
      verifiedAccount.account_name,
  
    beneficiary_name: isNigeriaNGN
      ? verifiedAccount.account_name
      : beneficiaryName,
  
    country,
    currency,
  
    routing_number:
      verifiedAccount.routing_number ??
      routingNumber,
  
    swift_code:
      verifiedAccount.swift_code ??
      swiftCode,
  
    account_type:
      verifiedAccount.account_type ??
      accountType,
  
    beneficiary_address:
      verifiedAccount.beneficiary_address ??
      beneficiaryAddress,
  
    postal_code:
      verifiedAccount.postal_code ??
      postalCode,
  
    street_number:
      verifiedAccount.street_number ??
      streetNumber,
  
    street_name:
      verifiedAccount.street_name ??
      streetName,
  
    city:
      verifiedAccount.city ?? city,
  
    email:
      verifiedAccount.email ??
      beneficiaryEmail,
  
    first_name:
      verifiedAccount.first_name ??
      firstName,
  
    last_name:
      verifiedAccount.last_name ??
      lastName,
  
    beneficiary_merchant_name:
      verifiedAccount.beneficiary_merchant_name ??
      beneficiaryMerchantName,
  };
  
  const saved = await apiRequest<SavedBankAccount>(
    "api/wallets/bank-accounts/",
    {
      method: "POST",
      data,
    },
  );

  setSuccess("Bank account saved successfully.");

  setTimeout(() => {
    push(
      "/main/monetization/bank-accounts",
    );
  }, 700);
} catch (err: any) {
  console.error("Failed to save bank account:", err);

  setError(
    err?.message ||
      "Unable to save your bank account.",
  );
} finally {
  setSaving(false);
}

};

const availableCountries = COUNTRIES;

const availableCurrencies = CURRENCIES;

const isNigeriaNGN =
  country === "NG" && currency === "NGN";

const isForeignAccount = !isNigeriaNGN;

return (
<main className="min-h-screen bg-gray-100 px-4 py-6 text-gray-700 dark:bg-[#090909] dark:text-white sm:px-6">
<div className="mx-auto w-full max-w-2xl">
{/* Header */}
<div className="mb-6 flex items-center gap-3">
<button
type="button"
onClick={back}
className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 transition hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
aria-label="Go back"
>
<ArrowLeft size={19} />
</button>

      <div>
        <h1 className="text-xl font-semibold text-gray-800 dark:text-white">
          Add Bank Account
        </h1>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Add a verified account for future payouts.
        </p>
      </div>
    </div>

    {/* Card */}
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6">
      {/* Country */}
      <div className="mb-5">
        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
          Country
        </label>

        <div className="relative">
          <select
            value={country}
            onChange={(event) =>
              handleCountryChange(event.target.value)
            }
            className="h-12 w-full appearance-none rounded-xl border border-gray-200 bg-gray-50 px-4 pr-10 text-sm text-gray-700 outline-none transition focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:focus:border-indigo-400"
          >
            {availableCountries.map((item) => (
              <option
                key={item.code}
                value={item.code}
              >
                {item.name}
              </option>
            ))}
          </select>
        
          <ChevronDown
            size={18}
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
          />
        </div>
      </div>

      {/* Currency */}
      <div className="mb-5">
        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
          Currency
        </label>

        <div className="relative">
          <select
            value={currency}
            onChange={(event) =>
              handleCurrencyChange(
                event.target.value as Currency,
              )
            }
            className="h-12 w-full appearance-none rounded-xl border border-gray-200 bg-gray-50 px-4 pr-10 text-sm text-gray-700 outline-none transition focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:focus:border-indigo-400"
          >
            {availableCurrencies.map((item) => (
              <option
                key={item.code}
                value={item.code}
              >
                {item.code} — {item.name}
              </option>
            ))}
          </select>
        
          <ChevronDown
            size={18}
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
          />
        </div>
      </div>

      {/* Bank */}
      {isNigeriaNGN ? (
        <div className="relative mb-5">
          <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Bank
          </label>
  
          <button
            type="button"
            onClick={() =>
              setBankOpen((current) => !current)
            }
            className="flex h-12 w-full items-center justify-between rounded-xl border border-gray-200 bg-white px-4 text-left text-sm transition hover:border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:hover:border-gray-600"
          >
            <span
              className={
                selectedBank
                  ? "text-gray-900 dark:text-white"
                  : "text-gray-400"
              }
            >
              {selectedBank?.name ||
                "Select bank"}
            </span>
  
            <ChevronDown
              size={18}
              className={`text-gray-400 transition-transform ${
                bankOpen ? "rotate-180" : ""
              }`}
            />
          </button>
  
          {bankOpen && (
            <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-900">
              {/* Search */}
              <div className="border-b border-gray-200 p-3 dark:border-gray-800">
                <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 dark:border-gray-700 dark:bg-gray-800">
                  <Search
                    size={17}
                    className="shrink-0 text-gray-400"
                  />
  
                  <input
                    type="text"
                    value={bankSearch}
                    onChange={(event) =>
                      setBankSearch(
                        event.target.value,
                      )
                    }
                    placeholder="Search bank..."
                    className="h-10 w-full bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 dark:text-white"
                    autoFocus
                  />
                </div>
              </div>
  
              {/* Bank list */}
              <div className="max-h-64 overflow-y-auto">
                {banksLoading ? (
                  <div className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-gray-500">
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                    Loading banks...
                  </div>
                ) : banksError ? (
                  <div className="px-4 py-8 text-center text-sm text-red-600 dark:text-red-500">
                    {banksError}
  
                    <button
                      type="button"
                      onClick={loadBanks}
                      className="mt-2 block w-full text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      Try again
                    </button>
                  </div>
                ) : filteredBanks.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm text-gray-500">
                    No banks found.
                  </div>
                ) : (
                  filteredBanks.map((bank) => (
                    <button
                      key={bank.code}
                      type="button"
                      onClick={() =>
                        handleBankSelect(bank)
                      }
                      className="flex w-full items-center justify-between px-4 py-3 text-left text-sm text-gray-700 transition hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                      <span>{bank.name}</span>
  
                      {selectedBank?.code ===
                        bank.code && (
                        <CheckCircle2
                          size={17}
                          className="text-green-500"
                        />
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="mb-5">
          <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Bank name
          </label>
      
          <input
            type="text"
            value={bankName}
            onChange={(event) => {
              setBankName(event.target.value);
              setVerifiedAccount(null);
              setError("");
              setSuccess("");
            }}
            placeholder="Enter bank name"
            className="h-12 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:border-indigo-400"
          />
        </div>
      )}

      {/* Account number */}
      <div className="mb-5">
        <label
          htmlFor="account-number"
          className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300"
        >
          Account number
        </label>

        <input
          id="account-number"
          type="text"
          inputMode={
            isNigeriaNGN
              ? "numeric"
              : "text"
          }
          maxLength={isNigeriaNGN ? 10 : 34}
          value={accountNumber}
          onChange={(event) =>
            handleAccountNumberChange(
              event.target.value,
            )
          }
          placeholder={
            isNigeriaNGN
              ? "Enter 10-digit account number"
              : "Enter account number"
          }
          className="h-12 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:border-indigo-400"
        />

        <div className="mt-2 flex justify-between text-xs text-gray-400">
          <span>
            Enter the account number registered
            with your bank.
          </span>

          <span>
            {isNigeriaNGN
              ? `${accountNumber.length}/10`
              : `${accountNumber.length}/34`}
          </span>
        </div>
      </div>

      {isForeignAccount && (
        <div className="space-y-5">
          {/* Beneficiary name */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Beneficiary name
            </label>
      
            <input
              type="text"
              value={beneficiaryName}
              onChange={(event) => {
                setBeneficiaryName(event.target.value);
                setVerifiedAccount(null);
                setError("");
              }}
              placeholder="Enter account holder name"
              className="h-12 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-900 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          </div>
      
          {/* Routing number */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Routing number
            </label>
      
            <input
              type="text"
              value={routingNumber}
              onChange={(event) =>
                setRoutingNumber(
                  event.target.value,
                )
              }
              placeholder="Enter routing number"
              className="h-12 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-900 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          </div>
      
          {/* SWIFT */}
          {(currency === "USD" ||
            currency === "EUR") && (
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                SWIFT / BIC code
              </label>
      
              <input
                type="text"
                value={swiftCode}
                onChange={(event) =>
                  setSwiftCode(
                    event.target.value.toUpperCase(),
                  )
                }
                placeholder="Enter SWIFT / BIC"
                className="h-12 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm uppercase text-gray-900 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>
          )}
      
          {/* Account type */}
          {requiresAccountType && (
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Account type
              </label>
      
              <select
                value={accountType}
                onChange={(event) =>
                  setAccountType(
                    event.target.value,
                  )
                }
                className="h-12 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-900 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              >
                <option value="">
                  Select account type
                </option>
      
                {accountTypeOptions.map(
                  (option) => (
                    <option
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </option>
                  ),
                )}
              </select>
            </div>
          )}
      
          {/* GBP personal */}
          {currency === "GBP" &&
            accountType === "personal" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input
                  type="text"
                  value={firstName}
                  onChange={(event) =>
                    setFirstName(
                      event.target.value,
                    )
                  }
                  placeholder="First name"
                  className="h-12 rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-900 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
      
                <input
                  type="text"
                  value={lastName}
                  onChange={(event) =>
                    setLastName(
                      event.target.value,
                    )
                  }
                  placeholder="Last name"
                  className="h-12 rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-900 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
            )}
      
          {/* GBP corporate */}
          {currency === "GBP" &&
            accountType === "corporate" && (
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Business name
                </label>
      
                <input
                  type="text"
                  value={
                    beneficiaryMerchantName
                  }
                  onChange={(event) =>
                    setBeneficiaryMerchantName(
                      event.target.value,
                    )
                  }
                  placeholder="Enter business name"
                  className="h-12 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-900 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
            )}
      
          {/* Address */}
          {(currency === "USD" ||
            currency === "EUR") && (
            <>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Street address
                </label>
      
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={streetNumber}
                    onChange={(event) =>
                      setStreetNumber(
                        event.target.value,
                      )
                    }
                    placeholder="Street number"
                    className="h-12 rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-900 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  />
      
                  <input
                    type="text"
                    value={streetName}
                    onChange={(event) =>
                      setStreetName(
                        event.target.value,
                      )
                    }
                    placeholder="Street name"
                    className="h-12 rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-900 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  />
                </div>
              </div>
      
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={city}
                  onChange={(event) =>
                    setCity(event.target.value)
                  }
                  placeholder="City"
                  className="h-12 rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-900 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
      
                <input
                  type="text"
                  value={postalCode}
                  onChange={(event) =>
                    setPostalCode(
                      event.target.value,
                    )
                  }
                  placeholder="Postal code"
                  className="h-12 rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-900 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
            </>
          )}
        </div>
      )}
  
      {/* Verify */}
      <button
        type="button"
        onClick={handleVerify}
        disabled={
          verifying ||
          (isNigeriaNGN
            ? !selectedBank ||
              accountNumber.length !== 10
            : !bankName.trim() ||
              !accountNumber.trim() ||
              !beneficiaryName.trim())
        }
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 px-4 text-sm font-semibold text-white mt-2 transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-indigo-600 dark:hover:bg-indigo-700"
      >
        {verifying ? (
          <>
            <Loader2
              size={18}
              className="animate-spin"
            />
            Verifying account...
          </>
        ) : (
          <>
            <ShieldCheck size={18} />
            Verify account
          </>
        )}
      </button>

      {/* Divider */}
      <div className="my-6 border-t border-gray-200 dark:border-gray-800" />

      {/* Account name */}
      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
          Account name
        </label>

        <div
          className={`min-h-14 rounded-xl border px-4 py-3 ${
            verifiedAccount
              ? "border-green-200 bg-green-50 dark:border-green-900/50 dark:bg-green-950/20"
              : "border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-800/50"
          }`}
        >
          {verifiedAccount ? (
            <>
              <div className="flex items-center gap-2">
                <CheckCircle2
                  size={18}
                  className="shrink-0 text-green-600"
                />

                <span className="font-medium text-gray-900 dark:text-white">
                  {verifiedAccount.account_name}
                </span>
              </div>

              <div className="mt-1 pl-6 text-xs text-green-700 dark:text-green-400">
                {verifiedAccount.provider_verified
                  ? "Account verified"
                  : "Account details validated"}
              </div>
            </>
          ) : (
            <span className="text-sm text-gray-400">
              {isNigeriaNGN
                ? "Account name will appear after verification."
                : "Beneficiary details will appear after validation."}
            </span>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Success */}
      {success && !error && (
        <div className="mt-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-900/50 dark:bg-green-950/20 dark:text-green-400">
          {success}
        </div>
      )}

      {/* Save */}
      <button
        type="button"
        onClick={handleSave}
        disabled={
          saving || !verifiedAccount
        }
        className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 px-4 text-sm font-semibold text-white transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#FFD84D] dark:text-gray-900 dark:hover:bg-[#FFE066]"
      >
        {saving ? (
          <>
            <Loader2
              size={18}
              className="animate-spin"
            />
            Saving bank account...
          </>
        ) : (
          <>
            <CheckCircle2 size={18} />
            Save bank account
          </>
        )}
      </button>

      {/* Security note */}
      <div className="mt-5 flex gap-2 text-xs leading-5 text-gray-500 dark:text-gray-400">
        <ShieldCheck
          size={15}
          className="mt-0.5 shrink-0"
        />

        <p>
          Your bank account is verified before it
          can be used for Tribe payouts.
        </p>
      </div>
    </div>
  </div>
</main>

);
}